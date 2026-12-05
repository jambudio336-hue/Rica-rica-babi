import {S,toast} from './store.js';
import {LOCAL_MODELS} from './config.js';

const CDN='https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.2/';
const CACHE='dk-models-v1';
export const MODELS=LOCAL_MODELS;

let inst=null,loaded=null,loading=null;

export const active=()=>loaded;
export const status=()=>({loaded,inst:!!inst});

async function cachedBlob(url,onProg){
  const c=await caches.open(CACHE);
  const hit=await c.match(url);
  if(hit)return hit;
  const r=await fetch(url);
  if(!r.ok)throw new Error('unduh gagal HTTP '+r.status);
  const total=Number(r.headers.get('content-length'))||0;
  const rd=r.body.getReader();const chunks=[];let got=0;
  while(true){
    const {value,done}=await rd.read();if(done)break;
    chunks.push(value);got+=value.length;
    onProg?.({loaded:got,total});
  }
  const blob=new Blob(chunks,{type:'application/octet-stream'});
  await c.put(url,new Response(blob,{headers:{'content-length':String(blob.size),'content-type':'application/octet-stream'}}));
  return new Response(blob);
}

export async function download(id,onProg){
  const m=MODELS.find(x=>x.id===id);if(!m)throw new Error('model tidak ada');
  const c=await caches.open(CACHE);
  if(await c.match(m.url))return true;
  await cachedBlob(m.url,onProg);
  S.set('dl:'+id,Date.now());
  return true;
}

export const isDownloaded=async id=>{
  const m=MODELS.find(x=>x.id===id);if(!m)return false;
  const c=await caches.open(CACHE);
  return !!(await c.match(m.url));
};

export async function remove(id){
  const m=MODELS.find(x=>x.id===id);if(!m)return;
  const c=await caches.open(CACHE);await c.delete(m.url);
  S.del('dl:'+id);
  if(loaded===id)await unload();
}

export async function load(id,onProg){
  if(loaded===id&&inst)return inst;
  if(loading)return loading;
  const m=MODELS.find(x=>x.id===id);if(!m)throw new Error('model tidak ada');
  loading=(async()=>{
    const {Wllama}=await import(CDN+'esm/index.js');
    const w=new Wllama({
      'single-thread/wllama.wasm':CDN+'src/single-thread/wllama.wasm',
      'multi-thread/wllama.wasm':CDN+'src/multi-thread/wllama.wasm'
    });
    const blob=await cachedBlob(m.url,onProg);
    await w.loadModel(await blob.arrayBuffer(),{n_ctx:m.ctx||2048,useCache:true});
    await unload();
    inst=w;loaded=id;S.set('offlineModel',id);
    return w;
  })();
  try{return await loading}finally{loading=null}
}

export async function chat(messages,onDelta,signal){
  if(!inst)throw new Error('model offline belum dimuat');
  const sys=arguments[3]||'';
  const msgs=sys?[{role:'system',content:sys},...messages]:messages;
  let full='';
  await inst.createChatCompletion({messages:msgs,temperature:0.9,max_tokens:1024},
    {onNewToken:t=>{full+=t;onDelta?.(t,full)}});
  return full;
}

export async function unload(){
  try{await inst?.exit?.()}catch{}
  inst=null;loaded=null;
}