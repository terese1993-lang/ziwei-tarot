// Every share destination is rebuilt from the validated deck record.
export function setShareVisibility(visible) {
  const api=MINI_XHS?xhs:wx;
  if(MINI_XHS) {
    if(api.hideShareMenu) api.hideShareMenu({shareTypes:visible?'wx_friends,wx_moments':'normal,wx_friends,wx_moments'});
    if(visible && api.showShareMenu) api.showShareMenu({shareTypes:'normal'});
  } else {
    if(api.hideShareMenu) api.hideShareMenu({menus:visible?['shareTimeline']:['shareAppMessage','shareTimeline']});
    if(visible && api.showShareMenu) api.showShareMenu({menus:['shareAppMessage']});
  }
}
export function shareResult(table,title,cover){
  const path='/tarot/index', query='card='+table;
  return MINI_XHS?{path,query,title}:{path:path+'?'+query,title,imageUrl:cover};
}
export function safeShare(){return {title:'原创塔罗手记',path:'/tarot/index',query:'',imageUrl:'/assets/share.jpg',externalImageUrl:'/assets/share.jpg'};}
export function privatePage(options){
  const ready=options.onReady;
  if(MINI_XHS) options.onCopyUrl=function(){return this.data.mode==='result'&&this.onShareAppMessage?{...this.onShareAppMessage(),externalImageUrl:'/assets/share.jpg'}:safeShare();};
  options.onReady=function(){setShareVisibility(this.data.mode==='result');if(ready) ready.call(this);};
  Page(options);
}
