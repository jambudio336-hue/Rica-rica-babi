import {esc,toast,sheet,closeSheet} from './store.js';

const W={AV:{N:.85,A:.62,L:.55,P:.2},AC:{L:.77,H:.44},
  PR:{U:{N:.85,L:.62,H:.27},C:{N:.85,L:.68,H:.5}},UI:{N:.85,R:.62}};

export function cvss(v){
  const iss=1-(1-v.C)*(1-v.I)*(1-v.A);
  const imp=v.S==='U'?6.42*iss:7.52*(iss-.029)-3.25*Math.pow(iss-.02,15);
  if(imp<=0)return {score:0,sev:'None'};
  const ex=8.22*W.AV[v.AV]*W.AC[v.AC]*W.PR[v.S][v.PR]*W.UI[v.UI];
  let s=v.S==='U'?Math.min(imp+ex,10):Math.min(1.08*(imp+ex),10);
  s=Math.ceil(s*10)/10;
  const sev=s>=9?'Critical':s>=7?'High':s>=4?'Medium':s>=.1?'Low':'None';
  return {score:s,sev};
}

export function form(){
  sheet('LAPORAN KERENTANAN',`
    <label class="fld"><span>Judul</span><input id="rT" placeholder="Stored XSS di parameter q"></label>
    <label class="fld"><span>Target / aset</span><input id="rA" placeholder="https://target.tld/search"></label>
    <label class="fld"><span>Ringkasan</span><textarea id="rS" rows="2"></textarea></label>
    <label class="fld"><span>Langkah reproduksi</span><textarea id="rR" rows="4" placeholder="1.&#10;2.&#10;3."></textarea></label>
    <label class="fld"><span>Dampak</span><textarea id="rI" rows="2"></textarea></label>
    <label class="fld"><span>Rekomendasi</span><textarea id="rF" rows="2"></textarea></label>
    <div class="btnrow">
      <select id="rAV" class="fld" style="margin:0"><option value="N">AV Network</option><option value="A">AV Adjacent</option><option value="L">AV Local</option><option value="P">AV Physical</option></select>
      <select id="rAC"><option value="L">AC Low</option><option value="H">AC High</option></select>
      <select id="rPR"><option value="N">PR None</option><option value="L">PR Low</option><option value="H">PR High</option></select>
      <select id="rUI"><option value="N">UI None</option><option value="R">UI Required</option></select>
      <select id="rScope"><option value="U">Scope Unchanged</option><option value="C">Scope Changed</option></select>
    </div>
    <div class="btnrow">
      <select id="rC"><option value="H">C High</option><option value="L">C Low</option><option value="N">C None</option></select>
      <select id="rIi"><option value="H">I High</option><option value="L">I Low</option><option value="N">I None</option></select>
      <select id="rAa"><option value="H">A High</option><option value="L">A Low</option><option value="N">A None</option></select>
    </div>
    <div class="btnrow"><button class="btn" id="rGo">SUSUN</button><button class="btn ghost" id="rPdf">PDF</button><button class="btn ghost" id="rMd">.MD</button></div>
    <pre class="mono" id="rOut" style="margin-top:8px">—</pre>`,
    ()=>{
      const grab=()=>{
        const v={AV:$('#rAV').value,AC:$('#rAC').value,PR:$('#rPR').value,UI:$('#rUI').value,S:$('#rScope').value,
          C:$('#rC').value,I:$('#rIi').value,A:$('#rAa').value};
        const {score,sev}=cvss(v);
        const id='DK-'+Date.now().toString(36).toUpperCase();
        const md=`# ${$('#rT').value||'Tanpa judul'}

**ID:** ${id}
**Tanggal:** ${new Date().toISOString().slice(0,10)}
**Target:** ${$('#rA').value||'—'}
**CVSS v3.1:** ${score.toFixed(1)} (${sev})
**Vector:** CVSS:3.1/AV:${v.AV}/AC:${v.AC}/PR:${v.PR}/UI:${v.UI}/S:${v.S}/C:${v.C}/I:${v.I}/A:${v.A}

## Ringkasan
${$('#rS').value||'—'}

## Reproduksi
${$('#rR').value||'—'}

## Dampak
${$('#rI').value||'—'}

## Rekomendasi
${$('#rF').value||'—'}

## Bukti
_Lampirkan request/response, screenshot, atau log di sini._

---
Dibuat dengan DarkK1pL4Y Ai — Mas Kiplay Holqin Aleavodkabilla`;
        $('#rOut').textContent=md;
        return md;
      };
      $('#rGo').onclick=grab;
      $('#rMd').onclick=()=>{
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([grab()],{type:'text/markdown'}));
        a.download='laporan-kerentanan.md';a.click();toast('markdown diunduh');
      };
      $('#rPdf').onclick=async()=>{
        try{
          const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/+esm');
          const d=new jsPDF({unit:'pt',format:'a4'});
          d.setFont('courier','normal');d.setFontSize(9.5);
          const lines=d.splitTextToSize(grab().replace(/[*#]/g,''),520);
          let y=46;lines.forEach(l=>{if(y>800){d.addPage();y=46}d.text(l,38,y);y+=13});
          d.save('laporan-kerentanan.pdf');toast('pdf diunduh');
        }catch(e){toast('gagal: '+e.message)}
      };
    });
}

export {closeSheet,esc};