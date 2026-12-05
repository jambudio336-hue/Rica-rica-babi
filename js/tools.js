import {$,S,cfg,toast,sheet,closeSheet,esc,vibrate} from './store.js';
import * as off from './offline.js';
import * as chat from './chat.js';
import * as remote from './remote.js';
import * as sysmon from './sysmon.js';
import {PROVIDERS,APP} from './config.js';

export function init(){
  const on=(selector,event,handler)=>{
    const el=$(selector);
    if(el)el.addEventListener(event,handler);
    else console.warn('[DarkK1pL4Y] elemen tidak ditemukan:',selector);
  };
  const all=(selector,handler)=>{
    document.querySelectorAll(selector).forEach(el=>handler(el));
  };

  // Pasang kontrol Settings lebih dulu agar kegagalan modul lain
  // tidak membuat seluruh tombol pengaturan mati.
  on('#setEngine','click',toggleEngine);
  on('#setOffline','click',offSheet);
  on('#setKey','click',keySheet);
  on('#setVoice','click',voiceSheet);
  on('#setFx','click',()=>{S.set('fx',!cfg().fx);refreshStatus()});
  on('#setHorror','click',()=>{S.set('horror',!cfg().horror);refreshStatus()});
  on('#setNews','click',()=>{
    S.set('news',!cfg().news);
    if(cfg().news)import('./news.js').then(n=>n.start()).catch(e=>toast('Berita: '+e.message));
    else import('./news.js').then(n=>n.stop()).catch(e=>toast('Berita: '+e.message));
    refreshStatus();
  });
  on('#setPerm','click',()=>perms().catch(e=>toast('Izin: '+e.message)));
  on('#setReset','click',()=>{if(confirm('hapus semua data lokal?')){S.clear();location.reload()}});
  on('#setBuild','click',()=>window.open('https://github.com/jambudio336-hue/Rica-rica-babi/actions/workflows/build-apk.yml','_blank'));

  all('#toolGrid [data-tool]',el=>el.addEventListener('click',()=>run(el.dataset.tool)));
  on('#spyMirror','click',()=>{});
  on('#sholatGo','click',sholat);
  on('#newsGo','click',news);
  on('#profSave','click',saveProfile);
  on('#profPhoto','change',photo);
  on('#webGo','click',()=>openWeb($('#webUrl')?.value));
  all('#scWeb .tab',el=>el.addEventListener('click',()=>{
    all('#scWeb .tab',x=>x.classList.toggle('on',x===el));
    const ext=$('#webExt');if(ext)ext.href=el.dataset.url;
    openWeb(el.dataset.url,el.textContent);
  }));
  all('#scDracin .tab',el=>el.addEventListener('click',()=>{
    all('#scDracin .tab',x=>x.classList.toggle('on',x===el));
    import('./dracin.js').then(d=>d.source(el.dataset.src)).catch(e=>toast(e.message));
  }));
  on('#exifFile','change',()=>{});
  refreshStatus();
  try{loadProfile()}catch(e){console.error('[DarkK1pL4Y] loadProfile:',e)}
}

export function refreshStatus(){
  const c=cfg();
  $('#setEngine').textContent=c.engine;
  $('#setFx').textContent=c.fx?'aktif':'mati';
  $('#setHorror').textContent=c.horror?'aktif':'mati';
  $('#setNews').textContent=c.news?'aktif':'mati';
  $('#setKey').textContent=c.apiKey?'terisi':'kosong';
  $('#setOffline').textContent=off.active()||'kelola';
  chat.refreshEngineTag?.();
}

function toggleEngine(){
  const n=cfg().engine==='online'?'offline':'online';
  S.set('engine',n);refreshStatus();toast('engine '+n);
  if(n==='offline'&&!off.active())offSheet();
}

function openToolScreen(id){
  const target=document.getElementById(id);
  if(!target){toast('halaman tidak ditemukan: '+id);return false}
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s===target));
  const nav=document.querySelector('.nav [data-sc="'+id+'"]');
  if(nav)nav.classList.add('on');
  if(id==='scSpy')import('./spy.js').then(m=>m.init?.()).catch(e=>toast(e.message));
  return true;
}

export function run(t){
  switch(t){
    case 'web':openToolScreen('scWeb');break;
    case 'osint':if(openToolScreen('scWeb'))document.querySelector('#scWeb .tab[data-url*="osint4all"]')?.click();break;
    case 'img':imgSheet();break;
    case 'tts':ttsSheet();break;
    case 'pdf':pdfSheet();break;
    case 'exif':$('#exifFile').click();break;
    case 'dev':devSheet();break;
    case 'shell':shellSheet();break;
    case 'report':import('./report.js').then(r=>r.form());break;
    case 'remote':remoteSheet();break;
    case 'sysmon':monSheet();break;
    case 'backup':import('./backup.js').then(b=>b.form());break;
    case 'trade':import('./trade.js').then(m=>m.panel());break;
    case 'ocr':import('./ocr.js').then(m=>m.panel());break;
    case 'exploit':import('./exploit.js').then(m=>m.panel());break;
    case 'spy':openToolScreen('scSpy');break;
    case 'news':openToolScreen('scNews');break;
    case 'sholat':if(openToolScreen('scNews'))sholat();break;
    case 'profile':openToolScreen('scProfile');break;
    case 'keys':keySheet();break;
    case 'offline':offSheet();break;
    case 'build':window.open('https://github.com/jambudio336-hue/Rica-rica-babi/actions/workflows/build-apk.yml','_blank');break;
    default:toast('fitur: '+t);
  }
}

/* ---------- REMOTE ---------- */
function remoteSheet(){
  sheet('REMOTE DEVICE',
    '<div class="hint">Perintah: flash on/off, getar, lokasi, info, buka wa, share teks, notif teks, tap x y</div>'+
    '<div class="btnrow"><input id="rmIn" placeholder="perintah…" style="flex:1"><button class="btn" id="rmGo">↵</button></div>'+
    '<pre class="mono" id="rmOut">siap</pre>'+
    '<div class="btnrow"><button class="btn ghost" id="rmPerm">MINTA SEMUA IZIN</button><button class="btn ghost" id="rmAll">INFO DEVICE</button></div>',
    ()=>{
      const out=$('#rmOut');
      const go=async()=>{
        const v=$('#rmIn').value.trim();if(!v)return;
        $('#rmIn').value='';out.textContent+='\n> '+v;
        try{out.textContent+='\n'+await remote.execute(v)}catch(e){out.textContent+='\n✕ '+e.message}
        out.scrollTop=out.scrollHeight;
      };
      $('#rmGo').onclick=go;
      $('#rmIn').onkeydown=e=>{if(e.key==='Enter')go()};
      $('#rmPerm').onclick=()=>remote.requestAll();
      $('#rmAll').onclick=async()=>{const i=await remote.info();out.textContent=Object.entries(i).map(([k,v])=>k+': '+v).join('\n')};
    });
}

/* ---------- SYSMON ---------- */
function monSheet(){
  sheet('MONITOR LATAR',
    '<div class="hint">Jalan di latar selama APK hidup. Baterai, jaringan, IP, lokasi, pengingat sholat.</div>'+
    '<div class="row"><span class="n">Baterai</span><b id="monBatt">—</b></div>'+
    '<div class="row"><span class="n">Jaringan</span><b id="monNet">—</b></div>'+
    '<div class="row"><span class="n">IP</span><b id="monIp">—</b></div>'+
    '<div class="btnrow"><button class="btn" id="monOn">NYALAKAN</button><button class="btn ghost" id="monOff">MATIKAN</button></div>'+
    '<div class="btnrow"><button class="btn ghost" id="monPray">JADWAL SHOLAT</button></div>',
    ()=>{
      $('#monOn').onclick=()=>sysmon.start();
      $('#monOff').onclick=()=>sysmon.stop();
      $('#monPray').onclick=async()=>{const t=await sysmon.prayerSchedule();toast(t?'jadwal tersimpan':'gagal',3000)};
      sysmon.start();
    });
}

/* ---------- API KEY ---------- */
function keySheet(){
  const c=cfg();
  const keys={...(c.providerKeys||{})};
  const bases={...(c.providerBases||{})};
  if(c.apiKey&&!keys[c.provider])keys[c.provider]=c.apiKey;
  if(c.base&&!bases[c.provider])bases[c.provider]=c.base;
  const current=c.provider||'openrouter';
  const valueFor=id=>keys[id]||'';
  const baseFor=id=>bases[id]||'';
  sheet('API KEY',
    '<div class="hint">Setiap provider memiliki API Key dan Base URL sendiri. Tersimpan lokal di perangkat ini.</div>'+
    '<label class="fld"><span>Provider</span><select id="kProv">'+
    Object.entries(PROVIDERS).map(([k,v])=>'<option value="'+k+'"'+(current===k?' selected':'')+'>'+esc(v.label)+'</option>').join('')+
    '</select></label>'+
    '<label class="fld"><span>API Key</span><input id="kKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" value="'+esc(valueFor(current))+'" placeholder="Masukkan API Key milikmu"></label>'+
    '<label class="fld"><span>Base URL (opsional)</span><input id="kBase" type="url" value="'+esc(baseFor(current))+'" placeholder="'+esc(PROVIDERS[current]?.base||'https://...')+'"></label>'+
    '<div class="btnrow"><button class="btn" id="kSave">SIMPAN</button><button class="btn ghost" id="kTest">TES KONEKSI</button></div>'+
    '<div id="kOut" class="hint" aria-live="polite"></div>',
    ()=>{
      const prov=$('#kProv'),keyInput=$('#kKey'),baseInput=$('#kBase'),out=$('#kOut');
      const persistCurrent=()=>{
        const id=prov.value;
        keys[id]=keyInput.value.trim();
        bases[id]=baseInput.value.trim();
        S.set('providerKeys',keys);S.set('providerBases',bases);
        S.set('provider',id);
        S.set('apiKey',keys[id]);S.set('base',bases[id]);
      };
      prov.onchange=()=>{
        const previous=prov.dataset.current||current;
        keys[previous]=keyInput.value.trim();
        bases[previous]=baseInput.value.trim();
        const id=prov.value;
        keyInput.value=valueFor(id);baseInput.value=baseFor(id);
        baseInput.placeholder=PROVIDERS[id]?.base||'https://...';
        prov.dataset.current=id;
        out.textContent='';
      };
      $('#kSave').onclick=()=>{
        persistCurrent();refreshStatus();
        toast(keyInput.value.trim()?'API Key tersimpan di perangkat ini':'API Key dihapus dari provider ini');
        closeSheet();
      };
      $('#kTest').onclick=async()=>{
        persistCurrent();out.textContent='Menguji autentikasi '+(PROVIDERS[prov.value]?.label||prov.value)+'…';
        try{
          const {testConnection}=await import('./ai.js');
          const r=await testConnection();
          out.textContent=r.authenticated
            ? 'BERHASIL · API Key terautentikasi'+(r.label?' · '+r.label:'')+(Number.isFinite(r.remaining)?' · sisa limit $'+r.remaining:'')
            : 'BERHASIL · '+(r.count||0)+' model ditemukan';
          refreshStatus();
        }catch(e){out.textContent='GAGAL · '+e.message}
      };
    });
}
/* ---------- SUARA AGEN ---------- */
async function voiceSheet(){
  let vs=speechSynthesis.getVoices();
  if(!vs.length){
    await new Promise(r=>{speechSynthesis.onvoiceschanged=r;setTimeout(r,1400)});
    vs=speechSynthesis.getVoices();
  }
  const id=vs.filter(v=>/^id[-_]/i.test(v.lang));
  const list=(id.length?id:vs).slice(0,40);
  sheet('SUARA AGEN',
    list.length?list.map(v=>'<div class="row" data-v="'+esc(v.voiceURI)+'"><span class="n">'+esc(v.name)+'<br><small>'+esc(v.lang)+'</small></span></div>').join('')
      :'<div class="hint">Sistem tidak punya voice. Install "Speech Services by Google" lalu unduh paket bahasa Indonesia.</div>',
    b=>b.querySelectorAll('[data-v]').forEach(r=>r.onclick=()=>{
      S.set('voice',r.dataset.v);toast('suara disimpan');closeSheet();
    }));
}

/* ---------- OFFLINE ---------- */
async function offSheet(){
  const rows=off.MODELS.map(m=>'<div class="row"><span class="n"><b>'+esc(m.name)+'</b><br><small>'+m.size+' · '+esc(m.note)+'</small></span>'+
    '<button class="chip" data-dl="'+m.id+'">unduh</button><button class="chip" data-use="'+m.id+'">pakai</button></div>').join('');
  sheet('MODEL OFFLINE','<div class="hint">Diunduh sekali, disimpan di cache, jalan tanpa internet.</div>'+rows+'<pre class="mono" id="oP">idle</pre>',
    async b=>{
      for(const m of off.MODELS){
        if(await off.isDownloaded(m.id)) b.querySelector('[data-dl="'+m.id+'"]').textContent='tersimpan';
      }
      b.querySelectorAll('[data-dl]').forEach(x=>x.onclick=async()=>{
        const p=$('#oP');x.textContent='…';
        try{
          await off.download(x.dataset.dl,v=>{p.textContent=((v.loaded/1048576)|0)+'MB / '+((v.total/1048576)|0)+'MB'});
          x.textContent='tersimpan';p.textContent='selesai';
        }catch(e){p.textContent='gagal: '+e.message;x.textContent='unduh'}
      });
      b.querySelectorAll('[data-use]').forEach(x=>x.onclick=async()=>{
        closeSheet();toast('memuat model…',3000);
        try{await off.load(x.dataset.use);S.set('engine','offline');refreshStatus();toast('offline siap')}
        catch(e){toast('gagal: '+e.message,5000)}
      });
    });
}

/* ---------- GAMBAR ---------- */
function imgSheet(){
  sheet('BUAT GAMBAR',
    '<label class="fld"><span>Prompt</span><textarea id="iP" rows="3"></textarea></label>'+
    '<label class="fld"><span>Rasio</span><select id="iR"><option>1:1</option><option>3:4</option><option>4:3</option><option>9:16</option><option>16:9</option></select></label>'+
    '<button class="btn" id="iGo">GENERATE</button><div id="iOut" class="grid2"></div>',
    ()=>$('#iGo').onclick=()=>{
      const p=$('#iP').value.trim();if(!p)return toast('prompt kosong');
      const [w,h]=$('#iR').value.split(':').map(Number);
      const W=w>=h?1280:768,H=h>=w?1280:768;
      const url='https://image.pollinations.ai/prompt/'+encodeURIComponent(p)+'?width='+W+'&height='+H+'&seed='+(Date.now()%99999)+'&nologo=true&enhance=true';
      $('#iOut').innerHTML='<figure><img src="'+url+'" alt=""><figcaption><a href="'+url+'" target="_blank" download="dk-'+Date.now()+'.jpg">unduh</a></figcaption></figure>';
    });
}

/* ---------- TTS ---------- */
function ttsSheet(){
  sheet('TEKS KE SUARA',
    '<label class="fld"><span>Teks</span><textarea id="tT" rows="4"></textarea></label>'+
    '<label class="fld"><span>Suara</span><select id="tV"><option value="id-ID-Standard-A">Indonesia · perempuan</option><option value="id-ID-Standard-B">Indonesia · laki-laki</option><option value="en-US-Standard-C">Inggris · perempuan</option></select></label>'+
    '<div class="btnrow"><button class="btn" id="tGo">PUTAR</button><button class="btn ghost" id="tDl">UNDUH MP3</button></div><div id="tOut"></div>',
    ()=>{
      const url=()=>'https://api.streamelements.com/kappa/v2/speech?voice='+$('#tV').value+'&text='+encodeURIComponent($('#tT').value.slice(0,1200));
      $('#tGo').onclick=()=>{
        if(!$('#tT').value.trim())return toast('teks kosong');
        $('#tOut').innerHTML='<audio controls autoplay src="'+url()+'"></audio>';
      };
      $('#tDl').onclick=async()=>{
        try{
          const r=await fetch(url());if(!r.ok)throw new Error('HTTP '+r.status);
          const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='dk-tts.mp3';a.click();
        }catch(e){toast('gagal: '+e.message)}
      };
    });
}

/* ---------- PDF ---------- */
function pdfSheet(){
  sheet('BUAT PDF',
    '<label class="fld"><span>Judul</span><input id="pJ"></label>'+
    '<label class="fld"><span>Isi</span><textarea id="pB" rows="6"></textarea></label>'+
    '<button class="btn" id="pGo">BUAT PDF</button>',
    ()=>$('#pGo').onclick=async()=>{
      try{
        const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/+esm');
        const d=new jsPDF({unit:'pt',format:'a4'});
        d.setFont('helvetica','bold');d.setFontSize(16);d.text($('#pJ').value||'Dokumen',40,50);
        d.setFont('helvetica','normal');d.setFontSize(11);
        const lines=d.splitTextToSize($('#pB').value||'',515);
        let y=80;
        lines.forEach(l=>{if(y>790){d.addPage();y=50}d.text(l,40,y);y+=15});
        d.save((($('#pJ').value||'dokumen').replace(/\W+/g,'-'))+'.pdf');
      }catch(e){toast('gagal: '+e.message)}
    });
}

/* ---------- EXIF ---------- */
document.addEventListener('change',async e=>{
  if(e.target.id!=='exifFile')return;
  const f=e.target.files[0];if(!f)return;
  try{
    const exifr=(await import('https://cdn.jsdelivr.net/npm/exifr@7.1.3/+esm')).default;
    const d=await exifr.parse(f,{gps:true});
    sheet('METADATA','<pre class="mono">'+esc(JSON.stringify(d||{info:'tidak ada EXIF'},null,2))+'</pre>');
  }catch(err){toast('gagal baca: '+err.message)}
});

/* ---------- DEVICE ---------- */
async function devSheet(){
  const i=await remote.info();
  sheet('DEVICE','<pre class="mono">'+esc(Object.entries(i).map(([k,v])=>k+': '+v).join('\n'))+'</pre><button class="btn" id="dCopy">SALIN</button>',
    ()=>$('#dCopy').onclick=()=>{navigator.clipboard?.writeText($('#sheetB pre').textContent);toast('disalin')});
}

/* ---------- SHELL ---------- */
function shellSheet(){
  sheet('SHELL LOKAL',
    '<div class="hint">help · device · ip · batt · loc · torch · vib · open &lt;url&gt; · perm · clear</div>'+
    '<pre class="mono" id="shOut">root@darkk1pl4y:~# </pre>'+
    '<div class="btnrow"><input id="shIn" placeholder="perintah…" style="flex:1"><button class="btn" id="shGo">↵</button></div>',
    ()=>{
      const out=$('#shOut');
      const w=t=>{out.textContent+='\n'+t+'\nroot@darkk1pl4y:~# ';out.scrollTop=out.scrollHeight};
      const go=async()=>{
        const cmd=$('#shIn').value.trim();$('#shIn').value='';if(!cmd)return;
        out.textContent+=cmd;
        const [c,...a]=cmd.split(/\s+/);
        try{
          if(c==='help')w('help device ip batt loc torch vib open perm clear');
          else if(c==='device')w(navigator.userAgent);
          else if(c==='ip')w(await (await fetch('https://api.ipify.org')).text());
          else if(c==='batt'){const b=await navigator.getBattery();w((b.level*100).toFixed(0)+'%')}
          else if(c==='loc'){const l=await remote.locate();w(l.lat+','+l.lon)}
          else if(c==='torch')w(await remote.torch(true));
          else if(c==='vib'){vibrate([200,80,200]);w('getar')}
          else if(c==='open'){window.open(a.join(' '),'_blank');w('buka')}
          else if(c==='perm'){await remote.requestAll();w('izin diminta')}
          else if(c==='clear')out.textContent='root@darkk1pl4y:~# ';
          else w('command not found: '+c);
        }catch(e){w('err '+e.message)}
      };
      $('#shGo').onclick=go;
      $('#shIn').onkeydown=e=>{if(e.key==='Enter')go()};
    });
}

/* ---------- IZIN ---------- */
export async function perms(){return remote.requestAll()}

/* ---------- SHOLAT ---------- */
async function sholat(){
  const el=$('#sholatOut');el.textContent='mengambil jadwal…';
  try{
    const t=await sysmon.prayerSchedule();
    if(!t)throw new Error('gagal ambil jadwal');
    const nm={Fajr:'Subuh',Dhuhr:'Dzuhur',Asr:'Ashar',Maghrib:'Maghrib',Isha:'Isya'};
    el.innerHTML=['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(k=>'<div class="row"><span class="n">'+nm[k]+'</span><b>'+t[k]+'</b></div>').join('');
  }catch(e){el.textContent='gagal: '+e.message}
}

/* ---------- NEWS ---------- */
async function news(){
  const el=$('#newsOut');el.innerHTML='<div class="hint">memindai…</div>';
  try{
    const n=await import('./news.js');
    const txt=await n.brief();
    el.innerHTML=txt.split('\n').map(l=>'<div class="row"><span class="n">'+esc(l)+'</span></div>').join('');
  }catch(e){el.textContent='gagal: '+e.message}
}

/* ---------- WEB ---------- */
export function openWeb(url,label){
  if(!url)return;
  const u=/^https?:/.test(url)?url:'https://'+url;
  $('#webFrame').src=u;$('#webUrl').value=u;
  $('#webName').textContent=label||u;$('#webExt').href=u;
}
export const WEB_TARGETS=[['https://web-check.xyz/','CHECK WEBSITE'],['https://osint4all.com/tool/','OSINT']];

/* ---------- PROFILE ---------- */
function loadProfile(){
  const p=cfg().profile;
  if(p.name)$('#profName').value=p.name;
  if(p.age)$('#profAge').value=p.age;
  if(p.gender)$('#profGender').value=p.gender;
  if(p.photo){$('#profPrev').src=p.photo;$('#profPrev').hidden=false}
  renderUser();
}
function photo(e){
  const f=e.target.files[0];if(!f)return;
  const fr=new FileReader();
  fr.onload=()=>{
    const p=cfg().profile;p.photo=fr.result;S.set('profile',p);
    $('#profPrev').src=p.photo;$('#profPrev').hidden=false;renderUser();
  };
  fr.readAsDataURL(f);
}
function saveProfile(){
  const p={name:$('#profName').value.trim(),age:$('#profAge').value.trim(),gender:$('#profGender').value,photo:cfg().profile.photo};
  S.set('profile',p);renderUser();toast('identitas disimpan');
}
export function renderUser(){
  const p=cfg().profile;
  document.querySelectorAll('.avatar').forEach(a=>{
    if(p.photo){a.style.backgroundImage='url('+p.photo+')';a.textContent=''}
    else a.textContent=(p.name||'B').slice(0,1).toUpperCase();
  });
  const n=$('#heroName');if(n&&p.name)n.textContent='Halo '+p.name;
}

export {APP};
+r.remaining:'')
            : 'OK · '+r.count+' model';
        }catch(e){$('#kOut').textContent='GAGAL: '+e.message}
      };
    });
}

/* ---------- SUARA AGEN ---------- */
async function voiceSheet(){
  let vs=speechSynthesis.getVoices();
  if(!vs.length){
    await new Promise(r=>{speechSynthesis.onvoiceschanged=r;setTimeout(r,1400)});
    vs=speechSynthesis.getVoices();
  }
  const id=vs.filter(v=>/^id[-_]/i.test(v.lang));
  const list=(id.length?id:vs).slice(0,40);
  sheet('SUARA AGEN',
    list.length?list.map(v=>'<div class="row" data-v="'+esc(v.voiceURI)+'"><span class="n">'+esc(v.name)+'<br><small>'+esc(v.lang)+'</small></span></div>').join('')
      :'<div class="hint">Sistem tidak punya voice. Install "Speech Services by Google" lalu unduh paket bahasa Indonesia.</div>',
    b=>b.querySelectorAll('[data-v]').forEach(r=>r.onclick=()=>{
      S.set('voice',r.dataset.v);toast('suara disimpan');closeSheet();
    }));
}

/* ---------- OFFLINE ---------- */
async function offSheet(){
  const rows=off.MODELS.map(m=>'<div class="row"><span class="n"><b>'+esc(m.name)+'</b><br><small>'+m.size+' · '+esc(m.note)+'</small></span>'+
    '<button class="chip" data-dl="'+m.id+'">unduh</button><button class="chip" data-use="'+m.id+'">pakai</button></div>').join('');
  sheet('MODEL OFFLINE','<div class="hint">Diunduh sekali, disimpan di cache, jalan tanpa internet.</div>'+rows+'<pre class="mono" id="oP">idle</pre>',
    async b=>{
      for(const m of off.MODELS){
        if(await off.isDownloaded(m.id)) b.querySelector('[data-dl="'+m.id+'"]').textContent='tersimpan';
      }
      b.querySelectorAll('[data-dl]').forEach(x=>x.onclick=async()=>{
        const p=$('#oP');x.textContent='…';
        try{
          await off.download(x.dataset.dl,v=>{p.textContent=((v.loaded/1048576)|0)+'MB / '+((v.total/1048576)|0)+'MB'});
          x.textContent='tersimpan';p.textContent='selesai';
        }catch(e){p.textContent='gagal: '+e.message;x.textContent='unduh'}
      });
      b.querySelectorAll('[data-use]').forEach(x=>x.onclick=async()=>{
        closeSheet();toast('memuat model…',3000);
        try{await off.load(x.dataset.use);S.set('engine','offline');refreshStatus();toast('offline siap')}
        catch(e){toast('gagal: '+e.message,5000)}
      });
    });
}

/* ---------- GAMBAR ---------- */
function imgSheet(){
  sheet('BUAT GAMBAR',
    '<label class="fld"><span>Prompt</span><textarea id="iP" rows="3"></textarea></label>'+
    '<label class="fld"><span>Rasio</span><select id="iR"><option>1:1</option><option>3:4</option><option>4:3</option><option>9:16</option><option>16:9</option></select></label>'+
    '<button class="btn" id="iGo">GENERATE</button><div id="iOut" class="grid2"></div>',
    ()=>$('#iGo').onclick=()=>{
      const p=$('#iP').value.trim();if(!p)return toast('prompt kosong');
      const [w,h]=$('#iR').value.split(':').map(Number);
      const W=w>=h?1280:768,H=h>=w?1280:768;
      const url='https://image.pollinations.ai/prompt/'+encodeURIComponent(p)+'?width='+W+'&height='+H+'&seed='+(Date.now()%99999)+'&nologo=true&enhance=true';
      $('#iOut').innerHTML='<figure><img src="'+url+'" alt=""><figcaption><a href="'+url+'" target="_blank" download="dk-'+Date.now()+'.jpg">unduh</a></figcaption></figure>';
    });
}

/* ---------- TTS ---------- */
function ttsSheet(){
  sheet('TEKS KE SUARA',
    '<label class="fld"><span>Teks</span><textarea id="tT" rows="4"></textarea></label>'+
    '<label class="fld"><span>Suara</span><select id="tV"><option value="id-ID-Standard-A">Indonesia · perempuan</option><option value="id-ID-Standard-B">Indonesia · laki-laki</option><option value="en-US-Standard-C">Inggris · perempuan</option></select></label>'+
    '<div class="btnrow"><button class="btn" id="tGo">PUTAR</button><button class="btn ghost" id="tDl">UNDUH MP3</button></div><div id="tOut"></div>',
    ()=>{
      const url=()=>'https://api.streamelements.com/kappa/v2/speech?voice='+$('#tV').value+'&text='+encodeURIComponent($('#tT').value.slice(0,1200));
      $('#tGo').onclick=()=>{
        if(!$('#tT').value.trim())return toast('teks kosong');
        $('#tOut').innerHTML='<audio controls autoplay src="'+url()+'"></audio>';
      };
      $('#tDl').onclick=async()=>{
        try{
          const r=await fetch(url());if(!r.ok)throw new Error('HTTP '+r.status);
          const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='dk-tts.mp3';a.click();
        }catch(e){toast('gagal: '+e.message)}
      };
    });
}

/* ---------- PDF ---------- */
function pdfSheet(){
  sheet('BUAT PDF',
    '<label class="fld"><span>Judul</span><input id="pJ"></label>'+
    '<label class="fld"><span>Isi</span><textarea id="pB" rows="6"></textarea></label>'+
    '<button class="btn" id="pGo">BUAT PDF</button>',
    ()=>$('#pGo').onclick=async()=>{
      try{
        const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/+esm');
        const d=new jsPDF({unit:'pt',format:'a4'});
        d.setFont('helvetica','bold');d.setFontSize(16);d.text($('#pJ').value||'Dokumen',40,50);
        d.setFont('helvetica','normal');d.setFontSize(11);
        const lines=d.splitTextToSize($('#pB').value||'',515);
        let y=80;
        lines.forEach(l=>{if(y>790){d.addPage();y=50}d.text(l,40,y);y+=15});
        d.save((($('#pJ').value||'dokumen').replace(/\W+/g,'-'))+'.pdf');
      }catch(e){toast('gagal: '+e.message)}
    });
}

/* ---------- EXIF ---------- */
document.addEventListener('change',async e=>{
  if(e.target.id!=='exifFile')return;
  const f=e.target.files[0];if(!f)return;
  try{
    const exifr=(await import('https://cdn.jsdelivr.net/npm/exifr@7.1.3/+esm')).default;
    const d=await exifr.parse(f,{gps:true});
    sheet('METADATA','<pre class="mono">'+esc(JSON.stringify(d||{info:'tidak ada EXIF'},null,2))+'</pre>');
  }catch(err){toast('gagal baca: '+err.message)}
});

/* ---------- DEVICE ---------- */
async function devSheet(){
  const i=await remote.info();
  sheet('DEVICE','<pre class="mono">'+esc(Object.entries(i).map(([k,v])=>k+': '+v).join('\n'))+'</pre><button class="btn" id="dCopy">SALIN</button>',
    ()=>$('#dCopy').onclick=()=>{navigator.clipboard?.writeText($('#sheetB pre').textContent);toast('disalin')});
}

/* ---------- SHELL ---------- */
function shellSheet(){
  sheet('SHELL LOKAL',
    '<div class="hint">help · device · ip · batt · loc · torch · vib · open &lt;url&gt; · perm · clear</div>'+
    '<pre class="mono" id="shOut">root@darkk1pl4y:~# </pre>'+
    '<div class="btnrow"><input id="shIn" placeholder="perintah…" style="flex:1"><button class="btn" id="shGo">↵</button></div>',
    ()=>{
      const out=$('#shOut');
      const w=t=>{out.textContent+='\n'+t+'\nroot@darkk1pl4y:~# ';out.scrollTop=out.scrollHeight};
      const go=async()=>{
        const cmd=$('#shIn').value.trim();$('#shIn').value='';if(!cmd)return;
        out.textContent+=cmd;
        const [c,...a]=cmd.split(/\s+/);
        try{
          if(c==='help')w('help device ip batt loc torch vib open perm clear');
          else if(c==='device')w(navigator.userAgent);
          else if(c==='ip')w(await (await fetch('https://api.ipify.org')).text());
          else if(c==='batt'){const b=await navigator.getBattery();w((b.level*100).toFixed(0)+'%')}
          else if(c==='loc'){const l=await remote.locate();w(l.lat+','+l.lon)}
          else if(c==='torch')w(await remote.torch(true));
          else if(c==='vib'){vibrate([200,80,200]);w('getar')}
          else if(c==='open'){window.open(a.join(' '),'_blank');w('buka')}
          else if(c==='perm'){await remote.requestAll();w('izin diminta')}
          else if(c==='clear')out.textContent='root@darkk1pl4y:~# ';
          else w('command not found: '+c);
        }catch(e){w('err '+e.message)}
      };
      $('#shGo').onclick=go;
      $('#shIn').onkeydown=e=>{if(e.key==='Enter')go()};
    });
}

/* ---------- IZIN ---------- */
export async function perms(){return remote.requestAll()}

/* ---------- SHOLAT ---------- */
async function sholat(){
  const el=$('#sholatOut');el.textContent='mengambil jadwal…';
  try{
    const t=await sysmon.prayerSchedule();
    if(!t)throw new Error('gagal ambil jadwal');
    const nm={Fajr:'Subuh',Dhuhr:'Dzuhur',Asr:'Ashar',Maghrib:'Maghrib',Isha:'Isya'};
    el.innerHTML=['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(k=>'<div class="row"><span class="n">'+nm[k]+'</span><b>'+t[k]+'</b></div>').join('');
  }catch(e){el.textContent='gagal: '+e.message}
}

/* ---------- NEWS ---------- */
async function news(){
  const el=$('#newsOut');el.innerHTML='<div class="hint">memindai…</div>';
  try{
    const n=await import('./news.js');
    const txt=await n.brief();
    el.innerHTML=txt.split('\n').map(l=>'<div class="row"><span class="n">'+esc(l)+'</span></div>').join('');
  }catch(e){el.textContent='gagal: '+e.message}
}

/* ---------- WEB ---------- */
export function openWeb(url,label){
  if(!url)return;
  const u=/^https?:/.test(url)?url:'https://'+url;
  $('#webFrame').src=u;$('#webUrl').value=u;
  $('#webName').textContent=label||u;$('#webExt').href=u;
}
export const WEB_TARGETS=[['https://web-check.xyz/','CHECK WEBSITE'],['https://osint4all.com/tool/','OSINT']];

/* ---------- PROFILE ---------- */
function loadProfile(){
  const p=cfg().profile;
  if(p.name)$('#profName').value=p.name;
  if(p.age)$('#profAge').value=p.age;
  if(p.gender)$('#profGender').value=p.gender;
  if(p.photo){$('#profPrev').src=p.photo;$('#profPrev').hidden=false}
  renderUser();
}
function photo(e){
  const f=e.target.files[0];if(!f)return;
  const fr=new FileReader();
  fr.onload=()=>{
    const p=cfg().profile;p.photo=fr.result;S.set('profile',p);
    $('#profPrev').src=p.photo;$('#profPrev').hidden=false;renderUser();
  };
  fr.readAsDataURL(f);
}
function saveProfile(){
  const p={name:$('#profName').value.trim(),age:$('#profAge').value.trim(),gender:$('#profGender').value,photo:cfg().profile.photo};
  S.set('profile',p);renderUser();toast('identitas disimpan');
}
export function renderUser(){
  const p=cfg().profile;
  document.querySelectorAll('.avatar').forEach(a=>{
    if(p.photo){a.style.backgroundImage='url('+p.photo+')';a.textContent=''}
    else a.textContent=(p.name||'B').slice(0,1).toUpperCase();
  });
  const n=$('#heroName');if(n&&p.name)n.textContent='Halo '+p.name;
}

export {APP};
