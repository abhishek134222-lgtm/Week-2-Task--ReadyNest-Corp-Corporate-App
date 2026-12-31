export type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'REJECTED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  status: AccountStatus;
  active: boolean;
  jobTitle?: string | null;
  department?: string | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface TeamMemberSummary {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  jobTitle?: string | null;
}

export interface Team {
  id: number;
  name: string;
  description?: string | null;
  manager?: TeamMemberSummary | null;
  members: TeamMemberSummary[];
  createdAt: string;
}

export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';

export interface Project {
  id: number;
  name: string;
  description?: string | null;
  status: ProjectStatus;
  teamId: number;
  teamName: string;
  deadline?: string | null;
  createdAt: string;
}

export interface AttendanceRecord {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  workDate: string;
  checkInTime: string;
  checkOutTime?: string | null;
  notes?: string | null;
}

export type LeaveType = 'ANNUAL' | 'SICK' | 'CASUAL' | 'UNPAID';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface LeaveRequest {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  reviewedByName?: string | null;
  reviewComment?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export type EnquiryStatus = 'NEW' | 'IN_REVIEW' | 'RESOLVED';

export interface ContactEnquiry {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
}

export type JobStatus = 'OPEN' | 'CLOSED';

export interface JobOpening {
  id: number;
  title: string;
  department: string;
  location: string;
  employmentType: string;
  description: string;
  requirements?: string | null;
  status: JobStatus;
  createdAt: string;
}

export type ApplicationStatus = 'SUBMITTED' | 'REVIEWING' | 'SHORTLISTED' | 'REJECTED';

export interface JobApplication {
  id: number;
  jobId: number;
  jobTitle: string;
  applicantName: string;
  verifiedEmail: string;
  resumeUrl: string;
  status: ApplicationStatus;
  createdAt: string;
}

export type ProfileRequestType = 'DETAILS_UPDATE' | 'PASSWORD_RESET';
export type ProfileRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ProfileChangeRequest {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  requestType: ProfileRequestType;
  requestedFullName?: string | null;
  requestedJobTitle?: string | null;
  requestedDepartment?: string | null;
  reason: string;
  status: ProfileRequestStatus;
  reviewedByName?: string | null;
  reviewComment?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

