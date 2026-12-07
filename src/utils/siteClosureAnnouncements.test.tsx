import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import type { AnnouncementRecord } from '../types/admin';
import {
  PERMANENT_SITE_CLOSURE_MESSAGE,
  canManageSiteClosure,
  formatAnnouncementDate,
  getPublishedAnnouncementsForClosedSite,
  mapAnnouncementRecordToRow,
  mapAnnouncementRowToRecord,
  shouldAllowAdminAccessDuringClosure,
} from './siteClosureAnnouncements';
import { ClosedSiteAnnouncementsScreen } from '../components/admin/SiteClosure';

test('maps raw Supabase announcement rows to AnnouncementRecord cleanly', () => {
  const record = mapAnnouncementRowToRecord({
    id: 'ann-1',
    title: '  Venue Confirmation ',
    summary: 'Sessions take place at Riyadh Hall.',
    badge_text: 'IMPORTANT',
    image_url: null,
    publish_date: '2027-03-10',
    published: true,
    featured_in_banner: false,
    sort_order: 2,
  });

  assert.deepEqual(record, {
    id: 'ann-1',
    title: 'Venue Confirmation',
    summary: 'Sessions take place at Riyadh Hall.',
    badgeText: 'IMPORTANT',
    imageUrl: null,
    publishDate: '2027-03-10',
    published: true,
    featuredInBanner: false,
    order: 2,
  });
});

test('filters out drafts and sorts published announcements by order then date', () => {
  const items: AnnouncementRecord[] = [
    {
      id: 'draft-1',
      title: 'Internal Draft',
      summary: 'Not live',
      badgeText: 'DRAFT',
      imageUrl: null,
      publishDate: '2027-03-15',
      published: false,
      featuredInBanner: false,
      order: 1,
    },
    {
      id: 'pub-2',
      title: 'Second Notice',
      summary: 'Details two',
      badgeText: 'NEW',
      imageUrl: null,
      publishDate: '2027-03-12',
      published: true,
      featuredInBanner: false,
      order: 2,
    },
    {
      id: 'pub-1',
      title: 'First Notice',
      summary: 'Details one',
      badgeText: 'URGENT',
      imageUrl: null,
      publishDate: '2027-03-14',
      published: true,
      featuredInBanner: true,
      order: 1,
    },
  ];

  const result = getPublishedAnnouncementsForClosedSite(items);
  assert.deepEqual(
    result.map((a) => a.id),
    ['pub-1', 'pub-2'],
  );
});

test('generates valid Supabase upsert rows preserving existing IDs and assigning defaults', () => {
  const row = mapAnnouncementRecordToRow(
    {
      id: '',
      title: ' Registration Paused ',
      summary: ' Maintenance update ',
      badgeText: '',
      imageUrl: null,
      publishDate: '2027-03-01',
      published: true,
      featuredInBanner: false,
      order: 1,
    },
    'user-123',
  );

  assert.equal(row.id.startsWith('ann-'), true);
  assert.equal(row.title, 'Registration Paused');
  assert.equal(row.badge_text, 'NEW');
  assert.equal(row.published, true);
  assert.equal(row.updated_by, 'user-123');
});

test('restricts site closure toggling to active Super Admins and Admins', () => {
  assert.equal(canManageSiteClosure({ role: 'super_admin', isActive: true }), true);
  assert.equal(canManageSiteClosure({ role: 'admin', isActive: true }), true);
  assert.equal(canManageSiteClosure({ role: 'admin', isActive: false }), false);
  assert.equal(canManageSiteClosure({ role: 'department_head', isActive: true }), false);
  assert.equal(canManageSiteClosure({ role: 'staff', isActive: true }), false);
  assert.equal(canManageSiteClosure(null), false);
});

test('keeps Admin portals and login routes reachable when site is closed', () => {
  assert.equal(
    shouldAllowAdminAccessDuringClosure({
      isClosed: true,
      currentUser: null,
      loginPortal: 'admin',
      pathname: '/admin-login',
    }),
    true,
  );
  assert.equal(
    shouldAllowAdminAccessDuringClosure({
      isClosed: true,
      currentUser: null,
      pathname: '/portal',
    }),
    true,
  );
  assert.equal(
    shouldAllowAdminAccessDuringClosure({
      isClosed: true,
      currentUser: { role: 'super_admin', isActive: true },
      pathname: '/super-admin',
    }),
    true,
  );
  assert.equal(
    shouldAllowAdminAccessDuringClosure({
      isClosed: true,
      currentUser: { role: 'department_head', isActive: true },
      pathname: '/head',
    }),
    false,
  );
});

test('formats YYYY-MM-DD publish dates cleanly', () => {
  assert.ok(formatAnnouncementDate('2027-03-18').includes('2027'));
});

test('ClosedSiteAnnouncementsScreen renders only published Admin announcements with zero intro video', () => {
  const html = renderToStaticMarkup(
    <ClosedSiteAnnouncementsScreen
      announcements={[
        {
          id: 'pub-a',
          title: 'Delegate Check-In Update',
          summary: 'Check-in opens at 8:00 AM.',
          badgeText: 'IMPORTANT',
          imageUrl: null,
          publishDate: '2027-03-18',
          published: true,
          featuredInBanner: false,
          order: 1,
        },
        {
          id: 'draft-b',
          title: 'Hidden Internal Draft',
          summary: 'Should not appear',
          badgeText: 'DRAFT',
          imageUrl: null,
          publishDate: '2027-03-19',
          published: false,
          featuredInBanner: false,
          order: 2,
        },
      ]}
    />,
  );

  assert.ok(html.includes('Delegate Check-In Update'));
  assert.ok(html.includes('Check-in opens at 8:00 AM.'));
  assert.ok(html.includes('[IMPORTANT]'));
  assert.equal(html.includes('Hidden Internal Draft'), false);
  assert.equal(html.includes('Replay intro'), false);
  assert.equal(html.includes('Apply Now'), false);
});

test('ClosedSiteAnnouncementsScreen renders clean fallback notice when closed with zero published announcements', () => {
  const html = renderToStaticMarkup(<ClosedSiteAnnouncementsScreen announcements={[]} />);
  assert.ok(html.includes('The site is currently closed'));
  assert.ok(html.includes('Staff Portal'));
});

test('ClosedSiteAnnouncementsScreen renders independent Riyadh MUN WhatsApp paragraph under the closure notice', () => {
  const html = renderToStaticMarkup(
    <ClosedSiteAnnouncementsScreen
      announcements={[]}
      message={PERMANENT_SITE_CLOSURE_MESSAGE}
      showIndependentContact
    />,
  );
  assert.ok(html.includes('If you are interested in other Model UN opportunities in Riyadh, you are warmly welcome to reach out on WhatsApp at '));
  assert.ok(html.includes('href="https://wa.me/966558792598"'));
  assert.ok(html.includes('target="_blank"'));
  assert.ok(html.includes('rel="noopener noreferrer"'));
  assert.ok(html.includes('hover:underline'));
  assert.ok(html.includes('+966 55 879 2598'));
  assert.ok(html.includes('This contact is independent of this website.'));
  assert.ok(html.indexOf('We apologize for any inconvenience') < html.indexOf('https://wa.me/966558792598'));
});
