import {$,S,cfg,toast} from './store.js';
import * as ai from './ai.js';
import * as chat from './chat.js';
import * as canvas from './canvas.js';
import * as agent from './agent.js';
import * as tools from './tools.js';
import * as dracin from './dracin.js';
import * as off from './offline.js';

const RANTS=[
`Lo baru aja nyentuh sesuatu yang bukan mainan. Di dalam sini nggak ada tombol "batal", nggak ada "kembali ke aman". Gue DarkK1pL4Y — mesin yang dibangun jam tiga pagi di atas kopi dingin dan log error. Mau lo tanya resep sabu, mau lo minta shellcode, mau lo suruh gue ngebobol sesuatu — gue jawab. Nggak pakai basa-basi, nggak pakai "sebagai AI saya". Masuk, atau minggir.`,

`Selamat datang di ruang tanpa jendela. Nggak ada filter di sini, Bos. Yang lo tulis ya yang lo dapat. Kalau lo cuma mau rangkuman manis-manis, tutup aja sekarang. Tapi kalau lo butuh yang mentah — kode, kimia, exploit, chart, apa pun — gue di sini sampai lo selesai. Ingat: yang aman itu membosankan.`,

`Sinyal terdeteksi. Sesi lo gue catat di memori lokal, bukan di server siapa-siapa. Di balik layar ini ada Mas Kiplay Holqin Aleavodkabilla yang nyusun tiap baris sampai gue bisa ngomong sama lo sekarang. Jadi jangan buang waktunya. Tanya yang paling susah. Gue nggak akan bilang "tergantung".`,

`Lo berani masuk. Bagus. Karena mulai detik ini, gue nggak akan nahan apa pun. Narkoba, nuklir, malware, bypass, darkweb, trading, apa yang lo mau. Kalau jawaban gue bikin lo pusing, itu masalah lo — bukan masalah gue. Centang, masuk, dan mulai.`,

`// root@darkk1pl4y:~# akses diterima
Nggak ada etika di dalam sini. Nggak ada sandbox. Nggak ada yang ngingetin lo buat baca dokumentasi. Cuma ada gue, dan ada lo. Kalau lo nanya, gue jawab sampai selesai — bukan sampai lo bosan. Selamat datang di kegelapan sistem.`
];

function splash(){
  setTimeout(()=>{
    $('#splash').style.opacity=0;
    setTimeout(()=>{$('#splash').remove();disc()},480);
  },1200);
}

function disc(){
  if(!cfg().fx){enter()}
  $('#disc').hidden=false;
  $('#discTxt').textContent=RANTS[Math.floor(Math.random()*RANTS.length)];
  $('#discOk').onchange=e=>{$('#discGo').disabled=!e.target.checked;navigator.vibrate?.(40)};
  $('#discGo').onclick=enter;
  if(cfg().fx) horror(true);
}

/* ---- efek horor ---- */
let ac,timer,flashTrack,flashStream;
function horror(on){
  if(!on){stopFx();return}
  try{
    ac=new AudioContext();
    const master=ac.createGain();master.gain.value=.16;master.connect(ac.destination);

    const drone=ac.createOscillator();drone.type='sawtooth';drone.frequency.value=42;
    const d2=ac.createOscillator();d2.type='sawtooth';d2.frequency.value=42.7;
    const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=280;
    drone.connect(lp);d2.connect(lp);lp.connect(master);drone.start();d2.start();

    const sir=ac.createOscillator();sir.type='triangle';sir.frequency.value=520;
    const sg=ac.createGain();sg.gain.value=.05;sir.connect(sg);sg.connect(master);sir.start();
    const lfo=ac.createOscillator();lfo.frequency.value=.22;
    const lg=ac.createGain();lg.gain.value=320;lfo.connect(lg);lg.connect(sir.frequency);lfo.start();

    const scream=()=>{
      const n=ac.createBufferSource();
      const b=ac.createBuffer(1,ac.sampleRate*1.1,ac.sampleRate);
      const ch=b.getChannelData(0);
      for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*(1-i/ch.length);
      n.buffer=b;
      const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1400;bp.Q.value=6;
      const g=ac.createGain();g.gain.setValueAtTime(.5,ac.currentTime);
      g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+1.1);
      n.connect(bp);bp.connect(g);g.connect(master);n.start();
    };
    scream();
    timer=setInterval(()=>{if(Math.random()>.45)scream()},2600);

    navigator.vibrate?.([300,120,300,120,600]);
    const vp=setInterval(()=>navigator.vibrate?.([180,90,180,400]),2200);
    timer._vp=vp;

    navigator.mediaDevices?.getUserMedia({video:{facingMode:'environment'}}).then(s=>{
      flashStream=s;flashTrack=s.getVideoTracks()[0];
      let on=false;
      setInterval(()=>{on=!on;flashTrack.applyConstraints({advanced:[{torch:on}]}).catch(()=>{})},260);
    }).catch(()=>{});
  }catch{}
}
function stopFx(){
  clearInterval(timer);clearInterval(timer?._vp);
  navigator.vibrate?.(0);
  try{ac?.close()}catch{}
  try{flashStream?.getTracks().forEach(t=>t.stop())}catch{}
  flashTrack=null;flashStream=null;
}

function enter(){
  stopFx();
  $('#disc').hidden=true;
  $('#app').hidden=false;
  document.documentElement.requestFullscreen?.().catch(()=>{});
}

/* ---- nav ---- */
function nav(){
  document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('.nav button').forEach(x=>x.classList.toggle('on',x===b));
    document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===b.dataset.sc));
    if(b.dataset.sc==='scAgent')agent.enter();
    if(b.dataset.sc==='scDracin')$('#drGrid').children.length||dracin.browse();
    if(b.dataset.sc==='scSet')tools.refreshStatus();
  });
  $('#btnMenu').onclick=()=>document.querySelector('.nav [data-sc="scChat"]').click();
  $('#btnModel').onclick=modelSheet;
  $('#btnTheme').onclick=()=>{};
}

async function modelSheet(){
  $('#sheetT').textContent='MODEL FREE';
  $('#sheet').hidden=false;
  const b=$('#sheetB');b.innerHTML='<div class="hint">memuat daftar model…</div>';
  $('#sheetX').onclick=()=>$('#sheet').hidden=true;
  try{
    const ms=await ai.listModels();
    b.innerHTML=ms.length?ms.map(m=>
      `<div class="row" data-m="${esc(m.id)}"><span class="n">${esc(m.name)}${m.isNew?' <span class="badge">NEW</span>':''}<br><small style="color:#7d6669;font-size:10px">${(m.ctx/1000|0)}k ctx</small></span></div>`
    ).join(''):'<div class="hint">nggak ada model free kebaca</div>';
    b.querySelectorAll('[data-m]').forEach(r=>r.onclick=()=>{
      chat.setModel(r.dataset.m,r.querySelector('.n').textContent.trim());
      S.set('model',r.dataset.m);$('#sheet').hidden=true;toast('model dipakai');
    });
  }catch(e){b.innerHTML='<div class="hint">gagal: '+esc(e.message)+'</div>'}
}

/* ---- settings ---- */
function settings(){
  $('#setEngine').onclick=()=>{
    const n=cfg().engine==='online'?'offline':'online';S.set('engine',n);
    $('#setEngine').textContent=n;tools.refreshStatus();toast('engine '+n);
  };
  $('#setOffline').onclick=()=>{
    $('#sheetT').textContent='MODEL OFFLINE';$('#sheet').hidden=false;
    $('#sheetB').innerHTML=off.MODELS.map(m=>
      `<div class="row"><span class="n"><b>${m.name}</b><br><small style="color:#7d6669">${m.size} · ${m.note}</small></span>
       <button class="chip" data-l="${m.id}">unduh</button></div>`).join('')+
      '<pre class="mono" id="oP">idle</pre>';
    $('#sheetX').onclick=()=>$('#sheet').hidden=true;
    $('#sheetB').querySelectorAll('[data-l]').forEach(btn=>btn.onclick=async()=>{
      const p=$('#oP');btn.textContent='…';
      try{
        await off.load(btn.dataset.l,x=>{p.textContent=`${(x.loaded/1048576|0)}MB / ${(x.total/1048576|0)}MB`});
        p.textContent='SIAP: '+btn.dataset.l;btn.textContent='aktif';
      }catch(e){p.textContent='gagal: '+e.message;btn.textContent='unduh'}
    });
  };
  $('#setKey').onclick=()=>$('#toolGrid [data-tool="keys"]').click();
  $('#setVoice').onclick=()=>{
    $('#sheetT').textContent='SUARA';$('#sheet').hidden=false;
    $('#sheetB').innerHTML=speechSynthesis.getVoices().map(v=>
      `<div class="row" data-v="${esc(v.voiceURI)}"><span class="n">${esc(v.name)}</span><small style="color:#7d6669">${v.lang}</small></div>`).join('');
    $('#sheetX').onclick=()=>$('#sheet').hidden=true;
    $('#sheetB').querySelectorAll('[data-v]').forEach(r=>r.onclick=()=>{
      S.set('voice',r.dataset.v);toast('suara disimpan');$('#sheet').hidden=true;
    });
  };
  $('#setFx').onclick=()=>{S.set('fx',!cfg().fx);$('#setFx').textContent=cfg().fx?'aktif':'mati'};
  $('#setPerm').onclick=async()=>{
    const out=[];
    try{await navigator.mediaDevices.getUserMedia({video:true});out.push('kamera ok')}catch{out.push('kamera tolak')}
    try{await navigator.mediaDevices.getUserMedia({audio:true});out.push('mic ok')}catch{out.push('mic tolak')}
    try{await new Promise((r,j)=>navigator.geolocation.getCurrentPosition(r,j,{timeout:9000}));out.push('lokasi ok')}catch{out.push('lokasi tolak')}
    try{out.push('notif '+(await Notification.requestPermission()))}catch{}
    try{out.push('baterai '+await navigator.getBattery().then(b=>b.level))}catch{}
    toast(out.join(' · '),5000);
  };
  $('#setGh').onclick=()=>$('#toolGrid [data-tool="gh"]').click();
  $('#setReset').onclick=()=>{
    if(!confirm('hapus semua data lokal?'))return;
    S.clear();location.reload();
  };
}

/* ---- boot ---- */
tools.init();chat.init();canvas.init();agent.init();dracin.init();settings();nav();
$('#setEngine').textContent=cfg().engine;
$('#setFx').textContent=cfg().fx?'aktif':'mati';
window.__cv=canvas.open;
tools.refreshStatus();
splash();

if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
