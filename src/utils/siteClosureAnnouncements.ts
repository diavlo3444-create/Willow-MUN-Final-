import type { AdminUser, AnnouncementRecord, PortalKey } from '../types/admin';

export interface RawAnnouncementRow {
  id: string;
  title: string;
  summary: string | null;
  badge_text: string | null;
  image_url: string | null;
  publish_date: string | null;
  published: boolean | null;
  featured_in_banner: boolean | null;
  sort_order: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface RawSiteClosureRow {
  is_closed: boolean | null;
  closure_message: string | null;
  updated_at?: string | null;
}

export function mapAnnouncementRowToRecord(row: RawAnnouncementRow): AnnouncementRecord {
  const fallbackDate = row.updated_at ? String(row.updated_at).slice(0, 10) : new Date().toISOString().slice(0, 10);
  return {
    id: String(row.id),
    title: String(row.title || '').trim(),
    summary: String(row.summary || '').trim(),
    badgeText: String(row.badge_text || 'NEW').trim() || 'NEW',
    imageUrl: row.image_url ? String(row.image_url) : null,
    publishDate: String(row.publish_date || fallbackDate).trim() || fallbackDate,
    published: Boolean(row.published),
    featuredInBanner: Boolean(row.featured_in_banner),
    order: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : 1,
  };
}

export function mapAnnouncementRecordToRow(
  announcement: AnnouncementRecord,
  actorUserId?: string | null,
): {
  id: string;
  title: string;
  summary: string;
  badge_text: string;
  image_url: string | null;
  publish_date: string;
  published: boolean;
  featured_in_banner: boolean;
  sort_order: number;
  updated_by?: string | null;
  updated_at: string;
} {
  const cleanTitle = String(announcement.title || '').trim();
  const generatedId = `ann-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const id = String(announcement.id || '').trim() || generatedId;
  const today = new Date().toISOString().slice(0, 10);

  return {
    id,
    title: cleanTitle,
    summary: String(announcement.summary || '').trim(),
    badge_text: String(announcement.badgeText || 'NEW').trim() || 'NEW',
    image_url: announcement.imageUrl ? String(announcement.imageUrl).trim() : null,
    publish_date: String(announcement.publishDate || today).trim() || today,
    published: Boolean(announcement.published),
    featured_in_banner: Boolean(announcement.featuredInBanner),
    sort_order: Math.max(1, Number(announcement.order) || 1),
    ...(actorUserId ? { updated_by: actorUserId } : {}),
    updated_at: new Date().toISOString(),
  };
}

export function getPublishedAnnouncementsForClosedSite(
  announcements: AnnouncementRecord[],
): AnnouncementRecord[] {
  return [...announcements]
    .filter((item) => Boolean(item.published) && item.title.trim().length > 0)
    .sort((a, b) => {
      const orderDiff = (a.order ?? 999) - (b.order ?? 999);
      if (orderDiff !== 0) return orderDiff;
      return String(b.publishDate || '').localeCompare(String(a.publishDate || ''));
    });
}

export function canManageSiteClosure(user: Pick<AdminUser, 'role' | 'isActive'> | null | undefined): boolean {
  if (!user || !user.isActive) return false;
  return user.role === 'super_admin' || user.role === 'admin';
}

export function shouldAllowAdminAccessDuringClosure({
  isClosed,
  currentUser,
  loginPortal,
  pathname,
}: {
  isClosed: boolean;
  currentUser: Pick<AdminUser, 'role' | 'isActive'> | null | undefined;
  loginPortal?: PortalKey;
  pathname: string;
}): boolean {
  if (!isClosed) return true;
  if (canManageSiteClosure(currentUser)) return true;
  if (loginPortal === 'super_admin' || loginPortal === 'admin') return true;
  const clean = pathname.trim().toLowerCase();
  return clean === '/portal' || clean === '/admin-login' || clean === '/super-admin-login';
}

export const PERMANENT_SITE_CLOSURE_MESSAGE = `This website has been closed due to threats of legal action, pressure placed on the IT team to do things they were not comfortable with, and the involvement of a lawyer.

The decision was made to avoid further problems and protect the IT team from any additional pressure.

We apologize for any inconvenience and appreciate your understanding.`;

export function formatAnnouncementDate(dateValue?: string | null): string {
  const raw = String(dateValue || '').trim();
  if (!raw) return '';
  const parsed = new Date(raw.length === 10 ? `${raw}T00:00:00Z` : raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
