const http=require('http');
const fs=require('fs');
const path=require('path');
const root=process.argv[2]||'.';
const port=+(process.argv[3]||8843);
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.mp4':'video/mp4','.css':'text/css'};
http.createServer((req,res)=>{
  let p=decodeURIComponent(req.url.split('?')[0]);
  if(p==='/')p='/index.html';
  const fp=path.join(root,p);
  fs.readFile(fp,(err,data)=>{
    if(err){res.writeHead(404);res.end('not found');return}
    const ext=path.extname(fp);
    res.writeHead(200,{'Content-Type':types[ext]||'application/octet-stream'});
    res.end(data);
  });
}).listen(port,'127.0.0.1',()=>console.log('serving '+root+' on '+port));
