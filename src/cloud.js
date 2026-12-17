import {initializeApp} from 'firebase/app';
import {getAuth, connectAuthEmulator, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, setPersistence, browserSessionPersistence} from 'firebase/auth';
import {getFirestore, connectFirestoreEmulator, collection, onSnapshot, doc, addDoc,
  updateDoc, deleteDoc, serverTimestamp, query, orderBy} from 'firebase/firestore';

export async function connect() {
  const local = ['127.0.0.1','localhost'].includes(location.hostname);
  // Firebase Hosting supplies the registered web app's public configuration.
  const config = local ? {apiKey:'local-demo-key',projectId:'demo-leaf',appId:'1:123:web:demo'} :
    await (await fetch('/__/firebase/init.json',{cache:'no-store'})).json();
  if (!config.apiKey || !config.projectId) throw Error('Missing web app configuration');
  const app=initializeApp(config), auth=getAuth(app), db=getFirestore(app);
  if(local){
    connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
    connectFirestoreEmulator(db,'127.0.0.1',8080);
  }
  await setPersistence(auth,browserSessionPersistence);
  const books=uid=>collection(db,'users',uid,'books');
  return {
    label:local?'Firebase Emulator':'',
    session:fn=>onAuthStateChanged(auth,fn),
    enter:(signup,email,pass)=>(signup?createUserWithEmailAndPassword:signInWithEmailAndPassword)(auth,email,pass),
    exit:()=>signOut(auth),
    watch:(uid,draw,fail)=>onSnapshot(query(books(uid),orderBy('updatedAt','desc')),
      {includeMetadataChanges:true}, snap=>{
        if(!snap.metadata.fromCache && !snap.metadata.hasPendingWrites)
          draw(snap.docs.map(d=>({...d.data(),id:d.id})));
      },fail),
    save(uid,id,book){
      const data={...book,updatedAt:serverTimestamp()};
      return id?updateDoc(doc(books(uid),id),data):addDoc(books(uid),data);
    },
    remove:(uid,id)=>deleteDoc(doc(books(uid),id))
  };
}
