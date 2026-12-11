import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, resolve, extname, sep } from 'node:path';

const root = resolve('dist');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.xml':'application/xml'};
createServer(async (request,response) => {
  try {
    const path = decodeURIComponent(new URL(request.url,'http://localhost').pathname);
    if (path === '/') {response.writeHead(302,{Location:'/en/'}).end();return;}
    const target = resolve(join(root,path, path.endsWith('/') || !extname(path) ? 'index.html' : ''));
    if (!target.startsWith(root + sep)) {response.writeHead(404).end();return;}
    const body = await readFile(target);
    response.writeHead(200,{'Content-Type':types[extname(target)] ?? 'application/octet-stream','X-Content-Type-Options':'nosniff'});
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Page not found');
  }
}).listen(Number(process.env.PORT ?? 3000),'0.0.0.0',() => console.log('KitaFold is listening on port ' + (process.env.PORT ?? 3000)));
