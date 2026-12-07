export type UserRole = 'Admin' | 'Editor' | 'Viewer' | 'User';
export type UserStatus = 'Active' | 'Invited' | 'Suspended';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole | string;
  department?: string;
  status?: UserStatus;
  bio?: string;
  lastActive?: string;
  createdAt: string;
}

export interface UserDetail extends User {
  permissions: string[];
  projectsCount: number;
  postsCount: number;
  activityLog: {
    id: string;
    action: string;
    timestamp: string;
  }[];
}

export type NewUser = {
  name: string;
  email: string;
  role: string;
  department?: string;
  status?: UserStatus;
};

export type UpdateUserPayload = {
  id: string;
  name?: string;
  email?: string;
  role?: string;
  department?: string;
  status?: UserStatus;
};

export interface PaginatedUsersResponse {
  data: User[];
  page: number;
  limit: number;
  prevId: number | null;
  nextId: number | null;
  totalPages: number;
  totalCount: number;
}

export interface UserPost {
  id: number;
  title: string;
  category: string;
  views: number;
  likes: number;
  publishedAt: string;
}

export interface UserProject {
  id: string;
  name: string;
  status: 'Active' | 'Completed' | 'On Hold';
  progress: number;
  updatedAt: string;
}

export interface HeavyDashboardData {
  generatedAt: string;
  metrics: {
    revenue: string;
    activeUsers: string;
    conversionRate: string;
    avgLatency: string;
  };
  recentTransactions: {
    id: string;
    customer: string;
    amount: string;
    status: 'completed' | 'pending' | 'failed';
    date: string;
  }[];
}

export interface ActivityEvent {
  id: string;
  actor: string;
  action: string;
  target: string;
  severity: 'info' | 'success' | 'warning';
  timestamp: string;
}

export type TelemetryEngine =
  | 'TanStack Query'
  | 'RTK Query'
  | 'Redux Thunk'
  | 'Raw useEffect'
  | 'SSR Hydration';

export interface NetworkLogEntry {
  id: string;
  url: string;
  method: string;
  engine: TelemetryEngine;
  status: number | 'ABORTED' | 'ERROR' | 'PENDING';
  durationMs: number;
  startedAt: string;
  note?: string;
}

export interface ReduxActionLogEntry {
  id: string;
  type: string;
  timestamp: string;
  payloadPreview: string;
  durationMs: number;
}
