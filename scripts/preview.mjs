// Preview only public site files, on loopback. Do not serve the checkout or .git.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mime = { html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8', css:'text/css; charset=utf-8', svg:'image/svg+xml', webp:'image/webp' };
export async function preview(port=4173) {
  const server=createServer(async (req,res)=>{
    let pathname;
    try {pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1/').pathname);}
    catch{res.writeHead(400);res.end();return;}
    const file=pathname==='/' ? 'index.html' : pathname.slice(1);
    const publicFile=/^(?:(?:index|readme|en|404)\.html|script\.js|styles\.css|vera\.svg|assets\/guide\/(?:ru|en)\/[a-z0-9-]+\.webp)$/.test(file);
    if(!['GET','HEAD'].includes(req.method) || !publicFile){res.writeHead(404);res.end();return;}
    try {const bytes=await readFile(resolve(root,file));res.writeHead(200,{'Content-Type':mime[file.split('.').pop()], 'Content-Length':bytes.length,'X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);}
    catch{res.writeHead(404);res.end();}
  });
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});
  return {origin:'http://127.0.0.1:'+server.address().port,close:()=>new Promise(ok=>server.close(ok))};
}
if(process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port=Number(process.argv[2] || 4173); if(!Number.isInteger(port)||port<1||port>65535)throw Error('Use a TCP port in 1…65535');
  const app=await preview(port);console.log('Vera Docs: '+app.origin+'/'+' (RU) | '+app.origin+'/en.html (EN). Ctrl+C to stop.');
}
