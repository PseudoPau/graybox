import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {handleLedger} from './ledger.mjs';

const ROOT=path.dirname(fileURLToPath(import.meta.url));
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.wasm':'application/wasm'};

class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}

// Graybox serves the work and a pinned Spark reader snapshot.
// Authoring lives in Spark; model execution lives in Studio.
export function createGrayboxServer(options={}){
  const root=options.root||ROOT,port=Number(options.port??process.env.GRAYBOX_PORT??4320);
  const publicRoot=path.join(root,'public');

  const server=http.createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,`http://127.0.0.1:${port}`);
      let pathname;try{pathname=decodeURIComponent(url.pathname)}catch{throw new HttpError(400,'路径格式无效。');}
      if(pathname.startsWith('/api/graybox/')){
        if(!options.ledger){res.writeHead(pathname==='/api/graybox/ledger'&&req.method==='GET'?200:503,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify({available:false,messages:[],error:'留言服务尚未开放。'}));return;}
        const forwarded=options.trustProxy?String(req.headers['x-forwarded-for']||'').split(',')[0].trim():null;
        await handleLedger(req,res,{pathname,ledger:options.ledger,origin:options.publicOrigin||`http://${req.headers.host}`,client:forwarded||req.socket.remoteAddress||'unknown'});return;
      }
      if(pathname==='/api/content-admin')throw new HttpError(410,'正文编辑已迁至 Spark：本机默认 http://127.0.0.1:4340/ 。Graybox 只读取已同步内容。');
      if(!['GET','HEAD'].includes(req.method))throw new HttpError(405,'此方法不受支持。');
      if(pathname==='/'){res.writeHead(302,{Location:options.entryPath||'/exhibition/index.html','Cache-Control':'no-store'});res.end();return;}
      if(pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
      const file=path.resolve(publicRoot,'.'+pathname);
      if(!file.startsWith(publicRoot+path.sep))throw new HttpError(403,'路径超出范围。');
      if(!fs.existsSync(file)||!fs.statSync(file).isFile())throw new HttpError(404,'文件不存在。');
      res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'});
      if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
    }catch(error){
      const status=error.status||500;
      if(!res.headersSent){res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});res.end(status===500?'服务暂时无法处理此请求。':error.message);}
      else res.end();
      if(!error.status)console.error('Graybox request failed:',error);
    }
  });
  return {server,port,close:()=>new Promise(resolve=>server.close(resolve))};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const app=createGrayboxServer();
  app.server.listen(app.port,'127.0.0.1',()=>console.log(`Graybox: http://127.0.0.1:${app.port}`));
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));
}
