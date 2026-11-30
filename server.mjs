import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { siteFiles } from './site-files.mjs';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 4178);
const server = createServer(async (request, response) => {
  const path = request.url?.split('?')[0];
  const route = siteFiles.get(path === '/' ? 'index.html' : path?.slice(1));
  if (request.headers.host !== host + ':' + server.address().port || request.method !== 'GET' || !route) {
    response.writeHead(404).end();
    return;
  }
  try {
    const [file, contentType] = route;
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': contentType.startsWith('text/') || contentType === 'application/json'
        ? contentType + '; charset=utf-8' : contentType,
      'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; media-src 'self' blob:",
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache',
    });
    response.end(body);
  } catch {
    response.writeHead(500).end('Unable to load the application file.');
  }
});
server.listen(port, host, () => {
  console.log('Vibe Video Studio http://' + host + ':' + server.address().port);
});
