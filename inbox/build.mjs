import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {Script} from 'node:vm';

const path = file => new URL(file, import.meta.url);
const read = file => readFileSync(path(file),'utf8').replace(/\r\n?/g,'\n');
const ready = new Set();

// Wrap only the local, dependency-free modules the inbox uses.
function wrap(name,source) {
  const exports = [];
  const js = source.replace(/^import \{([^}]+)\} from "(?:\.\/|\.\.\/src\/)(\w+)\.ts";/gm,
    (_,names,dep)=>{
      if (!ready.has(dep)) throw Error('Unknown dependency '+dep);
      return 'const {'+names+'} = modules.'+dep+';';
    }).replace(/^export (class|function|const) (\w+)/gm,(_,kind,key)=>{
      exports.push(key);
      return kind+' '+key;
    }).split('\n').map(x=>x.trimEnd()).join('\n');
  ready.add(name);
  return 'modules.'+name+'=(()=>{\n'+js+'\nreturn {'+exports.join(',')+'};\n})();\n';
}
const modules = ['redact','parse','summary','intent','draft','facts','queue','adapter','desk'];
const core = modules.map(n=>wrap(n,stripTypeScriptTypes(read('../src/'+n+'.ts')))).join('');
const script = "(()=>{ 'use strict';\nconst modules = Object.create(null);\n"+core+
  wrap('review',read('review.mjs'))+read('ui.js')+'\n})();';
new Script(script);
if (/<\/script/i.test(script)) throw Error('Invalid script boundary');
const html = read('page.html').replace('/* APP */',()=>script).replace('/* STYLE */',()=>read('style.css'));
if (process.argv.includes('--check')) {
  if (html !== read('../docs/index.html')) throw Error('Run node inbox/build.mjs');
} else {
  mkdirSync(path('../docs'),{recursive:true});
  writeFileSync(path('../docs/index.html'),html);
}
