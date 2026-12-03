import {$,S,cfg,toast,esc} from './store.js';

let ai={},chat={},canvas={},agent={},tools={},dracin={},off={};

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
    const s=$('#splash');if(!s)return disc();
    s.style.opacity=0;
    setTimeout(()=>{s.remove();disc()},460);
  },1100);
}

function disc(){
  if(!cfg().fx){enter();return}
  $('#disc').hidden=false;
  $('#discTxt').textContent=RANTS[Math.floor(Math.random()*RANTS.length)];

  const ok=$('#discOk'),go=$('#discGo');
  ok.checked=false;
  go.disabled=false;go.style.opacity='1';

  ok.onchange=()=>{
    navigator.vibrate?.(30);
    if(ok.checked){
      try{ac?.resume?.()}catch{}
      startFlash();
    }
  };

  // tombol SELALU bisa diklik — kalau belum dicentang, centang otomatis lalu masuk
  go.onclick=()=>{
    if(!ok.checked){ok.checked=true;navigator.vibrate?.([60,40,60])}
    enter();
  };
  go.onpointerdown=()=>{go.style.transform='scale(.97)'};
  go.onpointerup=()=>{go.style.transform='scale(1)'};

  horror(true);
}

/* ---- efek horor (tanpa minta izin kamera dulu) ---- */
let ac=null,timer=null,flashTrack=null,flashStream=null,flashTimer=null;

function horror(on){
  if(!on)return;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    ac=new AC();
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
      try{
        const n=ac.createBufferSource();
        const b=ac.createBuffer(1,Math.floor(ac.sampleRate*1.1),ac.sampleRate);
        const ch=b.getChannelData(0);
        for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*(1-i/ch.length);
        n.buffer=b;
        const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1400;bp.Q.value=6;
        const g=ac.createGain();g.gain.setValueAtTime(.5,ac.currentTime);
        g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+1.1);
        n.connect(bp);bp.connect(g);g.connect(master);n.start();
      }catch{}
    };
    scream();
    timer=setInterval(()=>{if(Math.random()>.45)scream()},2600);
    navigator.vibrate?.([300,120,300,120,600]);
  }catch{}
}

// dipanggil setelah user interaksi, jadi aman
async function startFlash(){
  if(flashStream||!navigator.mediaDevices?.getUserMedia)return;
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
    // Jika pengguna sudah masuk saat izin kamera masih diproses, matikan stream.
    if($('#disc').hidden){stream.getTracks().forEach(t=>t.stop());return}
    flashStream=stream;
    flashTrack=stream.getVideoTracks()[0];
    if(!flashTrack?.getCapabilities?.().torch){
      stream.getTracks().forEach(t=>t.stop());
      flashStream=null;flashTrack=null;return;
    }
    let on=false;
    flashTimer=setInterval(()=>{
      if(!flashTrack)return;
      on=!on;
      flashTrack.applyConstraints({advanced:[{torch:on}]}).catch(()=>{});
    },260);
  }catch{}
}

function stopFx(){
  clearInterval(timer);clearInterval(flashTimer);timer=null;flashTimer=null;
  navigator.vibrate?.(0);
  try{if(flashTrack)flashTrack.applyConstraints({advanced:[{torch:false}]}).catch(()=>{})}catch{}
  try{flashStream&&flashStream.getTracks().forEach(t=>t.stop())}catch{}
  try{ac&&ac.close()}catch{}
  ac=null;flashTrack=null;flashStream=null;
}

function enter(){
  stopFx();
  $('#disc').hidden=true;
  $('#app').hidden=false;
  document.querySelector('.nav [data-sc="scChat"]').classList.add('on');
  try{document.documentElement.requestFullscreen?.().catch(()=>{})}catch{}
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
  // Hamburger membuka menu navigasi, bukan sekadar memindahkan ke tab Chat.
  $('#btnMenu').onclick=()=>{
    const items=[
      ['scChat','💬','Chat'],
      ['scCanvas','🖼','Canvas'],
      ['scAgent','🔥','Kiplay'],
      ['scTools','🧰','Tools'],
      ['scDracin','🎬','Dracin'],
      ['scSet','⚙','Pengaturan']
    ];
    $('#sheetT').textContent='MENU NAVIGASI';
    $('#sheetB').innerHTML=items.map(([id,icon,label])=>
      `<button type="button" class="row" data-menu-screen="${id}" style="width:100%;text-align:left;color:inherit;background:transparent;cursor:pointer;min-height:48px"><span class="n">${icon} &nbsp; ${label}</span><span aria-hidden="true">›</span></button>`
    ).join('');
    $('#sheet').hidden=false;
    $('#sheetX').onclick=()=>$('#sheet').hidden=true;
    $('#sheetB').querySelectorAll('[data-menu-screen]').forEach(item=>{
      item.onclick=()=>{
        const target=document.querySelector('.nav [data-sc="'+item.dataset.menuScreen+'"]');
        if(target)target.click();
        $('#sheet').hidden=true;
      };
    });
  };
  $('#btnModel').onclick=modelSheet;
  const themeButton=$('#btnTheme');if(themeButton)themeButton.onclick=()=>{};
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
  $('#setVoice').onclick=async()=>{
    let vs=speechSynthesis.getVoices();
    if(!vs.length){
      await new Promise(r=>{speechSynthesis.onvoiceschanged=r;setTimeout(r,1200)});
      vs=speechSynthesis.getVoices();
    }
    $('#sheetT').textContent='SUARA';$('#sheet').hidden=false;
    $('#sheetB').innerHTML=vs.length
      ? vs.map(v=>`<div class="row" data-v="${esc(v.voiceURI)}"><span class="n">${esc(v.name)}</span><small style="color:#7d6669">${v.lang}</small></div>`).join('')
      : '<div class="hint">sistem nggak punya voice. Install "Speech Services by Google" lalu unduh paket bahasa Indonesia.</div>';
    $('#sheetX').onclick=()=>$('#sheet').hidden=true;
    $('#sheetB').querySelectorAll('[data-v]').forEach(r=>r.onclick=()=>{
      S.set('voice',r.dataset.v);toast('suara disimpan');$('#sheet').hidden=true;
    });
  };
  $('#setFx').onclick=()=>{S.set('fx',!cfg().fx);$('#setFx').textContent=cfg().fx?'aktif':'mati'};
  $('#setPerm').onclick=async()=>{
    const out=[];
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:true});
      stream.getTracks().forEach(t=>t.stop());out.push('kamera ok');
    }catch{out.push('kamera tolak')}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      stream.getTracks().forEach(t=>t.stop());out.push('mic ok');
    }catch{out.push('mic tolak')}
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
addEventListener('error',e=>toast('⚠ '+(e.message||'error'),4000));
addEventListener('unhandledrejection',e=>toast('⚠ '+(e.reason?.message||'promise'),4000));

// Jadwalkan transisi splash lebih awal. Kegagalan modul opsional tidak boleh
// menahan aplikasi di layar pembuka.
splash();
window.__DK_BOOT_READY__=true;

async function initializeModules(){
  const specs=[
    ['./ai.js','ai'],
    ['./chat.js','chat'],
    ['./canvas.js','canvas'],
    ['./agent.js','agent'],
    ['./tools.js','tools'],
    ['./dracin.js','dracin'],
    ['./offline.js','off']
  ];
  const results=await Promise.allSettled(specs.map(([path])=>import(path)));
  const targets={ai,chat,canvas,agent,tools,dracin,off};
  const failures=[];
  results.forEach((r,i)=>{
    const key=specs[i][1];
    if(r.status==='fulfilled')targets[key]=r.value;
    else{
      failures.push(key+': '+(r.reason?.message||String(r.reason)));
      console.error('module '+key,r.reason);
    }
  });
  ({ai,chat,canvas,agent,tools,dracin,off}=targets);

  try{tools.init?.()}catch(e){console.error('tools',e)}
  try{chat.init?.()}catch(e){console.error('chat',e)}
  try{canvas.init?.()}catch(e){console.error('canvas',e)}
  try{agent.init?.()}catch(e){console.error('agent',e)}
  try{dracin.init?.()}catch(e){console.error('dracin',e)}
  try{settings();nav()}catch(e){console.error('nav',e)}

  try{$('#setEngine').textContent=cfg().engine}catch{}
  try{$('#setFx').textContent=cfg().fx?'aktif':'mati'}catch{}
  window.__cv=canvas.open||(()=>toast('modul canvas belum tersedia'));
  try{tools.refreshStatus?.()}catch{}
  if(failures.length)toast('Modul gagal: '+failures.join(' · '),7000);
}

initializeModules().catch(e=>{
  console.error('initializeModules',e);
  toast('⚠ startup: '+(e.message||'gagal'),6000);
});

