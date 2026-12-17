export function randomBelow(limit:number, source:(a:Uint32Array)=>Uint32Array = a=>crypto.getRandomValues(a)) {
  if(!Number.isSafeInteger(limit)||limit<1||limit>0x100000000)throw new Error('Invalid random range');
  const ceiling=Math.floor(0x100000000/limit)*limit;
  const buffer=new Uint32Array(1);
  do {source(buffer);} while(buffer[0]>=ceiling);
  return buffer[0]%limit;
}

export function saveText(name:string,text:string){
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
