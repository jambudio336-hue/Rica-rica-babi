import {S,cfg,toast,vibrate} from './store.js';

const P=()=>window.Capacitor?.Plugins||{};
export const hasBridge=()=>!!(window.Capacitor?.isNativePlatform?.()||window.DarkDevice);

async function native(method,...a){
  const d=window.DarkDevice;
  if(d?.[method])return d[method](...a);
  throw new Error('bridge native tidak ada');
}

export async function info(){
  const nav=navigator;
  let ip='—',batt='—';
  try{ip=(await (await fetch('https://api.ipify.org')).text()).trim()}catch{}
  try{const b=await nav.getBattery();batt=(b.level*100).toFixed(0)+'%'+(b.charging?' ⚡':'')}catch{}
  const c=nav.connection||{};
  return {
    ua:nav.userAgent, brand:nav.userAgentData?.brands?.map(b=>b.brand+' '+b.version).join(', ')||'—',
    platform:nav.platform, cores:nav.hardwareConcurrency||0, ram:nav.deviceMemory||0,
    screen:screen.width+'x'+screen.height, dpr:devicePixelRatio,
    net:(c.type||'—')+'/'+(c.effectiveType||'—'), downlink:c.downlink||0, rtt:c.rtt||0,
    ip, batt, lang:nav.language, tz:Intl.DateTimeFormat().resolvedOptions().timeZone,
    bridge:hasBridge()
  };
}

let torchStream=null,torchTimer=null;
export async function torch(on){
  if(on===false){
    clearInterval(torchTimer);torchTimer=null;
    if(window.DarkDevice?.torch){await native('torch',false)}
    torchStream?.getTracks().forEach(t=>t.stop());torchStream=null;
    return 'flash mati';
  }
  if(torchStream)return 'flash nyala';
  if(window.DarkDevice?.torch){await native('torch',true);return 'flash nyala (native)'}
  let s=null;
  try{
    s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    const t=s.getVideoTracks()[0];
    if(!t?.getCapabilities?.().torch)throw new Error('torch tidak didukung');
    torchStream=s;let st=false;
    torchTimer=setInterval(()=>{st=!st;t.applyConstraints({advanced:[{torch:st}]}).catch(()=>{})},280);
    return 'flash nyala';
  }catch(e){s?.getTracks().forEach(t=>t.stop());torchStream=null;throw e}
}

export async function locate(){
  const p=await new Promise((r,j)=>navigator.geolocation.getCurrentPosition(r,j,{enableHighAccuracy:true,timeout:15000}));
  return {lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy,
    map:`https://www.google.com/maps?q=${p.coords.latitude},${p.coords.longitude}`};
}

export async function openApp(target){
  if(window.DarkDevice?.launch)return native('launch',target);
  const map={
    wa:'https://wa.me/',whatsapp:'https://wa.me/',ig:'https://instagram.com/',instagram:'https://instagram.com/',
    fb:'https://facebook.com/',telegram:'https://t.me/',yt:'https://youtube.com/',youtube:'https://youtube.com/',
    maps:'https://maps.google.com/',gmaps:'https://maps.google.com/',camera:'intent:#Intent;action=android.media.action.IMAGE_CAPTURE;end',
    galeri:'intent:#Intent;action=android.intent.action.VIEW;type=image/*;end',
    setelan:'intent:#Intent;action=android.settings.SETTINGS;end',settings:'intent:#Intent;action=android.settings.SETTINGS;end'
  };
  const k=String(target||'').toLowerCase().trim();
  const url=map[k]||(/^https?:|^intent:/.test(target)?target:'https://'+target);
  location.href=url;
  return 'buka '+target;
}

export async function share(data){
  if(navigator.share)return navigator.share(typeof data==='string'?{text:data}:data);
  await navigator.clipboard.writeText(typeof data==='string'?data:JSON.stringify(data));
  return 'disalin (share tidak didukung)';
}

export async function notify(title,body){
  if(!('Notification' in window))throw new Error('notifikasi tidak didukung');
  if(await Notification.requestPermission()!=='granted')throw new Error('izin notifikasi ditolak');
  new Notification(title,{body,icon:'samsu.png',tag:'dk-remote'});
  return 'notif terkirim';
}

let wakeLockSentinel=null;
export async function wakelock(on=true){
  if(!on){
    await wakeLockSentinel?.release?.();wakeLockSentinel=null;window.__wl=null;
    return 'wakelock lepas';
  }
  if(!('wakeLock' in navigator))throw new Error('wakelock tidak didukung');
  if(wakeLockSentinel&&!wakeLockSentinel.released)return 'layar ditahan nyala';
  wakeLockSentinel=await navigator.wakeLock.request('screen');
  window.__wl=wakeLockSentinel;
  wakeLockSentinel.addEventListener('release',()=>{wakeLockSentinel=null;window.__wl=null},{once:true});
  return 'layar ditahan nyala';
}

export async function tap(x,y){
  if(window.DarkDevice?.tap)return native('tap',x,y);
  const el=document.elementFromPoint(x,y);
  if(!el)throw new Error('tidak ada elemen di titik itu');
  el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:x,clientY:y}));
  el.click();
  return 'tap '+Math.round(x)+','+Math.round(y)+' → '+el.tagName;
}

export async function shell(cmd){
  if(window.DarkDevice?.exec)return native('exec',cmd);
  return null;
}

const MAP=[
  [/^(flash|senter|torch)\s*(on|nyala)?$/i,()=>torch(true)],
  [/^(flash|senter|torch)\s*(off|mati)$/i,()=>torch(false)],
  [/^getar|vibrat/i,()=>{vibrate([180,70,180]);return 'getar'}],
  [/^lokasi|location|whereami/i,async()=>{const l=await locate();return l.lat.toFixed(5)+', '+l.lon.toFixed(5)+'\n'+l.map}],
  [/^info|device/i,async()=>{const i=await info();return Object.entries(i).map(([k,v])=>k+': '+v).join('\n')}],
  [/^buka\s+(.+)/i,async m=>openApp(m[1])],
  [/^share\s+(.+)/i,async m=>share(m[1])],
  [/^notif\s+(.+)/i,async m=>notify('DarkK1pL4Y',m[1])],
  [/^tap\s+(\d+)[ ,]+(\d+)/i,async m=>tap(+m[1],+m[2])],
  [/^shell\s+(.+)/i,async m=>(await shell(m[1]))||'butuh bridge native']
];

export async function execute(line){
  const cmd=String(line||'').trim();
  for(const [re,fn] of MAP){
    const m=re.exec(cmd);
    if(m)return fn(m);
  }
  if(/^https?:/.test(cmd))return openApp(cmd);
  throw new Error('perintah tidak dikenal: '+cmd);
}

export async function requestAll(){
  const out=[];
  const step=async(l,fn)=>{try{await fn();out.push(l+' ✓')}catch{out.push(l+' ✕')}};
  await step('kamera',async()=>{const s=await navigator.mediaDevices.getUserMedia({video:true});s.getTracks().forEach(t=>t.stop())});
  await step('mic',async()=>{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(t=>t.stop())});
  await step('lokasi',()=>new Promise((r,j)=>navigator.geolocation.getCurrentPosition(r,j,{timeout:9000})));
  await step('notif',async()=>{if(await Notification.requestPermission()!=='granted')throw 0});
  out.push('clipboard '+(navigator.clipboard?'tersedia':'tidak didukung'));
  await step('wakelock',()=>wakelock(true));
  S.set('permsAt',Date.now());
  toast(out.join(' · '),7000);
  return out;
}