import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PageReport } from './app/shared/service/page-report';
import { readPreferences } from './app/shared/service/preferences';
import { environment } from './environments/environment';
import { fileAge } from './server/file-age';
import { sharedPage } from './server/page-request';
import { madePage, opened, PageStore } from './server/page-store';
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

/** The pages kept ready for the next visitors. */
const pages = new PageStore();

/**
 * A page that is the same for every visitor is drawn once and given to all of them for some minutes (`RT-20`). While
 * developing every page is drawn anew.
 */
app.use((req, res, next) => {
  const shared = standsAlone
    ? sharedPage({
        method: req.method,
        site: `${req.protocol}://${req.host}`,
        url: req.originalUrl,
        cookie: req.headers.cookie,
        languages: req.headers['accept-language'],
        visitor: req.get('x-forwarded-for'),
      })
    : null;
  if (!shared) {
    next();
    return;
  }
  pages
    .page(shared.name, async () => {
      const report: PageReport = {};
      const response = await angularApp.handle(shared.request, report);
      return response && madePage(await secured(response), !report.incomplete);
    })
    .then(async (ready) => {
      if (!ready) {
        next();
        return;
      }
      const { page, age } = ready;
      res.status(page.status);
      page.headers.forEach(([name, value]) => res.setHeader(name, value));
      res.vary('Accept-Encoding, Accept-Language, Cookie');
      res.setHeader('Age', Math.floor(age / 1000));
      if (req.acceptsEncodings('gzip')) {
        res.setHeader('Content-Encoding', 'gzip');
        res.end(page.body);
      } else {
        res.end(await opened(page));
      }
    })
    .catch(next);
});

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
