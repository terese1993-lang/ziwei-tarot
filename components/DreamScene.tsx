import type {CSSProperties} from 'react';
type SceneKind='tarot'|'coins'|'ziwei'|'cyber';
export function sceneStyle(kind:SceneKind,toy:boolean):CSSProperties{
  const print=kind==='ziwei'?'sphere':kind==='cyber'?'receiver':'garden';
  if(!toy) return {'--scene-image':'url('+process.env.NEXT_PUBLIC_BASE_PATH+'/night/sky.png)'} as CSSProperties;
  return {'--scene-image':`url("${toy?'./art/':'/toy-full-clean/art/'}print-${print}.webp")`} as CSSProperties;
}
export function DreamScene({kind,toy=false,title,subtitle}:{kind:SceneKind;toy?:boolean;title:string;subtitle:string}){
  return <header className="dream-scene" style={sceneStyle(kind,toy)}>
    <div className="scene-atmosphere" aria-hidden="true"/><div className="scene-title"><h1>{title}</h1><p>{subtitle}</p></div>
  </header>;
}
