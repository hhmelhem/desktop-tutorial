// Only used by the downloadable UI preview. No credentials, network or persistent storage.
export async function connect(){
  let draw, seq=0;
  let data=[
    ['The Midnight Library','Matt Haig','Reading'],
    ['A Room of One’s Own','Virginia Woolf','To read'],
    ['The Prophet','Kahlil Gibran','Finished'],
    ['The Little Prince','Antoine de Saint-Exupéry','Finished'],
    ['A Brief History of Time','Stephen Hawking','Reading'],
    ['رجال في الشمس','غسان كنفاني','To read']
  ].map(([title,author,status])=>({title,author,status,id:String(++seq),notes:''}));
  return {label:'Offline preview · Changes reset on reload',preview:true,
    session:fn=>fn({uid:'demo',email:''}),
    watch(uid,fn){draw=fn;draw(data);return ()=>{}},
    save(uid,id,b){data=[{...b,id:id||String(++seq)},...data.filter(x=>x.id!==id)];draw(data)},
    remove(uid,id){data=data.filter(x=>x.id!==id);draw(data)}
  };
}
