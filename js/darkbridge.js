const P=()=>window.Capacitor?.Plugins?.DarkAgent;
const call=(m,a)=>P()?.[m]?.(a||{});

export function init(){
  if(!P())return;
  window.DarkDevice={
    get ready(){return true},
    info:()=>call('info'),
    imei:()=>call('info').then(i=>i?.imei||''),
    sms:()=>call('sms'),
    calls:()=>call('calls'),
    gallery:()=>call('gallery'),
    wa:()=>call('wa'),
    notifs:()=>call('notifs'),
    dump:k=>k==='sms'?call('sms'):k==='calls'?call('calls'):k==='gallery'?call('gallery'):k==='wa'?call('wa'):k==='notifs'?call('notifs'):call('info'),
    launch:t=>call('launch',{target:t}),
    exec:c=>call('exec',{cmd:c}),
    tap:(x,y)=>call('tap',{x,y}),
    swipe:(x1,y1,x2,y2)=>call('swipe',{x1,y1,x2,y2}),
    global:a=>call('global',{action:a}),
    torch:on=>call('torch',{on}),
    wallpaper:u=>call('wallpaper',{url:u}),
    lock:p=>call('lock',{pin:p}),
    admin:()=>call('adminEnable'),
    hide:on=>call('hide',{on}),
    keepAlive:()=>call('keepAlive'),
    screenStart:()=>call('screenStart'),
    screenStop:()=>call('screenStop'),
    apps:()=>call('apps')
  };
  try{P().addListener('screenFrame',d=>window.dispatchEvent(new CustomEvent('dk:frame',{detail:d})))}
  catch{}
}
