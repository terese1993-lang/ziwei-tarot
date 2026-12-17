const path=require('node:path');
const assert=require('node:assert/strict');
const ci=require('miniprogram-ci');
const root=path.resolve('dist/personal-wechat');
// CI creates a scratch directory relative to cwd. Keep it beside build outputs.
process.chdir(root);
(async()=>{
  const project=new ci.Project({appid:'touristappid',privateKey:'LOCAL-COMPILE-ONLY',attr:async()=>({setting:{MaxSubPackageLimit:2}}),type:'miniProgram',projectPath:path.join(root,'wechat'),ignores:['node_modules/**/*']});
  const result=await ci.getCompiledResult({project,desc:'本地验证',setting:{useProjectConfig:true},onProgressUpdate:()=>{}},path.join(root,'compiled.zip'));
  const items=Object.keys(result);
  console.log('微信本地编译',items.length,items.filter(x=>!x.includes('/art/')));
  assert(items.some(x=>x.includes('chart/index.js')));
  assert.equal(items.filter(x=>/art\/\d{2}\.jpg/.test(x)).length,78);
  assert(!items.some(x=>/lots|coins|guide/.test(x)));
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
