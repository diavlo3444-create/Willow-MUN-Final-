import { useEffect, useState } from 'react';
import { Lock, Megaphone, Unlock } from 'lucide-react';
import { useAdminStore } from '../../../context/AdminStoreContext';
import {
  formatAnnouncementDate,
  getPublishedAnnouncementsForClosedSite,
} from '../../../utils/siteClosureAnnouncements';

export function SiteClosureControl() {
  const {
    data,
    siteClosed,
    siteClosureReady,
    siteClosureMessage,
    toggleSiteClosed,
  } = useAdminStore();
  const [message, setMessage] = useState(siteClosureMessage);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setMessage(siteClosureMessage);
  }, [siteClosureMessage]);

  const publishedAnnouncements = getPublishedAnnouncementsForClosedSite(data.announcements);

  const handleToggle = async (nextClosed: boolean) => {
    setSaving(true);
    try {
      await toggleSiteClosed(nextClosed, message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="wm-surface-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--wm-hairline)] pb-4">
          <div>
            <h2 className="text-sm font-semibold text-[color:var(--wm-ink)]">Global Site Closure</h2>
            <p className="mt-1 text-xs text-[color:var(--wm-ink-secondary)]">
              When closed, public visitors immediately see a full-screen notice showing only your published Admin announcements. Admin sign-in remains open.
            </p>
          </div>
          <span
            className={
              siteClosed
                ? 'rounded border border-rose-400/35 bg-rose-500/15 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-rose-200'
                : 'rounded border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-emerald-200'
            }
          >
            {siteClosed ? 'Site Closed' : 'Site Online'}
          </span>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[color:var(--wm-ink-secondary)]">
            Fallback notice text (shown only if 0 announcements are published)
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="Optional fallback notice shown if no announcements are published…"
            className="w-full resize-y rounded border border-[color:var(--wm-hairline-strong)] bg-[color:var(--wm-canvas)] p-3 text-xs text-[color:var(--wm-ink)] outline-none focus:border-[color:var(--wm-accent)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!siteClosureReady || saving || siteClosed}
            onClick={() => void handleToggle(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded bg-rose-700 px-4 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-40 cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving && !siteClosed ? 'Closing…' : 'Close Site'}</span>
          </button>

          <button
            type="button"
            disabled={!siteClosureReady || saving || !siteClosed}
            onClick={() => void handleToggle(false)}
            className="inline-flex h-9 items-center gap-1.5 rounded border border-emerald-400/35 bg-emerald-600/20 px-4 text-xs font-semibold text-emerald-100 hover:bg-emerald-600/30 disabled:opacity-40 cursor-pointer"
          >
            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{saving && siteClosed ? 'Reopening…' : 'Reopen Site'}</span>
          </button>

          {siteClosed && (
            <button
              type="button"
              disabled={!siteClosureReady || saving}
              onClick={() => void handleToggle(true)}
              className="inline-flex h-9 items-center rounded border border-[color:var(--wm-hairline-strong)] px-3 text-xs text-[color:var(--wm-ink)] hover:bg-[color:var(--wm-inset)] disabled:opacity-40 cursor-pointer"
            >
              Save Fallback Message
            </button>
          )}
        </div>
      </section>

      <section className="wm-surface-panel p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[color:var(--wm-hairline)] pb-3">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[color:var(--wm-accent)]" aria-hidden="true" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[color:var(--wm-ink)]">
              Live Published Announcements Shown When Closed ({publishedAnnouncements.length})
            </h3>
          </div>
        </div>

        {publishedAnnouncements.length > 0 ? (
          <div className="divide-y divide-[color:var(--wm-hairline)]">
            {publishedAnnouncements.map((ann) => (
              <div key={ann.id} className="py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[color:var(--wm-accent)]">
                      [{ann.badgeText}]
                    </span>
                    <span className="font-semibold text-[color:var(--wm-ink)]">{ann.title}</span>
                  </div>
                  <span className="font-mono text-[10px] text-[color:var(--wm-ink-muted)]">
                    {formatAnnouncementDate(ann.publishDate)}
                  </span>
                </div>
                {ann.summary && (
                  <p className="mt-1 whitespace-pre-wrap text-[color:var(--wm-ink-secondary)]">
                    {ann.summary}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[color:var(--wm-ink-muted)]">
            No announcements are currently published. Create and publish an announcement in Website CMS &amp; Content → Announcements so visitors see your announcements immediately when the site is closed.
          </p>
        )}
      </section>
    </div>
  );
}
