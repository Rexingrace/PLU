import React from 'react';
import {useThemePreference} from '../../context/ThemeContext';

export const ThemePreferenceControl:React.FC=()=>{
  const {theme,setTheme}=useThemePreference();
  return (
    <label className="inline-flex items-center gap-2 text-xs text-slate-500">
      <span>Appearance</span>
      <select aria-label="Appearance preference" value={theme} onChange={(event)=>setTheme(event.target.value as 'system'|'light'|'dark')} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700">
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
};
