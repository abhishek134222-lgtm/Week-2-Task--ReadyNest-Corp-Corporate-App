import { useState } from 'react';
import { DashboardLayout, type DashboardTab } from '../components/DashboardLayout';
import { AttendanceLeaveTab } from '../components/panels/AttendanceLeaveTab';
import { TeamsProjectsTab } from '../components/panels/TeamsProjectsTab';
import { UsersTab } from '../components/panels/UsersTab';
import { AdminEnquiriesTab } from '../components/panels/AdminEnquiriesTab';
import { AdminCareersTab } from '../components/panels/AdminCareersTab';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { user } = useAuth();
  const role = user?.role ?? 'EMPLOYEE';

  const tabs: DashboardTab[] =
    role === 'ADMIN'
      ? [
          { id: 'attendance', label: 'Attendance & Leave' },
          { id: 'teams', label: 'Teams & Projects' },
          { id: 'users', label: 'Users & Approvals' },
          { id: 'enquiries', label: 'Enquiries' },
          { id: 'careers', label: 'Careers' },
        ]
      : role === 'MANAGER'
        ? [
            { id: 'attendance', label: 'Attendance & Leave' },
            { id: 'teams', label: 'Teams & Projects' },
            { id: 'users', label: 'Team Approvals' },
          ]
        : [
            { id: 'attendance', label: 'Attendance & Leave' },
            { id: 'teams', label: 'My Teams & Projects' },
          ];

  const [activeTab, setActiveTab] = useState<string>(tabs[0].id);
  const title =
    role === 'ADMIN'
      ? 'Admin Panel'
      : role === 'MANAGER'
        ? 'Manager Panel'
        : 'Employee Panel';

  return (
    <DashboardLayout
      title={title}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'attendance' && <AttendanceLeaveTab />}
      {activeTab === 'teams' && <TeamsProjectsTab />}
      {activeTab === 'users' && (role === 'ADMIN' || role === 'MANAGER') && <UsersTab />}
      {activeTab === 'enquiries' && role === 'ADMIN' && <AdminEnquiriesTab />}
      {activeTab === 'careers' && role === 'ADMIN' && <AdminCareersTab />}
    </DashboardLayout>
  );
}

