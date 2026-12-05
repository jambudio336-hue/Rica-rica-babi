import {S,cfg,toast} from './store.js';

const SEEN='news:seen';
let timer=null,running=false;

const TTS=async t=>{try{(await import('./agent.js')).speak(t)}catch{}};

async function notify(title,body){
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  try{new Notification(title,{body,icon:'samsu.png',badge:'samsu.png',tag:'dk-intel'})}catch{}
}

async function j(url,opt){const r=await fetch(url,opt);if(!r.ok)throw new Error('HTTP '+r.status);return r}

export async function crypto(){
  const g=await (await j('https://api.coingecko.com/api/v3/global')).json();
  const p=await (await j('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,pax-gold&vs_currencies=usd&include_24hr_change=true')).json();
  return {
    mcap:g.data.total_market_cap.usd,
    mcapChg:g.data.market_cap_change_percentage_24h_usd,
    btcDom:g.data.market_cap_percentage.btc,
    prices:Object.entries(p).map(([k,v])=>({sym:k==='pax-gold'?'XAU':k.toUpperCase(),usd:v.usd,chg:v.usd_24h_change||0}))
  };
}

export async function fear(){
  const d=await (await j('https://api.alternative.me/fng/?limit=1')).json();
  return {v:+d.data[0].value,label:d.data[0].value_classification};
}

export async function fees(){
  const d=await (await j('https://mempool.space/api/v1/fees/recommended')).json();
  return d;
}

export async function calendar(){
  const txt=await (await j('https://r.jina.ai/https://www.forexfactory.com/calendar')).text();
  const rows=[];
  const re=/^([A-Z][a-z]{2} \d{1,2})\s+(\d{1,2}:\d{2})\s+([A-Z]{3})\s+(.{0,110})$/gm;
  let m;
  while((m=re.exec(txt))&&rows.length<14){
    const hi=/high|tinggi/i.test(txt.slice(m.index,m.index+180))||/●/.test(txt.slice(m.index,m.index+60));
    rows.push({date:m[1],time:m[2],cur:m[3],title:m[4].trim(),hi});
  }
  return rows;
}

export async function scan(){
  const out={ts:Date.now(),err:[]};
  for(const [k,fn] of [['crypto',crypto],['fear',fear],['fees',fees],['cal',calendar]]){
    try{out[k]=await fn()}catch(e){out.err.push(k+': '+e.message)}
  }
  return out;
}

export async function brief(){
  const d=await scan();
  const L=[];
  L.push('INTEL PASAR — '+new Date(d.ts).toLocaleString('id-ID'));
  if(d.crypto){
    L.push(\`Market cap crypto global: $\${(d.crypto.mcap/1e9).toFixed(1)}B (\${d.crypto.mcapChg.toFixed(2)}% 24j) · dominasi BTC \${d.crypto.btcDom.toFixed(1)}%\`);
    d.crypto.prices.forEach(p=>L.push(\`\${p.sym}: $\${p.usd} (\${p.chg.toFixed(2)}%)\`));
  }
  if(d.fear)L.push(\`Fear & Greed: \${d.fear.v} — \${d.fear.label}\`);
  if(d.fees)L.push(\`Fee BTC: fast \${d.fees.fastestFee} · half \${d.fees.halfHourFee} sat/vB\`);
  if(d.cal&&d.cal.length){L.push('Kalender forex hari ini:');d.cal.forEach(c=>L.push(\`\${c.hi?'[HIGH] ':''}\${c.time} \${c.cur} — \${c.title}\`))}
  if(d.err.length)L.push('sumber gagal: '+d.err.join(', '));
  return L.join('\n');
}

export async function report(){
  const d=await scan();
  const seen=S.get(SEEN,{});
  const fresh=[];
  (d.cal||[]).forEach(c=>{
    const k=c.date+'|'+c.time+'|'+c.cur+'|'+c.title;
    if(!seen[k]){seen[k]=Date.now();if(c.hi)fresh.push(c)}
  });
  const keys=Object.keys(seen);
  if(keys.length>400)keys.slice(0,200).forEach(k=>delete seen[k]);
  S.set(SEEN,seen);

  if(fresh.length){
    const head=\`⚠ HIGH IMPACT \${fresh[0].time} \${fresh[0].cur}\`;
    const body=fresh.map(c=>\`\${c.time} \${c.cur} — \${c.title}\`).join('\n');
    await notify(head,body);
    toast(head+' — cek tab Intel',6000);
    TTS(\`Bos, ada agenda high impact jam \${fresh[0].time} mata uang \${fresh[0].cur}. Buka tab intel.\`);
  }
  if(d.fear&&d.fear.v<=20){await notify('Extreme Fear','Fear & Greed '+d.fear.v+' — pasar ketakutan.');TTS('Bos, sentimen pasar masuk extreme fear, nilai '+d.fear.v+'.')}
  return d;
}

export function start(ms=900000){
  stop();
  const tick=()=>{if(document.visibilityState==='visible'&&!running){running=true;report().catch(()=>{}).finally(()=>running=false)}};
  tick();
  timer=setInterval(tick,Math.max(300000,ms));
}
export function stop(){clearInterval(timer);timer=null}
export function init(){if(cfg().news)start()}