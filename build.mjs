import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const name of ['index.html','style.css','reading.jpg'])await copyFile('src/'+name,'dist/'+name);
await build({entryPoints:['src/app.js'],bundle:true,minify:true,outfile:'dist/app.js',target:'es2020'});
if(process.argv.includes('--preview')){
  const read=file=>readFile('src/'+file,'utf8');
  const code=(await read('app.js')).replace('./cloud.js','./preview.js');
  const result=await build({stdin:{contents:code,resolveDir:process.cwd()+'/src'},bundle:true,write:false});
  const jpg=(await readFile('src/reading.jpg')).toString('base64');
  const css=(await read('style.css')).replaceAll('reading.jpg','data:image/jpeg;base64,'+jpg);
  const html=(await read('index.html')).replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
    .replace('<script defer src="app.js"></script>','').replace('</body>',()=>'<script>'+result.outputFiles[0].text+'</script></body>');
  await writeFile('../Leaf-Preview.html',html);
}
