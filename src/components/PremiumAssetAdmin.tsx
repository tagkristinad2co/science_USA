import React, { useEffect, useState } from 'react';

interface AssetStatus { stored:boolean; verified:boolean; signingConfigured:boolean; expectedSize:number; expectedSha256:string; maxSize:number; }

export const PremiumAssetAdmin:React.FC=()=>{
  const [status,setStatus]=useState<AssetStatus|null>(null);
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [replace,setReplace]=useState(false);
  async function refresh(){
    try{
      const res=await fetch('/api/admin/premium-asset',{cache:'no-store',credentials:'same-origin'});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error||'Unable to check private asset.');
      setStatus(data);
    }catch(err){setError(err instanceof Error?err.message:'Unable to check private asset.');}
  }
  useEffect(()=>{void refresh();},[]);
  async function upload(){
    if(!file || !status){setError('Choose the approved ZIP file first.');return;}
    if(file.size!==status.expectedSize){setError('This file does not match the approved ZIP size.');return;}
    if(replace && !window.confirm('Replace the stored asset using the approved ZIP? Existing purchaser links will keep working if the same approved file and signing secret are retained.'))return;
    setBusy(true);setError('');setMessage('');
    try{
      const res=await fetch('/api/admin/premium-asset'+(replace?'?replace=1':''),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/zip'},body:file});
      const data=await res.json();
      if(!res.ok)throw new Error(data.error||'Upload could not be verified.');
      setMessage(data.message||'Private asset saved.');setFile(null);setReplace(false);await refresh();
    }catch(err){setError(err instanceof Error?err.message:'Private upload failed.');}
    finally{setBusy(false);}
  }
  return <section className="admin-premium-asset" style={{background:'#fff',border:'1px solid #e1e8f2',borderRadius:'14px',padding:'20px',marginBottom:'24px'}}>
    <h2 style={{fontSize:'22px'}}>Ultimate revision library · private delivery</h2>
    <p style={{fontSize:'14px'}}>Upload the approved complete revision ZIP here, not into public assets. File size and SHA-256 are checked before private storage. Buyers receive a signed paid-order download link.</p>
    {!status?<p>Checking private asset status…</p>:<>
      <div style={{display:'flex',gap:'10px',flexWrap:'wrap',fontSize:'13px',fontWeight:700,marginBottom:'14px'}}>
        <span>{status.verified?'✓ Approved ZIP verified':status.stored?'⚠ Stored asset does not match approved metadata':'ZIP not uploaded'}</span>
        <span>{status.signingConfigured?'✓ Download signing configured':'⚠ Download signing secret missing'}</span>
      </div>
      <p className="fine">Approved size: {status.expectedSize.toLocaleString()} bytes · {Math.round(status.maxSize/1024/1024)} MB max</p>
      <p className="fine" style={{overflowWrap:'anywhere'}}>SHA-256: {status.expectedSha256}</p>
      <label style={{display:'block',fontWeight:700,fontSize:13,marginBottom:8}}>Approved revision library ZIP
        <input type="file" accept=".zip,application/zip" onChange={e=>setFile(e.target.files?.[0]||null)} disabled={busy} style={{display:'block',maxWidth:'100%',marginTop:8}}/>
      </label>
      {status.stored && <label style={{fontSize:13,display:'block',marginBottom:12}}><input type="checkbox" checked={replace} onChange={e=>setReplace(e.target.checked)} disabled={busy}/> Explicitly replace stored asset (otherwise no overwrite)</label>}
      <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
        <button type="button" className="btn" onClick={upload} disabled={busy||!file}>{busy?'VERIFYING & UPLOADING…':'UPLOAD APPROVED ZIP'}</button>
        <button type="button" className="btn btn-outline" onClick={refresh} disabled={busy}>Refresh status</button>
      </div>
    </>}
    {message&&<p role="status" style={{fontSize:13,color:'#187c55',margin:'10px 0 0'}}>{message}</p>}
    {error&&<p role="alert" style={{fontSize:13,color:'#991b1b',margin:'10px 0 0'}}>{error}</p>}
  </section>;
};
