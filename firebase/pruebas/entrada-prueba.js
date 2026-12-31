export * from './ent.js';
import {initializeFirestore as I,connectFirestoreEmulator as K} from 'firebase/firestore';
export const initializeFirestore=(a,o)=>{const d=I(a,o);K(d,'127.0.0.1',8085,window.UID?{mockUserToken:{sub:window.UID,user_id:window.UID}}:{});return d};
export const getAuth=()=>({authStateReady:async()=>{},currentUser:{uid:window.UID}});
export const signInAnonymously=async()=>({user:{uid:window.UID}});
