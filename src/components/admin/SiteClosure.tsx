import { useCallback, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { CONFERENCE_DATA } from '../../data/conference';
import type { AnnouncementRecord } from '../../types/admin';
import {
  fetchPublicSiteClosureAndAnnouncements,
  SITE_STATUS_CHANGED_EVENT,
} from '../../services/siteAnnouncementsService';
import { navigateTo } from '../../utils/router';
import {
  formatAnnouncementDate,
  getPublishedAnnouncementsForClosedSite,
} from '../../utils/siteClosureAnnouncements';
import { WillowBackground } from '../WillowBackground';

export interface SiteClosureState {
  is_closed: boolean;
  closure_message: string;
}

export function useSiteClosure() {
  const [closure, setClosure] = useState<SiteClosureState>({ is_closed: false, closure_message: '' });
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    const bundle = await fetchPublicSiteClosureAndAnnouncements();
    setClosure({
      is_closed: bundle.isClosed,
      closure_message: bundle.closureMessage,
    });
    setAnnouncements(bundle.announcements);
    setReady(true);
  }, []);

  useEffect(() => {
    let mounted = true;
    const sync = async () => {
      const bundle = await fetchPublicSiteClosureAndAnnouncements();
      if (!mounted) return;
      setClosure({
        is_closed: bundle.isClosed,
        closure_message: bundle.closureMessage,
      });
      setAnnouncements(bundle.announcements);
      setReady(true);
    };

    void sync();
    const interval = window.setInterval(() => void sync(), 15000);
    window.addEventListener('focus', sync);
    window.addEventListener(SITE_STATUS_CHANGED_EVENT, sync);

    return () => {
      mounted = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', sync);
      window.removeEventListener(SITE_STATUS_CHANGED_EVENT, sync);
    };
  }, []);

  return { closure, announcements, ready, setClosure, refresh: load };
}

interface ClosedSiteAnnouncementsScreenProps {
  announcements?: AnnouncementRecord[];
  message?: string;
  showIndependentContact?: boolean;
}

/**
 * Full-screen closed-site view rendering ONLY official published Admin announcements
 * immediately upon load (zero intro curtain, zero registration/marketing chrome).
 */
export function ClosedSiteAnnouncementsScreen({
  announcements = [],
  message = '',
  showIndependentContact = false,
}: ClosedSiteAnnouncementsScreenProps) {
  const publishedAnnouncements = getPublishedAnnouncementsForClosedSite(announcements);

  return (
    <div className="relative min-h-[100dvh] flex flex-col justify-between bg-[#101408] text-[#ede6ca]">
      <WillowBackground />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-[#101408]/88 backdrop-blur-[2px]"
      />

      <header className="relative z-[1] border-b border-[#ede6ca]/18 px-[clamp(18px,5vw,64px)] py-5">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={CONFERENCE_DATA.brand.logoSrc}
              alt="Willow MUN emblem"
              width={36}
              height={36}
              className="h-9 w-9 object-contain shrink-0"
            />
            <div>
              <p className="font-serif text-lg sm:text-xl font-medium tracking-tight text-[#ede6ca] leading-none">
                Willow Model United Nations
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#a9b47e]">
                Session {CONFERENCE_DATA.brand.year}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-[2px] border border-[#ede6ca]/25 bg-[#161b0c]/90 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#a9b47e]">
            <span className="h-1.5 w-1.5 bg-[#a9b47e]" aria-hidden="true" />
            Site Closed · Official Announcements
          </span>
        </div>
      </header>

      <main className="relative z-[1] flex-1 px-[clamp(18px,5vw,64px)] py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <div className="border-b border-[#ede6ca]/22 pb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#a9b47e]">
              Secretariat Dispatch
            </p>
            <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#ede6ca] leading-[1.05]">
              Announcements
            </h1>
          </div>

          {publishedAnnouncements.length > 0 ? (
            <section
              aria-label="Official Admin Announcements"
              className="mt-8 space-y-5"
            >
              {publishedAnnouncements.map((item) => {
                const formattedDate = formatAnnouncementDate(item.publishDate);
                return (
                  <article
                    key={item.id}
                    className="border border-[#ede6ca]/20 bg-[#161b0c]/92 p-6 sm:p-8"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ede6ca]/14 pb-3.5">
                      <span className="rounded-[2px] border border-[#a9b47e]/45 bg-[#a9b47e]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a9b47e]">
                        [{item.badgeText || 'NOTICE'}]
                      </span>
                      {formattedDate && (
                        <time
                          dateTime={item.publishDate}
                          className="font-mono text-xs tabular-nums text-[#cfc8aa]/75"
                        >
                          {formattedDate}
                        </time>
                      )}
                    </div>

                    <h2 className="mt-4 font-serif text-2xl sm:text-3xl font-medium leading-snug text-[#ede6ca]">
                      {item.title}
                    </h2>

                    {item.summary.trim() && (
                      <p className="mt-3 max-w-[65ch] whitespace-pre-wrap text-sm sm:text-[15px] leading-[1.78] text-[#cfc8aa]">
                        {item.summary}
                      </p>
                    )}
                  </article>
                );
              })}
            </section>
          ) : (
            <section
              aria-label="Site closure notice"
              className="mt-8 border border-[#ede6ca]/20 bg-[#161b0c]/92 p-8 sm:p-10"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#a9b47e]">
                Notice
              </p>
              <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-medium text-[#ede6ca]">
                The site is currently closed
              </h2>
              <div className="mt-4 max-w-[60ch] space-y-4 text-sm sm:text-[15px] leading-[1.78] text-[#cfc8aa]">
                {(message.trim() ||
                  'Official announcements posted by the Willow MUN Administration will appear here.'
                )
                  .split(/\n{2,}/)
                  .map((paragraph, idx) => (
                    <p key={idx} className="whitespace-pre-wrap">
                      {paragraph}
                    </p>
                  ))}
              </div>
            </section>
          )}

          {showIndependentContact && (
            <p className="mt-6 border border-[#ede6ca]/16 bg-[#161b0c]/75 px-8 py-5 sm:px-10 text-sm sm:text-[15px] leading-[1.78] text-[#cfc8aa]">
              If you are interested in other Model UN opportunities in Riyadh, you are warmly welcome to reach out on WhatsApp at{' '}
              <a
                href="https://wa.me/966558792598"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#a9b47e] underline-offset-4 hover:text-[#ede6ca] hover:underline transition-colors whitespace-nowrap"
              >
                +966 55 879 2598
              </a>
              . This contact is independent of this website.
            </p>
          )}
        </div>
      </main>

      <footer className="relative z-[1] border-t border-[#ede6ca]/14 px-[clamp(18px,5vw,64px)] py-5">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 text-xs text-[#c9c2a6]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>{CONFERENCE_DATA.footer.copyright}</span>
            <a
              href="/privacy"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  navigateTo('/privacy');
                }
              }}
              className="underline underline-offset-4 hover:text-[#ede6ca]"
            >
              Privacy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  navigateTo('/terms');
                }
              }}
              className="underline underline-offset-4 hover:text-[#ede6ca]"
            >
              Terms
            </a>
          </div>

          <a
            href="/portal"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                e.preventDefault();
                navigateTo('/portal');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#ede6ca]/20 bg-[#161b0c]/85 px-3 py-1.5 font-medium text-[#c9c2a6] transition-colors hover:border-[#ede6ca]/45 hover:text-[#ede6ca]"
          >
            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Staff Portal</span>
          </a>
        </div>
      </footer>
    </div>
  );
}

export function MaintenanceScreen({
  message,
  announcements = [],
}: {
  message: string;
  announcements?: AnnouncementRecord[];
}) {
  return <ClosedSiteAnnouncementsScreen announcements={announcements} message={message} />;
}
