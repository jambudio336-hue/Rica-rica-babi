import {S,cfg} from './store.js';
import {PROVIDERS,FREE_MODELS,SAMPLING,sysPrompt,PERSONA} from './config.js';

const trimBase=v=>String(v||'').trim().replace(/\/+$/,'').replace(/\/(chat\/completions|models)$/i,'');
export const base=()=>{
  const c=cfg();
  const b=trimBase(c.base||'');
  if(b)return b;
  return (PROVIDERS[c.provider]||PROVIDERS.openrouter).base;
};
export const key=()=>String(cfg().apiKey||'').trim().replace(/^Bearer\s+/i,'');

function headers(){
  const c=cfg(),p=PROVIDERS[c.provider]||PROVIDERS.openrouter,k=key();
  if(!k)throw new Error('API key belum diisi. Tools → API Key.');
  const h={'Content-Type':'application/json'};
  if(p.anthropic){h['x-api-key']=k;h['anthropic-version']='2023-06-01';h['anthropic-dangerous-direct-browser-access']='true'}
  else{h.Authorization='Bearer '+k}
  if(c.provider==='openrouter'){h['HTTP-Referer']=location.origin;h['X-Title']='DarkK1pL4Y Ai'}
  return h;
}

async function apiError(r){
  const raw=await r.text();let m=raw;
  try{const j=JSON.parse(raw);m=j.error?.message||j.message||raw}catch{}
  const e=new Error('HTTP '+r.status+': '+String(m).slice(0,240));e.status=r.status;throw e;
}

export async function listModels(){
  const c=cfg(),p=PROVIDERS[c.provider]||PROVIDERS.openrouter;
  const r=await fetch(base()+'/models',{headers:headers()});
  if(!r.ok)await apiError(r);
  const j=await r.json();
  const seen=S.get('seen',{});
  const arr=(j.data||[]).map(m=>({id:m.id,name:(m.name||m.id).replace(/:free$/,''),ctx:m.context_length||m.context_window||0,free:/:free$/.test(m.id)||Number(m.pricing?.prompt)===0}));
  const out=p.free?arr.filter(m=>m.free):arr;
  out.forEach(m=>{if(!seen[m.id])seen[m.id]=Date.now()});
  S.set('seen',seen);
  return out.sort((a,b)=>b.ctx-a.ctx);
}

export async function testConnection(){
  const r=await fetch(base()+'/models',{headers:headers()});
  if(!r.ok)await apiError(r);
  const j=await r.json();
  return {count:Array.isArray(j.data)?j.data.length:0,base:base()};
}

function buildBody({messages,model,stream,persona,canvas,deep,news}){
  const c=cfg();
  const sys=sysPrompt({persona,canvas,deep,news:news??c.news,profile:c.profile,mem:c.mem});
  if((PROVIDERS[c.provider]||{}).anthropic){
    return {model,max_tokens:SAMPLING.max_tokens,stream,temperature:SAMPLING.temperature,top_p:SAMPLING.top_p,system:sys,
      messages:messages.filter(m=>m.role!=='system').map(m=>({role:m.role,content:m.content}))};
  }
  return {model,stream,messages:[{role:'system',content:sys},...messages],...SAMPLING,
    ...(c.provider==='openrouter'?{transforms:['middle-out'],route:'fallback'}:{})};
}

function pickModel(model){
  const m=model||cfg().model;
  if(m)return m;
  return FREE_MODELS[0];
}

export async function stream({messages,model,signal,onDelta,persona,canvas,deep}){
  const c=cfg(),p=PROVIDERS[c.provider]||PROVIDERS.openrouter;
  const chain=[pickModel(model)];
  if(p.free)FREE_MODELS.filter(x=>x!==chain[0]).forEach(x=>chain.push(x));
  let lastErr;
  for(const m of chain){
    try{return await once({messages,model:m,signal,onDelta,persona,canvas,deep})}
    catch(e){
      lastErr=e;
      if(signal?.aborted)throw e;
      if(![402,404,429,500,502,503,504].includes(e.status))throw e;
      onDelta?.(\`\n\n_[model \${m} gagal (\${e.status}) — pindah jalur]_\n\n\`,'');
    }
  }
  throw lastErr||new Error('semua model gagal');
}

async function once({messages,model,signal,onDelta,persona,canvas,deep}){
  const c=cfg();
  const url=base()+(c.provider==='anthropic'?'/messages':'/chat/completions');
  const r=await fetch(url,{method:'POST',signal,headers:headers(),
    body:JSON.stringify(buildBody({messages,model,stream:true,persona,canvas,deep}))});
  if(!r.ok)await apiError(r);

  const anth=c.provider==='anthropic';
  const rd=r.body.getReader(),dec=new TextDecoder();
  let buf='',full='';
  const eat=raw=>{
    for(const line of raw.split('\n')){
      const s=line.trim();if(!s.startsWith('data:'))continue;
      const d=s.slice(5).trim();if(!d||d==='[DONE]')continue;
      let j;try{j=JSON.parse(d)}catch{continue}
      const err=j.error||j.choices?.[0]?.error;
      if(err)throw new Error('stream: '+(err.message||'unknown'));
      const t=anth?(j.delta?.text||(j.type==='content_block_start'?j.content_block?.text:'')||''):(j.choices?.[0]?.delta?.content||'');
      if(t){full+=t;onDelta?.(t,full)}
    }
  };
  while(true){
    const {value,done}=await rd.read();if(done)break;
    buf+=dec.decode(value,{stream:true});
    const parts=buf.split('\n');buf=parts.pop()||'';
    eat(parts.join('\n'));
  }
  if(buf.trim())eat(buf);
  if(!full.trim())throw new Error('model tidak mengirim teks');
  return full;
}