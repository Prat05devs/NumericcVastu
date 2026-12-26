/**
 * Lets a plain Node test import the website's server code the way Next.js does: paths without an extension, the
 * `server-only` marker and `after()` (work done once the answer is sent; here it runs at once and `settled()` waits).
 */
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const stub = (code) => `data:text/javascript,${encodeURIComponent(code)}`;
const STUBS = {'server-only': stub(''), 'next/server': stub('export const after = (work) => { (globalThis.afterWork ??= []).push(work()); };')};
registerHooks({
  resolve(specifier, context, next) {
    if (STUBS[specifier]) return {url: STUBS[specifier], shortCircuit: true};
    if (/^\.{1,2}\//.test(specifier) && !/\.\w+$/.test(specifier)) {
      const extension = ['.js', '.ts', '.jsx', '/index.js'].find((x) => existsSync(fileURLToPath(new URL(specifier + x, context.parentURL))));
      if (extension) return next(specifier + extension, context);
    }
    return next(specifier, context);
  },
});
export const settled = async () => { await Promise.all(globalThis.afterWork ?? []); globalThis.afterWork = []; };
