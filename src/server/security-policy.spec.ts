import { inlineScripts, securityPolicy } from './security-policy';

describe('securityPolicy', () => {
  const known = new Set(['start();']);
  const scripts = async (html: string): Promise<string> => (await securityPolicy(html, known, 'https://api.example.org/')).split('; ')[1];

  it('allows our own inline scripts by their hash, and nothing else written in the page', async () => {
    // The hash of «start();», counted apart with OpenSSL.
    expect(await scripts('<script>start();</script>')).toBe("script-src 'self' 'sha256-E6jQvrT2ZivWG9GJ4AAEZf4MhI7l3QkLroW4hgvUT4c='");
    expect(await scripts('<p>text<script>steal()</script></p>')).toBe("script-src 'self'");
  });

  it('allows the list of events Angular writes, but no other code in its shape', async () => {
    expect(await scripts('<script>window.__jsaction_bootstrap(document.body,"ng",["click","submit"],["focus"]);</script>')).toContain('sha256-');
    expect(await scripts('<script>window.__jsaction_bootstrap(document.body,"ng",[],[]);steal();</script>')).toBe("script-src 'self'");
    expect(await scripts('<script>window.__jsaction_bootstrap(document.body,"ng",[steal()],[]);</script>')).toBe("script-src 'self'");
  });

  it('does not count files and data as inline scripts', () => {
    expect(inlineScripts('<script src="main.js" type="module"></script><script id="ng-state" type="application/json">{}</script>')).toEqual([]);
  });

  it('lets the page speak to the backend only, and play sound from any secure address', async () => {
    const policy = await securityPolicy('', known, 'https://api.example.org/');
    expect(policy).toContain("connect-src 'self' https://api.example.org;");
    expect(policy).toContain("media-src 'self' https:;");
  });
});
