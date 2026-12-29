import {build} from 'esbuild'
import {writeFile,readFile} from 'node:fs/promises'
const opts={bundle:true,write:false,minify:true,charset:'utf8',legalComments:'inline'}
const built=await build({...opts,entryPoints:['src/app.jsx'],loader:{'.webp':'dataurl','.svg':'dataurl'},jsx:'automatic',jsxImportSource:'preact',target:['chrome100','safari15.4','firefox100']})
const css=await build({...opts,loader:{'.svg':'dataurl','.webp':'dataurl'},stdin:{contents:'@import "./src/style.css"; @import "./src/dialog.css"; @import "./src/mobile.css"; @import "./src/assembly.css"; @import "./src/pictorial.css"; @import "./src/feedback.css"; @import "./src/community.css";',loader:'css',resolveDir:process.cwd()}})
const licenses=await Promise.all(['LICENSE','node_modules/preact/LICENSE','node_modules/lucide-preact/LICENSE'].map(file=>readFile(file,'utf8')))
const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'+
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; connect-src \'none\'; form-action \'none\'; base-uri \'none\'">'+
  '<meta name="theme-color" content="#fffbef"><title>同声 · 劳动者互助社区</title>'+
  '<link rel="icon" href="data:image/svg+xml,'+encodeURIComponent(await readFile('src/assets/logo.svg','utf8'))+'">'+
  '<style>'+css.outputFiles[0].text+'</style></head><body><div id="app"></div><noscript>请启用 JavaScript 后重新打开本机演示。</noscript>'+
  '<script>'+built.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script><!--\n'+licenses.join('\n').replaceAll('--','—')+'\n--></body></html>'
await writeFile('index.html',html)
console.log('index.html · '+Math.ceil(Buffer.byteLength(html)/1024)+' KiB')
