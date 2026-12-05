import {S,toast,sheet,closeSheet,$,esc} from './store.js';
import {stream} from './ai.js';

let timer=null,last=null;

const ema=(a,p)=>{const k=2/(p+1);let e=a[0];return a.map((v,i)=>i?e=v*k+e*(1-k):e)};
const rsi=(a,p=14)=>{
  let g=0,l=0;
  for(let i=1;i<=p;i++){const d=a[i]-a[i-1];d>0?g+=d:l-=d}
  g/=p;l/=p;
  for(let i=p+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(p-1)+(d>0?d:0))/p;l=(l*(p-1)+(d<0?-d:0))/p}
  return l===0?100:100-100/(1+g/l);
};
const atr=(h,l,c,p=14)=>{
  const tr=[];
  for(let i=1;i<h.length;i++)tr.push(Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1])));
  return tr.slice(-p).reduce((a,b)=>a+b,0)/p;
};

async function candles(sym,tf='15m'){
  if(/^(BTC|ETH|SOL|BNB|XRP)/i.test(sym)){
    const s=sym.toUpperCase().replace('USDT','')+'USDT';
    const r=await fetch('https://api.binance.com/api/v3/klines?symbol='+s+'&interval='+tf+'&limit=180');
    if(!r.ok)throw new Error('binance HTTP '+r.status);
    return (await r.json()).map(k=>({t:k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5]}));
  }
  const r=await fetch('https://api.gold-api.com/price/'+sym.toUpperCase());
  if(!r.ok)throw new Error('sumber harga HTTP '+r.status);
  const j=await r.json();
  return [{t:Date.now(),o:j.price,h:j.price,l:j.price,c:j.price,v:0}];
}

export function analyze(c){
  const cl=c.map(x=>x.c),hi=c.map(x=>x.h),lo=c.map(x=>x.l);
  const e20=ema(cl,20),e50=ema(cl,50),price=cl[cl.length-1];
  const a=atr(hi,lo,cl)||price*.004;
  const swings=[];
  for(let i=3;i<cl.length-3;i++){
    if(hi[i]>hi[i-1]&&hi[i]>hi[i+1]&&hi[i]>hi[i-2]&&hi[i]>hi[i+2])swings.push({t:'H',p:hi[i]});
    if(lo[i]<lo[i-1]&&lo[i]<lo[i+1]&&lo[i]<lo[i-2]&&lo[i]<lo[i+2])swings.push({t:'L',p:lo[i]});
  }
  const res=swings.filter(s=>s.t==='H').slice(-3).map(s=>s.p);
  const sup=swings.filter(s=>s.t==='L').slice(-3).map(s=>s.p);
  const trend=price>e50[e50.length-1]?'bullish':price<e50[e50.length-1]?'bearish':'sideway';
  const r=rsi(cl);
  return {price,trend,rsi:r,atr:a,e20:e20[e20.length-1],e50:e50[e50.length-1],res,sup,
    vol:c[c.length-1].v,volAvg:c.slice(-20).reduce((x,y)=>x+y.v,0)/20};
}

function rules(s,mm){
  const dir=s.trend==='bearish'?'SHORT':'LONG';
  const entry=s.price;
  const sl=dir==='LONG'?entry-s.atr*1.5:entry+s.atr*1.5;
  const tp=[1,2,3].map(m=>dir==='LONG'?entry+s.atr*m:entry-s.atr*m);
  const risk=Math.abs(entry-sl);
  const safe=risk>0?risk:entry*0.001;
  const lot=((mm.balance*mm.riskPct/100)/safe).toFixed(3);
  const rr=tp.map(p=>(Math.abs(p-entry)/safe).toFixed(2));
  const alasan=[
    'Trend: '+s.trend,
    'RSI(14): '+s.rsi.toFixed(1),
    'EMA20 / EMA50: '+s.e20.toFixed(3)+' / '+s.e50.toFixed(3),
    'ATR(14): '+s.atr.toFixed(3),
    'Risk: '+mm.riskPct+'% dari balance'
  ];
  return {dir,entry,sl,tp,lot,rr:rr[1]||rr[0]||'0.00',alasan};
}

export async function signal(sym,tf){
  const c=await candles(sym,tf);
  if(c.length<20)throw new Error('data kurang');
  const s=analyze(c);
  const mm=S.get('mm',{balance:1000,riskPct:1});
  const base=rules(s,mm);
  let ai='';
  try{
    ai=await stream({messages:[{role:'user',content:
      'Data '+sym+' '+tf+': price '+s.price+', trend '+s.trend+', rsi '+s.rsi.toFixed(1)+', atr '+s.atr.toFixed(3)+
      ', res '+s.res.join('/')+', sup '+s.sup.join('/')+'. Balance '+mm.balance+', risk '+mm.riskPct+'%.\n'+
      'Kasih: bias, zona entry, SL, TP1-3, lot, R:R, money management, dan alasan teknikal. Maks 12 baris, tanpa basa-basi.'}],
      persona:'core'});
  }
  catch(e){ai='(AI offline: '+e.message+')'}
  const out={sym,tf,ts:Date.now(),s,base,ai};
  last=out;S.set('lastSignal',out);
  return out;
}

function render(o){
  const b=o.base;
  $('#trOut').innerHTML=
    '<div class="row"><span class="n">'+esc(o.sym)+' '+esc(o.tf)+'</span><b>'+b.dir+'</b></div>'+
    '<div class="row"><span class="n">Entry</span><b>'+b.entry.toFixed(3)+'</b></div>'+
    '<div class="row"><span class="n">SL</span><b>'+b.sl.toFixed(3)+'</b></div>'+
    '<div class="row"><span class="n">TP1 / TP2 / TP3</span><b>'+b.tp.map(x=>x.toFixed(3)).join(' / ')+'</b></div>'+
    '<div class="row"><span class="n">Lot / R:R</span><b>'+b.lot+' / '+b.rr+'</b></div>'+
    '<pre class="mono">'+esc(b.alasan.join('\n')+'\n\n'+o.ai)+'</pre>';
}

export function panel(){
  const mm=S.get('mm',{balance:1000,riskPct:1});
  sheet('SINYAL TRADING',
    '<div class="btnrow"><input id="trSym" value="BTCUSDT" placeholder="BTCUSDT / XAU"><select id="trTf"><option>5m</option><option selected>15m</option><option>1h</option><option>4h</option></select><button class="btn" id="trGo" style="width:auto;padding:9px 14px">ANALISA</button></div>'+
    '<div class="btnrow"><input id="trBal" type="number" value="'+mm.balance+'"><input id="trRisk" type="number" value="'+mm.riskPct+'"><button class="btn ghost" id="trSave">SIMPAN MM</button></div>'+
    '<div id="trOut"><div class="hint">tekan ANALISA</div></div>'+
    '<div class="btnrow"><button class="btn ghost" id="trAuto">AUTO 5 MENIT</button></div>',
    ()=>{
      $('#trSave').onclick=()=>{S.set('mm',{balance:+$('#trBal').value||1000,riskPct:+$('#trRisk').value||1});toast('MM disimpan')};
      $('#trGo').onclick=async()=>{
        $('#trOut').innerHTML='<div class="hint">menganalisa…</div>';
        try{render(await signal($('#trSym').value.trim()||'BTCUSDT',$('#trTf').value))}
        catch(e){$('#trOut').innerHTML='<div class="hint">gagal: '+esc(e.message)+'</div>'}
      };
      $('#trAuto').onclick=()=>{
        clearInterval(timer);
        timer=setInterval(async()=>{
          try{const o=await signal($('#trSym').value.trim()||'BTCUSDT',$('#trTf').value);render(o);toast('sinyal baru '+o.sym)}
          catch{}
        },300000);
        toast('auto analisa tiap 5 menit');
      };
    });
}
