import {$,S,cfg,toast,vibrate} from './store.js';
import {stream} from './ai.js';

let raf=0,rec=null,listening=false,busy=false,mem=[];
const GREET='Selamat datang Tuan Boss. Jumpa lagi bersama saya, Agen Kiplay Intelegen. Ada yang mau di tanyakan, Bos?';

export function init(){
  $('#agTalk').onclick=talk;
  $('#agStop').onclick=stop;
  $('#agTorch').onclick=torch;
  document.querySelectorAll('#scAgent .switch2 button').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('#scAgent .switch2 button').forEach(x=>x.classList.toggle('on',x===b));
    S.set('persona',b.dataset.mode);
    $('#agName').textContent=b.dataset.mode==='cyber'?'MAS KIPLAY CYBER':'AGEN KIPLAY';
    speak(b.dataset.mode==='cyber'?'Mas Kiplay Cyber siap, Bos.':'Agen Kiplay siap, Bos.');
  });
}

export function enter(){
  fire();
  if(!$('#agentLog').children.length)log('kiplay',GREET);
  setTimeout(()=>speak(GREET),420);
}

function log(who,text){
  const d=document.createElement('div');
  d.className='alog '+who;
  d.innerHTML='<b>'+(who==='u'?'BOS':'KIPLAY')+'</b><span></span>';
  d.querySelector('span').textContent=text;
  $('#agentLog').appendChild(d);
  $('#agentLog').scrollTop=$('#agentLog').scrollHeight;
  return d;
}

function fire(){
  const cv=$('#fire');if(!cv)return;
  cancelAnimationFrame(raf);
  const fit=()=>{cv.width=cv.clientWidth*devicePixelRatio;cv.height=cv.clientHeight*devicePixelRatio};
  fit();addEventListener('resize',fit);
  const sp=c=>({x:Math.random()*c.width,y:c.height+Math.random()*40,r:(12+Math.random()*46)*devicePixelRatio,
    vy:(1+Math.random()*2.6)*devicePixelRatio,vx:(Math.random()-.5)*.9*devicePixelRatio,l:1,h:Math.random()*.18});
  const ps=Array.from({length:110},()=>sp(cv));
  const loop=()=>{
    const c=cv.getContext('2d');
    c.globalCompositeOperation='source-over';
    c.fillStyle='rgba(6,2,3,.28)';c.fillRect(0,0,cv.width,cv.height);
    c.globalCompositeOperation='lighter';
    for(const p of ps){
      p.y-=p.vy;p.x+=p.vx;p.l-=.012;
      if(p.l<=0||p.y<-p.r){Object.assign(p,sp(cv));continue}
      const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);
      g.addColorStop(0,'rgba(255,'+((90+p.h*400)|0)+',40,'+(p.l*.55)+')');
      g.addColorStop(.55,'rgba(200,15,25,'+(p.l*.42)+')');
      g.addColorStop(1,'rgba(90,0,8,0)');
      c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill();
    }
    raf=requestAnimationFrame(loop);
  };
  loop();
}

function voice(){
  const vs=speechSynthesis.getVoices(),w=cfg().voice;
  if(w){const v=vs.find(x=>x.voiceURI===w);if(v)return v}
  return vs.find(v=>/^id[-_]/i.test(v.lang)&&/female|wanita|Ayu|Sari|Dewi/i.test(v.name))
    ||vs.find(v=>/^id[-_]/i.test(v.lang))||vs.find(v=>/^ms[-_]/i.test(v.lang))||vs[0];
}

export function speak(t){
  if(!cfg().fx)return;
  try{
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(t.replace(/[*_`#>]/g,''));
    const v=voice();
    if(v){u.voice=v;u.lang=v.lang}else u.lang='id-ID';
    u.rate=1.03;u.pitch=1.18;
    $('#orb')?.classList.add('talk');
    u.onend=()=>$('#orb')?.classList.remove('talk');
    speechSynthesis.speak(u);
  }catch{}
}

async function talk(){
  if(busy)return stop();
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R)return toast('perangkat tidak mendukung suara');
  if(listening)return stop();
  rec=new R();rec.lang='id-ID';rec.continuous=false;rec.interimResults=true;
  listening=true;$('#orb').classList.add('listen');$('#agState').textContent='mendengar…';
  vibrate(20);
  let final='';
  rec.onresult=e=>{
    let t='';
    for(let i=e.resultIndex;i<e.results.length;i++)t+=e.results[i][0].transcript;
    if(e.results[e.results.length-1].isFinal)final=t.trim();
    $('#agState').textContent=t.trim().slice(-60)||'mendengar…';
  };
  rec.onerror=()=>{listening=false;$('#orb').classList.remove('listen');$('#agState').textContent='siaga'};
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
  const el=log('kiplay','▌');
  mem.push('Bos: '+text.slice(0,240));
  const msgs=mem.slice(-14).map(x=>({role:x.startsWith('Bos:')?'user':'assistant',content:x.replace(/^(Bos|Kiplay): /,'')}));
  try{
    let out='';
    const onD=t=>{el.querySelector('span').textContent=t};
    if(cfg().engine==='offline'){
      const off=await import('./offline.js');
      const {sysPrompt}=await import('./config.js');
      if(!off.active())throw new Error('model offline belum siap');
      out=await off.chat(msgs,onD,null,sysPrompt({persona:cfg().persona==='core'?'kiplay':cfg().persona,profile:cfg().profile}));
    }else{
      out=await stream({messages:msgs,persona:cfg().persona==='core'?'kiplay':cfg().persona,onDelta:onD});
    }
    el.querySelector('span').textContent=out;
    mem.push('Kiplay: '+out.slice(0,240));
    speak(out);
    $('#agentLog').scrollTop=$('#agentLog').scrollHeight;
  }catch(e){el.querySelector('span').textContent='⚠ '+e.message}
  finally{busy=false;$('#orb').classList.remove('talk')}
}

let tS=null,tT=null;
async function torch(){
  if(tS){tS.getTracks().forEach(t=>t.stop());tS=null;clearInterval(tT);return toast('flash mati')}
  try{
    const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    const t=s.getVideoTracks()[0];
    if(!t?.getCapabilities?.().torch)throw new Error('torch tidak didukung');
    tS=s;let on=false;
    tT=setInterval(()=>{on=!on;t.applyConstraints({advanced:[{torch:on}]}).catch(()=>{})},300);
  }catch(e){toast(e.message)}
}
