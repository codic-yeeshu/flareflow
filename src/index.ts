import { Hono } from 'hono';

type Bindings = {
  SITES_BUCKET: R2Bucket;
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

const ROOT_DOMAIN = 'yeeshu.dev';

const RESERVED_SUBDOMAINS = new Set([ 'www', 'api', 'dashboard', 'mail', 'webmail', 'blog']);

app.get('*', async (c) => {
  const host = c.req.header('host') || '';
  const url = new URL(c.req.url);

  let subdomain: string | null = null;
  if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    subdomain = host.slice(0, host.length - ROOT_DOMAIN.length - 1);
  } else if (host === ROOT_DOMAIN) {
    return c.json({ message: 'FlareFlow root — dashboard goes here' });
  }

  if (!subdomain) {
    return c.json({ error: 'Invalid host', host }, 400);
  }

  if (RESERVED_SUBDOMAINS.has(subdomain)) {
    return c.json(
      { error: 'Reserved subdomain', subdomain },
      404
    );
  }

  return c.json({
    message: 'FlareFlow Worker is alive',
    host,
    pathname: url.pathname,
    extracted_subdomain: subdomain,
    note: 'Routing to R2 not yet wired — coming in next phase',
  });
});

export default app;
