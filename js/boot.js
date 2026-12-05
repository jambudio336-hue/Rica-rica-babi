import {$,S,cfg,toast,esc} from './store.js';
import {DISCLAIMERS,BOOT_LINES,APP} from './config.js';
import * as news from './news.js';
import * as remote from './remote.js';
import * as sysmon from './sysmon.js';
import * as commands from './commands.js';
import * as spy from './spy.js';

let ai={},chat={},canvas={},agent={},tools={},dracin={},off={};

/* ---------- splash ---------- */
function splash(){
  const s=$('#splash');
  const box=$('#bootLog');
  if(box)BOOT_LINES.forEach((l,i)=>setTimeout(()=>{box.innerHTML+=`<div>${l}</div>`},i*90));
  setTimeout(()=>{
    s.style.opacity='0';
    setTimeout(()=>{s.remove();disc()},420);
  },1400);
}

/* ---------- disclaimer ---------- */
let ac=null,rainRaf=0,timer=null,track=null,stream=null,flashTimer=null,entered=false;

function rain(){
  const cv=$('#rain');if(!cv)return;
  const c=cv.getContext('2d');
  const fit=()=>{cv.width=innerWidth*devicePixelRatio;cv.height=innerHeight*devicePixelRatio};
  fit();addEventListener('resize',fit);
  const CH='アカサタナハマヤラワ0123456789ABCDEF<>{}/\\$#@%&*';
  const fs=14*devicePixelRatio;
  const cols=Math.floor(cv.width/fs);
  const drops=Array.from({length:cols},()=>Math.random()*cv.height/fs);
  const loop=()=>{
    c.fillStyle='rgba(6,2,3,.09)';c.fillRect(0,0,cv.width,cv.height);
    c.font=fs+'px monospace';
    for(let i=0;i<cols;i++){
      const ch=CH[Math.random()*CH.length|0];
      c.fillStyle=Math.random()>.985?'#ff5566':'rgba(255,60,70,.55)';
      c.fillText(ch,i*fs,drops[i]*fs);
      if(drops[i]*fs>cv.height&&Math.random()>.975)drops[i]=0;
      drops[i]+=.55;
    }
    rainRaf=requestAnimationFrame(loop);
  };
  loop();
}

function horror(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    ac=new AC();
    const m=ac.createGain();m.gain.value=.17;m.connect(ac.destination);

    const drone=ac.createOscillator();drone.type='sawtooth';drone.frequency.value=41;
    const d2=ac.createOscillator();d2.type='sawtooth';d2.frequency.value=41.7;
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;
    drone.connect(lp);d2.connect(lp);lp.connect(m);drone.start();d2.start();

    const sir=ac.createOscillator();sir.type='triangle';sir.frequency.value=480;
    const sg=ac.createGain();sg.gain.value=.06;sir.connect(sg);sg.connect(m);sir.start();
    const lfo=ac.createOscillator();lfo.frequency.value=.19;
    const lg=ac.createGain();lg.gain.value=340;lfo.connect(lg);lg.connect(sir.frequency);lfo.start();

    const scream=()=>{
      try{
        const n=ac.createBufferSource();
        const b=ac.createBuffer(1,Math.floor(ac.sampleRate*1.2),ac.sampleRate);
        const ch=b.getChannelData(0);
        for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*(1-i/ch.length);
        n.buffer=b;
        const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=7;
        const g=ac.createGain();g.gain.setValueAtTime(.55,ac.currentTime);
        g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+1.2);
        n.connect(bp);bp.connect(g);g.connect(m);n.start();
      }catch{}
    };
    scream();
    timer=setInterval(()=>{if(Math.random()>.5)scream()},2400);
    navigator.vibrate?.([400,120,400,120,700,150,900]);
  }catch{}
}

async function strobe(){
  if(stream||!navigator.mediaDevices?.getUserMedia)return;
  try{
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    if(entered){s.getTracks().forEach(t=>t.stop());return}
    stream=s;track=s.getVideoTracks()[0];
    if(!track?.getCapabilities?.().torch){s.getTracks().forEach(t=>t.stop());stream=null;track=null;return}
    let on=false;
    flashTimer=setInterval(()=>{
      if(!track)return;on=!on;
      track.applyConstraints({advanced:[{torch:on}]}).catch(()=>{});
    },240);
  }catch{}
}

function stopFx(){
  cancelAnimationFrame(rainRaf);clearInterval(timer);clearInterval(flashTimer);
  navigator.vibrate?.(0);
  try{track?.applyConstraints({advanced:[{torch:false}]}).catch(()=>{})}catch{}
  try{stream?.getTracks().forEach(t=>t.stop())}catch{}
  try{ac?.close()}catch{}
  ac=null;track=null;stream=null;
}

function disc(){
  if(!cfg().horror){enter();return}
  $('#disc').hidden=false;
  $('#discTxt').textContent=DISCLAIMERS[Math.random()*DISCLAIMERS.length|0];
  rain();
  horror();
  setTimeout(strobe,500);

  const ok=$('#discOk'),go=$('#discGo');
  ok.checked=false;go.disabled=true;
  ok.onchange=()=>{
    go.disabled=!ok.checked;
    go.classList.toggle('ready',ok.checked);
    navigator.vibrate?.(ok.checked?[40,30,40]:0);
  };
  go.onclick=()=>{
    if(!ok.checked){ok.checked=true;go.disabled=false}
    enter();
  };
}

function enter(){
  if(entered)return;
  entered=true;
  stopFx();
  $('#disc').hidden=true;
  $('#app').hidden=false;
  document.documentElement.requestFullscreen?.().catch(()=>{});
  try{navigator.wakeLock?.request('screen')}catch{}
  setTimeout(()=>toast('v'+APP.ver+' — '+APP.creator,3200),700);
}

/* ---------- nav ---------- */
const NAV=[['scChat','💬','Chat'],['scCanvas','🖼','Canvas'],['scAgent','🔥','Kiplay'],['scTools','🧰','Tools'],['scDracin','🎬','Dracin'],['scWeb','🌐','Web'],['scNews','📡','Intel'],['scProfile','👤','Profil'],['scSpy','🛰','Spy Control'],['scSet','⚙','Set']];

function nav(){
  document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>go(b.dataset.sc,b));
  $('#btnMenu').onclick=()=>{
    $('#sheetT').textContent='NAVIGASI';
    $('#sheetB').innerHTML=NAV.map(([id,i,l])=>`<div class="row" data-go="${id}"><span class="n">${i} &nbsp; ${l}</span><span>›</span></div>`).join('');
    $('#sheet').hidden=false;
    $('#sheetX').onclick=()=>$('#sheet').hidden=true;
    $('#sheetB').querySelectorAll('[data-go]').forEach(r=>r.onclick=()=>{
      const t=document.querySelector(`.nav [data-sc="${r.dataset.go}"]`);
      if(t)t.click();$('#sheet').hidden=true;
    });
  };
  $('#btnModel').onclick=()=>chat.init&&document.querySelector('#scChat')&&$('#scChat').classList.contains('on')&&chat.init();
  $('#btnAvatar').onclick=()=>document.querySelector('.nav [data-sc="scProfile"]')?.click();
}

export function go(id,btn){
  document.querySelectorAll('.nav button').forEach(x=>x.classList.toggle('on',x.dataset.sc===id));
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  if(id==='scAgent')agent.enter?.();
  if(id==='scDracin')dracin.init?.();
  if(id==='scSpy')spy.init?.();
  if(id==='scSet')tools.refreshStatus?.();
  if(id==='scChat')chat.paint?.();
  if(btn)window.scrollTo(0,0);
}

/* ---------- boot ---------- */
addEventListener('error',e=>toast('⚠ '+(e.message||'error'),4000));
addEventListener('unhandledrejection',e=>toast('⚠ '+(e.reason?.message||'promise'),4000));

splash();
window.__DK_BOOT_READY__=true;

(async()=>{
  const specs=[['./ai.js','ai'],['./chat.js','chat'],['./canvas.js','canvas'],['./agent.js','agent'],['./tools.js','tools'],['./dracin.js','dracin'],['./offline.js','off']];
  const res=await Promise.allSettled(specs.map(([p])=>import(p)));
  const t={ai,chat,canvas,agent,tools,dracin,off};
  res.forEach((r,i)=>{if(r.status==='fulfilled')t[specs[i][1]]=r.value});
  ({ai,chat,canvas,agent,tools,dracin,off}=t);
  [tools,chat,canvas,agent,dracin,commands,spy].forEach(m=>{try{m.init?.()}catch(e){console.error(e)}});
  try{news.init()}catch(e){console.error(e)}
  try{if(cfg().monitor)sysmon.start()}catch(e){console.error(e)}
  nav();
  try{$('#setEngine').textContent=cfg().engine}catch{}
  window.__cv=canvas.open||(()=>toast('canvas belum siap'));
  document.querySelector('#scChat')?.classList.add('on');
})();