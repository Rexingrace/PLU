import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, Edit3, Loader2, Plus, RefreshCw, Save, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { OrganizationGovernanceWorkspace } from './OrganizationGovernanceWorkspace';

type UnitType = 'national' | 'region' | 'district' | 'county' | 'constituency' | 'subcounty' | 'municipality' | 'parish' | 'ward' | 'village' | 'diaspora_continent' | 'diaspora_country' | 'diaspora_region' | 'diaspora_city' | 'diaspora_chapter';
type OrgUnit = {
  id: string;
  unit_type: UnitType;
  name: string;
  code: string | null;
  parent_id: string | null;
  country_code: string | null;
  is_active: boolean;
  created_at: string;
};

const getUnitDepth = (unit: OrgUnit, byId: Map<string, OrgUnit>, seen = new Set<string>()): number => {
  if (!unit.parent_id || seen.has(unit.id)) return 0;
  const parent = byId.get(unit.parent_id);
  if (!parent) return 0;
  seen.add(unit.id);
  return 1 + getUnitDepth(parent, byId, seen);
};

const UNIT_LABELS: Record<UnitType, string> = {
  national: 'National',
  region: 'Region',
  district: 'District',
  county: 'County',
  constituency: 'Constituency',
  subcounty: 'Subcounty / Division',
  municipality: 'Municipality',
  parish: 'Parish',
  ward: 'Ward',
  village: 'Village / Cell',
  diaspora_continent: 'Diaspora continent',
  diaspora_country: 'Diaspora country',
  diaspora_region: 'State / Province',
  diaspora_city: 'Diaspora city',
  diaspora_chapter: 'Diaspora chapter',
};

const PARENT_TYPES: Partial<Record<UnitType, UnitType[]>> = {
  region: ['national'],
  district: ['region'],
  county: ['district'],
  constituency: ['district'],
  subcounty: ['district', 'county'],
  municipality: ['district'],
  parish: ['subcounty', 'municipality'],
  ward: ['municipality'],
  village: ['parish'],
  diaspora_continent: ['national'],
  diaspora_country: ['diaspora_continent'],
  diaspora_region: ['diaspora_country'],
  diaspora_city: ['diaspora_country', 'diaspora_region'],
  diaspora_chapter: ['diaspora_city'],
};

const UNIT_ORDER: UnitType[] = [
  'national', 'region', 'district', 'county', 'constituency', 'subcounty',
  'municipality', 'parish', 'ward', 'village',
  'diaspora_continent', 'diaspora_country', 'diaspora_region', 'diaspora_city', 'diaspora_chapter',
];

export const OrganizationWorkspace: React.FC = () => {
  const { user } = useAuth();
  const canManageAll = (user?.role === 'Admin' || user?.role === 'Super Admin') && import.meta.env.VITE_ENABLE_ORG_MANAGEMENT === 'true';
  const canManageLocal = user?.role === 'District Officer' && Boolean(user.scopeId) && import.meta.env.VITE_ENABLE_ORG_MANAGEMENT === 'true';
  const canManage = canManageAll || canManageLocal;
  const [units, setUnits] = useState<OrgUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [unitType, setUnitType] = useState<UnitType>('national');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parentId, setParentId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [countryCode, setCountryCode] = useState('UG');
  const [activeSection, setActiveSection] = useState<'hierarchy' | 'governance'>('hierarchy');

  const loadUnits = useCallback(async () => {
    if (!supabase) {
      setError('Organizational services are temporarily unavailable.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const { data, error: queryError } = await supabase
      .from('org_units')
      .select('id,unit_type,name,code,parent_id,country_code,is_active,created_at')
      .order('name', { ascending: true });
    if (queryError) {
      setError('We could not load the organizational structure. Please try again.');
      setUnits([]);
    } else {
      setUnits((data ?? []) as OrgUnit[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadUnits();
  }, [loadUnits]);

  const byId = useMemo(() => new Map(units.map((unit) => [unit.id, unit])), [units]);
  const scopedUnitIds = useMemo(() => {
    if (!canManageLocal || !user?.scopeId) return new Set<string>();
    const root = units.find((unit) => unit.id === user.scopeId || unit.code === user.scopeId || unit.name === user.scopeId);
    if (!root) return new Set<string>();
    const ids = new Set<string>([root.id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const unit of units) if (unit.parent_id && ids.has(unit.parent_id) && !ids.has(unit.id)) { ids.add(unit.id); changed = true; }
    }
    return ids;
  }, [units, canManageLocal, user?.scopeId]);
  const parentOptions = useMemo(() => {
    const expected = PARENT_TYPES[unitType];
    if (!expected) return [];
    return units.filter((unit) => expected.includes(unit.unit_type) && unit.is_active && (!canManageLocal || scopedUnitIds.has(unit.id)));
  }, [units, unitType, canManageLocal, scopedUnitIds]);

  const resetForm = () => {
    setEditingId(null);
    setUnitType(canManageLocal ? 'subcounty' : 'national');
    setName('');
    setCode('');
    setParentId('');
    setCountryCode('UG');
    setShowForm(false);
  };

  const startEdit = (unit: OrgUnit) => {
    setEditingId(unit.id);
    setUnitType(unit.unit_type);
    setName(unit.name);
    setCode(unit.code ?? '');
    setParentId(unit.parent_id ?? '');
    setCountryCode(unit.country_code ?? 'UG');
    setShowForm(true);
    setError('');
    setNotice('');
  };

  const saveUnit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !canManage) return;
    if (!name.trim()) {
      setError('Enter an organizational unit name.');
      return;
    }
    if (unitType !== 'national' && !parentId) {
      setError('Select the correct parent unit before saving.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    const payload = {
      unit_type: unitType,
      name: name.trim(),
      code: code.trim() || null,
      parent_id: unitType === 'national' ? null : parentId,
      country_code: countryCode.trim().toUpperCase() || 'UG',
    };
    const result = canManageLocal
      ? editingId
        ? await supabase.rpc('admin_update_scoped_org_unit', { p_unit_id: editingId, p_name: payload.name, p_code: payload.code, p_is_active: units.find((unit) => unit.id === editingId)?.is_active ?? true })
        : await supabase.rpc('admin_create_scoped_org_unit', { p_unit_type: payload.unit_type, p_name: payload.name, p_code: payload.code, p_parent_id: parentId, p_country_code: payload.country_code })
      : editingId
        ? await supabase.from('org_units').update(payload).eq('id', editingId).select('id').single()
        : await supabase.from('org_units').insert(payload).select('id').single();
    if (result.error) {
      setError('The organizational change could not be saved. Check the selected parent and unit details.');
    } else {
      setNotice(editingId ? 'Organizational unit updated.' : 'Organizational unit created.');
      resetForm();
      await loadUnits();
    }
    setSaving(false);
  };

  const toggleActive = async (unit: OrgUnit) => {
    if (!supabase || !canManage) return;
    setSaving(true);
    setError('');
    setNotice('');
    const { error: updateError } = canManageLocal
      ? (await supabase.rpc('admin_update_scoped_org_unit', { p_unit_id: unit.id, p_name: unit.name, p_code: unit.code, p_is_active: !unit.is_active })).error
      : (await supabase.from('org_units').update({ is_active: !unit.is_active }).eq('id', unit.id)).error;
    if (updateError) {
      setError('The unit status could not be changed. Check its active child units and try again.');
    } else {
      setNotice(unit.is_active ? 'Unit deactivated.' : 'Unit reactivated.');
      await loadUnits();
    }
    setSaving(false);
  };

  const sortedUnits = useMemo(() => {
    const children = new Map<string, OrgUnit[]>();
    const roots: OrgUnit[] = [];
    for (const unit of units) {
      if (!unit.parent_id || !byId.has(unit.parent_id)) roots.push(unit);
      else children.set(unit.parent_id, [...(children.get(unit.parent_id) ?? []), unit]);
    }
    const sortBranch = (items: OrgUnit[]) => items.sort((a, b) => {
      const order = UNIT_ORDER.indexOf(a.unit_type) - UNIT_ORDER.indexOf(b.unit_type);
      return order || a.name.localeCompare(b.name);
    });
    const ordered: OrgUnit[] = [];
    const visited = new Set<string>();
    const visit = (unit: OrgUnit) => {
      if (visited.has(unit.id)) return;
      visited.add(unit.id);
      ordered.push(unit);
      for (const child of sortBranch([...(children.get(unit.id) ?? [])])) visit(child);
    };
    for (const root of sortBranch([...roots])) visit(root);
    // Keep malformed/orphaned legacy rows visible for administrators to resolve.
    for (const unit of units) if (!visited.has(unit.id)) visit(unit);
    const query = searchQuery.trim().toLowerCase();
    if (!query) return ordered;
    const matches = new Set(ordered.filter((unit) =>
      `${unit.name} ${unit.code ?? ''} ${UNIT_LABELS[unit.unit_type]}`.toLowerCase().includes(query)
    ).map((unit) => unit.id));
    // Include each matching unit's ancestors so search results retain their place in the tree.
    for (const unit of ordered) {
      if (!matches.has(unit.id)) continue;
      let parentId = unit.parent_id;
      while (parentId) {
        if (matches.has(parentId)) break;
        matches.add(parentId);
        parentId = byId.get(parentId)?.parent_id ?? null;
      }
    }
    return ordered.filter((unit) => matches.has(unit.id));
  }, [units, byId, searchQuery]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Administration</p>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><Building2 className="h-6 w-6" /> Organizational structure</h1>
            <p className="mt-1 text-sm text-slate-600">Manage the national-to-local hierarchy and diaspora chapters.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void loadUnits()} disabled={loading || saving} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50">
              <RefreshCw size={16} /> Refresh
            </button>
            {canManage && <button type="button" onClick={() => { resetForm(); setUnitType(canManageLocal ? 'subcounty' : 'national'); setShowForm(true); }} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-700">
              <Plus size={16} /> Add unit
            </button>}
          </div>
        </header>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button type="button" onClick={() => setActiveSection('hierarchy')} className={activeSection === 'hierarchy' ? 'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100'}>Geographic hierarchy</button>
          <button type="button" onClick={() => setActiveSection('governance')} className={activeSection === 'governance' ? 'rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white' : 'rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100'}>Offices & governance</button>
        </div>
        {activeSection === 'governance' ? <OrganizationGovernanceWorkspace /> : <>
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
        {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Total units</p><p className="mt-1 text-2xl font-bold">{units.length}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Active units</p><p className="mt-1 text-2xl font-bold text-emerald-700">{units.filter((unit) => unit.is_active).length}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Uganda units</p><p className="mt-1 text-2xl font-bold">{units.filter((unit) => !unit.unit_type.startsWith('diaspora_')).length}</p></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Diaspora units</p><p className="mt-1 text-2xl font-bold">{units.filter((unit) => unit.unit_type.startsWith('diaspora_')).length}</p></div>
        </section>

        {showForm && canManage && (
          <form onSubmit={(event) => void saveUnit(event)} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">{editingId ? 'Edit organizational unit' : 'Create organizational unit'}</h2>
              <button type="button" onClick={resetForm} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close form"><X size={18} /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-sm font-medium">Unit type
                <select value={unitType} onChange={(event) => { setUnitType(event.target.value as UnitType); setParentId(''); }} disabled={Boolean(editingId)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  {UNIT_ORDER.filter((type) => !canManageLocal || ['county','constituency','subcounty','municipality','parish','ward','village'].includes(type)).map((type) => <option key={type} value={type}>{UNIT_LABELS[type]}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm font-medium">Name
                <input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Unit name" />
              </label>
              <label className="space-y-1 text-sm font-medium">Code (optional)
                <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} maxLength={32} className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Unique unit code" />
              </label>
              {unitType.startsWith('diaspora_') && <label className="space-y-1 text-sm font-medium">Country code
                <input value={countryCode} onChange={(event) => setCountryCode(event.target.value.toUpperCase())} maxLength={2} minLength={2} pattern="[A-Z]{2}" required className="w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="UG" />
              </label>}
              {unitType !== 'national' && <label className="space-y-1 text-sm font-medium">Parent unit
                <select value={parentId} onChange={(event) => setParentId(event.target.value)} required className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  <option value="">Select parent unit</option>
                  {parentOptions.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}{unit.code ? ` · ${unit.code}` : ''}</option>)}
                </select>
              </label>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button disabled={saving} type="submit" className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-600 disabled:opacity-50">
                {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} {editingId ? 'Save changes' : 'Create unit'}
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button>
            </div>
          </form>
        )}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {UNIT_ORDER.map((type) => <div key={type} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium text-slate-500">{UNIT_LABELS[type]}</p><p className="mt-1 text-2xl font-bold text-slate-900">{units.filter((unit) => unit.unit_type === type).length}</p></div>)}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="font-semibold">Organizational hierarchy</h2><p className="text-xs text-slate-500">{units.length} units · server-backed records</p></div>
            <div className="flex items-center gap-2"><label className="relative block w-full sm:w-72"><Search size={16} className="absolute left-3 top-2.5 text-slate-400" /><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search units or codes" className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm" /></label>{loading && <Loader2 className="animate-spin text-slate-500" size={18} />}</div>
          </div>
          {loading ? <p className="p-8 text-center text-sm text-slate-500">Loading organizational units…</p> : units.length === 0 ? (
            <div className="p-10 text-center"><Building2 className="mx-auto mb-3 text-slate-400" size={30} /><p className="font-medium">No organizational units have been created.</p><p className="mt-1 text-sm text-slate-500">Start by creating the national unit, then add its regions and lower levels.</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Unit</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Parent</th><th className="px-4 py-3">Code</th><th className="px-4 py-3">Country</th><th className="px-4 py-3">Status</th>{canManage && <th className="px-4 py-3">Actions</th>}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedUnits.map((unit) => <tr key={unit.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium"><span style={{ paddingLeft: `${Math.min(getUnitDepth(unit, byId), 6) * 14}px` }} className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-indigo-500" />{unit.name}</span></td>
                    <td className="px-4 py-3">{UNIT_LABELS[unit.unit_type]}</td>
                    <td className="px-4 py-3 text-slate-600">{unit.parent_id ? byId.get(unit.parent_id)?.name ?? 'Unavailable' : '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs">{unit.code || '—'}</td>
                    <td className="px-4 py-3 text-xs">{unit.country_code || '—'}</td>
                    <td className="px-4 py-3"><span className={unit.is_active ? 'rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700' : 'rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600'}>{unit.is_active ? 'Active' : 'Inactive'}</span></td>
                    {canManage && <td className="px-4 py-3">{(canManageAll || (canManageLocal && scopedUnitIds.has(unit.id) && !['national','region','district'].includes(unit.unit_type))) && <div className="flex gap-2">
                      <button type="button" onClick={() => startEdit(unit)} className="rounded-md border border-slate-300 p-2 hover:bg-slate-100" title="Edit unit"><Edit3 size={14} /></button>
                      <button type="button" disabled={saving} onClick={() => void toggleActive(unit)} className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100 disabled:opacity-50">{unit.is_active ? 'Deactivate' : 'Activate'}</button>
                    </div>}</td>}
                  </tr>)}
                </tbody>
              </table>
              {sortedUnits.length === 0 && <p className="p-6 text-center text-sm text-slate-500">No units match this search.</p>}
            </div>
          )}
        </section>

        {!canManage && <p className="text-xs text-slate-500">You have read-only access. Organizational changes require an authorized administrator.</p>}
        {canManageLocal && <p className="text-xs text-slate-500">Local administration is restricted to child units inside your assigned district. District, regional and national structures cannot be changed here.</p>}
        <p className="text-xs text-slate-500">Uganda and diaspora structures are managed independently. Database rules validate each parent-child relationship, prevent hierarchy cycles and preserve active descendants. Historical transfers and appointments are maintained separately from a person's canonical identity.</p>
        </>}
      </div>
    </main>
  );
};
