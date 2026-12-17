import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
export const outputs=path.resolve(process.argv[2]||'dist/personal-wechat');
const wxbin=process.env.WX_COMPILERS||path.resolve('node_modules/miniprogram-compiler/bin/windows');
export const idPath=id=>id==='home'?'pages/home/index':id+'/index';
export const ids=['home','tarot','chart'];
const rendered=vm.createContext({window:{__webview_engine_version__:1},console});
export const wechat=path.join(outputs,'wechat/miniprogram');
for(const [name,suffix] of [['wcc','wxml'],['wcsc','wxss']]){
  const files=ids.map(id=>'./'+idPath(id)+'.'+suffix);
  if(suffix==='wxss') files.unshift('./app.wxss');
  const output=execFileSync(path.join(wxbin,name+'.exe'),files,{cwd:wechat,encoding:'utf8'});
  if(name==='wcc') vm.runInContext(output,rendered);
  assert(output.length>500);
}
export function load(dir,id,red){
  let page,queue=[],hostCalls=[];
  const hideShareMenu=(o)=>hostCalls.push(['hide',o]), showShareMenu=(o)=>hostCalls.push(['show',o]);
  vm.runInNewContext(fs.readFileSync(path.join(dir,idPath(id)+'.js'),'utf8'),{
    Page:o=>{page=o;}, [red?'xhs':'wx']:{hideShareMenu,showShareMenu},
    setTimeout:fn=>{queue.push(fn);return queue.length;},clearTimeout:()=>{queue=[];},console,
  });
  page.setData=function(delta){Object.assign(this.data,delta);};
  page.flush=()=>{while(queue.length)queue.shift()();};
  page.onLoad?.({});page.onShow?.();page.onReady?.();
  page.hostCalls=hostCalls;
  if(!red){
    const render=rendered.$gwx('./'+idPath(id)+'.wxml');
    assert.equal(typeof render,'function');
    page.tree=()=>render(page.data,{},{});assert(page.tree().children.length>0);
  }
  return page;
}

