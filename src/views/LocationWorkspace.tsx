import React, { useState } from 'react';
import { LocateFixed, MapPin, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

type LocationRow = {
  user_id: string;
  display_name: string;
  precision_level: 'approximate' | 'precise';
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  captured_at: string;
  expires_at: string;
};

const LOCATION_CONSENT = 'plu-location-consent-v1';
const CAN_VIEW_LOCATIONS = ['District Officer', 'Admin', 'Super Admin', 'Secretary', 'National Leadership'];

export const LocationWorkspace: React.FC = () => {
  const { user } = useAuth();
  const canView = CAN_VIEW_LOCATIONS.includes(user?.role ?? '');
  const [consent, setConsent] = useState(false);
  const [precision, setPrecision] = useState<'approximate' | 'precise'>('approximate');
  const [durationHours, setDurationHours] = useState('1');
  const [sharing, setSharing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<LocationRow[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const shareLocation = () => {
    const client = supabase;
    if (!client || !consent || sharing) return;
    if (!navigator.geolocation) {
      setError('This browser does not support device location.');
      return;
    }
    setSharing(true);
    setError('');
    setNotice('');
    navigator.geolocation.getCurrentPosition(async (position) => {
      const expiresAt = new Date(Date.now() + Number(durationHours) * 60 * 60 * 1000).toISOString();
      const { error: saveError } = await client.rpc('set_my_location_sharing', {
        p_enabled: true,
        p_precision_level: precision,
        p_latitude: position.coords.latitude,
        p_longitude: position.coords.longitude,
        p_accuracy_m: position.coords.accuracy,
        p_expires_at: expiresAt,
        p_consent_version: LOCATION_CONSENT,
      });
      if (saveError) setError('Your location could not be shared. Check your account and consent settings.');
      else setNotice(`Location sharing is on for ${durationHours} hour(s). You can stop it at any time.`);
      setSharing(false);
    }, () => {
      setError('Location permission was denied or the device could not determine your position.');
      setSharing(false);
    }, { enableHighAccuracy: precision === 'precise', maximumAge: 0, timeout: 15000 });
  };

  const stopSharing = async () => {
    if (!supabase) return;
    setSharing(true);
    setError('');
    const { error: stopError } = await supabase.rpc('set_my_location_sharing', {
      p_enabled: false,
      p_precision_level: null,
      p_latitude: null,
      p_longitude: null,
      p_accuracy_m: null,
      p_expires_at: null,
      p_consent_version: null,
    });
    if (stopError) setError('Location sharing could not be stopped. Please retry.');
    else setNotice('Location sharing has been stopped.');
    setSharing(false);
  };

  const loadLocations = async () => {
    if (!supabase || !canView) return;
    setLoading(true);
    setError('');
    const { data, error: loadError } = await supabase.rpc('admin_list_scoped_locations');
    if (loadError) {
      setError('Location oversight is unavailable for your current role or jurisdiction.');
      setRows([]);
    } else {
      setRows((data ?? []) as LocationRow[]);
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Privacy & safety</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><MapPin size={24}/> Location sharing</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">Members control whether their device location is shared. Sharing is temporary, visible to authorized officers only, and can be stopped at any time.</p>
        </header>

        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 text-indigo-700" size={22}/>
            <div><h2 className="font-semibold">Share your location voluntarily</h2><p className="mt-1 text-sm text-slate-600">Your browser asks for permission only after you press Share. There is no silent or continuous background tracking. Sharing expires automatically within 24 hours.</p></div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-medium">Location detail
              <select value={precision} onChange={(e)=>setPrecision(e.target.value as 'approximate'|'precise')} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                <option value="approximate">Approximate (coarsened to about 1 km)</option>
                <option value="precise">Precise (device coordinates)</option>
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium">Sharing duration
              <select value={durationHours} onChange={(e)=>setDurationHours(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                <option value="1">1 hour</option><option value="8">8 hours</option><option value="24">24 hours</option>
              </select>
            </label>
          </div>
          <label className="mt-4 flex items-start gap-3 text-sm text-slate-700">
            <input type="checkbox" checked={consent} onChange={(e)=>setConsent(e.target.checked)} className="mt-1"/>
            <span>I understand that authorized PLU administrators within my jurisdiction, and higher-level administrators overseeing that jurisdiction, may view the location detail I selected until it expires. My location access is logged. I can stop sharing at any time.</span>
          </label>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={shareLocation} disabled={!consent||sharing} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"><LocateFixed size={16}/>{sharing?'Saving…':'Share my location'}</button>
            <button type="button" onClick={()=>void stopSharing()} disabled={sharing} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Stop sharing</button>
          </div>
        </section>

        {canView && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="font-semibold">Jurisdiction location oversight</h2><p className="mt-1 text-sm text-slate-600">Only currently shared locations inside your authorized scope are returned. Each view is audited.</p></div>
            <button type="button" onClick={()=>void loadLocations()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"><RefreshCw size={15}/>{loading?'Loading…':'Refresh locations'}</button>
          </div>
          {rows.length===0&&!loading?<p className="mt-4 text-sm text-slate-500">No members in your jurisdiction are currently sharing their location.</p>:<div className="mt-4 divide-y divide-slate-100">{rows.map((row)=><article key={row.user_id} className="grid gap-2 py-3 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="font-medium">{row.display_name}</p><p className="text-xs text-slate-500">{row.precision_level==='precise'?'Precise location':'Approximate location'} · captured {new Date(row.captured_at).toLocaleString()}</p></div><div className="text-sm sm:text-right"><p className="font-mono tabular-nums">{Number(row.latitude).toFixed(5)}, {Number(row.longitude).toFixed(5)}</p><p className="text-xs text-slate-500">Expires {new Date(row.expires_at).toLocaleString()}</p></div></article>)}</div>}
        </section>}
      </div>
    </main>
  );
};
