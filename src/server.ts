import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readPreferences } from './app/shared/service/preferences';
import { environment } from './environments/environment';
import { fileAge } from './server/file-age';
import { robots, sitemap } from './server/search-engines';
import { inlineScripts, securityPolicy } from './server/security-policy';

const browserDistFolder = join(import.meta.dirname, '../browser');

/** Whether this is the built site's own server; not while developing (`ng serve`), whose tools write scripts into the page. */
const standsAlone = isMainModule(import.meta.url) || !!process.env['pm_id'];

/** The scripts our build writes inside the pages. */
const ownScripts = new Set(
  standsAlone
    ? ['server/index.server.html', 'browser/index.csr.html'].flatMap((f) => inlineScripts(readFileSync(join(import.meta.dirname, '..', f), 'utf8')))
    : [],
);

const app = express();
// Only a proxy of our own network (Caddy) may say that the visitor came over HTTPS.
app.set('trust proxy', ['loopback', 'linklocal', 'uniquelocal']);
app.disable('x-powered-by');
const angularApp = new AngularNodeAppEngine();

/**
 * The first launch is `/`. A visitor who has already chosen (the one functional cookie, `tajweed_prefs`) is sent
 * straight to the home page in their language, `/<lang>/` — before Angular renders anything.
 */
app.get('/', (req, res, next) => {
  const prefs = readPreferences(req.headers.cookie);
  if (prefs) {
    res.redirect(302, `/${prefs.lang}/`);
    return;
  }
  next();
});

/**
 * What search engines are told: the pages to read, and where they are.
 */
app.get(['/robots.txt', '/sitemap.xml'], (req, res) => {
  const host = req.get('host') ?? '';
  if (!/^[\w.:-]+$/.test(host)) {
    res.sendStatus(400);
    return;
  }
  const site = `${req.protocol}://${host}`;
  res.set('Cache-Control', fileAge(req.path));
  if (req.path === '/robots.txt') {
    res.type('text/plain').send(robots(site));
  } else {
    res.type('application/xml').send(sitemap(site));
  }
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    setHeaders: (res, path) => res.setHeader('Cache-Control', fileAge(path)),
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? secured(response).then((r) => writeResponseToNodeResponse(r, res)) : next()))
    .catch(next);
});

/**
 * A page with its Content-Security-Policy. Anything else, and every page while developing, stays as it is.
 *
 * @param response Angular's answer
 * @returns the answer to send
 */
async function secured(response: Response): Promise<Response> {
  if (!standsAlone || !response.headers.get('content-type')?.includes('text/html')) {
    return response;
  }
  const html = await response.text();
  const headers = new Headers(response.headers);
  headers.set('Content-Security-Policy', await securityPolicy(html, ownScripts, environment.apiUrl));
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (standsAlone) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    // The one line the server prints when it starts (the rule «no console.log» allows this one, on purpose).
    // eslint-disable-next-line no-console
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
