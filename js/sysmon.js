import {S,cfg,toast} from './store.js';

let timer=null,prayTimer=null,lastNet='',lastIp='',lastBatt=100,geoWatch=null,battObj=null,battCheck=null,netObj=null,netCheck=null;

async function notify(t,b){
  if(Notification.permission!=='granted')return;
  try{new Notification(t,{body:b,icon:'samsu.png',tag:'dk-mon'})}catch{}
}
const say=async t=>{try{(await import('./agent.js')).speak(t)}catch{}};

async function ip(){try{return (await (await fetch('https://api.ipify.org')).text()).trim()}catch{return ''}}

async function battWatch(){
  if(!navigator.getBattery)return;
  const b=await navigator.getBattery();
  const check=()=>{
    const p=Math.round(b.level*100);
    if(p<=15&&lastBatt>15&&!b.charging){notify('Baterai lemah','Sisa '+p+'%. Colok sekarang, Bos.');say('Bos, baterai tinggal '+p+' persen.')}
    if(b.charging&&!b._was){notify('Charging','Baterai '+p+'% — ngecas.')}
    b._was=b.charging;lastBatt=p;
    const el=document.getElementById('monBatt');if(el)el.textContent=p+'%'+(b.charging?' ⚡':'');
  };
  if(battObj&&battCheck){battObj.removeEventListener('levelchange',battCheck);battObj.removeEventListener('chargingchange',battCheck)}
  battObj=b;battCheck=check;
  b.addEventListener('levelchange',check);b.addEventListener('chargingchange',check);check();
}

function netWatch(){
  const c=navigator.connection||{};
  const check=async()=>{
    const t=(c.type||'')+'/'+(c.effectiveType||'');
    const el=document.getElementById('monNet');if(el)el.textContent=t;
    if(lastNet&&t!==lastNet)notify('Jaringan berubah',lastNet+' → '+t);
    lastNet=t;
    const now=await ip();
    if(now&&lastIp&&now!==lastIp){notify('IP berubah',lastIp+' → '+now);say('Bos, alamat IP berubah.')}
    if(now)lastIp=now;
    const ipEl=document.getElementById('monIp');if(ipEl)ipEl.textContent=now||'—';
  };
  if(netObj&&netCheck)netObj.removeEventListener?.('change',netCheck);
  netObj=c;netCheck=check;
  check();c.addEventListener?.('change',check);
}

export async function prayerSchedule(){
  try{
    const p=await new Promise((r,j)=>navigator.geolocation.getCurrentPosition(r,j,{timeout:12000}));
    const d=new Date(),ds=`${d.getDate()}-${d.getMonth()+1}-${d.getFullYear()}`;
    const j2=await (await fetch(`https://api.aladhan.com/v1/timings/${ds}?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&method=20`)).json();
    S.set('prayer',{date:ds,t:j2.data.timings});
    return j2.data.timings;
  }catch(e){toast('jadwal sholat gagal: '+e.message);return null}
}

function prayerWatch(){
  clearInterval(prayTimer);
  prayTimer=setInterval(async()=>{
    let p=S.get('prayer',null);
    const today=`${new Date().getDate()}-${new Date().getMonth()+1}-${new Date().getFullYear()}`;
    if(!p||p.date!==today)p=await prayerSchedule().then(t=>t?{date:today,t}:null);
    if(!p)return;
    const hhmm=new Date().toTimeString().slice(0,5);
    for(const [k,v] of Object.entries(p.t)){
      if(!['Fajr','Dhuhr','Asr','Maghrib','Isha'].includes(k))continue;
      if(v.slice(0,5)===hhmm&&S.get('pray:'+today+k)!==1){
        S.set('pray:'+today+k,1);
        const nm={Fajr:'Subuh',Dhuhr:'Dzuhur',Asr:'Ashar',Maghrib:'Maghrib',Isha:'Isya'}[k];
        notify('Waktu '+nm,`Sudah masuk ${nm} (${v}).`);
        say('Bos, sudah masuk waktu '+nm+'.');
      }
    }
  },60000);
}

export async function start(){
  stop();
  if(cfg().batteryAlerts!==false)battWatch().catch(()=>{});
  netWatch();
  prayerWatch();
  if(navigator.geolocation){
    geoWatch=navigator.geolocation.watchPosition(p=>{
      S.set('geo',{lat:p.coords.latitude,lon:p.coords.longitude,ts:Date.now()});
    },()=>{},{enableHighAccuracy:false,maximumAge:60000});
  }
  timer=setInterval(()=>{if(document.visibilityState==='visible')netWatch()},120000);
  toast('monitor latar aktif');
}

export function stop(){
  clearInterval(timer);clearInterval(prayTimer);
  if(geoWatch!=null)navigator.geolocation.clearWatch(geoWatch);
  geoWatch=null;
  if(battObj&&battCheck){battObj.removeEventListener('levelchange',battCheck);battObj.removeEventListener('chargingchange',battCheck)}
  if(netObj&&netCheck)netObj.removeEventListener?.('change',netCheck);
  battObj=null;battCheck=null;netObj=null;netCheck=null;
  toast('monitor mati');
}

export const running=()=>!!timer;