import { supabase } from '../lib/supabase';
import type { AnnouncementRecord } from '../types/admin';
import {
  getPublishedAnnouncementsForClosedSite,
  mapAnnouncementRecordToRow,
  mapAnnouncementRowToRecord,
  type RawAnnouncementRow,
  type RawSiteClosureRow,
} from '../utils/siteClosureAnnouncements';

export const SITE_STATUS_CHANGED_EVENT = 'willowmun:site-status-changed';

export interface PublicSiteClosureBundle {
  isClosed: boolean;
  closureMessage: string;
  announcements: AnnouncementRecord[];
  updatedAt: string | null;
  error?: string;
}

export function emitSiteStatusChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SITE_STATUS_CHANGED_EVENT));
  }
}

export async function fetchPublicSiteClosureAndAnnouncements(): Promise<PublicSiteClosureBundle> {
  const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 5000));

  try {
    const request = Promise.all([
      supabase
        .from('wm_site_closure')
        .select('is_closed,closure_message,updated_at')
        .eq('id', true)
        .maybeSingle(),
      supabase
        .from('wm_announcements')
        .select('id,title,summary,badge_text,image_url,publish_date,published,featured_in_banner,sort_order,updated_at')
        .eq('published', true)
        .order('sort_order', { ascending: true })
        .order('updated_at', { ascending: false }),
    ]);

    const result = await Promise.race([request, timeout]);
    if (!result) {
      return {
        isClosed: false,
        closureMessage: '',
        announcements: [],
        updatedAt: null,
        error: 'Timed out loading site status from Supabase.',
      };
    }

    const [closureRes, annRes] = result;
    if (closureRes.error) {
      console.error('Unable to load Willow site-closure state:', closureRes.error);
    }
    if (annRes.error) {
      console.error('Unable to load published Willow announcements:', annRes.error);
    }

    const closureRow = (closureRes.data as RawSiteClosureRow | null) ?? null;
    const mappedAnnouncements = Array.isArray(annRes.data)
      ? getPublishedAnnouncementsForClosedSite(
          (annRes.data as RawAnnouncementRow[]).map(mapAnnouncementRowToRecord),
        )
      : [];

    return {
      isClosed: Boolean(closureRow?.is_closed),
      closureMessage: String(closureRow?.closure_message || ''),
      announcements: mappedAnnouncements,
      updatedAt: closureRow?.updated_at ?? null,
      error: closureRes.error?.message || annRes.error?.message,
    };
  } catch (err: any) {
    console.error('Unexpected error fetching public Willow status:', err);
    return {
      isClosed: false,
      closureMessage: '',
      announcements: [],
      updatedAt: null,
      error: err?.message || 'Unable to load Willow site status.',
    };
  }
}

export async function fetchAdminAnnouncements(): Promise<{
  ok: boolean;
  announcements: AnnouncementRecord[];
  error?: string;
}> {
  const { data, error } = await supabase
    .from('wm_announcements')
    .select('id,title,summary,badge_text,image_url,publish_date,published,featured_in_banner,sort_order,created_at,updated_at')
    .order('sort_order', { ascending: true })
    .order('updated_at', { ascending: false });

  if (error) {
    return {
      ok: false,
      announcements: [],
      error: error.message || 'Unable to fetch announcements from Supabase.',
    };
  }

  return {
    ok: true,
    announcements: ((data as RawAnnouncementRow[] | null) ?? []).map(mapAnnouncementRowToRecord),
  };
}

export async function upsertAdminAnnouncement(
  announcement: AnnouncementRecord,
  actorUserId?: string | null,
): Promise<{
  ok: boolean;
  announcement?: AnnouncementRecord;
  error?: string;
}> {
  if (!String(announcement.title || '').trim()) {
    return { ok: false, error: 'Announcement title is required.' };
  }

  const row = mapAnnouncementRecordToRow(announcement, actorUserId);
  const { data, error } = await supabase
    .from('wm_announcements')
    .upsert(
      {
        ...row,
        ...(actorUserId && !announcement.id ? { created_by: actorUserId } : {}),
      },
      { onConflict: 'id' },
    )
    .select('id,title,summary,badge_text,image_url,publish_date,published,featured_in_banner,sort_order,created_at,updated_at')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message || 'Unable to save announcement to Supabase.',
    };
  }

  emitSiteStatusChanged();
  return {
    ok: true,
    announcement: mapAnnouncementRowToRecord(data as RawAnnouncementRow),
  };
}

export async function deleteAdminAnnouncement(
  announcementId: string,
): Promise<{ ok: boolean; error?: string }> {
  const id = String(announcementId || '').trim();
  if (!id) return { ok: false, error: 'Announcement ID is required.' };

  const { error } = await supabase.from('wm_announcements').delete().eq('id', id);
  if (error) {
    return { ok: false, error: error.message || 'Unable to delete announcement from Supabase.' };
  }

  emitSiteStatusChanged();
  return { ok: true };
}

export async function updateGlobalSiteClosure(payload: {
  isClosed: boolean;
  actorUserId?: string | null;
  closureMessage?: string;
}): Promise<{ ok: boolean; isClosed?: boolean; error?: string }> {
  const upsertRow: Record<string, unknown> = {
    id: true,
    is_closed: Boolean(payload.isClosed),
    updated_at: new Date().toISOString(),
  };
  if (payload.closureMessage !== undefined) {
    upsertRow.closure_message = payload.closureMessage;
  }
  if (payload.actorUserId) {
    upsertRow.updated_by = payload.actorUserId;
  }

  const { data, error } = await supabase
    .from('wm_site_closure')
    .upsert(upsertRow, { onConflict: 'id' })
    .select('is_closed')
    .single();

  if (error) {
    return { ok: false, error: error.message || 'Unable to update global site closure in Supabase.' };
  }

  emitSiteStatusChanged();
  return { ok: true, isClosed: Boolean(data?.is_closed ?? payload.isClosed) };
}
