import {WebSocketServer} from 'ws';
const PORT=process.env.PORT||8787;
const wss=new WebSocketServer({port:PORT});
const peers=new Map();

const send=(ws,o)=>{try{ws.send(JSON.stringify(o))}catch{}};
const bcast=(o,skip)=>peers.forEach((p,ws)=>{if(ws!==skip)send(ws,o)});

wss.on('connection',ws=>{
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw)}catch{return}
    if(m.t==='hello'){
      peers.set(ws,{id:m.id,role:m.role,name:m.name,last:Date.now()});
      bcast({...m,t:'hello',last:Date.now()},ws);
      peers.forEach((p,w)=>{if(p.id!==m.id)send(ws,{t:'hello',id:p.id,role:p.role,name:p.name,last:p.last})});
      console.log('+',m.role,m.id);
      return;
    }
    if(m.t==='bye'){peers.delete(ws);bcast(m);return}
    if(m.t==='cmd'){
      let hit=null;
      for(const [w,p] of peers)if(p.id===m.to)hit=w;
      if(hit)send(hit,m);
      else send(ws,{t:'res',cid:m.cid,ok:false,err:'device offline'});
      return;
    }
    if(m.t==='res'){
      for(const [w,p] of peers)if(p.role==='panel')send(w,m);
      return;
    }
    if(m.t==='event'){
      bcast(m);
    }
  });
  ws.on('close',()=>{const p=peers.get(ws);if(p){peers.delete(ws);bcast({t:'bye',id:p.id});console.log('-',p.id)}});
});
console.log('relay ws://0.0.0.0:'+PORT);
