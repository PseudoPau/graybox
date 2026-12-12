// Run the preserved D071 check against an isolated D082 preview, without
// changing its test assertions or the shared legacy test file.
const fs=require('node:fs'),Module=require('node:module'),path=require('node:path');
const filename=path.resolve(__dirname,'run-world-review-v2-p0.cjs');
const m=new Module(filename);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));
const base=process.env.D082_BASE_URL||'http://127.0.0.1:4363';
m._compile(fs.readFileSync(filename,'utf8').replaceAll('http://127.0.0.1:4350',base),filename);
