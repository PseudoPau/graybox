import {createGrayboxServer} from '../graybox-mvp/server.mjs';
const app=createGrayboxServer({port:process.env.GRAYBOX_FINAL_PORT||4350,entryPath:'/final/index.html'});
app.server.on('error',error=>{console.error(`Final Edition preview: ${error.message}`);process.exitCode=1;});
app.server.listen(app.port,'127.0.0.1',()=>console.log(`Graybox Final Edition · Vertical Slice\nhttp://127.0.0.1:${app.port}/\nW / ↑ inward · S / ↓ outward · wheel / trackpad · subtle mouse observation`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));
