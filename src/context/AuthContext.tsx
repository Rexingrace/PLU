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
  uploadProfilePicture: (image: Blob) => Promise<{ success: boolean; avatarUrl?: string; error?: string }>;
  removeProfilePicture: () => Promise<void>;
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

const SUPABASE_MODE = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) && import.meta.env.VITE_AUTH_MODE !== 'api';
const API_MODE = !SUPABASE_MODE && (!import.meta.env.DEV || import.meta.env.VITE_AUTH_MODE === 'api');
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

const SUPABASE_ROLE_MAP: Record<string, Role> = {
  administrator: 'Admin', super_administrator: 'Super Admin', secretary: 'Secretary', mobilizer: 'Mobilizer',
  district: 'District Officer', finance: 'Finance Officer', member: 'Member',
  leadership: 'National Leadership',
};

const parseSupabaseProfile = (profile: Record<string, unknown>): User => {
  const role = typeof profile.role === 'string' ? SUPABASE_ROLE_MAP[profile.role] : undefined;
  if (typeof profile.id !== 'string' || typeof profile.display_name !== 'string' || !role) {
    throw new Error('Your PLU account profile is incomplete or has an unsupported role. Contact an administrator.');
  }
  const email = typeof profile.email === 'string' ? profile.email : '';
  const scopeType = typeof profile.scope_type === 'string' ? profile.scope_type : undefined;
  const scopeId = typeof profile.scope_id === 'string' ? profile.scope_id : undefined;
  return {
    id: profile.id, username: email.includes('@') ? email.split('@')[0] : email,
    name: profile.display_name, email, role, permissions: ROLE_PERMISSIONS[role],
    ...(typeof profile.phone === 'string' ? { phone: profile.phone } : {}),
    ...(typeof profile.avatar_path === 'string' ? { avatarPath: profile.avatar_path } : {}),
    ...(typeof profile.avatar_url === 'string' ? { avatarUrl: profile.avatar_url } : {}),
    ...(scopeType ? { scopeType, scopeId: scopeId ?? '' } : {}),
    ...(scopeType === 'district' && scopeId ? { district: scopeId } : {}),
  };
};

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
    (API_MODE || SUPABASE_MODE) ? null : readStoredDevelopmentUser()
  );
  const [isAuthLoading, setIsAuthLoading] = useState(API_MODE || SUPABASE_MODE);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [rememberSession, setRememberSession] = useState(
    () => readStoredUsername('local') !== null
  );

  useEffect(() => {
    if (SUPABASE_MODE) {
      let active = true;
      let initialLoad = true;
      const loadProfile = async (authUser: { id: string; email?: string }) => {
        const { supabase } = await import('../lib/supabase');
        if (!supabase) throw new Error('Supabase is not configured.');
        const { data, error } = await supabase.from('user_profiles')
          .select('id,email,display_name,phone,avatar_path,role,scope_type,scope_id')
          .eq('id', authUser.id).single();
        if (error) throw error;
        if (!data) throw new Error('No PLU profile is linked to this account.');
        // Keep profile authentication independent of the optional photo request.
        return parseSupabaseProfile({ ...data, email: data.email ?? authUser.email ?? '' });
      };
      const loadAvatarInBackground = async (profile: User) => {
        if (!profile.avatarPath) return;
        try {
          const { supabase } = await import('../lib/supabase');
          if (!supabase) return;
          const { data, error } = await supabase.storage
            .from('plu-profile-media')
            .createSignedUrl(profile.avatarPath, 3600);
          if (!error && data?.signedUrl && active) {
            setUser((current) => current?.id === profile.id
              ? { ...current, avatarUrl: data.signedUrl }
              : current);
          }
        } catch (error) {
          console.warn('Profile photo could not be loaded; the account remains available.', error);
        }
      };
      void (async () => {
        try {
          const { supabase } = await import('../lib/supabase');
          if (!supabase) throw new Error('Supabase is not configured.');
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (window.location.hash.includes('type=recovery')) setUser(null);
          else if (data.session?.user) { const profile = await loadProfile(data.session.user); if (active) setUser(profile); void loadAvatarInBackground(profile); }
          else setUser(null);
        } catch (error) {
          console.error('Unable to restore the Supabase session/profile.', error);
          if (active) setUser(null);
        } finally {
          initialLoad = false;
          if (active) setIsAuthLoading(false);
        }
      })();
      let unsubscribe: (() => void) | undefined;
      void import('../lib/supabase').then(({ supabase }) => {
        if (!supabase || !active) return;
        const { data } = supabase.auth.onAuthStateChange((event, session) => {
          if (event === 'PASSWORD_RECOVERY') { setUser(null); setIsAuthLoading(false); return; }
          if (initialLoad) return;
          if (!session?.user) { setUser(null); setIsAuthLoading(false); return; }
          setIsAuthLoading(true);
          window.setTimeout(() => {
            void loadProfile(session.user).then((profile) => {
              if (active) setUser(profile);
              void loadAvatarInBackground(profile);
            }).catch((error) => {
              console.error('Unable to load the PLU account profile.', error);
              if (active) setUser(null);
            }).finally(() => { if (active) setIsAuthLoading(false); });
          }, 0);
        });
        unsubscribe = () => data.subscription.unsubscribe();
      });
      return () => { active = false; unsubscribe?.(); };
    }
    if (!API_MODE) { setIsAuthLoading(false); return; }
    let active = true;
    void fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(async (response) => {
        if (response.status === 401) return;
        if (!response.ok) throw new Error(`Authentication service returned HTTP ${response.status}.`);
        const result: unknown = await response.json();
        if (!result || typeof result !== 'object') throw new Error('The authentication service returned an invalid session.');
        const payload = result as Record<string, unknown>;
        if (typeof payload.csrfToken !== 'string') throw new Error('The authentication service omitted the request token.');
        const authenticatedUser = parseApiUser(payload.user);
        if (active) { setUser(authenticatedUser); setCsrfToken(payload.csrfToken); }
      })
      .catch((error: unknown) => console.error('Unable to restore the server-managed session.', error))
      .finally(() => { if (active) setIsAuthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (API_MODE || SUPABASE_MODE) return;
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
    if (SUPABASE_MODE) {
      try {
        const { supabase } = await import('../lib/supabase');
        if (!supabase) return { success: false, error: 'Supabase is not configured.' };
        const email = username.trim().toLowerCase();
        if (!email.includes('@')) return { success: false, error: 'Enter the email address registered to your PLU account.' };
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
        if (error) return { success: false, error: error.message };
        if (!data.user) return { success: false, error: 'Supabase did not return an authenticated user.' };
        const { data: profile, error: profileError } = await supabase.from('user_profiles')
          .select('id,email,display_name,phone,avatar_path,role,scope_type,scope_id')
          .eq('id', data.user.id).single();
        if (profileError || !profile) {
          await supabase.auth.signOut();
          return { success: false, error: 'Your login exists, but no accessible PLU profile is configured. Contact an administrator.' };
        }
        const authenticatedProfile = parseSupabaseProfile({ ...profile, email: profile.email ?? data.user.email ?? '' });
        setUser(authenticatedProfile);
        if (authenticatedProfile.avatarPath) {
          void supabase.storage.from('plu-profile-media')
            .createSignedUrl(authenticatedProfile.avatarPath, 3600)
            .then(({ data: signed, error: signedError }) => {
              if (!signedError && signed?.signedUrl) {
                setUser((current) => current?.id === authenticatedProfile.id
                  ? { ...current, avatarUrl: signed.signedUrl }
                  : current);
              }
            })
            .catch((avatarError) => console.warn('Profile photo could not be loaded.', avatarError));
        }
        return { success: true };
      } catch (error) {
        console.error('Supabase sign-in failed.', error);
        return { success: false, error: 'Unable to sign in. Check your connection and try again.' };
      }
    }
    if (API_MODE) {
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password: pass, rememberMe }),
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          const error = result && typeof result === 'object' && typeof (result as Record<string, unknown>).error === 'string'
            ? String((result as Record<string, unknown>).error) : `Authentication failed with HTTP ${response.status}.`;
          return { success: false, error };
        }
        if (!result || typeof result !== 'object') return { success: false, error: 'The authentication service returned an invalid response.' };
        const payload = result as Record<string, unknown>;
        if (typeof payload.csrfToken !== 'string') return { success: false, error: 'The authentication service omitted the request token.' };
        setCsrfToken(payload.csrfToken);
        setUser(parseApiUser(payload.user));
        return { success: true };
      } catch (error) {
        console.error('Unable to contact the authentication service.', error);
        return { success: false, error: 'The authentication service is unavailable. Try again later.' };
      }
    }
    const cleanUsername = username.trim().toLowerCase();
    const foundUserEntry = DEVELOPMENT_USERS[cleanUsername];
    if (foundUserEntry && foundUserEntry.password === pass) {
      setRememberSession(rememberMe); setUser(foundUserEntry.user); return { success: true };
    }
    return { success: false, error: import.meta.env.DEV ? 'Invalid development account credentials.' : 'Authentication is not configured. Contact your system administrator.' };
  };

  const logout = async () => {
    if (SUPABASE_MODE) {
      const { supabase } = await import('../lib/supabase');
      if (!supabase) return { success: false, error: 'Supabase is not configured.' };
      const { error } = await supabase.auth.signOut();
      if (error) return { success: false, error: error.message };
      setUser(null); return { success: true };
    }
    if (API_MODE) {
      if (!csrfToken) return { success: false, error: 'The server session request token is unavailable. Refresh and try again.' };
      try {
        const response = await fetch('/api/auth/logout', {
          method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-Token': csrfToken },
        });
        if (!response.ok) {
          const result: unknown = await response.json();
          const error = result && typeof result === 'object' && typeof (result as Record<string, unknown>).error === 'string'
            ? String((result as Record<string, unknown>).error) : `Sign out failed with HTTP ${response.status}.`;
          return { success: false, error };
        }
        setUser(null); setCsrfToken(null); return { success: true };
      } catch (error) {
        console.error('Unable to sign out from the authentication service.', error);
        return { success: false, error: 'The authentication service is unavailable; your session may still be active.' };
      }
    }
    setUser(null); clearStoredUsername('local'); clearStoredUsername('session'); return { success: true };
  };

  const switchRole = (newRole: Role) => {
    if (API_MODE || SUPABASE_MODE || user?.username !== 'administrator') return;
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
    if (API_MODE || SUPABASE_MODE) {
      // Authorization fields are controlled by the trusted profile/role system, never by the browser.
      setUser({
        ...user,
        ...(typeof updates.name === 'string' ? { name: updates.name } : {}),
        ...(typeof updates.phone === 'string' ? { phone: updates.phone } : {}),
        ...(typeof updates.avatarUrl === 'string' ? { avatarUrl: updates.avatarUrl } : {}),
      });
      return;
    }
    setUser({ ...user, ...updates });
  };

  const uploadProfilePicture = async (image: Blob): Promise<{ success: boolean; avatarUrl?: string; error?: string }> => {
    if (!user) return { success: false, error: 'Sign in before uploading a profile photo.' };
    if (!/^image\/(jpeg|png|webp)$/i.test(image.type) || image.size > 5 * 1024 * 1024) return { success: false, error: 'Use a JPEG, PNG or WebP image no larger than 5 MB.' };
    if (SUPABASE_MODE) {
      try {
        const { supabase } = await import('../lib/supabase');
        if (!supabase) return { success: false, error: 'Profile storage is unavailable.' };
        const path = user.id + '/profile-' + Date.now() + (image.type === 'image/png' ? '.png' : image.type === 'image/webp' ? '.webp' : '.jpg');
        const { error: uploadError } = await supabase.storage.from('plu-profile-media').upload(path, image, { contentType: image.type, upsert: true, cacheControl: '3600' });
        if (uploadError) return { success: false, error: uploadError.message };
        const { error: profileError } = await supabase.from('user_profiles').update({ avatar_path: path }).eq('id', user.id);
        if (profileError) { await supabase.storage.from('plu-profile-media').remove([path]); return { success: false, error: profileError.message }; }
        const { data: signed, error: signedError } = await supabase.storage.from('plu-profile-media').createSignedUrl(path, 3600);
        if (signedError || !signed?.signedUrl) return { success: false, error: 'Photo saved, but its preview link could not be created. Refresh your profile.' };
        setUser({ ...user, avatarPath: path, avatarUrl: signed.signedUrl });
        return { success: true, avatarUrl: signed.signedUrl };
      } catch (error) { console.error('Profile photo upload failed.', error); return { success: false, error: 'Unable to upload your profile photo. Try again.' }; }
    }
    if (API_MODE) return { success: false, error: 'Profile photo uploads are not yet enabled for this sign-in service.' };
    const localUrl = URL.createObjectURL(image);
    setUser({ ...user, avatarUrl: localUrl });
    return { success: true, avatarUrl: localUrl };
  };

  const removeProfilePicture = async () => {
    if (!user) return;
    if (SUPABASE_MODE) {
      const { supabase } = await import('../lib/supabase');
      if (!supabase) throw new Error('Profile storage is unavailable.');
      if (user.avatarPath) { const { error } = await supabase.storage.from('plu-profile-media').remove([user.avatarPath]); if (error) throw error; }
      const { error: profileError } = await supabase.from('user_profiles').update({ avatar_path: null }).eq('id', user.id);
      if (profileError) throw profileError;
    }
    setUser({ ...user, avatarPath: undefined, avatarUrl: '' });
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
