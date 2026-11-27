import React, {createContext,useContext,useEffect,useState} from 'react';
import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
type Lang = 'fr' | 'sw';
const key = 'ccpd.language.v1';
const Context = createContext<{lang:Lang; t:(fr:string,sw:string)=>string; toggle:()=>void}>({lang:'fr',t:(fr)=>fr,toggle:()=>{}});
export function LanguageProvider({children}:{children:React.ReactNode}) {
 const [lang,setLang]=useState<Lang>('fr');
 const [ready,setReady]=useState(false);
 useEffect(()=>{let live=true; (async()=>{try {const value=Platform.OS==='web' ? localStorage.getItem(key):await SecureStore.getItemAsync(key); if(live && (value==='fr'||value==='sw'))setLang(value);}catch{}finally{if(live)setReady(true);}})();return()=>{live=false;};},[]);
 useEffect(()=>{if(!ready)return; if(Platform.OS==='web'){try{localStorage.setItem(key,lang);}catch{}}else void SecureStore.setItemAsync(key,lang).catch(()=>{});},[lang,ready]);
 return <Context.Provider value={{lang,t:(fr,sw)=>lang==='fr'?fr:sw,toggle:()=>setLang(v=>v==='fr'?'sw':'fr')}}>{children}</Context.Provider>;
}
export const useLanguage=()=>useContext(Context);
