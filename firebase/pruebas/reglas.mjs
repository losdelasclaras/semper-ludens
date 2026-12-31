import {initializeTestEnvironment as I,assertSucceeds as ok,assertFails as no} from '@firebase/rules-unit-testing';import fs from 'fs';
import {doc,setDoc,updateDoc,getDoc,deleteDoc,serverTimestamp as T,collection,getDocs,query,where,arrayUnion} from 'firebase/firestore';
const t=await I({projectId:'demo-s',firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync('/home/user/semper-ludens/firebase/firestore.rules','utf8')}});
const a=t.authenticatedContext('ana').firestore(),b=t.authenticatedContext('bea').firestore(),z=t.unauthenticatedContext().firestore();const D='actas/abcdefghij0123456789',L='llave-0123456789abc';
const base=u=>({dueno:u,creada:T(),cambiada:T(),j:5,l:'x',v:'y',ent:null,conc:0,e0:{js:{}},e1:{js:{}},estado:'abierta',directo:true,jugadas:[]});let n=0;
const c=async(m,p)=>{try{await p;n++}catch(e){console.log('MAL:',m,e.message)}};
await c('sin sesion no crea',no(setDoc(doc(z,D),base('ana'))));await c('a nombre de otro',no(setDoc(doc(b,D),base('ana'))));await c('crea',ok(setDoc(doc(a,D),base('ana'))));
await c('otro no pone llave',no(setDoc(doc(b,D+'/privado/llave'),{llave:L})));await c('llave',ok(setDoc(doc(a,D+'/privado/llave'),{llave:L})));await c('otro no lee llave',no(getDoc(doc(b,D+'/privado/llave'))));
await c('otro no escribe',no(updateDoc(doc(b,D),{directo:false,cambiada:T()})));await c('llave mala',no(setDoc(doc(b,D+'/editores/bea'),{llave:'mala'})));await c('entra',ok(setDoc(doc(b,D+'/editores/bea'),{llave:L})));
await c('invitado escribe',ok(updateDoc(doc(b,D),{'e1.js.k1':{t:1},jugadas:arrayUnion({x:1}),cambiada:T()})));await c('no cambia dueno',no(updateDoc(doc(b,D),{dueno:'bea',cambiada:T()})));await c('campo raro',no(updateDoc(doc(a,D),{raro:1,cambiada:T()})));
await c('lee anonimo',ok(getDoc(doc(z,D))));await c('lista',ok(getDocs(query(collection(z,'actas'),where('directo','==',true)))));await c('invitado no borra',no(deleteDoc(doc(b,D))));await c('dueno edita',ok(updateDoc(doc(a,D),{estado:'enviada',cambiada:T()})));await c('otra coleccion',no(setDoc(doc(a,'otra/x'),{a:1})));await c('borra',ok(deleteDoc(doc(a,D))));
console.log(n,'de 18 bien');process.exit()
