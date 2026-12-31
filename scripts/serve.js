import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {dir} from './paths.js';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.txt':'text/plain; charset=utf-8'};
const modes={website:dir.website,library:dir.library,standalone:dir.standalone};
const base=modes[process.argv[2]||'website'];if(!base)throw Error('Unknown server mode');
const defaultFile=base===dir.library?'catalog.html':'index.html';
const server=http.createServer((req,res)=>{try{const location=new URL(req.url,'http://localhost');const p=path.resolve(base,'.'+decodeURIComponent(location.pathname==='/'?'/'+defaultFile:location.pathname));if(!p.startsWith(base+path.sep)||!fs.statSync(p).isFile())throw Error();res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)}catch{res.writeHead(404);res.end('Not found')}});
server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:'+server.address().port));
