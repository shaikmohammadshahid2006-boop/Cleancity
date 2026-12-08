import {
  LayoutDashboard,
  ClipboardList,
  Map,
  MessageSquare,
  History,
  User,
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';

const WORKER_NAV = [
  { to: '/worker/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/worker/tasks', label: 'Assigned Tasks', icon: ClipboardList },
  { to: '/worker/map', label: 'Location Map', icon: Map },
  { to: '/worker/messages', label: 'Private Messages', icon: MessageSquare },
  { to: '/worker/history', label: 'Work History', icon: History },
  { to: '/worker/profile', label: 'Profile', icon: User },
];

export default function WorkerLayout({ title, children }) {
  return (
    <DashboardLayout title={title} navItems={WORKER_NAV}>
      {children}
    </DashboardLayout>
  );
}
