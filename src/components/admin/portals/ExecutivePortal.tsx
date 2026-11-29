import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAdminStore } from '../../../context/AdminStoreContext';
import type { ApplicationStatus } from '../../../types/admin';
import {
  canAccessEmailsDashboard,
  canAccessPortal,
  canManageAccountsOrRoles,
  canViewDepartmentQr,
  getActorRoleDisplayLabel,
  hasPermission,
  isHrActor,
} from '../../../utils/adminPermissions';
import { AdminShell } from '../AdminShell';
import { SiteClosureControl } from './SiteClosureControl';
import { canManageSiteClosure } from '../../../utils/siteClosureAnnouncements';
import { PortalAuthView } from '../PortalAuthView';
import { AccountManagementView } from '../views/AccountManagementView';
import { HeadAccountsView } from '../views/HeadAccountsView';
import { ActivityLogsView } from '../views/ActivityLogsView';
import { ApplicationManagementView } from '../views/ApplicationManagementView';
import { ApplicationsView } from '../views/ApplicationsView';
import { CommitteesManagementView } from '../views/CommitteesManagementView';
import { HrAcceptedApplicantsView } from '../views/HrAcceptedApplicantsView';
import { HeadRecommendedView } from '../views/HeadRecommendedView';
import { LiveStaffAccountsView } from '../views/LiveStaffAccountsView';
import { LiveApplicationsView } from '../views/LiveApplicationsView';
import {
  EmailManagementView,
  NotificationsCenterView,
} from '../views/CommunicationViews';
import { EmailsDashboardView } from '../views/EmailsDashboardView';
import { ConferenceCmsView } from '../views/ConferenceCmsView';
import { DepartmentsView } from '../views/DepartmentsView';
import { FormBuilderView } from '../views/FormBuilderView';
import { OperationsView } from '../views/OperationsView';
import { OverviewDashboardView } from '../views/OverviewDashboardView';
import { QrAttendanceView } from '../views/QrAttendanceView';
import {
  ConferenceSettingsView,
  RegistrationControlsView,
  SystemMonitoringView,
} from '../views/ReportsAndAdminViews';
import { DepartmentTestingView, RolesPermissionsView } from '../views/RolesPermissionsView';
import { SecretariatView } from '../views/SecretariatView';
import { WebsiteCmsView } from '../views/WebsiteCmsView';
import { WorkspaceModulesView } from '../views/WorkspaceModulesView';
import { ExecutiveBoardAccountsView } from '../views/ExecutiveBoardAccountsView';
import { EbSignupLinkView } from '../views/EbSignupLinkView';
import { DepartmentQrSectionView } from '../views/DepartmentQrSectionView';

interface ExecutivePortalProps {
  portal: 'super_admin' | 'admin';
  pathname: string;
  onNavigate: (path: string) => void;
}

const SECTION_META: Record<string, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Executive Overview',
    subtitle: 'Conference-wide metrics, intake trends, and governance shortcuts.',
  },
  'site-closure': {
    title: 'Global Site Closure',
    subtitle: 'Temporarily close the Willow MUN website and manage the public closure announcement.',
  },
  applications: {
    title: 'Registrations',
    subtitle: 'All submitted applications across every status and department.',
  },
  'pending-applications': {
    title: 'Pending Applications',
    subtitle: 'Review active pending and waitlisted applications awaiting final administrative decisions.',
  },
  'accepted-applicants': {
    title: 'Accepted Applicants',
    subtitle: 'Directory of accepted applicants with full dossiers, notes, and decision controls.',
  },
  'rejected-applicants': {
    title: 'Rejected Applicants',
    subtitle: 'Archive of rejected applications with full dossiers, notes, and reconsideration controls.',
  },
  spoof: {
    title: 'Spoof',
    subtitle: 'Super Admin-only workspace to change Accepted, Rejected, Pending, or Waitlisted decisions and attribute them to an existing Admin without sending emails.',
  },

  'application-management': {
    title: 'Application Management',
    subtitle: 'Turn public website application forms ON or OFF and monitor intake status.',
  },
  'hr-accepted': {
    title: 'Accepted Applicants (HR)',
    subtitle: 'Cross-department directory of accepted applicants across every department and gender division.',
  },
  delegates: {
    title: 'Delegate Applications',
    subtitle: 'Dedicated intake queue for MUN Committee delegate applicants.',
  },
  'staff-apps': {
    title: 'Staff Applications',
    subtitle: 'Review Volunteer, Media, Press, and Security applications.',
  },
  recommendations: {
    title: 'Head-Approved Applicants',
    subtitle: 'Review applicants recommended for acceptance or rejection by Department Heads. Make the final Accept or Decline decision here.',
  },
  forms: {
    title: 'Application Form Builder',
    subtitle: 'Configure category-specific intake questions, conditional branches, and deadlines.',
  },
  committees: {
    title: 'Committees Management',
    subtitle: 'Create and edit diplomatic chambers, topics, chairs, and capacities.',
  },
  secretariat: {
    title: 'Secretariat Roster',
    subtitle: 'Manage conference Secretariat profiles, photos, biographies, and ordering.',
  },
  'executive-board': {
    title: 'Executive Board Tree Roster',
    subtitle: 'Configure Executive Board structure across organizing clusters.',
  },
  departments: {
    title: 'Department Management',
    subtitle: 'Manage departments, registration availability, instructions, and head assignments.',
  },
  sponsors: {
    title: 'Sponsors & Partners',
    subtitle: 'Manage Title, Gold, Silver, and Community partners with tier visibility.',
  },
  schedule: {
    title: 'Conference Schedule',
    subtitle: 'Maintain the official ceremony, session, and briefing calendar.',
  },
  announcements: {
    title: 'Announcements & Banners',
    subtitle: 'Control live updates cards and homepage top/bottom announcement strip.',
  },
  documents: {
    title: 'Conference Documents',
    subtitle: 'Manage Study Guides, Rules of Procedure, handbooks, and policies.',
  },
  faqs: {
    title: 'Frequently Asked Questions',
    subtitle: 'Organize delegate, fee, and dress code Q&A.',
  },
  gallery: {
    title: 'Conference Gallery',
    subtitle: 'Curate photography folders displayed on conference channels.',
  },
  teams: {
    title: 'Team Management',
    subtitle: 'Organize department units, supervisors, and accepted staff assignments.',
  },
  groups: {
    title: 'Department Workspace & Modules',
    subtitle: 'Cross-department access to all conference operational modules.',
  },
  shifts: {
    title: 'Shift Scheduling',
    subtitle: 'Plan duty time windows, station headcounts, and staff shifts.',
  },
  deployment: {
    title: 'Venue Deployment Planner',
    subtitle: 'Coordinate gate stations, hall assignments, and supervisor coverage.',
  },
  rosters: {
    title: 'Staff & Unit Rosters',
    subtitle: 'Assigned department members mapped to active conference teams.',
  },
  attendance: {
    title: 'Live Venue Attendance & QR Scanner',
    subtitle: 'Scan passes at checkpoints and review gate check-in timestamps.',
  },
  qr: {
    title: 'QR Pass Registry & Personal ID',
    subtitle: 'Inspect personal QR credentials, scan checkpoints, and manage event pass states.',
  },
  'website-editor': {
    title: 'Website CMS: Draft & Live Preview',
    subtitle: 'Edit draft website content and publish live updates with responsive previews.',
  },
  pages: {
    title: 'Website Pages',
    subtitle: 'Configure page visibility, slugs, and publishing states.',
  },
  sections: {
    title: 'Website Sections',
    subtitle: 'Edit headings, body copy, CTAs, and imagery for every public landing section.',
  },
  media: {
    title: 'Media Library',
    subtitle: 'Upload, organize, and pick high-resolution assets for website and CMS records.',
  },
  navigation: {
    title: 'Navigation & Footer',
    subtitle: 'Edit top navigation links and official conference footer metadata.',
  },
  seo: {
    title: 'SEO & Search Preview',
    subtitle: 'Customize meta titles, descriptions, social preview cards, and indexing flags.',
  },
  versions: {
    title: 'Website Version History & Rollback',
    subtitle: 'Compare published snapshots and safely restore previous versions.',
  },
  emails: {
    title: 'Emails',
    subtitle: 'Daily sending overview, delivery history, failures, retries, and editable decision templates.',
  },
  email: {
    title: 'Email Center',
    subtitle: 'Compose and dispatch templated individual or bulk applicant communications.',
  },
  'custom-sending': {
    title: 'Custom Sending',
    subtitle: 'Select applicants, write a custom message, and open it in Gmail to send manually.',
  },
  'custom-sending-1st-fail': {
    title: 'Custom Sending 1st Fail',
    subtitle: 'Additional application records from Supabase that were not separate recipient addresses in the first list.',
  },
  notifications: {
    title: 'Notifications Center',
    subtitle: 'System notices, alerts, and incoming inquiries.',
  },
  registration: {
    title: 'Registration Controls',
    subtitle: 'Global conference registration gate, windows, and department intake toggles.',
  },
  logs: {
    title: 'Activity & Security Audit Logs',
    subtitle: 'Complete audit history of actions across applications, CMS, and security.',
  },
  settings: {
    title: 'Conference Settings',
    subtitle: 'Manage dates, venue, delegate fees, terms, privacy policy, and demo state.',
  },
  monitoring: {
    title: 'Platform Health & Monitoring',
    subtitle: 'Diagnostic probes, error alert triage, and runtime security parameters.',
  },
  'account-management': {
    title: 'Account Management',
    subtitle: 'Create and govern Admin, Department Head, and Executive Board accounts safely.',
  },
  admins: {
    title: 'Admin Accounts',
    subtitle: 'Manage administrator accounts, roles, permissions, and active status.',
  },
  heads: {
    title: 'Department Head Directory',
    subtitle: 'Department Head and Executive Board accounts and department assignments.',
  },
  roles: {
    title: 'Role Management',
    subtitle: 'Reusable conference role definitions.',
  },
  'permission-defs': {
    title: 'Permission Definitions',
    subtitle: 'Global RBAC capability catalog and Super Admin enforcement rules.',
  },
  'eb-accounts': {
    title: 'Executive Board Accounts',
    subtitle: 'Create EB logins and assign department-specific responsibilities and access levels.',
  },
  'eb-signup-link': {
    title: 'EB Sign Up Link',
    subtitle: 'One permanent signup link for every approved Executive Board member.',
  },
  testing: {
    title: 'Department Access Testing Mode',
    subtitle: 'Preview /head isolated as any selected Department Head or EB Head account.',
  },
  'press-media': {
    title: 'Press & Media',
    subtitle: 'QR codes assigned to Press & Media members.',
  },
  volunteering: {
    title: 'Volunteering',
    subtitle: 'QR codes assigned to Volunteer members.',
  },
  security: {
    title: 'Security',
    subtitle: 'Security QR scanner and QR codes assigned to Security members.',
  },
};

export function ExecutivePortal({ portal, pathname, onNavigate }: ExecutivePortalProps) {
  const { currentUser, data, recordSecurityViolation } = useAdminStore();

  const [globalSearch, setGlobalSearch] = useState('');
  const [appFilterDept, setAppFilterDept] = useState<string>('all');
  const [appFilterStatus, setAppFilterStatus] = useState<ApplicationStatus | 'all'>('all');
  const [preselectedEmailIds, setPreselectedEmailIds] = useState<string[]>([]);

  const basePath = portal === 'super_admin' ? '/super-admin' : '/admin';
  const subPath = pathname.replace(new RegExp(`^/${portal === 'super_admin' ? 'super-admin' : 'admin'}/?`), '');
  const segments = subPath ? subPath.split('/').filter(Boolean) : [];
  const section = segments[0] || 'dashboard';
  const paramId = segments[1] || null;

  const authorizedForPortal = currentUser !== null && canAccessPortal(currentUser, portal);
  const isSuperAdmin = canManageAccountsOrRoles(currentUser);

  const isSuperOnlyRoute =
    section === 'account-management' ||
    section === 'admins' ||
    section === 'testing' ||
    section === 'eb-accounts' ||
    section === 'eb-signup-link' ||
    section === 'spoof';
  const attemptedForbiddenSuperRoute = authorizedForPortal && !isSuperAdmin && isSuperOnlyRoute;
  const westPortalSections = new Set([
    'dashboard',
    'site-closure',
    'applications',
    'pending-applications',
    'accepted-applicants',
    'rejected-applicants',
    'recommendations',
    'application-management',
    'hr-accepted',
    'staff-apps',
    'executive-board',
    'heads',
    'departments',
    'attendance',
    'qr',
    'website-editor',
    'committees',
    'secretariat',
    'sponsors',
    'schedule',
    'announcements',
    'documents',
    'faqs',
    'settings',
    'emails',
    'custom-sending',
    'custom-sending-1st-fail',
    'account-management',
    'admins',
    'eb-accounts',
    'eb-signup-link',
    'spoof',
    'testing',
    'press-media',
    'volunteering',
    'security',
  ]);
  const unsupportedPortalSection = isSuperAdmin
    ? !SECTION_META[section]
    : !westPortalSections.has(section);

  const loggedViolationRef = useRef<string | null>(null);
  useEffect(() => {
    if (attemptedForbiddenSuperRoute && currentUser) {
      const key = `${currentUser.id}:${pathname}`;
      if (loggedViolationRef.current === key) return;
      loggedViolationRef.current = key;
      recordSecurityViolation(
        'super_admin_route',
        section,
        `Blocked non-Super-Admin access to ${pathname}.`,
      );
    } else {
      loggedViolationRef.current = null;
    }
  }, [attemptedForbiddenSuperRoute, currentUser, pathname, recordSecurityViolation, section]);

  if (!authorizedForPortal || !currentUser) {
    return <PortalAuthView portal={portal} onNavigate={onNavigate} />;
  }

  const meta = SECTION_META[section] ?? SECTION_META.dashboard;
  const portalLabel = portal === 'super_admin' ? getActorRoleDisplayLabel(currentUser) : 'Admin';
  const searchableSection =
    section === 'applications' ||
    section === 'pending-applications' ||
    section === 'accepted-applicants' ||
    section === 'rejected-applicants' ||
    section === 'delegates' ||
    section === 'staff-apps' ||
    section === 'recommendations' ||
    section === 'spoof';

  const renderDenied = (reason: string) => (
    <div
      role="alert"
      className="wm-surface-panel space-y-3 border-rose-400/35 bg-rose-500/[0.06] p-8 text-center"
    >
      <ShieldAlert className="mx-auto h-10 w-10 text-rose-300" aria-hidden="true" />
      <h2 className="text-lg font-semibold text-rose-100">Access Restricted</h2>
      <p className="mx-auto max-w-md text-xs text-[color:var(--wm-ink-secondary)]">{reason}</p>
      <button
        type="button"
        onClick={() => onNavigate(basePath)}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[color:var(--wm-emerald)] px-4 text-xs font-semibold text-[#eef4ef] hover:bg-[#357a5b] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Return to {portalLabel} Dashboard</span>
      </button>
    </div>
  );

  const navigateFilteredApps = (status: ApplicationStatus | 'all' = 'all', deptId = 'all') => {
    setAppFilterStatus(status);
    setAppFilterDept(deptId);
    if (status === 'pending' || status === 'waitlisted') {
      onNavigate(`${basePath}/pending-applications`);
    } else if (status === 'accepted') {
      onNavigate(`${basePath}/accepted-applicants`);
    } else if (status === 'rejected') {
      onNavigate(`${basePath}/rejected-applicants`);
    } else {
      onNavigate(`${basePath}/applications`);
    }
  };

  return (
    <AdminShell
      portal={portal}
      portalLabel={portalLabel}
      pageTitle={
        portal === 'super_admin' && section === 'dashboard'
          ? `${portalLabel} Command Dashboard`
          : meta.title
      }
      pageSubtitle={meta.subtitle}
      activeNavId={section}
      onNavigate={onNavigate}
      topActions={
        isSuperAdmin ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate(basePath + '/account-management')}
              className="rounded-md border border-[color:var(--wm-hairline-strong)] bg-[color:var(--wm-inset)] px-3 py-1.5 text-xs font-medium text-[color:var(--wm-focal)] transition-colors hover:bg-[color:var(--wm-overlay)]"
            >
              Account Management
            </button>
            <button
              type="button"
              onClick={() => onNavigate(basePath + '/eb-accounts')}
              className="rounded-md border border-[color:var(--wm-hairline-strong)] bg-[color:var(--wm-inset)] px-3 py-1.5 text-xs font-medium text-[color:var(--wm-ink-secondary)] transition-colors hover:bg-[color:var(--wm-overlay)] hover:text-[color:var(--wm-ink)]"
            >
              EB Signup & Accounts
            </button>
          </div>
        ) : undefined
      }
      globalSearch={searchableSection ? globalSearch : undefined}
      onGlobalSearchChange={searchableSection ? setGlobalSearch : undefined}
    >
      {unsupportedPortalSection ? (
        renderDenied('This section is not part of the Willow MUN management portal.')
      ) : attemptedForbiddenSuperRoute ? (
        renderDenied(
          'This governance area is strictly restricted to Super Admin accounts. This navigation attempt has been recorded in the security audit log.',
        )
      ) : section === 'site-closure' ? (
        canManageSiteClosure(currentUser) ? <SiteClosureControl /> : renderDenied('Global Site Closure is restricted to Admin and Super Admin accounts.')
      ) : section === 'dashboard' ? (
        <OverviewDashboardView
          onFilterApplications={navigateFilteredApps}
          onSelectApplication={(appId) => onNavigate(`${basePath}/applications/${appId}`)}
        />
      ) : section === 'hr-accepted' ? (
        isHrActor(currentUser) ? (
          <HrAcceptedApplicantsView />
        ) : (
          renderDenied('Accepted Applicants is restricted to HR and Administrators.')
        )
      ) : section === 'application-management' ? (
        hasPermission(currentUser, 'departments.toggle_registration') ||
        hasPermission(currentUser, 'registration.manage') ? (
          <ApplicationManagementView
            onOpenApplications={() => onNavigate(`${basePath}/applications`)}
          />
        ) : (
          renderDenied('Your account lacks permission to manage application availability.')
        )
      ) : section === 'spoof' ? (
        isSuperAdmin ? (
          <LiveApplicationsView externalSearch={globalSearch} spoofMode />
        ) : (
          renderDenied('Spoof is restricted to Super Admin accounts.')
        )
      ) : section === 'applications' || section === 'staff-apps' ? (
        hasPermission(currentUser, 'applications.view') ? (
          <LiveApplicationsView
            queueMode="all"
            selectedId={paramId}
            externalSearch={globalSearch}
            onClose={() => onNavigate(basePath + '/applications')}
          />
        ) : (
          renderDenied('Your account lacks applications.view permission.')
        )
      ) : section === 'pending-applications' ? (
        hasPermission(currentUser, 'applications.view') ? (
          <LiveApplicationsView
            queueMode="pending"
            selectedId={paramId}
            externalSearch={globalSearch}
            onClose={() => onNavigate(basePath + '/pending-applications')}
          />
        ) : (
          renderDenied('Your account lacks applications.view permission.')
        )
      ) : section === 'accepted-applicants' ? (
        hasPermission(currentUser, 'applications.view') ? (
          <LiveApplicationsView
            queueMode="accepted"
            selectedId={paramId}
            externalSearch={globalSearch}
            onClose={() => onNavigate(basePath + '/accepted-applicants')}
          />
        ) : (
          renderDenied('Your account lacks applications.view permission.')
        )
      ) : section === 'rejected-applicants' ? (
        hasPermission(currentUser, 'applications.view') ? (
          <LiveApplicationsView
            queueMode="rejected"
            selectedId={paramId}
            externalSearch={globalSearch}
            onClose={() => onNavigate(basePath + '/rejected-applicants')}
          />
        ) : (
          renderDenied('Your account lacks applications.view permission.')
        )
      ) : section === 'recommendations' ? (
        (currentUser.role === 'super_admin' || currentUser.role === 'admin') &&
        hasPermission(currentUser, 'applications.view') &&
        hasPermission(currentUser, 'applications.review') ? (
          <HeadRecommendedView
            selectedId={paramId}
            externalSearch={globalSearch}
            onSelectApplication={(appId) =>
              onNavigate(appId ? `${basePath}/recommendations/${appId}` : `${basePath}/recommendations`)
            }
          />
        ) : (
          renderDenied('Head Recommended applications are restricted to authorized Admin and Super Admin accounts.')
        )
      ) : section === 'delegates' ? (
        hasPermission(currentUser, 'applications.view') ? (
          <ApplicationsView
            key={`${section}-${appFilterDept}-${appFilterStatus}`}
            viewMode="delegate"
            initialDepartmentFilter="all"
            initialStatusFilter="all"
            externalSearch={globalSearch}
            selectedApplicationIdFromRoute={null}
            onSelectApplicationId={(appId) =>
              onNavigate(appId ? `${basePath}/applications/${appId}` : `${basePath}/${section}`)
            }
            onNavigateToEmailWithIds={(ids) => {
              setPreselectedEmailIds(ids);
              onNavigate(`${basePath}/email`);
            }}
          />
        ) : (
          renderDenied('Your account lacks applications.view permission.')
        )
      ) : section === 'forms' ? (
        hasPermission(currentUser, 'forms.manage') ? (
          <FormBuilderView />
        ) : (
          renderDenied('Your account lacks forms.manage permission.')
        )
      ) : section === 'committees' ? (
        hasPermission(currentUser, 'committees.manage') ? (
          <CommitteesManagementView />
        ) : (
          renderDenied('Your account lacks committees.manage permission.')
        )
      ) : section === 'executive-board' ||
        section === 'sponsors' ||
        section === 'schedule' ||
        section === 'announcements' ||
        section === 'documents' ||
        section === 'faqs' ||
        section === 'gallery' ? (
        <ConferenceCmsView section={section} />
      ) : section === 'secretariat' ? (
        <SecretariatView />
      ) : section === 'departments' ? (
        <DepartmentsView
          onInspectDepartmentApps={(deptId) => navigateFilteredApps('all', deptId)}
        />
      ) : section === 'teams' ||
        section === 'shifts' ||
        section === 'deployment' ||
        section === 'rosters' ? (
        <OperationsView mode={section} />
      ) : section === 'groups' ? (
        <WorkspaceModulesView />
      ) : section === 'attendance' || section === 'qr' ? (
        paramId && paramId !== currentUser.id && !hasPermission(currentUser, 'qr.manage') ? (
          renderDenied('You may only inspect your own personal QR credential.')
        ) : (
          <QrAttendanceView mode={section} />
        )
      ) : section === 'website-editor' ||
        section === 'pages' ||
        section === 'sections' ||
        section === 'media' ||
        section === 'navigation' ||
        section === 'seo' ||
        section === 'versions' ? (
        <WebsiteCmsView mode={section} />
      ) : section === 'emails' ? (
        canAccessEmailsDashboard(currentUser) ? (
          <EmailsDashboardView />
        ) : (
          renderDenied('Email management is restricted to Admin and HR accounts.')
        )
      ) : section === 'email' || section === 'custom-sending' || section === 'custom-sending-1st-fail' ? (
        canAccessEmailsDashboard(currentUser) ? (
          <EmailManagementView preselectedApplicationIds={preselectedEmailIds} customSending={section !== 'email'} firstFailOnly={section === 'custom-sending-1st-fail'} />
        ) : (
          renderDenied('Custom Sending is restricted to Admin and HR accounts.')
        )
      ) : section === 'notifications' ? (
        <NotificationsCenterView />
      ) : section === 'registration' ? (
        <RegistrationControlsView />
      ) : section === 'logs' ? (
        <ActivityLogsView />
      ) : section === 'settings' ? (
        <ConferenceSettingsView />
      ) : section === 'monitoring' ? (
        <SystemMonitoringView />
      ) : section === 'account-management' ? (
        isSuperAdmin ? (
          <AccountManagementView initialTab="admins" />
        ) : (
          renderDenied('Account Management is strictly restricted to Super IT / Super Admin accounts.')
        )
      ) : section === 'admins' ? (
        isSuperAdmin ? (
          <AccountManagementView initialTab="admins" />
        ) : (
          <LiveStaffAccountsView />
        )
      ) : section === 'heads' ? (
        isSuperAdmin ? (
          <AccountManagementView initialTab="heads" />
        ) : (
          <HeadAccountsView />
        )
      ) : section === 'roles' ? (
        <RolesPermissionsView section="roles" />
      ) : section === 'permission-defs' ? (
        <RolesPermissionsView section="permission-defs" />
      ) : section === 'eb-accounts' ? (
        <ExecutiveBoardAccountsView />
      ) : section === 'eb-signup-link' ? (
        isSuperAdmin ? <EbSignupLinkView /> : renderDenied('Only the Super Admin can access the EB signup link.')
      ) : section === 'testing' ? (
        <DepartmentTestingView />
      ) : section === 'press-media' ? (
        canViewDepartmentQr(currentUser, 'press_media', data.departments) ? (
          <DepartmentQrSectionView section="press_media" />
        ) : (
          renderDenied('Your account lacks permission to view Press & Media QR codes.')
        )
      ) : section === 'volunteering' ? (
        canViewDepartmentQr(currentUser, 'volunteers', data.departments) ? (
          <DepartmentQrSectionView section="volunteers" />
        ) : (
          renderDenied('Your account lacks permission to view Volunteering QR codes.')
        )
      ) : section === 'security' ? (
        canViewDepartmentQr(currentUser, 'security', data.departments) ||
        hasPermission(currentUser, 'qr.scan', data.departments) ? (
          <DepartmentQrSectionView section="security" autoStartCamera />
        ) : (
          renderDenied('Your account lacks permission to access the Security QR section.')
        )
      ) : (
        <OverviewDashboardView
          onFilterApplications={navigateFilteredApps}
          onSelectApplication={(appId) => onNavigate(`${basePath}/applications/${appId}`)}
        />
      )}
    </AdminShell>
  );
}
