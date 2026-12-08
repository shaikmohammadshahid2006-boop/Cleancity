import { LayoutDashboard, PlusCircle, FileText, MessageSquare, User } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';

const CITIZEN_NAV = [
  { to: '/citizen/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/citizen/submit', label: 'Submit Complaint', icon: PlusCircle },
  { to: '/citizen/complaints', label: 'My Complaints', icon: FileText },
  { to: '/citizen/messages', label: 'Private Messages', icon: MessageSquare },
  { to: '/citizen/profile', label: 'Profile', icon: User },
];

export default function CitizenLayout({ title, children }) {
  return (
    <DashboardLayout title={title} navItems={CITIZEN_NAV}>
      {children}
    </DashboardLayout>
  );
}
