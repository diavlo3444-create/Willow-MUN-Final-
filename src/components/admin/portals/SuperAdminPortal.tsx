import { ExecutivePortal } from './ExecutivePortal';
import { SiteClosureControl } from './SiteClosureControl';

interface SuperAdminPortalProps {
  pathname: string;
  onNavigate: (path: string) => void;
}

export function SuperAdminPortal({ pathname, onNavigate }: SuperAdminPortalProps) {
  return <><SiteClosureControl /><ExecutivePortal portal="super_admin" pathname={pathname} onNavigate={onNavigate} /></>;
}
