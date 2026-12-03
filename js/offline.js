import {S,toast} from './store.js';

const CDN='https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.2/';
export const MODELS=[
  {id:'qwen05',name:'Qwen2.5 0.5B Instruct',size:'~400 MB',url:'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',note:'paling ringan, buat HP 3GB'},
  {id:'llama1b',name:'Llama 3.2 1B Instruct',size:'~800 MB',url:'https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf',note:'seimbang, 4GB+'},
  {id:'qwen15',name:'Qwen2.5 1.5B Instruct',size:'~1.1 GB',url:'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',note:'paling pintar, 6GB+'}
];

let inst=null,loaded=null;

export function active(){return loaded}
export const status=()=>({loaded,inst:!!inst});

export async function load(id,onProg){
  if(loaded===id&&inst) return inst;
  const m=MODELS.find(x=>x.id===id); if(!m) throw new Error('model tidak ada');
  const {Wllama}=await import(CDN+'esm/index.js');
  const w=new Wllama({
    'single-thread/wllama.wasm':CDN+'src/single-thread/wllama.wasm',
    'multi-thread/wllama.wasm':CDN+'src/multi-thread/wllama.wasm'
  });
  await w.loadModelFromUrl(m.url,{n_ctx:2048,useCache:true,
    progressCallback:p=>onProg?.(p)});
  inst=w;loaded=id;S.set('offlineModel',id);
  return w;
}

export async function chat(messages,onDelta){
  if(!inst) throw new Error('model offline belum dimuat');
  return inst.createChatCompletion({messages,temperature:0.9,max_tokens:1024},
    {onNewToken:t=>onDelta?.(t)});
}

export async function unload(){
  try{await inst?.exit?.()}catch{}
  inst=null;loaded=null;
}
