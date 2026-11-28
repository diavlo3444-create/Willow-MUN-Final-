import { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';

export function SiteClosureControl() {
  const [closed, setClosed] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let mounted = true;
    supabase.from('wm_site_closure').select('is_closed,closure_message').eq('id', true).maybeSingle()
      .then(({data,error:loadError}) => {
        if (!mounted) return;
        if (loadError) setError(loadError.message);
        if (data) { setClosed(Boolean(data.is_closed)); setMessage(data.closure_message || ''); }
        setLoading(false);
      });
    return () => { mounted = false; };
  }, []);
  const save = async (nextClosed: boolean) => {
    setSaving(true); setError('');
    const { error:saveError } = await supabase.from('wm_site_closure').upsert({ id:true, is_closed:nextClosed, closure_message:message, updated_at:new Date().toISOString() }, { onConflict:'id' });
    if (saveError) setError(saveError.message);
    else setClosed(nextClosed);
    setSaving(false);
  };
  return <section className="mx-4 my-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:mx-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-sm font-semibold">Global Site Closure</h2><p className="mt-1 text-xs opacity-70">Blocks public pages, registration and portals for everyone except Super Admin.</p></div>
      <span className={closed ? 'rounded-full bg-red-500/15 px-3 py-1 text-xs text-red-400' : 'rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-400'}>{closed ? 'Site closed' : 'Site online'}</span>
    </div>
    <label className="mt-4 block text-xs font-medium">Closure announcement shown to visitors</label>
    <textarea value={message} onChange={e=>setMessage(e.target.value)} rows={3} placeholder="Write the announcement visitors will see while the site is closed…" className="mt-2 w-full resize-y rounded-lg border border-current/15 bg-black/10 p-3 text-sm outline-none focus:border-amber-400/60" />
    {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    <div className="mt-3 flex flex-wrap gap-2">
      <button disabled={loading||saving||closed||!message.trim()} onClick={()=>void save(true)} className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">{saving?'Saving…':'Close Site'}</button>
      <button disabled={loading||saving||!closed} onClick={()=>void save(false)} className="rounded-lg border border-current/20 px-4 py-2 text-xs font-semibold disabled:opacity-40">{saving?'Saving…':'Reopen Site'}</button>
    </div>
  </section>;
}
