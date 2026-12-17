// Bundle everything into one self-contained HTML file: dist/index.html
import * as esbuild from 'esbuild'; import fs from 'fs';
const r = await esbuild.build({ entryPoints: ['src/app/main.js'], bundle: true, minify: true, format: 'iife', target: ['chrome100'], write: false, legalComments: 'none' });
let js = r.outputFiles[0].text;
const F = n => 'data:font/woff2;base64,' + fs.readFileSync('node_modules/@fontsource/' + n).toString('base64');
let css = fs.readFileSync('src/app/style.css', 'utf8')
  .replace('__F_mtn700__', F('mountains-of-christmas/files/mountains-of-christmas-latin-700-normal.woff2'))
  .replace('__F_lora400__', F('lora/files/lora-latin-400-normal.woff2'))
  .replace('__F_lora700__', F('lora/files/lora-latin-700-normal.woff2'))
  .replace('__F_lora400i__', F('lora/files/lora-latin-400-italic.woff2'))
  .replace('__F_fell400__', F('im-fell-english/files/im-fell-english-latin-400-normal.woff2'))
  .replace('__F_fell400i__', F('im-fell-english/files/im-fell-english-latin-400-italic.woff2'));
js = js.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('src/app/shell.html', 'utf8').split('/*__CSS__*/').join(css).split('/*__JS__*/').join(js);
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/index.html', html);
console.log('dist/index.html', (html.length / 1e6).toFixed(2), 'MB');
