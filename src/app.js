import {connect} from './cloud.js';
const $=id=>document.getElementById(id);
const statuses=['To read','Reading','Finished'];
const filters=['All',...statuses];
let api,user,books=[],signup=false,filter='All',editing=null,removing=null,stop=()=>{},timer;
function el(tag,text,cls){
  const item=document.createElement(tag);
  item.textContent=text;
  if(cls)item.className=cls;
  return item;
}
function notice(msg){
  clearTimeout(timer);$('toast').textContent=msg;
  timer=setTimeout(()=>$('toast').textContent='',2600);
}
function clearView(){
  filter='All';$('search').value='';$('sort').selectedIndex=0;
}
function resetDialogs(){
  for(const d of document.querySelectorAll('dialog'))d.close();
  $('edit').reset();$('prompt').textContent='';editing=removing=null;
}
function session(next){
  stop();user=next;books=[];clearView();resetDialogs();
  $('books').replaceChildren();$('filters').replaceChildren();$('empty').hidden=true;
  $('boot').hidden=true;$('auth').hidden=!!user;$('shelf').hidden=!user;
  $('who').textContent=user?.email||'';$('out').hidden=!user||!!api.preview;
  $('login').reset();authMode(false);notice('');
  if(!user)return;
  $('load').textContent='Loading books…';$('add').disabled=true;
  const uid=user.uid;
  stop=api.watch(uid,rows=>{
    if(user?.uid!==uid)return;
    $('load').textContent='';$('add').disabled=false;books=rows;render();
  },()=>{
    if(user?.uid!==uid)return;
    books=[];render();$('empty').hidden=true;$('add').disabled=true;
    $('load').textContent='Cannot load your books. Check access rules and reload.';
  });
}
function authMode(create){
  signup=create;
  $('authError').textContent='';
  $('pass').value='';$('pass').autocomplete=create?'new-password':'current-password';
  $('heading').textContent=create?'Create account':'Welcome back';
  $('intro').textContent=create?'Start a private collection of your books.':'Log in to pick up where you left off.';
  $('hint').textContent=create?'Already registered?':'New to Leaf?';
  $('toggle').textContent=create?'Log in':'Create account';
  $('enter').textContent=create?'Create account':'Log in';
}
$('toggle').onclick=()=>authMode(!signup);
$('login').onsubmit=async e=>{
  e.preventDefault();
  $('enter').disabled=$('toggle').disabled=true;$('authError').textContent='';
  try{await api.enter(signup,$('email').value.trim(),$('pass').value)}
  catch(err){
    $('authError').textContent=err.code==='auth/network-request-failed'?'Check your connection and retry.':
      signup?'Could not create account. Check your email and password or try logging in.':'Login failed. Check your email and password.';
  }finally{$('enter').disabled=$('toggle').disabled=false}
};
$('out').onclick=()=>api.exit().catch(()=>notice('Could not log out. Please retry.'));
function editor(book){
  editing=book?.id||null;
  $('editTitle').textContent=book?'Edit book':'Add book';
  for(const k of ['title','author','notes'])$(k).value=book?.[k]||'';
  $('state').value=book?.status||(filter==='All'?statuses[0]:filter);
  $('editError').textContent='';$('editor').showModal();
}
$('add').onclick=()=>editor();
for(const btn of document.querySelectorAll('.cancel'))btn.onclick=resetDialogs;
function render(){
  $('filters').replaceChildren(...filters.map(f=>{
    const btn=el('button',f);
    btn.append(el('span',f==='All'?books.length:books.filter(b=>b.status===f).length));
    btn.setAttribute('aria-pressed',filter===f);
    btn.onclick=()=>{filter=f;render();$('filters').children[filters.indexOf(f)].focus()};
    return btn;
  }));
  const q=$('search').value.trim().toLowerCase();
  const rows=books.filter(b=>(filter==='All'||filter===b.status)&&
    (b.title+' '+b.author).toLowerCase().includes(q));
  const key=['','title','author'][$('sort').selectedIndex];
  if(key)rows.sort((a,b)=>a[key].localeCompare(b[key]));
  $('books').replaceChildren(...rows.map(b=>{
    const card=el('article',''),meta=el('div','','meta'),controls=el('div','','controls');
    const title=el('h3',b.title),author=el('p',b.author);
    title.dir=author.dir='auto';
    const edit=el('button','Edit'),del=el('button','Delete','remove');
    edit.onclick=()=>editor(b);
    del.onclick=()=>{
      removing=b.id;$('prompt').textContent='“'+b.title+'” will be removed from your library. This cannot be undone.';
      $('delError').textContent='';$('confirm').showModal();
    };
    controls.append(edit,del);
    meta.append(el('span',b.status,'status s'+statuses.indexOf(b.status)),title,author,controls);
    const color=Array.from(b.title).reduce((n,c)=>(n*18+c.codePointAt(0))%1013,0)%5;
    card.append(el('div','','cover c'+color),meta);
    return card;
  }));
  $('empty').hidden=rows.length>0;
  $('empty').querySelector('h2').textContent=books.length?'No matching books':'Your shelf is empty';
  $('empty').querySelector('p').textContent=books.length?'Try a different title, author or reading status.':'Add your first book to begin your collection.';
  $('reset').hidden=!books.length;
}
$('search').oninput=$('sort').onchange=render;
$('reset').onclick=()=>{clearView();render()};
async function write(del){
  const dialog=$(del?'confirm':'editor'),err=$(del?'delError':'editError');
  if(!navigator.onLine&&!api.preview){err.textContent='Reconnect before saving.';return}
  const uid=user.uid;
  dialog.querySelectorAll('button').forEach(b=>b.disabled=true);
  dialog.oncancel=e=>e.preventDefault();err.textContent='Saving…';
  try{
    if(del)await api.remove(uid,removing);
    else await api.save(uid,editing,{title:$('title').value.trim(),author:$('author').value.trim(),
      status:$('state').value,notes:$('notes').value.trim()});
    if(user?.uid!==uid)return;
    if(!del){clearView();render()}
    resetDialogs();notice(del?'Book deleted':'Book saved');
  }catch{err.textContent='Change failed. Check your connection and permissions.'}
  finally{dialog.querySelectorAll('button').forEach(b=>b.disabled=false);dialog.oncancel=null}
}
$('edit').onsubmit=e=>{e.preventDefault();write(false)};
$('delete').onclick=()=>write(true);
connect().then(client=>{api=client;$('mode').textContent=api.label;api.session(session)})
.catch(()=>{$('boot').textContent='Could not start Leaf. Check your connection and Firebase Hosting configuration.'});
