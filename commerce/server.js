/**
 * Hostinger entry file (its Express preset runs `server.js` in the root directory). BUILD_TARGET, set per app in
 * hPanel, picks the process: the commerce API, or the web/back office served by Next from apps/web in place (the
 * same installed node_modules the build used). Both are built by scripts/hostinger-build.mjs
 * (docs/runbooks/hostinger-deployment.md).
 */
// Hostinger counts every thread of every app on the plan towards one shared process limit (120). Two helper threads are
// enough for file, DNS and password work here instead of Node's four; must be set before anything uses them.
process.env.UV_THREADPOOL_SIZE ??= '2';

const http = require('node:http');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');

const target = process.env.BUILD_TARGET;
if (target === 'api') {
  import(pathToFileURL(join(__dirname, 'apps/api/dist/server.js')).href).catch((error) => {
    console.error(error);
    process.exit(1);
  });
} else if (target === 'web') {
  startWeb().catch((error) => {
    console.error(error);
    process.exit(1);
  });
} else {
  console.error(`Set BUILD_TARGET to "api" or "web" (got "${target ?? ''}").`);
  process.exit(1);
}

async function startWeb() {
  const dir = join(__dirname, 'apps/web');
  const port = Number(process.env.PORT) || 3000;
  logCrashes();
  const next = require(require.resolve('next', {paths: [dir]}));
  const app = next({dir, dev: false, hostname: '0.0.0.0', port});
  await app.prepare();
  const handle = app.getRequestHandler();
  const server = http.createServer((req, res) => {
    nameVisitor(req);
    handle(req, res).catch((error) => {
      console.error('request failed', req.url, error);
      if (!res.headersSent) { res.statusCode = 500; res.end('Internal Server Error'); }
    });
  });
  // Without a port this copy can never serve anyone, so it must not stay behind and use up the process limit.
  server.on('error', (error) => { console.error(error); process.exit(1); });
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => stop(server, signal));
  server.listen(port, '0.0.0.0', () => console.log(`web listening on ${port}`));
}

/**
 * Browser calls to /api/v1 are passed on to the API, which limits requests per visitor. It believes the address given
 * here because of the shared secret. The last address in X-Forwarded-For is the one Hostinger itself saw.
 */
function nameVisitor(req) {
  delete req.headers['x-web-key'];
  delete req.headers['x-visitor-address'];
  const secret = process.env.WEB_REVALIDATE_SECRET;
  if (!secret || !req.url.startsWith('/api/v1/')) return;
  req.headers['x-web-key'] = secret;
  req.headers['x-visitor-address'] = String(req.headers['x-forwarded-for'] ?? '').split(',').pop().trim() || req.socket.remoteAddress;
}

/** Finishes the requests in progress, then exits; after 10 seconds it exits anyway. */
function stop(server, signal) {
  console.log(`${signal}: shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

/** Unexpected errors are written to the process log instead of silently killing the server. */
function logCrashes() {
  process.on('uncaughtException', (error) => console.error('uncaught', error));
  process.on('unhandledRejection', (error) => console.error('unhandled rejection', error));
}
