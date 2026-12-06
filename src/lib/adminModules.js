// Admin module definitions - re-exported from src/config/moduleRegistry.js (single source of truth)
// AdminPermissions: view / create / delete matrix per group
// SU (Super Admin) bypasses ALL checks; other groups must match group.permissions strictly

import { ALL_MODULES } from '@/config/moduleRegistry';

export const PERMISSION_ACTIONS = [
  { key: 'view', label: 'Lihat & Ubah', short: 'Lihat/Ubah' },
  { key: 'delete', label: 'Hapus', short: 'Hapus' },
  { key: 'create', label: 'Tambah', short: 'Tambah' },
];

export const ADMIN_MODULES = ALL_MODULES.map((key) => ({
  key,
  label: key.charAt(0).toUpperCase() + key.slice(1),
  actions: ['view', 'create', 'delete'],
}));

export const actionsFor = (moduleKey) =>
  (ADMIN_MODULES.find((m) => m.key === moduleKey)?.actions) || ['view', 'create', 'delete'];

export function parsePermissions(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export const serializePermissions = (map) => JSON.stringify(map || {});

export function hasPermission(map, moduleKey, action = 'view', groupCode = null) {
  // Super Admin (SU) group bypasses all permission checks
  if (groupCode === 'SU') return true;
  const row = (map || {})[moduleKey];
  return Boolean(row && row[action]);
}

export function countAllowedModules(map, groupCode = null) {
  if (groupCode === 'SU') return ADMIN_MODULES.length;
  return ADMIN_MODULES.filter((m) => hasPermission(map, m.key, 'view', groupCode)).length;
}

export function allPermissions() {
  return ADMIN_MODULES.reduce((acc, m) => {
    acc[m.key] = m.actions.reduce((a, action) => { a[action] = true; return a; }, {});
    return acc;
  }, {});
}

export const emptyPermissions = () => ({});
