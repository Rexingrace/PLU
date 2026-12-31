import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, FileText, Loader2, RefreshCw, UploadCloud } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

type DocumentRow = { id:string; owner_user_id:string|null; member_id:string|null; storage_path:string; original_filename:string; mime_type:string; size_bytes:number; document_type:string; review_status:string; uploaded_by:string; reviewed_by:string|null; reviewed_at:string|null; review_notes:string|null; org_unit_id:string|null; expires_at:string|null; created_at:string };
type Unit = { id:string; name:string; unit_type:string };
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf','image/jpeg','image/png','image/webp'];

export const DocumentsWorkspace: React.FC = () => {
  const { user } = useAuth();
  const enabled = import.meta.env.VITE_ENABLE_DOCUMENTS === 'true';
  const canReview = enabled && ['Admin','Secretary','District Officer'].includes(user?.role ?? '');
  const [documents,setDocuments] = useState<DocumentRow[]>([]);
  const [units,setUnits] = useState<Unit[]>([]);
  const [memberId,setMemberId] = useState<string|null>(null);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [file,setFile] = useState<File|null>(null);
  const [documentType,setDocumentType] = useState('identity_document');
  const [orgUnitId,setOrgUnitId] = useState('');
  const [expiresAt,setExpiresAt] = useState('');
  const [reviewNotes,setReviewNotes] = useState<Record<string,string>>({});

  const load = useCallback(async () => {
    if (!supabase) {setError('Document services are temporarily unavailable.');setLoading(false);return;}
    setLoading(true);setError('');
    const [docs,unitResult,memberResult] = await Promise.all([
      supabase.from('documents').select('id,owner_user_id,member_id,storage_path,original_filename,mime_type,size_bytes,document_type,review_status,uploaded_by,reviewed_by,reviewed_at,review_notes,org_unit_id,expires_at,created_at').order('created_at',{ascending:false}).limit(200),
      supabase.from('org_units').select('id,name,unit_type').eq('is_active',true).order('name'),
      user?.id ? supabase.from('members').select('id').eq('owner_user_id',user.id).eq('status','active').limit(1).maybeSingle() : Promise.resolve({data:null,error:null}),
    ]);
    if (docs.error || unitResult.error) setError('Some document records could not be loaded. Check your access and try again.');
    setDocuments((docs.data ?? []) as DocumentRow[]);
    setUnits((unitResult.data ?? []) as Unit[]);
    setMemberId(memberResult.data?.id ?? null);
    setLoading(false);
  },[user?.id]);
  useEffect(() => {void load();},[load]);

  const unitNames = useMemo(() => new Map(units.map((unit) => [unit.id,unit.name])),[units]);

  const uploadDocument = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !user?.id || !file || !enabled) return;
    if (!ALLOWED_TYPES.includes(file.type) || file.size<1 || file.size>MAX_BYTES) {
      setError('Choose a PDF, JPEG, PNG or WebP file up to 10 MB.');
      return;
    }
    setBusy(true);setError('');setNotice('');
    const safeName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g,'_').slice(-100) || 'document';
    const storagePath = user.id + '/' + crypto.randomUUID() + '-' + safeName;
    const {error:uploadError} = await supabase.storage.from('plu-private-documents').upload(storagePath,file,{contentType:file.type,upsert:false});
    if (uploadError) {
      setError('The file could not be uploaded. Check its format and size, then try again.');
      setBusy(false);return;
    }
    const {error:recordError} = await supabase.rpc('submit_document_record',{
      p_storage_path:storagePath,p_original_filename:file.name,p_mime_type:file.type,
      p_size_bytes:file.size,p_document_type:documentType,p_member_id:memberId,
      p_org_unit_id:orgUnitId || null,p_expires_at:expiresAt || null,p_supersedes_document_id:null,
    });
    if (recordError) {
      await supabase.storage.from('plu-private-documents').remove([storagePath]);
      setError('The document record could not be completed. Check your membership and organizational access.');
    } else {
      setNotice('Document uploaded and sent for review.');
      setFile(null);setDocumentType('identity_document');setOrgUnitId('');setExpiresAt('');
      const input=document.getElementById('plu-document-file') as HTMLInputElement|null;
      if(input) input.value='';
      await load();
    }
    setBusy(false);
  };

  const reviewDocument = async (document:DocumentRow,decision:'approved'|'rejected') => {
    if (!supabase || !canReview) return;
    const notes = reviewNotes[document.id] || '';
    if (decision==='rejected' && notes.trim().length<3) {setError('Enter a reason before rejecting a document.');return;}
    setBusy(true);setError('');setNotice('');
    const {error:reviewError}=await supabase.rpc('review_document',{p_document_id:document.id,p_decision:decision,p_review_notes:notes.trim() || null});
    if(reviewError) setError('The document review could not be saved. Check your assigned organizational scope.');
    else {setNotice(decision==='approved'?'Document review approved.':'Document returned as rejected.');await load();}
    setBusy(false);
  };

  const openDocument = async (document:DocumentRow) => {
    if(!supabase) return;
    setError('');
    const {data,error:linkError}=await supabase.storage.from('plu-private-documents').createSignedUrl(document.storage_path,60);
    if(linkError || !data?.signedUrl) {setError('The document preview is unavailable or your access has changed.');return;}
    window.open(data.signedUrl,'_blank','noopener,noreferrer');
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-700">PLU PPRMS · Records</p><h1 className="mt-1 flex items-center gap-2 text-2xl font-bold"><FileCheck2 size={24}/> Documents & verification</h1><p className="mt-1 text-sm text-slate-500">Private document storage, review decisions and expiry tracking.</p></div>
          <button type="button" onClick={() => void load()} disabled={loading||busy} className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><RefreshCw size={16}/> Refresh</button>
        </header>
        {!enabled && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Document services are not enabled for this release.</p>}
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

        {enabled && <form onSubmit={(event)=>void uploadDocument(event)} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1 sm:col-span-2 lg:col-span-4"><h2 className="font-semibold">Upload a private document</h2><p className="text-xs text-slate-500">PDF, JPEG, PNG or WebP · maximum 10 MB · files are not publicly accessible.</p></div>
          <label className="space-y-1 text-sm font-medium">Document type<select value={documentType} onChange={(e)=>setDocumentType(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="identity_document">Identity document</option><option value="membership_form">Membership form</option><option value="profile_photo">Profile photo</option><option value="student_proof">Student proof</option><option value="proof_of_address">Proof of address</option><option value="appointment_letter">Appointment letter</option><option value="official_letter">Official letter</option><option value="other">Other</option></select></label>
          {canReview && <label className="space-y-1 text-sm font-medium">Organizational scope<select value={orgUnitId} onChange={(e)=>setOrgUnitId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Personal / no unit</option>{units.map((unit)=><option key={unit.id} value={unit.id}>{unit.name} · {unit.unit_type}</option>)}</select></label>}
          <label className="space-y-1 text-sm font-medium">Expiry date (optional)<input type="date" value={expiresAt} onChange={(e)=>setExpiresAt(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2"/></label>
          <label className="space-y-1 text-sm font-medium">Choose file<input id="plu-document-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" required onChange={(e)=>setFile(e.target.files?.[0] || null)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"/></label>
          <div className="flex items-end sm:col-span-2 lg:col-span-4"><button disabled={busy||!file} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy?<Loader2 size={16} className="animate-spin"/>:<UploadCloud size={16}/>} Upload securely</button></div>
        </form>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold">Document register</h2><p className="text-xs text-slate-500">Only records in your account or assigned organizational scope are shown.</p></div>
          {loading?<div className="p-8 text-center text-sm text-slate-500"><Loader2 className="mx-auto mb-2 animate-spin"/>Loading documents…</div>:documents.length===0?<p className="p-8 text-center text-sm text-slate-500">No documents are available in your access scope.</p>:<div className="divide-y divide-slate-100">{documents.map((document)=><article key={document.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3"><div className="rounded-lg bg-indigo-50 p-2 text-indigo-700"><FileText size={20}/></div><div className="min-w-0"><h3 className="truncate font-semibold">{document.original_filename}</h3><p className="mt-1 text-xs capitalize text-slate-500">{document.document_type.replaceAll('_',' ')} · {(Number(document.size_bytes)/1024).toFixed(0)} KB · {unitNames.get(document.org_unit_id||'')||'Personal record'}</p><p className="mt-1 text-xs text-slate-500">Uploaded {new Date(document.created_at).toLocaleString()}{document.expires_at?' · Expires '+document.expires_at:''}</p>{document.review_notes&&<p className="mt-1 text-xs text-amber-700">{document.review_notes}</p>}</div></div>
            <div className="flex flex-wrap items-center gap-2"><span className={document.review_status==='approved'?'rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700':document.review_status==='rejected'?'rounded-full bg-red-50 px-2 py-1 text-xs text-red-700':'rounded-full bg-amber-50 px-2 py-1 text-xs text-amber-700'}>{document.review_status.replaceAll('_',' ')}</span><button type="button" onClick={()=>void openDocument(document)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium">Preview</button>{canReview&&document.review_status==='pending_review'&&<><input value={reviewNotes[document.id]||''} onChange={(e)=>setReviewNotes((old)=>({...old,[document.id]:e.target.value}))} placeholder="Review note" className="w-36 rounded-lg border border-slate-300 px-2 py-2 text-xs"/><button type="button" disabled={busy} onClick={()=>void reviewDocument(document,'approved')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"><CheckCircle2 size={13}/> Approve</button><button type="button" disabled={busy} onClick={()=>void reviewDocument(document,'rejected')} className="rounded-lg border border-red-200 px-3 py-2 text-xs text-red-700">Reject</button></>}</div>
          </article>)}</div>}
        </section>
      </div>
    </main>
  );
};
