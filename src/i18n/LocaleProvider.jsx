'use client';
import {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {createTranslator} from './translator';
export const LocaleContext=createContext({locale:'en',t:text=>text});
/** The Hindi dictionary is large, so it is fetched only once a visitor chooses Hindi; until then text stays English. */
let hindi;
const loadHindi=()=>(hindi??=import('./hi.json').then((m)=>createTranslator(m.default)));
export function LocaleProvider({children}) {
  const [locale,setLocale]=useState('en');
  const [toHindi,setToHindi]=useState(null);
  // English is the static server snapshot. Restore the visitor's choice after hydration.
  useEffect(()=>{try{if(localStorage.getItem('nv-locale')==='hi')setLocale('hi')}catch{}},[]);
  useEffect(()=>{if(locale==='hi')loadHindi().then((t)=>setToHindi(()=>t)).catch(()=>{hindi=undefined})},[locale]);
  // The page switches language once the dictionary has arrived, so it never shows half-translated text.
  const active=locale==='hi'&&toHindi?'hi':'en';
  useEffect(()=>{document.documentElement.lang=active},[active]);
  const value=useMemo(()=>({locale:active,t:active==='hi'?toHindi:text=>text,setLocale:next=>{
    if(!['en','hi'].includes(next))return;
    setLocale(next);try{localStorage.setItem('nv-locale',next)}catch{}
  }}),[active,toHindi]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
export const useLocale=()=>useContext(LocaleContext);
export function LanguageToggle() {
  const {locale,setLocale}=useLocale();
  return <button className="language-toggle" type="button" onClick={()=>setLocale(locale==='en'?'hi':'en')} aria-label={locale==='en'?'Switch language to Hindi':'भाषा अंग्रेज़ी में बदलें'} title={locale==='en'?'Read in Hindi':'Read in English'}><span lang="en" className={locale==='en'?'is-current':''}>EN</span><span aria-hidden="true">/</span><span lang="hi" className={locale==='hi'?'is-current':''}>हिं</span></button>;
}
