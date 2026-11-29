import { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { useAdminStore } from '../../context/AdminStoreContext';
import {
  canManageSiteClosure,
  getPublishedAnnouncementsForClosedSite,
} from '../../utils/siteClosureAnnouncements';
import { ConfirmDialog } from './ConfirmDialog';

interface CloseSiteActionButtonProps {
  className?: string;
}

export function CloseSiteActionButton({ className = '' }: CloseSiteActionButtonProps) {
  const { currentUser, data, siteClosed, siteClosureReady, toggleSiteClosed } = useAdminStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!canManageSiteClosure(currentUser)) return null;

  const publishedCount = getPublishedAnnouncementsForClosedSite(data.announcements).length;
  const targetClosed = !siteClosed;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await toggleSiteClosed(targetClosed);
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={!siteClosureReady || busy}
        onClick={() => setConfirmOpen(true)}
        className={[
          'inline-flex min-h-9 items-center gap-2 rounded-md border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50',
          siteClosed
            ? 'border-emerald-400/40 bg-emerald-600/20 text-emerald-100 hover:bg-emerald-600/30'
            : 'border-rose-400/40 bg-rose-700/85 text-white hover:bg-rose-600',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {siteClosed ? (
          <Unlock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{busy ? 'Saving…' : siteClosed ? 'Reopen Site' : 'Close Site'}</span>
      </button>

      <ConfirmDialog
        open={confirmOpen}
        title={targetClosed ? 'Close the public Willow MUN site?' : 'Reopen the public Willow MUN site?'}
        description={
          targetClosed
            ? publishedCount > 0
              ? `Visitors opening the website will immediately see a full-screen closed-site screen showing only your ${publishedCount} published announcement${publishedCount === 1 ? '' : 's'} (no intro animation or registration pages). Admin portal logins remain accessible.`
              : 'You currently have 0 published announcements. Visitors will see a closed-site placeholder notice until you create and publish announcements in the Announcements section.'
            : 'Public visitors across all devices will immediately regain access to the full Willow MUN website.'
        }
        confirmLabel={busy ? 'Updating…' : targetClosed ? 'Close Site' : 'Reopen Site'}
        tone={targetClosed ? 'danger' : 'primary'}
        onCancel={() => {
          if (!busy) setConfirmOpen(false);
        }}
        onConfirm={() => {
          void handleConfirm();
        }}
      />
    </>
  );
}
