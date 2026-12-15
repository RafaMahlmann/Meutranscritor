const fs=require('fs'), path=require('path');
const {montar}=require('./motor.js');
const p=require('./p3b.js');
const html=montar(p);
const m=html.match(/<script>([\s\S]*?)<\/script>/);
try{ new Function(m[1]); console.log('sintaxe: ok'); }catch(e){ console.log('!! SINTAXE: '+e.message); process.exit(1) }
fs.writeFileSync(path.join(__dirname,'..',p.arquivo),html,'utf8');
console.log('ok '+p.arquivo+'  ('+Math.round(html.length/1024)+' KB)');
