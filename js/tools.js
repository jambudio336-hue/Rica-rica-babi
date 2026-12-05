import {$,S,cfg,toast,sheet,closeSheet,esc,vibrate} from './store.js';
import * as off from './offline.js';
import * as chat from './chat.js';
import {PROVIDERS,APP} from './config.js';

export function init(){
  document.querySelectorAll('#toolGrid [data-tool]').forEach(b=>b.onclick=()=>run(b.dataset.tool));
  $('#sholatGo').onclick=sholat;
  $('#newsGo').onclick=news;
  $('#profSave').onclick=saveProfile;
  $('#profPhoto').onchange=photo;
  $('#webGo').onclick=()=>openWeb($('#webUrl').value);
  document.querySelectorAll('#scWeb .tab').forEach(t=>t.onclick=()=>openWeb(t.dataset.url,t.textContent));
  document.querySelectorAll('#scDracin .tab').forEach(t=>t.onclick=()=>{
    document.querySelectorAll('#scDracin .tab').forEach(x=>x.classList.toggle('on',x===t));
    import('./dracin.js').then(d=>d.source(t.dataset.src));
  });
  $('#setEngine').onclick=toggleEngine;
  $('#setOffline').onclick=offSheet;
  $('#setKey').onclick=keySheet;
  $('#setVoice').onclick=voiceSheet;
  $('#setFx').onclick=()=>{S.set('fx',!cfg().fx);refreshStatus();toast('suara '+(cfg().fx?'aktif':'mati'))};
  $('#setHorror').onclick=()=>{S.set('horror',!cfg().horror);refreshStatus()};
  $('#setNews').onclick=()=>{S.set('news',!cfg().news);refreshStatus()};
  $('#setPerm').onclick=perms;
  $('#setReset').onclick=()=>{if(confirm('hapus semua data lokal?')){S.clear();location.reload()}};
  $('#setBuild').onclick=()=>window.open('https://github.com/jambudio336-hue/Rica-rica-babi/actions/workflows/build-apk.yml','_blank');
  refreshStatus();loadProfile();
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

function run(t){
  switch(t){
    case 'web':document.querySelector('.nav [data-sc="scWeb"]').click();break;
    case 'osint':document.querySelector('.nav [data-sc="scWeb"]').click();document.querySelector('#scWeb .tab[data-url*="osint4all"]').click();break;
    case 'img':imgSheet();break;
    case 'tts':ttsSheet();break;
    case 'pdf':pdfSheet();break;
    case 'exif':$('#exifFile').click();break;
    case 'dev':devSheet();break;
    case 'shell':shellSheet();break;
    case 'news':document.querySelector('.nav [data-sc="scNews"]').click();break;
    case 'sholat':document.querySelector('.nav [data-sc="scNews"]').click();sholat();break;
    case 'profile':document.querySelector('.nav [data-sc="scProfile"]').click();break;
    case 'keys':keySheet();break;
    case 'offline':offSheet();break;
    case 'build':window.open('https://github.com/jambudio336-hue/Rica-rica-babi/actions/workflows/build-apk.yml','_blank');break;
    default:toast('fitur: '+t);
  }
}

/* ---------- API KEY ---------- */
function keySheet(){
  const c=cfg();
  sheet('API KEY',`
    <div class="hint">Key disimpan di localStorage device lo, tidak dikirim ke mana pun selain provider yang lo pilih.</div>
    <label class="fld"><span>Provider</span><select id="kProv">${Object.entries(PROVIDERS).map(([k,v])=>`<option value="${k}" ${c.provider===k?'selected':''}>${esc(v.label)}</option>`).join('')}</select></label>
    <label class="fld"><span>API Key</span><input id="kKey" type="password" value="${esc(c.apiKey)}" placeholder="sk-..."></label>
    <label class="fld"><span>Base URL (opsional)</span><input id="kBase" value="${esc(c.base)}" placeholder="https://.../v1"></label>
    <div class="btnrow"><button class="btn" id="kSave">SIMPAN</button><button class="btn ghost" id="kTest">TES</button></div>
    <div id="kOut" class="hint"></div>`,
    b=>{
      const grab=()=>{S.set('provider',$('#kProv').value);S.set('apiKey',$('#kKey').value.trim());S.set('base',$('#kBase').value.trim())};
      $('#kSave').onclick=()=>{grab();refreshStatus();toast('key disimpan');closeSheet()};
      $('#kTest').onclick=async()=>{
        grab();$('#kOut').textContent='menguji…';
        try{const {testConnection}=await import('./ai.js');const r=await testConnection();$('#kOut').textContent=`OK · ${r.count} model · ${r.base}`}
        catch(e){$('#kOut').textContent='GAGAL: '+e.message}
      };
    });
}

/* ---------- OFFLINE ---------- */
async function offSheet(){
  sheet('MODEL OFFLINE',`<div class="hint">Diunduh sekali, disimpan di cache device, jalan tanpa internet.</div>`+
    off.MODELS.map(m=>`<div class="row"><span class="n"><b>${esc(m.name)}</b><br><small>${m.size} · ${m.note}</small></span>
      <button class="chip" data-dl="${m.id}">unduh</button><button class="chip" data-use="${m.id}">pakai</button></div>`).join('')+
    `<pre class="mono" id="oP">idle</pre>`,
    async b=>{
      for(const m of off.MODELS){if(await off.isDownloaded(m.id))b.querySelector(`[data-dl="${m.id}"]`).textContent='tersimpan'}
      b.querySelectorAll('[data-dl]').forEach(x=>x.onclick=async()=>{
        const p=$('#oP');x.textContent='…';
        try{await off.download(x.dataset.dl,v=>{p.textContent=`${(v.loaded/1048576|0)}MB / ${(v.total/1048576|0)}MB`});x.textContent='tersimpan';p.textContent='selesai' }
        catch(e){p.textContent='gagal: '+e.message;x.textContent='unduh'}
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
  sheet('BUAT GAMBAR',`<label class="fld"><span>Prompt</span><textarea id="iP" rows="3" placeholder="deskripsi detail…"></textarea></label>
    <label class="fld"><span>Rasio</span><select id="iR"><option>1:1</option><option>3:4</option><option>4:3</option><option>9:16</option><option>16:9</option></select></label>
    <button class="btn" id="iGo">GENERATE</button><div id="iOut" class="grid2"></div>`,
    b=>{$('#iGo').onclick=()=>{
      const p=$('#iP').value.trim();if(!p)return toast('prompt kosong');
      const [w,h]=$('#iR').value.split(':');
      const W=Math.round(1024*Math.min(1,w/h)+ (w>h?256:0)), H=Math.round(1024*Math.min(1,h/w)+(h>w?256:0));
      const url=`https://image.pollinations.ai/prompt/${encodeURIComponent(p)}?width=${W||1024}&height=${H||1024}&seed=${Date.now()%99999}&nologo=true&enhance=true`;
      $('#iOut').innerHTML=`<figure><img src="${url}" alt=""><figcaption><a href="${url}" target="_blank" download="darkk1pl4y-${Date.now()}.jpg">unduh</a></figcaption></figure>`;
    }};
}

/* ---------- TTS ---------- */
function ttsSheet(){
  sheet('TEKS KE SUARA',`<label class="fld"><span>Teks</span><textarea id="tT" rows="4"></textarea></label>
    <label class="fld"><span>Suara</span><select id="tV">
      <option value="id-ID-Standard-A">Indonesia · perempuan</option>
      <option value="id-ID-Standard-B">Indonesia · laki-laki</option>
      <option value="en-US-Standard-C">Inggris · perempuan</option></select></label>
    <div class="btnrow"><button class="btn" id="tGo">PUTAR</button><button class="btn ghost" id="tDl">UNDUH MP3</button></div><div id="tOut"></div>`,
    ()=>{
      const url=()=>`https://api.streamelements.com/kappa/v2/speech?voice=${$('#tV').value}&text=${encodeURIComponent($('#tT').value.slice(0,1200))}`;
      $('#tGo').onclick=()=>{if(!$('#tT').value.trim())return toast('teks kosong');$('#tOut').innerHTML=`<audio controls autoplay src="${url()}"></audio>`};
      $('#tDl').onclick=async()=>{
        try{
          const r=await fetch(url());if(!r.ok)throw new Error('HTTP '+r.status);
          const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='darkk1pl4y-tts.mp3';a.click();
        }catch(e){toast('gagal: '+e.message)}
      };
    });
}

/* ---------- PDF ---------- */
function pdfSheet(){
  sheet('BUAT PDF',`<label class="fld"><span>Judul</span><input id="pJ"></label>
    <label class="fld"><span>Isi (markdown sederhana)</span><textarea id="pB" rows="6"></textarea></label>
    <button class="btn" id="pGo">BUAT PDF</button>`,
    ()=>{$('#pGo').onclick=async()=>{
      try{
        const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/+esm');
        const d=new jsPDF({unit:'pt',format:'a4'});
        d.setFont('helvetica','bold');d.setFontSize(16);d.text($('#pJ').value||'Dokumen',40,50);
        d.setFont('helvetica','normal');d.setFontSize(11);
        const lines=d.splitTextToSize($('#pB').value||'',515);
        let y=80;lines.forEach(l=>{if(y>790){d.addPage();y=50}d.text(l,40,y);y+=15});
        d.save(((($('#pJ').value||'dokumen').replace(/\\W+/g,'-'))+'.pdf');
      }catch(e){toast('gagal: '+e.message)}
    }};
}

/* ---------- EXIF ---------- */
document.addEventListener('change',async e=>{
  if(e.target.id!=='exifFile')return;
  const f=e.target.files[0];if(!f)return;
  try{
    const exifr=(await import('https://cdn.jsdelivr.net/npm/exifr@7.1.3/+esm')).default;
    const d=await exifr.parse(f,{gps:true});
    sheet('METADATA',`<pre class="mono">${esc(JSON.stringify(d||{info:'tidak ada EXIF'},null,2))}</pre>`);
  }catch(err){toast('gagal baca: '+err.message)}
});

/* ---------- DEVICE ---------- */
async function devSheet(){
  const nav=navigator;
  let ip='—',batt='—';
  try{ip=(await (await fetch('https://api.ipify.org?format=json')).json()).ip}catch{}
  try{const b=await nav.getBattery();batt=`${(b.level*100).toFixed(0)}% ${b.charging?'(charging)':''}`}catch{}
  const conn=nav.connection||{};
  sheet('DEVICE',`<pre class="mono">${esc([
    'UA: '+nav.userAgent,
    'brand: '+(nav.userAgentData?.brands?.map(b=>b.brand+' '+b.version).join(', ')||'—'),
    'platform: '+nav.platform,
    'cores: '+(nav.hardwareConcurrency||'—'),
    'RAM: '+(nav.deviceMemory||'—')+' GB',
    'layar: '+screen.width+'x'+screen.height+' @'+devicePixelRatio+'x',
    'jaringan: '+(conn.effectiveType||'—')+' / '+(conn.type||'—'),
    'IP: '+ip,'baterai: '+batt,
    'bahasa: '+nav.language,
    'online: '+nav.onLine
  ].join('\\n'))}</pre><button class="btn" id="dCopy">SALIN</button>`,
  ()=>$('#dCopy').onclick=()=>{navigator.clipboard?.writeText($('#sheetB pre').textContent);toast('disalin')});
}

/* ---------- SHELL ---------- */
function shellSheet(){
  sheet('SHELL LOKAL',`<div class="hint">Perintah: help, device, ip, batt, loc, torch, vib, open &lt;url&gt;, perm, clear</div>
    <pre class="mono" id="shOut">root@darkk1pl4y:~# </pre>
    <div class="btnrow"><input id="shIn" placeholder="perintah…" style="flex:1"><button class="btn" id="shGo">↵</button></div>`,
    ()=>{
      const out=$('#shOut');
      const w=t=>{out.textContent+='\\n'+t+'\\nroot@darkk1pl4y:~# ';out.scrollTop=out.scrollHeight};
      const go=async()=>{
        const cmd=$('#shIn').value.trim();$('#shIn').value='';if(!cmd)return;
        out.textContent+=cmd;
        const [c,...a]=cmd.split(/\\s+/);
        try{
          if(c==='help')w('help device ip batt loc torch vib open perm clear');
          else if(c==='device')w(navigator.userAgent);
          else if(c==='ip')w((await (await fetch('https://api.ipify.org')).text()));
          else if(c==='batt'){const b=await navigator.getBattery();w((b.level*100).toFixed(0)+'%')}
          else if(c==='loc'){navigator.geolocation.getCurrentPosition(p=>w(p.coords.latitude+','+p.coords.longitude),e=>w('err '+e.message))}
          else if(c==='torch'){w('nyalakan flash…');const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const t=s.getVideoTracks()[0];let on=false;let n=0;const iv=setInterval(()=>{on=!on;t.applyConstraints({advanced:[{torch:on}]});if(++n>20){clearInterval(iv);s.getTracks().forEach(x=>x.stop())}},300);w('ok')}
          else if(c==='vib'){vibrate([200,80,200]);w('getar')}
          else if(c==='open'){window.open(a.join(' '),'_blank');w('buka '+a.join(' '))}
          else if(c==='perm'){w('minta izin…');await perms()}
          else if(c==='clear'){out.textContent='root@darkk1pl4y:~# '}
          else w('command not found: '+c);
        }catch(e){w('err '+e.message)}
      };
      $('#shGo').onclick=go;
      $('#shIn').onkeydown=e=>{if(e.key==='Enter')go()};
    });
}

/* ---------- IZIN ---------- */
export async function perms(){
  const out=[];
  const t=async(label,fn)=>{try{await fn();out.push(label+' ok')}catch{out.push(label+' tolak')}};
  await t('kamera',async()=>{const s=await navigator.mediaDevices.getUserMedia({video:true});s.getTracks().forEach(x=>x.stop())});
  await t('mic',async()=>{const s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(x=>x.stop())});
  await t('lokasi',()=>new Promise((r,j)=>navigator.geolocation.getCurrentPosition(r,j,{timeout:9000})));
  await t('notif',async()=>{const p=await Notification.requestPermission();if(p!=='granted')throw 0});
  await t('getar',async()=>vibrate(40));
  toast(out.join(' · '),6000);
  S.set('perms',Date.now());
  return out;
}

/* ---------- SHOLAT ---------- */
async function sholat(){
  const el=$('#sholatOut');el.textContent='mengambil jadwal…';
  try{
    const pos=await new Promise((r,j)=>navigator.geolocation.getCurrentPosition(r,j,{timeout:12000}));
    const d=new Date(),ds=`${d.getDate()}-${d.getMonth()+1}-${d.getFullYear()}`;
    const j=await (await fetch(`https://api.aladhan.com/v1/timings/${ds}?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&method=20`)).json();
    const t=j.data.timings;
    el.innerHTML=['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(k=>`<div class="row"><span class="n">${k==='Fajr'?'Subuh':k==='Dhuhr'?'Dzuhur':k==='Asr'?'Ashar':k==='Maghrib'?'Maghrib':'Isya'}</span><b>${t[k]}</b></div>`).join('')+`<div class="hint">${j.data.meta.timezone} · ${j.data.date.readable}</div>`;
  }catch(e){el.textContent='gagal: '+e.message}
}

/* ---------- NEWS ---------- */
async function news(){
  const el=$('#newsOut');el.innerHTML='<div class="hint">memindai…</div>';
  const rows=[];
  try{
    const g=await (await fetch('https://api.coingecko.com/api/v3/global')).json();
    rows.push(`<div class="row"><span class="n">Market cap crypto global</span><b>$${(g.data.total_market_cap.usd/1e9).toFixed(1)}B · ${g.data.market_cap_change_percentage_24h_usd.toFixed(2)}%</b></div>`);
  }catch{}
  try{
    const f=await (await fetch('https://api.alternative.me/fng/?limit=1')).json();
    rows.push(`<div class="row"><span class="n">Fear & Greed</span><b>${f.data[0].value} — ${f.data[0].value_classification}</b></div>`);
  }catch{}
  try{
    const r=await (await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true')).json();
    Object.entries(r).forEach(([k,v])=>rows.push(`<div class="row"><span class="n">${k.toUpperCase()}</span><b>$${v.usd} · ${(v.usd_24h_change||0).toFixed(2)}%</b></div>`));
  }catch{}
  try{
    const txt=await (await fetch('https://r.jina.ai/https://www.forexfactory.com/calendar')).text();
    const hits=[...txt.matchAll(/^([A-Z][a-z]{2} \\d{1,2})\\s+(\\d{1,2}:\\d{2})\\s+([A-Z]{3})\\s+(.{0,90})$/gm)].slice(0,8);
    hits.forEach(h=>rows.push(`<div class="row"><span class="n">${h[1]} ${h[2]} ${h[3]}</span><small>${esc(h[4])}</small></div>`));
  }catch{}
  el.innerHTML=rows.length?rows.join(''):'<div class="hint">sumber tidak bisa diakses sekarang</div>';
}

/* ---------- WEB ---------- */
export function openWeb(url,label){
  if(!url)return;
  $('#webFrame').src=url;
  $('#webUrl').value=url;
  $('#webName').textContent=label||url;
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
  fr.onload=()=>{const p=cfg().profile;p.photo=fr.result;S.set('profile',p);$('#profPrev').src=p.photo;$('#profPrev').hidden=false;renderUser()};
  fr.readAsDataURL(f);
}
function saveProfile(){
  const p={name:$('#profName').value.trim(),age:$('#profAge').value.trim(),gender:$('#profGender').value,photo:cfg().profile.photo};
  S.set('profile',p);renderUser();toast('identitas disimpan');
}
export function renderUser(){
  const p=cfg().profile;
  document.querySelectorAll('.avatar').forEach(a=>{
    if(p.photo){a.style.backgroundImage=`url(${p.photo})`;a.textContent=''}
    else a.textContent=(p.name||'B').slice(0,1).toUpperCase();
  });
  const n=$('#heroName');if(n&&p.name)n.textContent='Halo '+p.name;
}

export {APP};