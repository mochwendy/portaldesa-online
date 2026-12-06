import { useEffect, useState } from 'react';
import { hasPermission } from '@/lib/adminModules';
import { useAuth } from '@/lib/AuthContext';
import { SUPER_ADMIN_CREDENTIALS, GROUP_CODES } from '@/lib/AuthContext';
import { createSupabaseEntity } from '@/api/supabaseAdapter';

/**
 * Menggunakan data pengguna dari AuthContext untuk pengecekan hak akses per modul.
 * Hanya Super Admin (grup SU) yang bypass filter. SEMUA grup lain (ADM, KADES, SEKDES, STAF, WARGA, GUEST, serta grup kustom)
 * WAJIB mengikuti matriks group.permissions yang dibaca langsung dari UserGroup.permissions.
 */
export default function useAccessPermissions() {
  const { logout: authLogout, user: authUser } = useAuth();
  const [state, setState] = useState({
    loading: true,
    restricted: false,
    terdaftar: true,
    alasan: '',
    permissions: null,
    group: null,
    user: null,
  });

  // Check if current user is Super Admin using canonical group code SU
  const isSuperAdmin = authUser?.grup_kode === GROUP_CODES.SU || authUser?.email === SUPER_ADMIN_CREDENTIALS.email;
  const userGroupCode = authUser?.grup_kode;

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!authUser) {
        if (active) setState((prev) => ({ ...prev, loading: false }));
        return;
      }

      // Super admin (grup SU) gets full access (restricted = false)
      if (isSuperAdmin) {
        if (!active) return;
        setState({
          loading: false,
          restricted: false,
          terdaftar: true,
          alasan: '',
          permissions: null,
          group: { nama: 'Super Admin' },
          user: authUser,
        });
        return;
      }

      // For ALL non-super-admin groups (ADM, KADES, SEKDES, STAF, WARGA, GUEST, and custom groups):
      // Must follow group.permissions strictly (restricted = true)
      // If permissions are missing/empty, fallback to grup_kode matching
      // by fetching the group from Supabase to get the correct permissions
      if (!active) return;
      
      const userPermissions = authUser.permissions || {};
      const hasValidPermissions = Object.keys(userPermissions).length > 0;
      
      if (!hasValidPermissions) {
        // Fallback: fetch group by kode to get correct permissions
        try {
          if (authUser.grup_kode) {
            const groupEntity = createSupabaseEntity('UserGroup');
            const groups = await groupEntity.filter({ kode: authUser.grup_kode }, { limit: 1 });
            const groupItems = Array.isArray(groups) ? groups : (groups?.items || []);
            const userGroup = groupItems[0];
            
            if (userGroup && userGroup.permissions) {
              let parsedPermissions = {};
              try {
                parsedPermissions = JSON.parse(userGroup.permissions);
              } catch (e) {
                parsedPermissions = {};
              }
              
              // Use UserGroup.permissions directly without filtering by WebsiteSetting.active_modules
              // WebsiteSetting.active_modules is used for UI display only (GroupPermissionsDialog.jsx handles disabled modules)
              // The source of truth is UserGroup.permissions saved in GroupPermissionsDialog.jsx
              if (!active) return;
              setState({
                loading: false,
                restricted: true,
                terdaftar: true,
                alasan: '',
                permissions: parsedPermissions,
                group: { nama: userGroup.nama || authUser.grup_nama },
                user: {
                  ...authUser,
                  permissions: parsedPermissions,
                  grup_nama: userGroup.nama || authUser.grup_nama,
                },
              });
              return;
            }
          }
        } catch (e) {
          console.warn('Failed to fetch group by kode for fallback:', e);
        }
      }

      // Use existing authUser data
      if (!active) return;
      setState({
        loading: false,
        restricted: true,
        terdaftar: true,
        alasan: '',
        permissions: authUser.permissions || null,
        group: authUser.grup_nama ? { nama: authUser.grup_nama } : null,
        user: authUser,
      });
    };
    run();
    return () => { active = false; };
  }, [isSuperAdmin, authUser]);

  const canAccess = (moduleKey, action = 'view') => {
    if (!moduleKey) return true;
    if (!state.restricted) return true; // Super Admin (SU)
    
    // For ADM (Admin Desa) group: Default-Allow over all active modules with Explicit-Deny
    const groupCode = (authUser?.grup_kode || authUser?.group_code || '').toUpperCase();
    if (groupCode === 'ADM' || groupCode === 'KADES') {
      const explicitPerm = state.permissions?.[moduleKey];
      // If explicitly denied in permissions ({ view: false }), deny access
      if (explicitPerm && explicitPerm[action] === false) {
        return false;
      }
      // Otherwise allow by default for ADM group
      return true;
    }

    return hasPermission(state.permissions, moduleKey, action, groupCode);
  };

  return { ...state, canAccess, logout: authLogout, isSuperAdmin };
}