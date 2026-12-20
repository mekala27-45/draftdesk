import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const source=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
const escaped=source.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
function exercise() {
  const doc=document.querySelector('iframe').contentDocument;
  const get=id=>doc.getElementById(id);
  const check=(ok,reason)=>{ if(!ok) throw Error(reason); };
  const fits=()=>doc.documentElement.scrollWidth<=doc.documentElement.clientWidth+1;
  const edit=(id,v)=>{get(id).value=v;get(id).dispatchEvent(new doc.defaultView.Event('input'));};
  check(fits() && !get('queue').disabled,'sample fits and can queue');
  get('prepare').click();
  check(get('notice').textContent.includes('Blocked') && get('payload').hidden,'held');
  get('citations').firstChild.click();
  check(get('source').firstChild.classList.contains('marked'),'source citation');
  edit('draft',' ');
  check(get('queue').disabled,'empty');
  edit('draft','Use $4,80 and check.');
  check(get('queue').disabled,'partial amount');
  get('restore').click();
  get('inject').click();
  check(get('queue').disabled,'unsupported claim');
  get('restore').click();
  get('private').click();
  check(get('queue').disabled,'cross-thread control');
  get('restore').click();
  get('queue').click();
  edit('name','Sam');
  get('approve').click();
  get('prepare').click();
  check(get('prepare').disabled && JSON.parse(get('payload').textContent).approvedBy==='Sam','one preview');
  get('restore').click();
  get('prepare').click();
  check(get('payload').hidden && !get('payload').textContent && get('approve').disabled,'revoke on reset');
  edit('draft','Revised reply');
  doc.querySelector('[data-preset="complaint"]').click();
  check(get('sender').textContent.includes('Priya') && get('intent').textContent==='complaint','thread change');
  doc.querySelector('[data-preset="vendor"]').click();
  check(get('draft').value==='Revised reply' && !get('queue').disabled,'thread isolation');
  check(fits(),'horizontal overflow');
}
for(const width of [360,1360]) {
  test('standalone browser at '+width+'px',{skip:process.env.GITHUB_ACTIONS!=='true'},()=>{
    const dir=mkdtempSync(join(tmpdir(),'mail-preview-'));
    try {
      const page=join(dir,'exercise.html');
      writeFileSync(page,'<!doctype html><meta charset="utf-8"><output id="result">waiting</output>'+
        '<iframe height="920" width="'+width+'" srcdoc="'+escaped+'"></iframe><script>'+
        exercise.toString()+';window.onload=()=>{try{exercise();document.querySelector("output").textContent="passed"}'+
        'catch(e){document.querySelector("output").textContent=e.message}}</script>');
      const dom=execFileSync('google-chrome',['--headless','--disable-background-networking',
        '--user-data-dir='+join(dir,'profile'),'--dump-dom',pathToFileURL(page).href],
        {encoding:'utf8',timeout:45000,maxBuffer:4_000_000});
      assert.equal(dom.match(/<output id="result">([^<]*)<\/output>/)?.[1],'passed',dom.slice(0,250));
    } finally {rmSync(dir,{recursive:true,force:true});}
  });
}
