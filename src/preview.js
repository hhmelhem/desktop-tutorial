// Only used by the downloadable UI preview. No credentials, network or persistent storage.
export async function connect(){
  let draw, seq=0;
  let data=[];
  return {label:'Offline preview · Changes reset on reload',preview:true,
    session:fn=>fn({uid:'demo',email:''}),
    watch(uid,fn){draw=fn;draw(data);return ()=>{}},
    save(uid,id,b){data=[{...b,id:id||String(++seq)},...data.filter(x=>x.id!==id)];draw(data)},
    remove(uid,id){data=data.filter(x=>x.id!==id);draw(data)}
  };
}
