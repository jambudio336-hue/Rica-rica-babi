import {$,cfg,S,toast} from './store.js';
import * as ai from './ai.js';

let mode='kiplay',rec=null,listening=false,ctx=null,torchStream=null,ctxMsgs=[],speaking=false;

const NAME={kiplay:'AGEN KIPLAY',cyber:'MAS KIPLAY CYBER'};

function fire(){
  const c=$('#fire'),g=c.getContext('2d');
  const rs=()=>{c.width=c.offsetWidth;c.height=c.offsetHeight};
  rs();addEventListener('resize',rs);
  const P=[];
  (function loop(){
    g.clearRect(0,0,c.width,c.height);
    if(P.length<130)P.push({x:Math.random()*c.width,y:c.height+10,r:6+Math.random()*26,
      v:1+Math.random()*2.6,d:Math.random()*.05-.025,l:1});
    for(let i=P.length-1;i>=0;i--){
      const p=P[i];p.y-=p.v;p.x+=p.d;p.l-=.011;p.r*=.995;
      if(p.l<=0){P.splice(i,1);continue}
      const gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);
      gr.addColorStop(0,`rgba(255,${170+Math.random()*60|0},60,${p.l*.7})`);
      gr.addColorStop(.5,`rgba(200,40,10,${p.l*.35})`);
      gr.addColorStop(1,'rgba(60,0,0,0)');
      g.fillStyle=gr;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill();
    }
    requestAnimationFrame(loop);
  })();
}

function voiceFor(m){
  const vs=speechSynthesis.getVoices();
  const set=S.get('voice','');
  if(set){const v=vs.find(v=>v.voiceURI===set);if(v)return v}
  const id=vs.filter(v=>/^id|indonesia/i.test(v.lang));
  const pick=m==='kiplay'
    ? id.find(v=>/female|wanita|perempuan|damayanti|gadis|andika/i.test(v.name))||id[0]
    : id.find(v=>/male|pria|laki|ardi/i.test(v.name))||id[1]||id[0];
  return pick||vs[0];
}

export function speak(text,m=mode){
  if(!text) return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text.replace(/[*#`_]/g,'').slice(0,900));
  const v=voiceFor(m);
  if(v)u.voice=v;
  u.lang=v?.lang||'id-ID';u.pitch=m==='kiplay'?1.18:0.85;u.rate=m==='kiplay'?1.06:0.98;
  u.onstart=()=>{speaking=true;$('#orb').classList.add('talk')};
  u.onend=()=>{speaking=false;$('#orb').classList.remove('talk')};
  speechSynthesis.speak(u);
}

function log(who,text){
  const d=document.createElement('div');d.className='line';
  d.innerHTML=`<b>${who}</b>${text.replace(/[<>]/g,'')}`;
  $('#agentLog').appendChild(d);$('#agentLog').scrollTop=1e6;
}

async function greet(){
  const g=mode==='kiplay'
    ? 'Selamat datang Tuan Boss. Jumpa lagi bersama saya, Agen Kiplay Intelegent. Ada yang mau ditanyakan, Bos?'
    : 'Nah, lu dateng lagi. Gue Mas Kiplay, Agent Cyber. Mau ngapain hari ini? Langsung aja.';
  log(NAME[mode],g);speak(g);
}

async function ask(text){
  if(!text) return;
  log('BOS',text);
  ctxMsgs.push({role:'user',content:text});
  if(ctxMsgs.length>12) ctxMsgs.splice(0,ctxMsgs.length-12);
  $('#agState').textContent='mikir…';
  try{
    const key=cfg().apiKey||ai.BAKED;
    const r=await fetch(`${ai.base()}/chat/completions`,{
      method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json',
        'HTTP-Referer':location.origin,'X-Title':'DarkK1pL4Y Kiplay'},
      body:JSON.stringify({model:S.get('model',ai.BAKED&&'')||'google/gemini-2.0-flash-exp:free',
        messages:[{role:'system',content:ai.sysPrompt(ai.PERSONA[mode])},...ctxMsgs],
        temperature:1,top_p:.95,max_tokens:600})
    });
    if(!r.ok) throw new Error('http '+r.status);
    const j=await r.json();
    const t=j.choices?.[0]?.message?.content||'koneksi kosong.';
    ctxMsgs.push({role:'assistant',content:t});
    log(NAME[mode],t);speak(t);
  }catch(e){
    const m='Sinyal putus, Bos. '+e.message;log(NAME[mode],m);speak(m);
  }finally{$('#agState').textContent=listening?'mendengar…':'siaga'}
}

function recog(){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R) return null;
  const r=new R();r.lang='id-ID';r.continuous=false;r.interimResults=true;
  r.onresult=e=>{
    const t=Array.from(e.results).map(x=>x[0].transcript).join('');
    if(e.results[e.results.length-1].isFinal){stop();ask(t)}
    else $('#agState').textContent=t.slice(-40);
  };
  r.onerror=e=>{toast('mic: '+e.error);stop()};
  r.onend=()=>{if(listening)stop()};
  return r;
}

function start(){
  if(speaking) speechSynthesis.cancel();
  rec=recog();
  if(!rec) return toast('browser nggak dukung mic');
  listening=true;$('#agTalk').classList.add('rec');$('#agState').textContent='mendengar…';
  try{rec.start()}catch{}
  navigator.vibrate?.(30);
}
function stop(){
  listening=false;$('#agTalk').classList.remove('rec');
  try{rec?.stop()}catch{}
  $('#agState').textContent='siaga';
}

export async function torch(){
  if(torchStream){
    const stream=torchStream;torchStream=null;
    try{
      const track=stream.getVideoTracks()[0];
      await track?.applyConstraints({advanced:[{torch:false}]});
    }catch{}
    stream.getTracks().forEach(t=>t.stop());
    $('#agTorch').classList.remove('on');toast('flash mati');return;
  }
  let stream=null;
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('kamera tidak didukung');
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    const track=stream.getVideoTracks()[0];
    if(!track?.getCapabilities?.().torch)throw new Error('torch tidak didukung perangkat');
    await track.applyConstraints({advanced:[{torch:true}]});
    torchStream=stream;
    $('#agTorch').classList.add('on');toast('flash nyala');
  }catch(e){
    stream?.getTracks().forEach(t=>t.stop());
    torchStream=null;$('#agTorch').classList.remove('on');
    toast('flash gagal: '+e.message);
  }
}

export function enter(){
  $('#agName').textContent=NAME[mode];
  greet();
}

export function init(){
  fire();
  $('#agTalk').onclick=()=>listening?stop():start();
  $('#agStop').onclick=()=>{speechSynthesis.cancel();stop()};
  $('#agTorch').onclick=torch;
  document.querySelectorAll('.switch2 button').forEach(b=>b.onclick=()=>{
    mode=b.dataset.mode;
    document.querySelectorAll('.switch2 button').forEach(x=>x.classList.toggle('on',x===b));
    $('#agName').textContent=NAME[mode];ctxMsgs=[];$('#agentLog').innerHTML='';greet();
  });
  speechSynthesis.onvoiceschanged=()=>voiceFor(mode);
  window.__speak=speak;
}
