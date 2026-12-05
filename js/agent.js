import {$,S,cfg,toast,vibrate} from './store.js';
import {stream} from './ai.js';

let ctx=null,raf=0,rec=null,listening=false,busy=false,mem=[];
const GREET='Selamat datang Tuan Boss. Jumpa lagi bersama saya, Agen Kiplay Intelegen. Ada yang mau di tanyakan, Bos?';

export function init(){
  $('#agTalk').onclick=talk;
  $('#agStop').onclick=()=>{stop();toast('berhenti')};
  $('#agTorch').onclick=toggleTorch;
  document.querySelectorAll('#scAgent .switch2 button').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('#scAgent .switch2 button').forEach(x=>x.classList.toggle('on',x===b));
    S.set('persona',b.dataset.mode);
    $('#agName').textContent=b.dataset.mode==='cyber'?'MAS KIPLAY CYBER':'AGEN KIPLAY';
    speak(b.dataset.mode==='cyber'?'Mas Kiplay Cyber siap, Bos.':'Agen Kiplay siap, Bos.');
  });
}

export function enter(){
  startFire();
  if(!$('#agentLog').children.length)log('kiplay',GREET,true);
  setTimeout(()=>speak(GREET),420);
}

function log(who,text,keep){
  const el=$('#agentLog');
  const d=document.createElement('div');
  d.className='alog '+who;
  d.innerHTML=`<b>${who==='u'?'BOS':'KIPLAY'}</b><span></span>`;
  d.querySelector('span').textContent=text;
  el.appendChild(d);el.scrollTop=el.scrollHeight;
  if(!keep)mem.push((who==='u'?'Bos: ':'Kiplay: ')+text.slice(0,240));
}

/* ---- api 3D ---- */
function startFire(){
  const cv=$('#fire');if(!cv)return;
  cancelAnimationFrame(raf);
  const fit=()=>{cv.width=cv.clientWidth*devicePixelRatio;cv.height=cv.clientHeight*devicePixelRatio};
  fit();addEventListener('resize',fit);
  const parts=Array.from({length:110},()=>spawn(cv));
  function spawn(c){return{x:Math.random()*c.width,y:c.height+Math.random()*40,r:(12+Math.random()*46)*devicePixelRatio,vy:(1+Math.random()*2.6)*devicePixelRatio,vx:(Math.random()-.5)*.9*devicePixelRatio,l:1,h:Math.random()*.18}}
  const loop=()=>{
    const c=ctx=cv.getContext('2d');
    c.globalCompositeOperation='source-over';
    c.fillStyle='rgba(6,2,3,.28)';c.fillRect(0,0,cv.width,cv.height);
    c.globalCompositeOperation='lighter';
    for(const p of parts){
      p.y-=p.vy;p.x+=p.vx;p.l-=.012;
      if(p.l<=0||p.y<-p.r){Object.assign(p,spawn(cv));continue}
      const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);
      g.addColorStop(0,`rgba(255,${90+p.h*400|0},40,${p.l*.55})`);
      g.addColorStop(.55,`rgba(200,15,25,${p.l*.42})`);
      g.addColorStop(1,'rgba(90,0,8,0)');
      c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill();
    }
    raf=requestAnimationFrame(loop);
  };
  loop();
}

function stopFire(){cancelAnimationFrame(raf)}

/* ---- suara ---- */
function voice(){
  const vs=speechSynthesis.getVoices();
  const want=cfg().voice;
  if(want){const v=vs.find(x=>x.voiceURI===want);if(v)return v}
  return vs.find(v=>/^id[-_]/i.test(v.lang)&&/female|wanita|perempuan|gadis|Ayu|Sari|Dewi/i.test(v.name))
    ||vs.find(v=>/^id[-_]/i.test(v.lang))||vs.find(v=>/^ms[-_]/i.test(v.lang))||vs[0];
}
export function speak(text){
  if(!cfg().fx)return;
  try{
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text.replace(/[*_`#>]/g,''));
    const v=voice();if(v){u.voice=v;u.lang=v.lang}else u.lang='id-ID';
    u.rate=1.03;u.pitch=1.18;u.volume=1;
    $('#orb')?.classList.add('talk');
    u.onend=()=>$('#orb')?.classList.remove('talk');
    speechSynthesis.speak(u);
  }catch{}
}

/* ---- dengar ---- */
function recog(){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R)return null;
  const r=new R();
  r.lang='id-ID';r.continuous=false;r.interimResults=true;r.maxAlternatives=1;
  return r;
}

async function talk(){
  if(busy)return stop();
  rec=recog();
  if(!rec){toast('perangkat tidak mendukung pengenalan suara');return}
  if(listening){stop();return}
  listening=true;
  $('#orb').classList.add('listen');
  $('#agState').textContent='mendengar…';
  vibrate(20);
  let final='';
  rec.onresult=e=>{
    let txt='';
    for(let i=e.resultIndex;i<e.results.length;i++)txt+=e.results[i][0].transcript;
    if(e.results[e.results.length-1].isFinal)final=txt.trim();
    $('#agState').textContent=txt.trim().slice(-60)||'mendengar…';
  };
  rec.onerror=e=>{
    listening=false;$('#orb').classList.remove('listen');
    $('#agState').textContent='siaga';
    if(e.error==='not-allowed')toast('izin mikrofon ditolak');
  };
  rec.onend=()=>{
    listening=false;$('#orb').classList.remove('listen');$('#agState').textContent='siaga';
    if(final)ask(final);
  };
  try{rec.start()}catch{listening=false}
}

function stop(){
  try{rec?.stop()}catch{}
  try{speechSynthesis.cancel()}catch{}
  listening=false;$('#orb')?.classList.remove('listen','talk');$('#agState').textContent='siaga';
}

async function ask(text){
  log('u',text);
  busy=true;$('#orb').classList.add('talk');
  const idx=log('kiplay','▌');
  const el=[...$('#agentLog').children].pop();
  const msgs=mem.slice(-14).map(x=>({role:x.startsWith('Bos:')?'user':'assistant',content:x.replace(/^(Bos|Kiplay): /,'')}));
  try{
    let out='';
    if(cfg().engine==='offline'){
      const off=await import('./offline.js');
      if(!off.active())throw new Error('model offline belum siap');
      out=await off.chat(msgs,t=>{el.querySelector('span').textContent=t});
    }else{
      out=await stream({messages:msgs,persona:cfg().persona==='core'?'kiplay':cfg().persona,
        onDelta:t=>{el.querySelector('span').textContent=t}});
    }
    el.querySelector('span').textContent=out;
    mem.push('Kiplay: '+out.slice(0,240));
    speak(out);
    $('#agentLog').scrollTop=$('#agentLog').scrollHeight;
  }catch(e){
    el.querySelector('span').textContent='⚠ '+e.message;
  }finally{busy=false;$('#orb').classList.remove('talk')}
}

/* ---- torch ---- */
let tStream=null,tTimer=null;
async function toggleTorch(){
  if(tStream){tStream.getTracks().forEach(t=>t.stop());tStream=null;clearInterval(tTimer);toast('flash mati');return}
  try{
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    const t=s.getVideoTracks()[0];
    if(!t?.getCapabilities?.().torch)throw new Error('torch tidak didukung');
    tStream=s;let on=false;
    tTimer=setInterval(()=>{on=!on;t.applyConstraints({advanced:[{torch:on}]}).catch(()=>{})},300);
    toast('flash nyala');
  }catch(e){toast('flash: '+e.message)}
}