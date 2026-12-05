import {sheet,closeSheet,toast,$,esc} from './store.js';

export function panel(){
  sheet('BACA CHART / GAMBAR',
    '<div class="hint">OCR gambar chart / screenshot, lalu serahkan ke AI buat dibaca struktur, level, dan bias-nya.</div>'+
    '<label class="fld"><span>Gambar</span><input type="file" id="ocF" accept="image/*"></label>'+
    '<label class="fld"><span>Pair / konteks</span><input id="ocP" placeholder="XAUUSD M15"></label>'+
    '<div class="btnrow"><button class="btn" id="ocGo">BACA</button><button class="btn ghost" id="ocAi">KIRIM KE AI</button></div>'+
    '<pre class="mono" id="ocOut">—</pre><div id="ocImg"></div>',
    ()=>{
      let text='';
      $('#ocGo').onclick=async()=>{
        const f=$('#ocF').files[0];if(!f)return toast('pilih gambar');
        $('#ocOut').textContent='memuat mesin OCR…';
        try{
          const {createWorker}=await import('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/+esm');
          const w=await createWorker('eng');
          $('#ocOut').textContent='membaca…';
          const {data}=await w.recognize(f);
          text=data.text||'';
          $('#ocOut').textContent=text.slice(0,3000)||'tidak ada teks terbaca';
          $('#ocImg').innerHTML='<img src="'+URL.createObjectURL(f)+'" style="width:100%;border-radius:8px;margin-top:8px">';
          await w.terminate();
        }catch(e){$('#ocOut').textContent='gagal: '+e.message}
      };
      $('#ocAi').onclick=async()=>{
        const pair=$('#ocP').value.trim()||'?';
        const chat=await import('./chat.js');
        closeSheet();
        chat.send('Baca chart '+pair+' ini. Teks OCR: """'+text.slice(0,1500)+'""". Kasih struktur, likuiditas, OB/FVG, bias, entry, SL, TP, R:R, MM.');
      };
    });
}
