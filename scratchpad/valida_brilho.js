// Valida todo bloco <script> dos mockups com new Function(), como o projeto exige.
const fs=require('fs'),path=require('path');
const alvos=process.argv.slice(2);
let erros=0;
for(const f of alvos){
  const s=fs.readFileSync(f,'utf8');
  const blocos=[...s.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)];
  if(!blocos.length){console.log('  (sem <script>) '+path.basename(f));continue}
  blocos.forEach((b,k)=>{
    try{new Function(b[1]);console.log('OK   '+path.basename(f)+' bloco '+(k+1)+' ('+b[1].length+' chars)')}
    catch(e){erros++;console.log('ERRO '+path.basename(f)+' bloco '+(k+1)+': '+e.message)}
  });
}
process.exit(erros?1:0);
