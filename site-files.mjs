import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const packageEntry = pathToFileURL(require.resolve('mediabunny'));
const publicFile = (name) => new URL('./public/' + name, import.meta.url);

export const siteFiles = new Map([
  ['index.html', [publicFile('index.html'), 'text/html']],
  ['studio.css', [publicFile('studio.css'), 'text/css']],
  ['studio.mjs', [publicFile('studio.mjs'), 'text/javascript']],
  ['story.mjs', [publicFile('story.mjs'), 'text/javascript']],
  ['canvas.mjs', [publicFile('canvas.mjs'), 'text/javascript']],
  ['export.mjs', [publicFile('export.mjs'), 'text/javascript']],
  ['favicon.png', [publicFile('favicon.png'), 'image/png']],
  ['mediabunny.mjs', [new URL('mediabunny.min.mjs', packageEntry), 'text/javascript']],
  ['ice-cup.json', [new URL('./examples/ice-cup.json', import.meta.url), 'application/json']],
  ['sample.mp4', [new URL('./media/sample.mp4', import.meta.url), 'video/mp4']],
  ['third-party-notices.txt', [new URL('./THIRD-PARTY-NOTICES.md', import.meta.url), 'text/plain']],
  ['mediabunny-license.txt', [new URL('../../LICENSE', packageEntry), 'text/plain']],
]);
