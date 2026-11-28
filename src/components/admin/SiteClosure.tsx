import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export interface SiteClosureState {
  is_closed: boolean;
  closure_message: string;
}

export function useSiteClosure() {
  const [closure, setClosure] = useState<SiteClosureState>({ is_closed: false, closure_message: '' });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      // Never leave the public site stuck on its blank loading background if
      // Supabase is slow or temporarily unreachable.
      const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 5000));
      try {
        const request = supabase
          .from('wm_site_closure')
          .select('is_closed,closure_message')
          .eq('id', true)
          .maybeSingle()
          .then(({ data, error }) => {
            if (error) throw error;
            return data as SiteClosureState | null;
          });
        const data = await Promise.race([request, timeout]);
        if (!mounted) return;
        if (data) setClosure(data);
      } catch (error) {
        console.error('Unable to load Willow site-closure state:', error);
      } finally {
        if (mounted) setReady(true);
      }
    };
    void load();
    const interval = window.setInterval(() => void load(), 15000);
    return () => { mounted = false; window.clearInterval(interval); };
  }, []);
  return { closure, ready, setClosure };
}

export function MaintenanceScreen({ message }: { message: string }) {
  return <main className="min-h-[100dvh] grid place-items-center bg-[#101408] px-6 text-[#ede6ca]">
    <section className="w-full max-w-xl border border-[#ede6ca]/20 bg-[#161b0c] p-8 text-center shadow-2xl">
      <p className="font-mono text-[10px] uppercase tracking-[.28em] text-[#a9b47e]">Willow MUN · Notice</p>
      <h1 className="mt-4 font-serif text-3xl font-medium">The site is temporarily closed</h1>
      <p className="mx-auto mt-4 max-w-md whitespace-pre-wrap text-sm leading-7 text-[#c9c2a6]">{message.trim() || 'Willow MUN is temporarily unavailable. Please check back later.'}</p>
    </section>
  </main>;
}
