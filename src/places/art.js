import {views} from './views.js';

export function formatFor(id,{width,height}){
  const ratio=({home:1.32,tide:1.1,summer:1.27,snow:1.083,still:1.065})[id]??1.23;
  return width/height<ratio?'Tall':'Wide';
}

export function createArt(measure,decode){
  const images=new Map(),waiting=new Set();
  function image(name){
    if(!images.has(name)){
      images.set(name,decode(name).catch(error=>{
        images.delete(name);
        throw error;
      }));
    }
    return images.get(name);
  }

  // A rotation can make a slow or failed request irrelevant before it settles.
  function prepare(id,lit=true){
    const view=views[id+'Wide'];
    if(!view)return Promise.reject(new RangeError('Unknown scene '+id));
    const stem=view.lamp&&!lit?'dark':id;
    return new Promise((resolve,reject)=>{
      let requested;
      function check(){
        const format=formatFor(id,measure());
        if(format===requested)return;
        requested=format;
        const files=[image(stem+format)];
        if(view.horizon)files.push(image('boat'));
        if(view.cloth){
          files.push(image('ticket'));
          if(format==='Tall')files.push(image('summerWide'));
        }
        function finish(settle,value){
          if(requested!==format)return;
          if(format!==formatFor(id,measure()))return check();
          waiting.delete(check);
          settle(value);
        }
        Promise.all(files).then(()=>finish(resolve,format),error=>finish(reject,error));
      }
      waiting.add(check);
      check();
    });
  }
  return {prepare,image,resize(){for(const check of waiting)check();}};
}
