import {
  LayoutDashboard,
  ListChecks,
  Activity,
  Users,
  BarChart3,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Monitoring Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/complaints', label: 'All Complaint Statuses', icon: ListChecks },
  { to: '/admin/progress', label: 'Work Progress', icon: Activity },
  { to: '/admin/workers', label: 'Worker Activity', icon: Users },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
];

export default function AdminLayout({ title, children }) {
  return (
    <DashboardLayout title={title} navItems={ADMIN_NAV}>
      {children}
    </DashboardLayout>
  );
}
