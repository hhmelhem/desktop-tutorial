// Use the real client SDK against local emulators, without admin privileges.
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,doc,collection,setDoc,getDoc,getDocs,updateDoc,deleteDoc,serverTimestamp} from 'firebase/firestore';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const apps=[];
async function client(name,register=true){
 const app=initializeApp({projectId:'demo-leaf',apiKey:'local-demo-key'},name);apps.push(app);
 const auth=getAuth(app),db=getFirestore(app);
 connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
 connectFirestoreEmulator(db,'127.0.0.1',8080);
 if(register)await createUserWithEmailAndPassword(auth,name+randomUUID().slice(0,8)+'@example.test',randomUUID());
 return {uid:auth.currentUser?.uid,db};
}
let count=0;
async function check(label,op,denied=false){
 if(denied)await assert.rejects(op,{code:'permission-denied'});
 else await op();
 console.log('PASS R'+String(++count).padStart(2,'0'),label);
}
try{
 const a=await client('owner'),b=await client('other'),guest=await client('guest',false);
 const path='users/'+a.uid+'/books',ref=c=>doc(c.db,path,'example');
 const book={title:'Dune',author:'Frank Herbert',status:'Reading',notes:'',updatedAt:serverTimestamp()};
 await check('Owner creates a book',()=>setDoc(ref(a),book));
 await check('Owner reads saved title',async()=>assert.equal((await getDoc(ref(a))).data().title,'Dune'));
 await check('Owner updates status',()=>updateDoc(ref(a),{status:'Finished',updatedAt:serverTimestamp()}));
 await check('Owner lists updated book',async()=>assert.equal((await getDocs(collection(a.db,path))).docs[0].data().status,'Finished'));
 for(const [name,c] of [['Other user',b],['Guest',guest]]){
  await check(name+' cannot get',()=>getDoc(ref(c)),true);
  await check(name+' cannot list',()=>getDocs(collection(c.db,path)),true);
  await check(name+' cannot create',()=>setDoc(doc(c.db,path,'other'),book),true);
  await check(name+' cannot update',()=>updateDoc(ref(c),book),true);
  await check(name+' cannot delete',()=>deleteDoc(ref(c)),true);
 }
 for(const [name,patch] of Object.entries({blank:{title:'   '},overlength:{author:'x'.repeat(81)},status:{status:'Unknown'},extra:{admin:true},notes:{notes:73},time:{updatedAt:0}}))
  await check('Reject invalid field: '+name,()=>updateDoc(ref(a),patch),true);
 await check('Reject missing fields',()=>setDoc(ref(a),{title:'Only a title'}),true);
 await check('Other paths denied',()=>setDoc(doc(a.db,'public/entry'),book),true);
 await check('Owner deletes book',()=>deleteDoc(ref(a)));
 await check('Deletion persists',async()=>assert.equal((await getDoc(ref(a))).exists(),false));
}finally{await Promise.all(apps.map(deleteApp))}
