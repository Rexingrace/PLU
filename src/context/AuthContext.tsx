import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role, Permission } from '../types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  login: (username: string, password: string, rememberMe?: boolean) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<{ success: boolean; error?: string }>;
  switchRole: (role: Role) => void;
  hasPermission: (permission: Permission) => boolean;
  availableRoles: Role[];
  updateUserProfile: (updates: Partial<User>) => void;
  uploadProfilePicture: (dataUrl: string) => Promise<{ success: boolean; avatarUrl?: string }>;
  removeProfilePicture: () => void;
}

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  'Super Admin': [
    'view_dashboard',
    'view_members',
    'manage_members',
    'register_members',
    'approve_members',
    'reject_members',
    'verify_credentials',
    'manage_districts',
    'manage_roles',
    'manage_strategies',
    'manage_recruitments',
    'view_reports',
    'export_data',
    'manage_settings',
    'view_audit_logs',
    'manage_users',
    'manage_system_config',
    'view_secretary_desk',
    'manage_finance',
    'verify_ledger',
  ],
  'Admin': [
    'view_dashboard',
    'view_members',
    'manage_members',
    'register_members',
    'approve_members',
    'reject_members',
    'verify_credentials',
    'manage_districts',
    'manage_roles',
    'manage_strategies',
    'manage_recruitments',
    'view_reports',
    'export_data',
    'manage_settings',
    'view_audit_logs',
    'manage_users',
    'view_secretary_desk',
    'verify_ledger',
  ],
  'Secretary': [
    'view_dashboard',
    'view_members',
    'manage_members',
    'register_members',
    'approve_members',
    'reject_members',
    'verify_credentials',
    'manage_strategies',
    'manage_recruitments',
    'view_reports',
    'export_data',
    'view_secretary_desk',
    'view_audit_logs',
    'verify_ledger',
  ],
  'Coordinator': [
    'view_dashboard',
    'view_members',
    'register_members',
    'manage_strategies',
    'manage_recruitments',
    'view_reports',
    'export_data',
  ],
  'Mobilizer': [
    'view_dashboard',
    'view_members',
    'register_members',
    'manage_recruitments',
  ],
  'District Officer': [
    'view_dashboard',
    'view_members',
    'register_members',
    'approve_members',
    'verify_credentials',
    'manage_districts',
    'manage_recruitments',
    'view_reports',
  ],
  'Finance Officer': [
    'view_dashboard',
    'view_reports',
    'export_data',
    'manage_finance',
  ],
  'Chairperson': [
    'view_dashboard',
    'view_members',
    'view_reports',
    'view_secretary_desk',
  ],
  'National Leadership': [
    'view_dashboard',
    'view_members',
    'view_reports',
    'view_secretary_desk',
    'verify_ledger',
    'export_data',
  ],
  'Member': [
    'view_dashboard',
  ],
  'Viewer': [
    'view_dashboard',
    'view_reports',
  ],
};

const API_MODE = !import.meta.env.DEV || import.meta.env.VITE_AUTH_MODE === 'api';
const API_ROLES: Role[] = [
  'Admin',
  'Secretary',
  'Mobilizer',
  'District Officer',
  'Finance Officer',
  'Member',
  'National Leadership',
];
const API_PERMISSIONS = [...new Set(Object.values(ROLE_PERMISSIONS).flat())];

const parseApiUser = (value: unknown): User => {
  if (!value || typeof value !== 'object') {
    throw new Error('The authentication service returned an invalid user record.');
  }
  const record = value as Record<string, unknown>;
  const role = API_ROLES.find((candidate) => candidate === record.role);
  if (
    typeof record.id !== 'string' ||
    typeof record.username !== 'string' ||
    typeof record.name !== 'string' ||
    typeof record.email !== 'string' ||
    !role ||
    !Array.isArray(record.permissions) ||
    record.permissions.some(
      (permission) => typeof permission !== 'string' || !API_PERMISSIONS.includes(permission as Permission)
    )
  ) {
    throw new Error('The authentication service returned an invalid user record.');
  }

  return {
    id: record.id,
    username: record.username,
    name: record.name,
    email: record.email,
    role,
    permissions: record.permissions as Permission[],
    ...(record.scopeType && typeof record.scopeType === 'string'
      ? { scopeType: record.scopeType, scopeId: String(record.scopeId || '') }
      : {}),
    ...(typeof record.district === 'string' ? { district: record.district } : {}),
  };
};

const createDevelopmentUser = (
  username: string,
  name: string,
  role: Role,
  district: string
): User => ({
  id: `DEV-${username.toUpperCase()}`,
  username,
  name,
  email: `${username}@development.invalid`,
  role,
  permissions: ROLE_PERMISSIONS[role],
  district,
});

const DEVELOPMENT_USERS: Record<string, { user: User; password: string }> = import.meta.env.DEV
  ? {
      administrator: {
        password: 'administrator',
        user: createDevelopmentUser('administrator', 'PLU Administrator', 'Admin', 'National HQ'),
      },
      secretary: {
        password: 'secretary',
        user: createDevelopmentUser('secretary', 'PLU Secretary', 'Secretary', 'National Secretariat'),
      },
      mobilizer: {
        password: 'mobilizer',
        user: createDevelopmentUser('mobilizer', 'Field Mobilizer', 'Mobilizer', 'Kampala'),
      },
      district: {
        password: 'district',
        user: createDevelopmentUser('district', 'District Coordinator', 'District Officer', 'Kampala'),
      },
      finance: {
        password: 'finance',
        user: createDevelopmentUser('finance', 'Finance Officer', 'Finance Officer', 'National HQ'),
      },
      member: {
        password: 'member',
        user: createDevelopmentUser('member', 'PLU Member', 'Member', 'Kampala'),
      },
      leadership: {
        password: 'leadership',
        user: createDevelopmentUser('leadership', 'National Leadership', 'National Leadership', 'National HQ'),
      },
    }
  : {};

const AUTH_SESSION_KEY = 'plu_pprms_auth_session';
type AuthStorage = 'local' | 'session';

const readStoredUsername = (kind: AuthStorage): string | null => {
  try {
    const storage = kind === 'local' ? localStorage : sessionStorage;
    return storage.getItem(AUTH_SESSION_KEY);
  } catch (error) {
    console.warn('Unable to read the local development session from browser storage.', error);
    return null;
  }
};

const clearStoredUsername = (kind: AuthStorage) => {
  try {
    const storage = kind === 'local' ? localStorage : sessionStorage;
    storage.removeItem(AUTH_SESSION_KEY);
  } catch (error) {
    console.warn('Unable to clear the local development session from browser storage.', error);
  }
};

const readStoredDevelopmentUser = (): User | null => {
  const username = readStoredUsername('local') ?? readStoredUsername('session');
  return username ? DEVELOPMENT_USERS[username]?.user ?? null : null;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() =>
    API_MODE ? null : readStoredDevelopmentUser()
  );
  const [isAuthLoading, setIsAuthLoading] = useState(API_MODE);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [rememberSession, setRememberSession] = useState(
    () => readStoredUsername('local') !== null
  );

  useEffect(() => {
    if (!API_MODE) return;
    let active = true;

    void fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(async (response) => {
        if (response.status === 401) return;
        if (!response.ok) throw new Error(`Authentication service returned HTTP ${response.status}.`);
        const result: unknown = await response.json();
        if (!result || typeof result !== 'object') {
          throw new Error('The authentication service returned an invalid session.');
        }
        const payload = result as Record<string, unknown>;
        if (typeof payload.csrfToken !== 'string') {
          throw new Error('The authentication service omitted the request token.');
        }
        const authenticatedUser = parseApiUser(payload.user);
        if (active) {
          setUser(authenticatedUser);
          setCsrfToken(payload.csrfToken);
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to restore the server-managed session.', error);
      })
      .finally(() => {
        if (active) setIsAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (API_MODE) return;
    clearStoredUsername('local');
    clearStoredUsername('session');
    if (user) {
      try {
        const storage = rememberSession ? localStorage : sessionStorage;
        storage.setItem(AUTH_SESSION_KEY, user.username);
      } catch (error) {
        console.warn('Unable to persist the local development session in browser storage.', error);
        if (rememberSession) {
          try {
            sessionStorage.setItem(AUTH_SESSION_KEY, user.username);
          } catch (fallbackError) {
            console.warn('Unable to use session storage for the local development session.', fallbackError);
          }
        }
      }
    }
  }, [user, rememberSession]);

  const login = async (username: string, pass: string, rememberMe = true) => {
    if (API_MODE) {
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password: pass, rememberMe }),
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          const error =
            result && typeof result === 'object' && typeof (result as Record<string, unknown>).error === 'string'
              ? String((result as Record<string, unknown>).error)
              : `Authentication failed with HTTP ${response.status}.`;
          return { success: false, error };
        }
        if (!result || typeof result !== 'object') {
          return { success: false, error: 'The authentication service returned an invalid response.' };
        }
        const payload = result as Record<string, unknown>;
        if (typeof payload.csrfToken !== 'string') {
          return { success: false, error: 'The authentication service omitted the request token.' };
        }
        const authenticatedUser = parseApiUser(payload.user);
        setCsrfToken(payload.csrfToken);
        setUser(authenticatedUser);
        return { success: true };
      } catch (error) {
        console.error('Unable to contact the authentication service.', error);
        return {
          success: false,
          error: 'The authentication service is unavailable. Try again later.',
        };
      }
    }

    const cleanUsername = username.trim().toLowerCase();
    const foundUserEntry = DEVELOPMENT_USERS[cleanUsername];
    if (foundUserEntry && foundUserEntry.password === pass) {
      setRememberSession(rememberMe);
      setUser(foundUserEntry.user);
      return { success: true };
    }

    return {
      success: false,
      error: import.meta.env.DEV
        ? 'Invalid development account credentials.'
        : 'Authentication is not configured. Contact your system administrator.',
    };
  };

  const logout = async () => {
    if (API_MODE) {
      if (!csrfToken) {
        return { success: false, error: 'The server session request token is unavailable. Refresh and try again.' };
      }
      try {
        const response = await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'X-CSRF-Token': csrfToken },
        });
        if (!response.ok) {
          const result: unknown = await response.json();
          const error =
            result && typeof result === 'object' && typeof (result as Record<string, unknown>).error === 'string'
              ? String((result as Record<string, unknown>).error)
              : `Sign out failed with HTTP ${response.status}.`;
          return { success: false, error };
        }
        setUser(null);
        setCsrfToken(null);
        return { success: true };
      } catch (error) {
        console.error('Unable to sign out from the authentication service.', error);
        return { success: false, error: 'The authentication service is unavailable; your session may still be active.' };
      }
    }

    setUser(null);
    clearStoredUsername('local');
    clearStoredUsername('session');
    return { success: true };
  };

  const switchRole = (newRole: Role) => {
    if (API_MODE || user?.username !== 'administrator') return;
    const updated: User = {
      ...user,
      role: newRole,
      permissions: ROLE_PERMISSIONS[newRole] || [],
    };
    setUser(updated);
  };

  const hasPermission = (permission: Permission): boolean => {
    if (!user) return false;
    return user.permissions.includes(permission);
  };

  const availableRoles: Role[] = [
    'Super Admin',
    'Admin',
    'Secretary',
    'Coordinator',
    'Mobilizer',
    'District Officer',
    'Finance Officer',
    'Chairperson',
    'National Leadership',
    'Member',
    'Viewer',
  ];

  const updateUserProfile = (updates: Partial<User>) => {
    if (!user) return;
    const updated: User = {
      ...user,
      ...updates,
    };
    setUser(updated);
  };

  const uploadProfilePicture = async (dataUrl: string): Promise<{ success: boolean; avatarUrl?: string }> => {
    if (!user) return { success: false };
    const updated: User = {
      ...user,
      avatarUrl: dataUrl,
    };
    setUser(updated);
    return { success: true, avatarUrl: dataUrl };
  };

  const removeProfilePicture = () => {
    if (!user) return;
    const updated: User = {
      ...user,
      avatarUrl: '',
    };
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAuthLoading,
        login,
        logout,
        switchRole,
        hasPermission,
        availableRoles,
        updateUserProfile,
        uploadProfilePicture,
        removeProfilePicture,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
