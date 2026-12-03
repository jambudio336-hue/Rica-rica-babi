import {$,esc,cfg,S,toast} from './store.js';

function sheet(title,html,after){
  $('#sheetT').textContent=title;$('#sheetB').innerHTML=html;
  $('#sheet').hidden=false;after?.();
}
const close=()=>{$('#sheet').hidden=true;$('#sheetB').innerHTML=''};

const PANELS={
  web:()=>sheet('CHECK WEBSITE','<div class="hint">Pindai situs: header, DNS, TLS, port, teknologi. Berjalan di dalam APK.</div><iframe class="framehost" src="https://web-check.xyz/" allow="clipboard-write; fullscreen"></iframe>'),
  osint:()=>sheet('OSINT','<div class="hint">Kumpulan tool investigasi terbuka. Butuh internet.</div><iframe class="framehost" src="https://osint4all.com/tool/" allow="clipboard-write; fullscreen"></iframe>'),

  dev:async()=>{
    const d=await device();
    sheet('INFO DEVICE',`<pre class="mono">${esc(JSON.stringify(d,null,2))}</pre>
      <button class="btn ghost" id="tCopy">salin</button>`,()=>{
      $('#tCopy').onclick=()=>{navigator.clipboard.writeText(JSON.stringify(d,null,2));toast('disalin')};
    });
  },

  shell:()=>sheet('SHELL',`<div class="hint">Konsol perintah: <b>info</b>, <b>ip</b>, <b>bat</b>, <b>torch</b>, <b>open &lt;url&gt;</b>, <b>app &lt;package&gt;</b>, <b>vibrate</b>, <b>geo</b>, <b>say &lt;teks&gt;</b>, <b>ls</b>, <b>cat &lt;key&gt;</b>, <b>js &lt;kode&gt;</b></div>
    <pre class="mono" id="shOut">root@darkk1pl4y:~# </pre><input id="shIn" placeholder="perintah…">`,()=>{
    const i=$('#shIn'),o=$('#shOut');
    i.focus();
    i.onkeydown=async e=>{
      if(e.key!=='Enter')return;
      const c=i.value.trim();i.value='';o.textContent+=c+'\n';
      o.textContent+=await run(c)+'\nroot@darkk1pl4y:~# ';o.scrollTop=1e6;
    };
  }),

  keys:()=>sheet('API KEY',`<div class="hint">Key disimpan lokal di HP. Jangan masukkan key ke source code publik. Base URL OpenRouter: https://openrouter.ai/api/v1</div>
    <input id="kIn" type="password" autocomplete="off" placeholder="sk-or-v1-…" value="${esc(cfg().apiKey)}">
    <input id="bIn" type="url" placeholder="https://openrouter.ai/api/v1" value="${esc(cfg().base||'https://openrouter.ai/api/v1')}">
    <div class="row"><span class="dot ${cfg().apiKey?'live':''}"></span><span class="n" id="kStatus">${cfg().apiKey?'key tersimpan lokal':'API key belum diisi'}</span></div>
    <button class="btn" id="kSave">SIMPAN</button>
    <button class="btn ghost" id="kTest">TEST KONEKSI</button>
    <button class="btn ghost" id="kDel">HAPUS KEY</button>`,()=>{
    $('#kSave').onclick=()=>{
      const token=$('#kIn').value.trim().replace(/^Bearer\s+/i,'');
      const url=$('#bIn').value.trim().replace(/\/+$/,'');
      if(!token)return toast('isi API key OpenRouter dulu');
      if(!/^https:\/\//i.test(url))return toast('Base URL harus HTTPS');
      S.set('apiKey',token);S.set('base',url);
      $('#kStatus').textContent='key tersimpan lokal';
      toast('API key dan Base URL disimpan');refreshStatus();
    };
    $('#kTest').onclick=async()=>{
      const token=$('#kIn').value.trim().replace(/^Bearer\s+/i,'');
      const url=$('#bIn').value.trim().replace(/\/+$/,'');
      if(!token)return toast('isi API key dulu');
      if(!/^https:\/\//i.test(url))return toast('Base URL harus HTTPS');
      S.set('apiKey',token);S.set('base',url);
      $('#kStatus').textContent='menguji koneksi…';
      const btn=$('#kTest');btn.disabled=true;
      try{
        const a=await import('./ai.js');
        const result=await a.testConnection();
        $('#kStatus').textContent='TERHUBUNG · '+result.count+' model tersedia';
        toast('OpenRouter terhubung · '+result.count+' model',4000);refreshStatus();
      }catch(e){
        $('#kStatus').textContent='GAGAL · '+e.message;
        toast(e.message,6000);
      }finally{btn.disabled=false}
    };
    $('#kDel').onclick=()=>{S.del('apiKey');S.del('base');$('#kIn').value='';$('#kStatus').textContent='API key dihapus';toast('key lokal dihapus');refreshStatus()};
  }),

  sholat:()=>sheet('WAKTU SHOLAT',`<div class="hint">Ambil lokasi buat jadwal harian. Notifikasi butuh izin.</div>
    <button class="btn" id="pGo">ambil lokasi</button><pre class="mono" id="pOut"></pre>`,()=>{
    $('#pGo').onclick=async()=>{
      try{
        const p=await new Promise((r,j)=>navigator.geolocation.getCurrentPosition(r,j,{timeout:12000}));
        const r=await fetch(`https://api.aladhan.com/v1/timings/${Math.floor(Date.now()/1e3)}?latitude=${p.coords.latitude}&longitude=${p.coords.longitude}&method=20`);
        const j=await r.json();const t=j.data.timings;
        $('#pOut').textContent=['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(k=>`${k}: ${t[k]}`).join('\n');
      }catch(e){$('#pOut').textContent='gagal: '+e.message}
    };
  }),

  tts:()=>sheet('TEKS KE SUARA',`<textarea id="tIn" rows="5" placeholder="teks…"></textarea>
    <button class="btn" id="tSay">PUTAR</button>
    <button class="btn ghost" id="tDl">UNDUH MP3</button>`,()=>{
    $('#tSay').onclick=()=>window.__speak?.($('#tIn').value);
    $('#tDl').onclick=()=>dlTts($('#tIn').value);
  }),

  img:()=>sheet('BIKIN GAMBAR',`<textarea id="iIn" rows="4" placeholder="deskripsi gambar…"></textarea>
    <button class="btn" id="iGo">GENERATE</button><div id="iOut"></div>`,()=>{
    $('#iGo').onclick=async()=>{
      const p=$('#iIn').value.trim();if(!p)return;
      $('#iOut').innerHTML='<div class="hint">nggambar…</div>';
      const u=`https://image.pollinations.ai/prompt/${encodeURIComponent(p)}?width=1024&height=1024&nologo=true&seed=${Date.now()%99999}`;
      $('#iOut').innerHTML=`<img src="${u}" style="width:100%;border-radius:10px;margin-top:10px"><button class="btn ghost" id="iDl">unduh</button>`;
      $('#iDl').onclick=()=>location.href=u;
    };
  }),

  pdf:()=>sheet('BIKIN PDF',`<textarea id="pIn" rows="6" placeholder="isi dokumen / laporan…"></textarea>
    <button class="btn" id="pGo">BUAT PDF</button>`,()=>{
    $('#pGo').onclick=async()=>{
      const {jsPDF}=await import('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      const d=new jsPDF({unit:'pt',format:'a4'});
      d.setFont('helvetica');d.setFontSize(11);
      const lines=d.splitTextToSize($('#pIn').value||'-',480);
      let y=50;for(const l of lines){if(y>780){d.addPage();y=50}d.text(l,50,y);y+=15}
      d.save('darkk1pl4y.pdf');toast('pdf dibuat');
    };
  }),

  exif:()=>sheet('BACA METADATA','<div class="hint">Pilih foto. EXIF, kamera, koordinat, lalu reverse-geocode.</div><input type="file" id="eF" accept="image/*"><pre class="mono" id="eOut"></pre>',()=>{
    $('#eF').onchange=async e=>{
      const f=e.target.files[0];if(!f)return;
      $('#eOut').textContent='membaca…';
      try{
        const m=await import('https://esm.sh/exifr@7.1.3');
        const r=await (m.default||m).parse(f,{tiff:true,exif:true,gps:true,interop:true,ifd0:true});
        let out=JSON.stringify(r,null,2);
        if(r?.latitude&&r?.longitude){
          const g=await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${r.latitude}&lon=${r.longitude}`).then(x=>x.json()).catch(()=>null);
          out+=`\n\nKOORDINAT: ${r.latitude}, ${r.longitude}\nWILAYAH: ${g?.display_name||'-'}`;
        }
        $('#eOut').textContent=out;
      }catch(err){$('#eOut').textContent='gagal: '+err.message}
    };
  }),

  gh:()=>import('./github.js').then(g=>g.panel(sheet,close)),
  build:()=>import('./github.js').then(g=>g.buildPanel(sheet,close))
};

async function run(c){
  const [cmd,...rest]=c.split(' ');const arg=rest.join(' ');
  switch(cmd){
    case '':return '';
    case 'info':return (await device()).brand+' · '+navigator.userAgent.slice(0,60);
    case 'ip':return (await ip());
    case 'bat':return await battery();
    case 'geo':{const p=await new Promise((r,j)=>navigator.geolocation.getCurrentPosition(r,j,{timeout:12000}));
      return p.coords.latitude+', '+p.coords.longitude}
    case 'torch':await import('./agent.js').then(a=>a.torch());return 'ok';
    case 'vibrate':navigator.vibrate?.([200,80,200]);return 'ok';
    case 'open':window.open(arg,'_system');return 'buka '+arg;
    case 'app':location.href=`intent://#Intent;package=${arg};end`;return 'intent '+arg;
    case 'say':window.__speak?.(arg);return 'ok';
    case 'ls':return Object.keys(localStorage).join('\n')||'(kosong)';
    case 'cat':return localStorage.getItem(arg)||'(kosong)';
    case 'js':try{return String(await eval(`(async()=>{${arg}})()`))}catch(e){return 'err: '+e.message}
    default:return 'perintah nggak dikenal';
  }
}

export async function device(){
  const n=navigator,ua=n.userAgent,m=ua.match(/;\s*([^;)]+)\s*Build/);
  const d=n.deviceMemory,conn=n.connection||{};
  return{brand:(ua.match(/(Samsung|Xiaomi|Redmi|Oppo|Vivo|Realme|Infinix|Tecno|Huawei|Asus|OnePlus|Pixel|Motorola)/i)||['?'])[0],
    model:m?m[1].trim():'?',ua,platform:n.platform,
    cores:n.hardwareConcurrency,ramGB:d||'?',net:conn.effectiveType||'?',
    downlink:conn.downlink||'?',screen:`${screen.width}x${screen.height}@${devicePixelRatio}`,
    lang:n.language,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,ip:await ip(),battery:await battery()};
}
async function ip(){try{return (await fetch('https://api.ipify.org?format=json').then(r=>r.json())).ip}catch{return '?'}}
async function battery(){
  try{const b=await navigator.getBattery();return `${Math.round(b.level*100)}%${b.charging?' (cas)':''}`}catch{return '?'}
}

async function dlTts(text){
  if(!text.trim())return toast('teks kosong');
  toast('nyiapin audio…');
  const chunks=text.match(/[\s\S]{1,160}/g).slice(0,20);
  const bufs=[];
  for(const c of chunks){
    const u=`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=id&q=${encodeURIComponent(c)}`;
    try{bufs.push(await fetch('https://api.allorigins.win/raw?url='+encodeURIComponent(u)).then(r=>r.arrayBuffer()))}catch{}
  }
  if(!bufs.length)return toast('gagal ambil audio');
  const blob=new Blob(bufs,{type:'audio/mpeg'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='darkk1pl4y-tts.mp3';a.click();
}

export function refreshStatus(){
  const on=!!cfg().apiKey;
  $('#engTag').textContent='engine: '+(cfg().engine==='offline'?'offline':'online')+(on?' · key ok':' · key bawaan');
}
export function init(){
  document.querySelectorAll('#toolGrid button').forEach(b=>b.onclick=()=>PANELS[b.dataset.tool]?.());
  $('#sheetX').onclick=close;
  $('#sheet').onclick=e=>{if(e.target.id==='sheet')close()};
  refreshStatus();
}
