import { copyFile, mkdir } from 'node:fs/promises';
import { siteFiles } from './site-files.mjs';

const dist = new URL('./dist/', import.meta.url);
await mkdir(dist, { recursive: true });
await Promise.all(Array.from(siteFiles, ([name, [source]]) => copyFile(source, new URL(name, dist))));
console.log('Built ' + siteFiles.size + ' static files in dist/');
