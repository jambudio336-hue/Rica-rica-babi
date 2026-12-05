import {$,S,cfg,toast} from './store.js';

const HELP=`/img <prompt> · /tts <teks> · /pdf · /news · /report · /shell · /model · /clear · /save · /help`;

async function run(line){
  const cmd=line.slice(1).split(/\s+/)[0].toLowerCase();
  const tools=await import('./tools.js');
  switch(cmd){
    case 'help':return toast(HELP,9000);
    case 'img':return tools.run('img');
    case 'tts':return tools.run('tts');
    case 'pdf':return tools.run('pdf');
    case 'report':return tools.run('report');
    case 'shell':return tools.run('shell');
    case 'model':return $('#btnModel').click();
    case 'clear':S.set('thread',[]);return location.reload();
    case 'save':return (await import('./backup.js')).exportFile();
    case 'news':{
      const n=await import('./news.js');
      const b=await n.brief();
      const chat=await import('./chat.js');
      return chat.send('Lapor intel pasar sekarang, poin per poin:\n\n'+b);
    }
    default:toast('command? /'+cmd)
  }
}

export function init(){
  document.addEventListener('click',e=>{
    if(!e.target.closest('#btnSend'))return;
    const v=$('#input').value.trim();
    if(!v.startsWith('/'))return;
    e.stopPropagation();e.preventDefault();
    $('#input').value='';$('#input').style.height='auto';
    run(v);
  },true);
}
