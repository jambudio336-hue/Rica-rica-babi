import {$,esc,cfg,S,toast} from './store.js';

const API='https://api.github.com';
const h=()=>({Authorization:`Bearer ${cfg().ghToken}`,Accept:'application/vnd.github+json',
  'X-GitHub-Api-Version':'2022-11-28'});

export function panel(sheet,close){
  sheet('GITHUB',`<div class="hint">Token classic scope <b>repo</b> + <b>workflow</b>. Disimpan lokal.</div>
    <input id="gT" placeholder="ghp_…" value="${esc(cfg().ghToken)}">
    <input id="gR" placeholder="owner/repo" value="${esc(cfg().ghRepo)}">
    <input id="gB" placeholder="branch" value="${esc(cfg().ghBranch)}">
    <div class="row"><span class="dot ${cfg().ghToken?'live':''}"></span><span class="n">status koneksi</span></div>
    <button class="btn" id="gS">SIMPAN</button>
    <button class="btn ghost" id="gC">cek repo</button>
    <pre class="mono" id="gOut"></pre>`,()=>{
    $('#gS').onclick=()=>{
      S.set('ghToken',$('#gT').value.trim());S.set('ghRepo',$('#gR').value.trim());S.set('ghBranch',$('#gB').value.trim()||'main');
      toast('tersimpan');
    };
    $('#gC').onclick=async()=>{
      const o=$('#gOut');o.textContent='…';
      try{
        const r=await fetch(`${API}/repos/${cfg().ghRepo}`,{headers:h()});
        const j=await r.json();
        o.textContent=r.ok?`OK · ${j.full_name} · ${j.private?'private':'public'} · default ${j.default_branch}`
          :`${r.status} ${j.message}`;
      }catch(e){o.textContent='err '+e.message}
    };
  });
}

export function buildPanel(sheet,close){
  sheet('BUILD APK',`<div class="hint">Memicu workflow build di repo lo, memantau, lalu memberi link unduhan APK yang sudah ditandatangani. Butuh token + repo di atas.</div>
    <input id="bV" placeholder="versi, contoh 3.0.0" value="3.0.0">
    <input id="bN" placeholder="nama file apk" value="DarkK1pL4Y-Ai">
    <button class="btn" id="bGo">MULAI BUILD</button>
    <pre class="mono" id="bOut">siap</pre>`,()=>{
    $('#bGo').onclick=async()=>{
      const o=$('#bOut');const ver=$('#bV').value.trim()||'3.0.0';const nm=$('#bN').value.trim()||'DarkK1pL4Y-Ai';
      if(!cfg().ghToken)return toast('isi token dulu');
      o.textContent='memicu workflow…';
      try{
        const r=await fetch(`${API}/repos/${cfg().ghRepo}/actions/workflows/build-apk.yml/dispatches`,{
          method:'POST',headers:{...h(),'Content-Type':'application/json'},
          body:JSON.stringify({ref:cfg().ghBranch,inputs:{version:ver,apkname:nm}})});
        if(!r.ok)throw new Error(r.status+' '+(await r.text()).slice(0,120));
        o.textContent+='\nterkirim. nunggu runner…';
        poll(o,nm);
      }catch(e){o.textContent='gagal: '+e.message}
    };
  });
}

async function poll(o,name){
  for(let i=0;i<40;i++){
    await new Promise(r=>setTimeout(r,9000));
    try{
      const r=await fetch(`${API}/repos/${cfg().ghRepo}/actions/runs?per_page=1`,{headers:h()});
      const j=await r.json();const run=j.workflow_runs?.[0];
      if(!run)continue;
      o.textContent=`run #${run.run_number} · ${run.status}${run.conclusion?' / '+run.conclusion:''}`;
      if(run.status==='completed'){
        if(run.conclusion!=='success'){o.textContent+='\nbuild gagal, cek log di Actions';return}
        const rel=await fetch(`${API}/repos/${cfg().ghRepo}/releases/latest`,{headers:h()}).then(x=>x.json());
        const asset=rel.assets?.find(a=>a.name.endsWith('.apk'));
        o.textContent+=asset?`\n\nSIAP: ${asset.name}\n${asset.browser_download_url}`:'\nselesai, tapi aset nggak ketemu';
        if(asset){
          const a=document.createElement('a');a.href=asset.browser_download_url;
          a.download=asset.name;a.target='_blank';a.textContent='⬇ UNDUH APK';
          a.style.cssText='display:block;margin-top:10px;color:#2bd47d;font-weight:800';
          o.after(a);
        }
        return;
      }
    }catch{}
  }
  o.textContent+='\nwaktu tunggu habis, cek manual di tab Actions.';
}
