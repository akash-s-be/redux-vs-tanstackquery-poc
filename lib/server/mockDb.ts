import { ActivityEvent, User, UserDetail } from '@/lib/types';

interface MockDbState {
  users: User[];
  directoryUsers: User[];
  flakyAttempts: Record<string, number>;
  activityEvents: ActivityEvent[];
}

const DEPARTMENTS = ['Engineering', 'Design', 'Product', 'Platform', 'Security', 'Operations'];
const ROLES = ['Admin', 'Editor', 'Viewer', 'User'] as const;
const STATUSES = ['Active', 'Active', 'Active', 'Invited', 'Suspended'] as const;

function createInitialUsers(): User[] {
  const now = Date.now();
  return [
    {
      id: '1',
      name: 'Alice Smith',
      email: 'alice@statelab.dev',
      role: 'Admin',
      department: 'Platform',
      status: 'Active',
      bio: 'Principal Systems Architect leading state synchronization and edge caching.',
      lastActive: new Date(now - 1000 * 60 * 5).toISOString(),
      createdAt: new Date(now - 1000 * 60 * 60 * 24 * 45).toISOString(),
    },
    {
      id: '2',
      name: 'Bob Jones',
      email: 'bob@statelab.dev',
      role: 'Editor',
      department: 'Engineering',
      status: 'Active',
      bio: 'Staff Frontend Engineer specializing in deterministic reducers and UI architecture.',
      lastActive: new Date(now - 1000 * 60 * 18).toISOString(),
      createdAt: new Date(now - 1000 * 60 * 60 * 24 * 32).toISOString(),
    },
    {
      id: '3',
      name: 'Charlie Brown',
      email: 'charlie@statelab.dev',
      role: 'Viewer',
      department: 'Design',
      status: 'Active',
      bio: 'Design Systems lead focused on accessible data tables and keyboard navigation.',
      lastActive: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
      createdAt: new Date(now - 1000 * 60 * 60 * 24 * 20).toISOString(),
    },
    {
      id: '4',
      name: 'Diana Prince',
      email: 'diana@statelab.dev',
      role: 'Admin',
      department: 'Security',
      status: 'Active',
      bio: 'Security & Reliability Engineer overseeing audit telemetry and error budgets.',
      lastActive: new Date(now - 1000 * 60 * 42).toISOString(),
      createdAt: new Date(now - 1000 * 60 * 60 * 24 * 15).toISOString(),
    },
    {
      id: '5',
      name: 'Ethan Hunt',
      email: 'ethan@statelab.dev',
      role: 'Editor',
      department: 'Product',
      status: 'Invited',
      bio: 'Product Manager coordinating offline-first workflows and optimistic UX.',
      lastActive: new Date(now - 1000 * 60 * 60 * 8).toISOString(),
      createdAt: new Date(now - 1000 * 60 * 60 * 24 * 9).toISOString(),
    },
    {
      id: '6',
      name: 'Fiona Chen',
      email: 'fiona@statelab.dev',
      role: 'User',
      department: 'Operations',
      status: 'Active',
      bio: 'Data Operations analyst reviewing query cache hit rates and latency.',
      lastActive: new Date(now - 1000 * 60 * 3).toISOString(),
      createdAt: new Date(now - 1000 * 60 * 60 * 24 * 4).toISOString(),
    },
  ];
}

function createDirectoryUsers(count = 56): User[] {
  const firstNames = ['Aarav', 'Elena', 'Marcus', 'Priya', 'Liam', 'Sophia', 'Noah', 'Maya', 'Lucas', 'Zara', 'Kai', 'Nadia'];
  const lastNames = ['Patel', 'Vance', 'Kim', 'Rivera', 'Chen', 'Okafor', 'Lindqvist', 'Moreau', 'Tanaka', 'Brooks'];
  const now = Date.now();
  return Array.from({ length: count }).map((_, i) => {
    const first = firstNames[i % firstNames.length];
    const last = lastNames[(i * 3) % lastNames.length];
    return {
      id: `dir-${i + 1}`,
      name: `${first} ${last} #${i + 1}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i + 1}@statelab.dev`,
      role: ROLES[i % ROLES.length],
      department: DEPARTMENTS[i % DEPARTMENTS.length],
      status: STATUSES[i % STATUSES.length],
      lastActive: new Date(now - i * 1000 * 60 * 25).toISOString(),
      createdAt: new Date(now - i * 1000 * 60 * 60 * 12).toISOString(),
    };
  });
}

function createInitialActivity(): ActivityEvent[] {
  const now = Date.now();
  return [
    {
      id: 'evt-1',
      actor: 'Alice Smith',
      action: 'invalidated cache tag',
      target: 'Users:LIST',
      severity: 'info',
      timestamp: new Date(now - 45_000).toISOString(),
    },
    {
      id: 'evt-2',
      actor: 'Diana Prince',
      action: 'verified optimistic rollback',
      target: 'POST /api/users',
      severity: 'success',
      timestamp: new Date(now - 22_000).toISOString(),
    },
    {
      id: 'evt-3',
      actor: 'Bob Jones',
      action: 'prefetched route payload',
      target: '/api/heavy-dashboard',
      severity: 'info',
      timestamp: new Date(now - 8_000).toISOString(),
    },
  ];
}

const globalForDb = globalThis as unknown as { __stateLabMockDb?: MockDbState };

export function getMockDb(): MockDbState {
  if (!globalForDb.__stateLabMockDb) {
    globalForDb.__stateLabMockDb = {
      users: createInitialUsers(),
      directoryUsers: createDirectoryUsers(56),
      flakyAttempts: {},
      activityEvents: createInitialActivity(),
    };
  }
  return globalForDb.__stateLabMockDb;
}

export function resetMockUsers(): User[] {
  const db = getMockDb();
  db.users = createInitialUsers();
  return db.users;
}

export function getUserDetailById(id: string): UserDetail | null {
  const db = getMockDb();
  const found = db.users.find((u) => u.id === id) ?? db.directoryUsers.find((u) => u.id === id);
  if (!found) return null;

  const permissions =
    found.role === 'Admin'
      ? ['users:read', 'users:write', 'users:delete', 'cache:invalidate', 'telemetry:admin']
      : found.role === 'Editor'
        ? ['users:read', 'users:write', 'cache:invalidate']
        : ['users:read'];

  return {
    ...found,
    bio: found.bio ?? `${found.role} in ${found.department ?? 'Engineering'} collaborating via StateLab.`,
    permissions,
    projectsCount: 2 + (found.id.length % 3),
    postsCount: 2 + (found.name.length % 4),
    activityLog: [
      {
        id: `${found.id}-log-1`,
        action: `Synced ${found.role} profile permissions`,
        timestamp: found.lastActive ?? found.createdAt,
      },
      {
        id: `${found.id}-log-2`,
        action: 'Joined workspace & initialized local cache',
        timestamp: found.createdAt,
      },
    ],
  };
}
