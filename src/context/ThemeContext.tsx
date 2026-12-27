import React,{createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';

export type ThemePreference='system'|'light'|'dark';
type ThemeContextValue={theme:ThemePreference;setTheme:(value:ThemePreference)=>void};
const ThemeContext=createContext<ThemeContextValue|undefined>(undefined);
const STORAGE_KEY='plu-theme-preference';

export const ThemeProvider:React.FC<React.PropsWithChildren>=({children})=>{
  const [theme,setThemeState]=useState<ThemePreference>(()=> {
    try {
      const saved=localStorage.getItem(STORAGE_KEY);
      return saved==='light'||saved==='dark'||saved==='system'?saved:'system';
    } catch { return 'system'; }
  });
  const setTheme=useCallback((value:ThemePreference)=>{
    setThemeState(value);
    try { localStorage.setItem(STORAGE_KEY,value); } catch { /* preference remains active for this session */ }
  },[]);
  useEffect(()=>{
    const media=window.matchMedia('(prefers-color-scheme: dark)');
    const apply=()=>{
      const resolved=theme==='system'?(media.matches?'dark':'light'):theme;
      document.documentElement.dataset.theme=resolved;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content',resolved==='dark'?'#0b1220':'#102a43');
    };
    apply();
    if(theme!=='system')return;
    media.addEventListener?.('change',apply);
    return()=>media.removeEventListener?.('change',apply);
  },[theme]);
  const value=useMemo(()=>({theme,setTheme}),[theme,setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useThemePreference=()=>{
  const value=useContext(ThemeContext);
  if(!value)throw new Error('ThemeProvider is missing');
  return value;
};
