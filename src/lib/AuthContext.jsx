import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { createSupabaseEntity, getAppSetting, supabaseKelolaAkunAkses } from '@/api/supabaseAdapter';
import { appParams } from '@/lib/app-params';
import { supabase } from '@/lib/supabaseClient';
import { getCurrentAppId } from '@/lib/tenantConfig';import { fetchSettings, resetWebsiteSettingsCache } from '@/lib/websiteSettings';

// Canonical group codes (single source of truth for all permission checks)
// SIMDESTA standard: SU, ADM, KADES, SEKDES, STAF, WARGA, GUEST
// Note: ADMDES is an alias that gets normalized to ADM via normalizeGroupKode()
export const GROUP_CODES = {
  SU: 'SU',
  KAB: 'KAB',
  KEC: 'KEC',
  ADM: 'ADM',
  KADES: 'KADES',
  SEKDES: 'SEKDES',
  STAF: 'STAF',
  WARGA: 'WARGA',
  GUEST: 'GUEST',
};

export const GROUP_LABELS = {
  SU: 'Super Admin (Pemilik Aplikasi)',
  KAB: 'Pemerintah Kabupaten (Dinas PMD / Diskominfo)',
  KEC: 'Pemerintah Kecamatan (Camat / Kasi)',
  ADM: 'Admin Desa (Administrator Tingkat Desa)',
  KADES: 'Kepala Desa',
  SEKDES: 'Sekretaris Desa',
  STAF: 'Staf / Perangkat Desa',
  WARGA: 'Pengguna Umum / Warga',
  GUEST: 'Tamu / Akses Terbatas',
};

export const ROLE_LEVELS = {
  SUPER_ADMIN: 3,
  ADMIN_DESA: 2,
  OPERATOR: 1,
  WARGA: 0,
};

export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN_DESA: 'Admin Desa',
  OPERATOR: 'Operator',
  WARGA: 'Warga',
};

// Aliases for backward compatibility
export const ROLES = ROLE_LEVELS;

export const GROUP_HIERARCHY = {
  SU: 6,
  ADM: 5,
  KADES: 4,
  SEKDES: 3,
  STAF: 2,
  WARGA: 1,
  GUEST: 0,
};

export const SUPER_ADMIN_CREDENTIALS = {
  email: 'superadmin@simdesta.id',
  password: 'superadmin123',
  name: 'Pemilik Aplikasi',
};

// Mock user untuk development di localhost — role admin, akses penuh ke semua menu SIMDESTA.
const MOCK_USER = {
  id: 'mock-admin-local',
  email: 'admin@localhost',
  full_name: 'Admin Lokal (Mock)',
  role_level: 2,
  role_label: 'Admin Desa',
  grup_kode: 'ADM',
  grup_nama: 'Admin Desa',
  is_mock: true,
  permissions: {
    dashboard: { view: true },
    penduduk: { view: true, create: true, delete: true },
    surat: { view: true, create: true, delete: true },
    pembangunan: { view: true, create: true, delete: true },
    realisasi: { view: true, create: true, delete: true },
    apbdes: { view: true, create: true, delete: true },
    umkm: { view: true, create: true, delete: true },
    berita: { view: true, create: true, delete: true },
    perangkat: { view: true, create: true, delete: true },
    pengumuman: { view: true, create: true, delete: true },
    aspirasi: { view: true, create: true, delete: true },
    kontak_darurat: { view: true, create: true, delete: true },
    profil: { view: true, create: true, delete: true },
    integrasi: { view: true, create: true, delete: true },
    menu_portal: { view: true, create: true, delete: true },
    website: { view: true, create: true, delete: true },
    pengguna_grup: { view: true, create: true, delete: true },
    pengguna_akun: { view: true, create: true, delete: true },
    manajemen_modul: { view: true, create: true, delete: true }
  },
  all_permissions: {
    dashboard: { view: true },
    penduduk: { view: true, create: true, delete: true },
    surat: { view: true, create: true, delete: true },
    pembangunan: { view: true, create: true, delete: true },
    realisasi: { view: true, create: true, delete: true },
    apbdes: { view: true, create: true, delete: true },
    umkm: { view: true, create: true, delete: true },
    berita: { view: true, create: true, delete: true },
    perangkat: { view: true, create: true, delete: true },
    pengumuman: { view: true, create: true, delete: true },
    aspirasi: { view: true, create: true, delete: true },
    kontak_darurat: { view: true, create: true, delete: true },
    profil: { view: true, create: true, delete: true },
    integrasi: { view: true, create: true, delete: true },
    menu_portal: { view: true, create: true, delete: true },
    website: { view: true, create: true, delete: true },
    pengguna_grup: { view: true, create: true, delete: true },
    pengguna_akun: { view: true, create: true, delete: true },
    manajemen_modul: { view: true, create: true, delete: true }
  }
};

const IS_LOCALHOST = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

// Load CSV export data for AkunAkses to pre-populate accounts
async function loadAkunAksesExport() {
  try {
    const response = await fetch('/data/AkunAkses_export.csv');
    if (!response.ok) return [];
    const text = await response.text();
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.replace(/"/g, '').trim());
      const obj = {};
      headers.forEach((h, idx) => { obj[h] = values[idx] || ''; });
      rows.push(obj);
    }
    return rows;
  } catch (e) {
    console.warn('Could not load AkunAkses_export.csv:', e);
    return [];
  }
}

export const AuthContext = createContext();

export const useRoleAccess = (requiredRole) => {
  const { user } = useAuth();
  if (!user) return false;
  
  // Check for SU (Super Admin) first - full access
  if (user.grup_kode === GROUP_CODES.SU || user.email === SUPER_ADMIN_CREDENTIALS.email) {
    return true;
  }
  
  // For other roles, use legacy role levels for backward compatibility
  const userLevel = user.role_level || 0;
  const requiredLevel = requiredRole === 'SUPER_ADMIN' ? 3 : requiredRole === 'ADMIN_DESA' ? 2 : requiredRole === 'OPERATOR' ? 1 : 0;
  return userLevel >= requiredLevel;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [appPublicSettings, setAppPublicSettings] = useState(null);
  const [csvAccounts, setCsvAccounts] = useState([]);

  const authListenerRef = useRef(null);

  useEffect(() => {
    checkAppState();

    // Set up Supabase auth state listener to sync session changes
    if (supabase && supabase.auth) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        console.log('[AuthContext] Supabase auth state change:', event, session?.user?.id || 'no user');
        
        if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
          // Supabase session ended - clear local auth state
          setUser(null);
          setIsAuthenticated(false);
          localStorage.removeItem('simdesta_auth_token');
          localStorage.removeItem('simdesta_auth_user');
        } else if (event === 'TOKEN_REFRESHED' && session) {
          // Token refreshed - update local token if needed
          console.log('[AuthContext] Supabase token refreshed');
        } else if (event === 'SIGNED_IN' && session) {
          // Supabase signed in - but we manage our own auth, so just log
          console.log('[AuthContext] Supabase signed in (external)');
        }
      });
      
      authListenerRef.current = subscription;
    }

    return () => {
      if (authListenerRef.current) {
        authListenerRef.current.unsubscribe();
        authListenerRef.current = null;
      }
    };
  }, []);

  const checkAppState = async () => {
    try {
      setIsLoadingPublicSettings(true);
      setAuthError(null);

      // Load from supabaseAdapter (prioritizes Supabase, falls back to localStorage)
      const akunEntity = createSupabaseEntity('AkunAkses');
      const akunList = await akunEntity.list({ sort: 'nama', limit: 500 });
      const akunRows = Array.isArray(akunList) ? akunList : (akunList?.items || []);
      setCsvAccounts(Array.isArray(akunRows) ? akunRows : []);

      // Check for custom auth token in localStorage
      const customToken = localStorage.getItem('simdesta_auth_token');
      const customUser = localStorage.getItem('simdesta_auth_user');

      if (customToken && customUser) {
        try {
          const parsedUser = JSON.parse(customUser);
          // Ensure super_admin role is preserved on refresh
          if (parsedUser.grup_kode === 'SU' || parsedUser.email === SUPER_ADMIN_CREDENTIALS.email) {
            const isSubOfficial = parsedUser.official_role && parsedUser.official_role !== 'SU';
            parsedUser.role_level = 3;
            parsedUser.role_label = isSubOfficial ? (parsedUser.role_label || parsedUser.jabatan) : 'Super Admin';
            parsedUser.full_name = parsedUser.full_name || 'Pemilik Aplikasi';
            parsedUser.grup_nama = isSubOfficial ? (parsedUser.grup_nama || parsedUser.jabatan) : 'Super Admin';
            parsedUser.grup_kode = 'SU';
            parsedUser.jabatan = parsedUser.jabatan || 'Pemilik Aplikasi';
            parsedUser.isSuperAdmin = true;
            parsedUser.is_admin = true;
            parsedUser.permissions = {};
            parsedUser.all_permissions = {};
          } else {
            // For non-super-admin users, use UserGroup.permissions directly without filtering by WebsiteSetting.active_modules
            // WebsiteSetting.active_modules is used for UI display only (GroupPermissionsDialog.jsx handles disabled modules)
            // The source of truth is UserGroup.permissions saved in GroupPermissionsDialog.jsx
            if (parsedUser.all_permissions) {
              parsedUser.permissions = parsedUser.all_permissions;
            } else if (parsedUser.permissions) {
              // Keep existing permissions if all_permissions not available
              parsedUser.permissions = parsedUser.permissions;
            }
            
            // Also ensure grup_nama is populated from UserGroup if missing
            if (!parsedUser.grup_nama && parsedUser.grup_kode) {
              try {
                const groupEntity = createSupabaseEntity('UserGroup');
                const groupList = await groupEntity.list({ limit: 500 });
                const groups = Array.isArray(groupList) ? groupList : (groupList?.items || []);
                const userGroup = (Array.isArray(groups) ? groups : []).find(g => g.kode === parsedUser.grup_kode);
                if (userGroup) {
                  parsedUser.grup_nama = userGroup.nama || parsedUser.grup_kode;
                }
              } catch (e) {
                console.warn('Could not fetch UserGroup for grup_nama:', e);
              }
            }
          }
          setUser(parsedUser);
          setIsAuthenticated(true);
        } catch (e) {
          localStorage.removeItem('simdesta_auth_token');
          localStorage.removeItem('simdesta_auth_user');
        }
      }

      try {
        const publicSettings = await getAppSetting('public');
        setAppPublicSettings(publicSettings || {});
      } catch (appError) {
        console.warn('Failed to load public settings:', appError);
        setAppPublicSettings({});
      }

      if (!customToken) {
        if (appParams.token) {
          await checkUserAuth();
        } else {
          setIsAuthenticated(false);
        }
      }
      setIsLoadingAuth(false);
      setIsLoadingPublicSettings(false);
      setAuthChecked(true);
    } catch (error) {
      console.error('Unexpected error:', error);
      setAuthError({
        type: 'unknown',
        message: error.message || 'An unexpected error occurred'
      });
      setIsLoadingPublicSettings(false);
      setIsLoadingAuth(false);
    }
  };

  const checkUserAuth = async () => {
    // base44.auth.me() is deprecated - checkUserAuth now relies on localStorage token
    try {
      setIsLoadingAuth(true);
      const customToken = localStorage.getItem('simdesta_auth_token');
      const customUser = localStorage.getItem('simdesta_auth_user');
      if (customToken && customUser) {
        const parsedUser = JSON.parse(customUser);
        setUser(parsedUser);
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
      }
      setIsLoadingAuth(false);
      setAuthChecked(true);
    } catch (error) {
      // On transient network/RPC errors, keep existing session if present, don't force logout
      console.warn('User auth check transient error, preserving local session if valid:', error?.message || error);
      const customToken = localStorage.getItem('simdesta_auth_token');
      const customUser = localStorage.getItem('simdesta_auth_user');
      if (customToken && customUser) {
        try {
          const parsedUser = JSON.parse(customUser);
          setUser(parsedUser);
          setIsAuthenticated(true);
        } catch (e) {
          setIsAuthenticated(false);
        }
      } else {
        setIsAuthenticated(false);
      }
      setIsLoadingAuth(false);
      setAuthChecked(true);

      // Only set auth error for actual auth failures, not network issues
      if (error?.status === 401 || error?.status === 403) {
        setAuthError({
          type: 'auth_required',
          message: 'Authentication required'
        });
      }
    }
  };

  // Helper: derive role_level from group kode since CSV doesn't have role_level column
  const getRoleLevel = (kode) => {
    return GROUP_ROLE_MAP[kode] || ROLE_LEVELS.WARGA;
  };

  // Helper: check if group is admin (Super Admin) - handle string "true"/"false" from CSV
  const isAdminGroup = (g) => String(g.is_admin).toLowerCase() === 'true' || g.kode === 'SU';

  const login = async (emailOrUsername, password) => {
    setAuthError(null);
    try {
      const input = emailOrUsername.trim().toLowerCase();
      const providedPassword = password.trim();

      // 1. Cek akun jalur official (app_id = 'official') di AkunAkses terlebih dahulu
      const allAkunRows = await createSupabaseEntity('AkunAkses').list('created_at', 500).catch(() => []);
      const officialRows = (Array.isArray(allAkunRows) ? allAkunRows : []).filter(
        (r) => String(r.app_id || '').toLowerCase() === 'official' &&
          (String(r.email || '').trim().toLowerCase() === input || String(r.username || '').trim().toLowerCase() === input)
      );
      if (officialRows.length > 0) {
        const offRow = officialRows.find((r) => r.password === providedPassword && String(r.status || '').toLowerCase() !== 'inactive' && String(r.status || '').toLowerCase() !== 'nonaktif');
        if (offRow) {
          const gCode = (offRow.grup_kode || offRow.group_code || 'SU').toUpperCase();
          const officialLabels = {
            SU: 'Super Admin (Direksi / Owner)',
            OFFICIAL_SUPPORT: 'Staf Onboarding & Helpdesk',
            OFFICIAL_SALES: 'Tim Marketing & Kemitraan',
            OFFICIAL_MITRA: 'Mitra Wilayah',
          };
          const resolvedTitle = offRow.jabatan || officialLabels[gCode] || 'Tim Official';
          const userObj = {
            id: offRow.id,
            email: offRow.email,
            full_name: offRow.full_name || offRow.nama || offRow.username,
            role_level: ROLE_LEVELS.SUPER_ADMIN,
            role_label: resolvedTitle,
            status: 'aktif',
            isSuperAdmin: true,
            grup_nama: resolvedTitle,
            grup_kode: 'SU',
            official_role: gCode,
            jabatan: resolvedTitle,
            permissions: {},
            all_permissions: {},
          };
          const token = 'simdesta-token-official-' + Date.now();
          localStorage.setItem('simdesta_auth_token', token);
          localStorage.setItem('simdesta_auth_user', JSON.stringify(userObj));
          window.dispatchEvent(new Event('storage'));
          setUser(userObj);
          setIsAuthenticated(true);
          return { success: true, user: userObj, role: 'SUPER_ADMIN', isSuper: true };
        }
      }

      // 2. Fallback Super Admin default jika belum dikustomisasi di database
      if ((input === SUPER_ADMIN_CREDENTIALS.email || input === 'superadmin') && 
          providedPassword === SUPER_ADMIN_CREDENTIALS.password) {
        const userObj = {
          id: 'super-admin-owner',
          email: SUPER_ADMIN_CREDENTIALS.email,
          full_name: 'Pemilik Aplikasi',
          role_level: ROLE_LEVELS.SUPER_ADMIN,
          role_label: ROLE_LABELS.SUPER_ADMIN,
          status: 'aktif',
          isSuperAdmin: true,
          grup_nama: 'Super Admin',
          grup_kode: 'SU',
          jabatan: 'Pemilik Aplikasi',
          permissions: {},
          all_permissions: {},
        };

        const token = 'simdesta-token-super-admin-' + Date.now();
        localStorage.setItem('simdesta_auth_token', token);
        localStorage.setItem('simdesta_auth_user', JSON.stringify(userObj));
        localStorage.setItem('active_tenant_app_id', userObj.app_id || '3217082004');
        sessionStorage.setItem('active_tenant_app_id', userObj.app_id || '3217082004');
        window.dispatchEvent(new Event('storage'));
      try { await fetchSettings(true, userObj.app_id); } catch {}

        setUser(userObj);
        setIsAuthenticated(true);

        return { success: true, user: userObj, role: 'SUPER_ADMIN', isSuper: true };
      }

      // Try UserAccount table directly
      const { data: uaRows, error: uaErr } = await supabase.from('UserAccount').select('*').or(`username.ilike.${emailOrUsername.trim()},email.ilike.${emailOrUsername.trim()}`);
      console.log('[AuthLoginDebug] UserAccount query:', { uaRows, uaErr });
      let matched = null;
      if (Array.isArray(uaRows) && uaRows.length > 0) {
        const row = uaRows.find(r => (r.password === providedPassword));
        if (row) {
          // Cempakamekar demo account should use app_id '3217082004'
          const isCempakamekar = (row.username || '').trim().toLowerCase().includes('cempakamekar');
          const effectiveAppId = (row.app_id || '').trim() ? row.app_id : isCempakamekar ? '3217082004' : '3217082004';
          
          const userObj = {
            id: row.id || `ua-${Date.now()}`,
            email: row.email || `${row.username}@demo.portaldesa.online`,
            full_name: row.full_name || row.nama || row.username,
            role_level: 2,
            role_label: 'Admin Desa',
            grup_kode: row.group_code || 'ADM',
            grup_nama: 'Admin Desa',
            jabatan: row.jabatan || 'Admin Desa',
            app_id: effectiveAppId,
            status: row.status || 'active',
            isSuperAdmin: false,
            is_admin: true,
            permissions: {},
            all_permissions: {},
          };
          const token = 'simdesta-token-' + (row.id || Date.now()) + '-' + Date.now();
          localStorage.setItem('simdesta_auth_token', token);
          localStorage.setItem('simdesta_auth_user', JSON.stringify(userObj));
          localStorage.setItem('active_tenant_app_id', effectiveAppId);
          sessionStorage.setItem('active_tenant_app_id', effectiveAppId);
          window.dispatchEvent(new Event('storage'));
          try { await fetchSettings(true, effectiveAppId); } catch {}
          setUser(userObj);
          setIsAuthenticated(true);
          return { success: true, user: userObj };
        }
      }
      // fallback to AkunAkses if not found in UserAccount
      {
        const { data: rawAkun } = await supabase.from('AkunAkses').select('*').limit(1000);
        const normalized = (Array.isArray(rawAkun) ? rawAkun : []).map(r => ({ id: r.id, ...(r.data || {}), ...r }));
        matched = normalized.find((item) =>
          (item.username || '').trim().toLowerCase() === input ||
          (item.email || '').trim().toLowerCase() === input
        );
        if (matched) {
          const storedPassword = matched.password || matched.kata_sandi || matched.password_hash || '';
          let isValid = false;
          if (storedPassword) {
            isValid = providedPassword === storedPassword;
          }
          if (!isValid) {
            matched = null;
          }
        }
      }
      if (!matched) {
        throw new Error('Email atau username tidak terdaftar di sistem.');
      }
      if ((matched.status || 'Aktif') !== 'Aktif') {
        throw new Error('Akun ini dinonaktifkan. Hubungi administrator.');
      }
      const storedPassword = matched.password || matched.password_hash || matched.pin || '';
      let isValid = false;
      if (storedPassword) {
        isValid = providedPassword === storedPassword;
      }
      if (!isValid) {
        throw new Error('Username atau kata sandi salah.');
      }

      // Map akun to role based on grup_kode -> UserGroup
      let role_level = 1; // Default OPERATOR level
      let role_label = 'Operator';
      let isSuper = false;
      const resolvedGroupKode = matched.grup_kode || matched.group_code || matched.user_group || matched.role || (matched.username && (matched.username.startsWith('demo_') || matched.username.startsWith('admin_')) ? 'ADM' : matched.grup_kode);
      let grup_nama = resolvedGroupKode || 'Tanpa Grup';
      let permissions = {};
      let is_admin = false;
      let grup_kode = resolvedGroupKode;
      // Try to fetch UserGroup to get role_level and permissions
      if (matched.grup_kode) {
        try {
          const groupEntity = createSupabaseEntity('UserGroup');
          const groupList = await groupEntity.list({ limit: 500 });
          const groups = Array.isArray(groupList) ? groupList : (groupList?.items || []);
          const userGroup = (Array.isArray(groups) ? groups : []).find(g => g.kode === resolvedGroupKode);          if (userGroup) {
            // Derive role_level from group kode (SIMDESTA standard: SU, ADM, KADES, SEKDES, STAF, WARGA, GUEST)
            // Note: ADMDES normalized to ADM via normalizeGroupKode()
            const kode = userGroup.kode;
            if (kode === 'SU') {
              role_level = 3; // SUPER_ADMIN
              role_label = 'Super Admin';
              isSuper = true;
              is_admin = true;
            } else if (kode === 'KAB' || kode === 'KEC') {
              role_level = 2;
              role_label = kode === 'KAB' ? 'Eksekutif Kabupaten' : 'Eksekutif Kecamatan';
              is_admin = true;
            } else if (kode === 'ADM' || kode === 'KADES' || kode === 'SEKDES' || kode === 'STAF') {
              role_level = 2; // ADMIN_DESA
              role_label = 'Admin Desa';
              is_admin = true;
            } else {
              role_level = 0; // WARGA, GUEST
              role_label = 'Warga';
            }
            grup_nama = userGroup.nama || matched.grup_kode;
            
            // Parse permissions from group
            try {
              permissions = JSON.parse(userGroup.permissions || '{}');
            } catch {
              permissions = {};
            }
          }
        } catch (e) {
          console.warn('Could not fetch UserGroup for role_level:', e);
        }
      } else {
        // Fallback: If grup_kode indicates admin privileges
        const upperMatchedKode = (matched.grup_kode || '').toUpperCase();
        if (upperMatchedKode === 'KAB' || upperMatchedKode === 'KEC') {
          role_level = 2;
          role_label = upperMatchedKode === 'KAB' ? 'Eksekutif Kabupaten' : 'Eksekutif Kecamatan';
          grup_nama = upperMatchedKode === 'KAB' ? 'Pemerintah Kabupaten' : 'Pemerintah Kecamatan';
          is_admin = true;
        } else if (matched.grup_kode && matched.grup_kode.includes('admin')) {
          role_level = 2; // ADMIN_DESA
          role_label = 'Admin Desa';
          is_admin = true;
        }
      }

      // Use UserGroup.permissions directly without filtering by WebsiteSetting.active_modules
      // WebsiteSetting.active_modules is used for UI display only (GroupPermissionsDialog.jsx handles disabled modules)
      // The source of truth is UserGroup.permissions saved in GroupPermissionsDialog.jsx

      // Cempakamekar demo account should use app_id '3217082004'
      const isCempakamekar = (emailOrUsername || '').trim().toLowerCase().includes('cempakamekar');
      const effectiveAppId = (matched.app_id || '').trim() ? matched.app_id : isCempakamekar ? '3217082004' : '3217082005';

      const userObj = {
        id: matched.id,
        email: matched.email,
        full_name: matched.nama || matched.email,
        role_level: role_level,
        role_label: role_label,
        grup_kode: grup_kode,
        grup_nama: grup_nama,
        jabatan: matched.jabatan,
        app_id: effectiveAppId,
        isSuperAdmin: isSuper,
        is_admin: is_admin,
        permissions: permissions,
        all_permissions: permissions,
      };

      const token = 'simdesta-token-' + matched.id + '-' + Date.now();
      localStorage.setItem('simdesta_auth_token', token);
      localStorage.setItem('simdesta_auth_user', JSON.stringify(userObj));
      const tenantAppId = effectiveAppId || (isCempakamekar ? '3217082004' : '3217082005');
      localStorage.setItem('active_tenant_app_id', tenantAppId);
      sessionStorage.setItem('active_tenant_app_id', tenantAppId);
      // NOTE: We use custom app auth state (localStorage) instead of Supabase Auth.
      // Supabase RLS should use service_role or anon key with proper policies, not user session.
      const appId = effectiveAppId;
      try { await fetchSettings(true, appId); } catch {}

      setUser(userObj);
      setIsAuthenticated(true);
      
      return { success: true, user: userObj, role: userObj.role_level, isSuper };
    } catch (err) {
      throw err;
    }
  };

  const logout = (shouldRedirect = true) => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('simdesta_auth_token');
    localStorage.removeItem('simdesta_auth_user');
    sessionStorage.clear();
    resetWebsiteSettingsCache();

    if (shouldRedirect) {
      window.location.href = '/login';
    }
  };

  const navigateToLogin = () => {
    window.location.href = '/login';
  };

  // Refresh user permissions from database (called after permissions are updated)
  const refreshUserPermissions = async () => {
    const customToken = localStorage.getItem('simdesta_auth_token');
    const customUser = localStorage.getItem('simdesta_auth_user');
    if (!customToken || !customUser) return;

    try {
      const parsedUser = JSON.parse(customUser);
      
      // Skip refresh for super admin
      if (parsedUser.grup_kode === 'SU' || parsedUser.email === SUPER_ADMIN_CREDENTIALS.email) {
        return;
      }

      // Fetch latest group permissions from UserGroup table
      if (parsedUser.grup_kode) {
        const groupEntity = createSupabaseEntity('UserGroup');
        const groupList = await groupEntity.list({ limit: 500 });
        const groups = Array.isArray(groupList) ? groupList : (groupList?.items || []);
        const userGroup = (Array.isArray(groups) ? groups : []).find(g => g.kode === parsedUser.grup_kode);
        
        if (userGroup && userGroup.permissions) {
          let permissions = {};
          try {
            permissions = JSON.parse(userGroup.permissions);
          } catch {
            permissions = {};
          }

          // Use UserGroup.permissions directly without filtering by WebsiteSetting.active_modules
          // WebsiteSetting.active_modules is used for UI display only (GroupPermissionsDialog.jsx handles disabled modules)
          // The source of truth is UserGroup.permissions saved in GroupPermissionsDialog.jsx
          const updatedUser = {
            ...parsedUser,
            permissions: permissions,
            all_permissions: permissions,
            grup_nama: userGroup.nama || parsedUser.grup_nama,
          };

          localStorage.setItem('simdesta_auth_user', JSON.stringify(updatedUser));
          setUser(updatedUser);
        }
      }
    } catch (e) {
      console.warn('Failed to refresh user permissions:', e);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      isLoadingPublicSettings,
      authError,
      appPublicSettings,
      authChecked,
      csvAccounts,
      logout,
      navigateToLogin,
      checkUserAuth,
      checkAppState,
      refreshUserPermissions,
      login
    }}>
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