import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const {require:loadTs}=require('tsx/cjs/api');
const esbuild=require(require.resolve('esbuild',{paths:[require.resolve('tsx')]})), sharp=require('sharp');
const root=path.resolve('dist/personal-wechat'), src=path.resolve('platform-mini/src');
const names={home:'赛博星盘测试',tarot:'原创塔罗',chart:'我的命盘与专属黄历'};
const entry=id=>id==='home'?'pages/home/index':id+'/index';
const plugins=[{name:'local-data',setup(b){
  b.onLoad({filter:/[\\/](minor-arcana|cyber-prompts|spirit-copy)\.ts$/},({path:file})=>{
    const source=loadTs(file,import.meta.url);
    let data;
    if(source.minorArcana) data={minorArcana:source.minorArcana.map(({name,upright,reversed,upAction,revAction})=>({name,upright,reversed,upAction,revAction}))};
    else if(source.cyberPrompts) data={cyberPrompts:source.cyberPrompts.map(({up,rev})=>({up:{challenge:up.challenge},rev:{challenge:rev.challenge}}))};
    else data={spiritDimensionCopy:source.spiritDimensionCopy,spiritCards:source.spiritCards.map(({name,tryIt,profile})=>({name,tryIt,profile}))};
    return {contents:Object.entries(data).map(([key,value])=>'export const '+key+'='+JSON.stringify(value)).join(';')};
  });
}}];
const imageDir='public/toy-full-clean/art';
const jpeg=(source,width,quality)=>sharp(source).resize({width,withoutEnlargement:true}).jpeg({quality,mozjpeg:true}).toBuffer();
const art=await Promise.all(Array.from({length:78},(_,i)=>jpeg(path.join(imageDir,String(i).padStart(2,'0')+'.webp'),204,68)));
const assets={};
assets.hero=await jpeg('public/night/sky.png',1120,90);
assets.share=await jpeg('public/night/back.png',250,88);
await fs.mkdir(root,{recursive:true});
async function put(dir,file,content){
  const dest=path.join(dir,file);await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,content);
}
const json=o=>JSON.stringify(o,null,2)+'\n';
for(const platform of ['wechat']){
  const project=path.join(root,platform), dir=path.join(project,'miniprogram'), red=platform==='xiaohongshu';
  const xml=red?'xhsml':'wxml',css=red?'css':'wxss';
  const config={projectname:'cyber-star-chart',description:'赛博星盘测试',compileType:'miniprogram',appid:red?'':'touristappid',miniprogramRoot:'miniprogram/',setting:{es6:true,minified:true}};
  await put(project,'project.config.json',json(config));
  const packages=['tarot','chart'];
  await put(dir,'app.json',json({pages:['home'].map(entry),subPackages:packages.map(root=>({root,pages:['index']})),window:{navigationBarTitleText:names.home,navigationBarBackgroundColor:'#0e1023',navigationBarTextStyle:'white',backgroundColor:'#0e1023'}}));
  await put(dir,'app.js','App({});\n');
  await put(dir,'app.'+css,await fs.readFile(path.join(src,'style.css')));
  for(const [key,value] of Object.entries(assets)) await put(dir,'assets/'+key+'.jpg',value);
  for(let i=0;i<3;i++) await put(dir,'assets/'+i+'.png',await fs.readFile('public/night/'+i+'.png'));
  for(const [i,value] of art.entries()) await put(dir,'tarot/art/'+String(i).padStart(2,'0')+'.jpg',value);
  for(const [id,title] of Object.entries(names)){
    const base=entry(id);
    const tpl=await fs.readFile(path.join(src,id+'.xml'),'utf8');
    await put(dir,base+'.'+xml,red?tpl.replaceAll('wx:','xhs:'):tpl);
    await put(dir,base+'.json',json({navigationBarTitleText:title}));
    await put(dir,base+'.'+css,'/* Common styles in app.'+css+' */\n');
    await esbuild.build({entryPoints:[path.join(src,id+'.js')],outfile:path.join(dir,base+'.js'),bundle:true,minify:true,target:'es2017',charset:'utf8',format:'iife',legalComments:'none',plugins,define:{MINI_XHS:String(red),'process.env.NODE_ENV':'"production"'}});
  }
  for(const file of ['licenses.md','credits.md']) await put(project,file,await fs.readFile('public/toy-full-clean/'+file));
  await put(project,'bazi-pro.LICENSE.txt',await fs.readFile('third_party/bazi-pro.LICENSE.txt'));
  const size=async folder=>(await fs.readdir(folder,{withFileTypes:true})).reduce(async(sum,f)=>(await sum)+(f.isDirectory()?await size(path.join(folder,f.name)):(await fs.stat(path.join(folder,f.name))).size),Promise.resolve(0));
  const total=await size(dir),sub=Object.fromEntries(await Promise.all(packages.map(async k=>[k,await size(path.join(dir,k))]))), main=total-Object.values(sub).reduce((s,n)=>s+n,0);
  if(Math.max(main,...Object.values(sub))>=2*1024*1024 ||total>=20*1024*1024) throw Error('Package exceeds limit '+JSON.stringify({main,sub,total}));
  console.log(platform,{main,sub,total});
  execFileSync('tar',['-a','-cf',path.join(root,platform+'.zip'),'-C',project,'.']);
}
