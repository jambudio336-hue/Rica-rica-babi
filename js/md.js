import {esc} from './store.js';

export function render(src){
  const blocks=[];
  let s=String(src||'').replace(/\r/g,'');
  s=s.replace(/```(\w+)?[ \t]*([^\n]*)\n([\s\S]*?)```/g,(_,lang,meta,code)=>{
    const path=(meta||'').trim();
    const i=blocks.push({lang:lang||'txt',path,code:code.replace(/\n$/,'')})-1;
    return `\u0000B\${i}\u0000`;
  });
  s=esc(s);
  s=s.replace(/`([^`\n]+)`/g,'<code class="ic">$1</code>');
  s=s.replace(/^###### (.*)$/gm,'<h6>$1</h6>').replace(/^##### (.*)$/gm,'<h5>$1</h5>')
     .replace(/^#### (.*)$/gm,'<h4>$1</h4>').replace(/^### (.*)$/gm,'<h3>$1</h3>')
     .replace(/^## (.*)$/gm,'<h2>$1</h2>').replace(/^# (.*)$/gm,'<h2>$1</h2>');
  s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>');
  s=s.replace(/~~([^~]+)~~/g,'<s>$1</s>');
  s=s.replace(/^\s*[-*] (.*)$/gm,'<li>$1</li>');
  s=s.replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g,m=>'<ul>'+m+'</ul>');
  s=s.replace(/^\s*(\d+)\. (.*)$/gm,'<oli>$2</oli>');
  s=s.replace(/(<oli>[\s\S]*?<\/oli>)(?!\s*<oli>)/g,m=>'<ol>'+m.replace(/<\/?oli>/g,'<li>')+'</ol>');
  s=s.replace(/^&gt; (.*)$/gm,'<blockquote>$1</blockquote>');
  s=s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  s=s.replace(/\n{2,}/g,'</p><p>').replace(/\n/g,'<br>');
  s='<p>'+s+'</p>';
  s=s.replace(/\u0000B(\d+)\u0000/g,(_,i)=>{
    const b=blocks[+i];
    const head=`<div class="cbh"><span>\${esc(b.path||b.lang)}</span><span class="cba">`
      +`<button data-cp="\${+i}">copy</button>\${b.lang==='html'||b.lang==='js'||b.lang==='css'?`<button data-cv="\${+i}">canvas</button>`:''}</span></div>`;
    return `<div class="cb" data-code="\${+i}">\${head}<pre><code>\${esc(b.code)}</code></pre></div>`;
  });
  return s;
}

export function files(src){
  const out=[];let i=0;
  const re=/```(\w+)?[ \t]*([^\n]*)\n([\s\S]*?)```/g;let m;
  while((m=re.exec(String(src||'')))){
    const lang=m[1]||'txt',path=(m[2]||'').trim()||`file\${i}.\${lang==='js'?'js':lang}`;
    out.push({name:path,lang,code:m[3].replace(/\n$/,'')});i++;
  }
  return out;
}