import {esc} from './store.js';

export function render(src){
  const blocks=[];
  let s=String(src||'').replace(/\r/g,'');
  s=s.replace(/```(\w+)?[ \t]*([^\n]*)\n([\s\S]*?)```/g,(_,lang,meta,code)=>{
    const i=blocks.push({lang:lang||'txt',path:(meta||'').trim(),code:code.replace(/\n$/,'')})-1;
    return '\u0000B'+i+'\u0000';
  });
  s=esc(s);
  s=s.replace(/`([^`\n]+)`/g,'<code class="ic">$1</code>');
  s=s.replace(/^#{1,6} (.*)$/gm,'<h3>$1</h3>');
  s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
  s=s.replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>');
  s=s.replace(/^\s*[-*] (.*)$/gm,'<li>$1</li>');
  s=s.replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g,m=>'<ul>'+m+'</ul>');
  s=s.replace(/^\s*\d+\. (.*)$/gm,'<li>$1</li>');
  s=s.replace(/^&gt; (.*)$/gm,'<blockquote>$1</blockquote>');
  s=s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  s=s.replace(/\n{2,}/g,'</p><p>').replace(/\n/g,'<br>');
  s='<p>'+s+'</p>';
  s=s.replace(/\u0000B(\d+)\u0000/g,(_,i)=>{
    const b=blocks[+i];
    const cv=(b.lang==='html'||b.lang==='js'||b.lang==='css')?'<button data-cv="'+i+'">canvas</button>':'';
    return '<div class="cb"><div class="cbh"><span>'+esc(b.path||b.lang)+'</span><span class="cba">'+
      '<button data-cp="'+i+'">copy</button>'+cv+'</span></div><pre><code>'+esc(b.code)+'</code></pre></div>';
  });
  return s;
}

export function files(src){
  const out=[];let i=0,m;
  const re=/```(\w+)?[ \t]*([^\n]*)\n([\s\S]*?)```/g;
  while((m=re.exec(String(src||'')))){
    const lang=m[1]||'txt';
    out.push({name:(m[2]||'').trim()||('file'+i+'.'+(lang==='js'?'js':lang)),lang,code:m[3].replace(/\n$/,'')});
    i++;
  }
  return out;
}
