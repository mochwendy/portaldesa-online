// Package presets re-export backed by src/config/moduleRegistry.js (single source of truth)
// Keys are normalized to moduleRegistry canonical keys:
//  perangkat_desa -> perangkat
//  usulan_pembangunan -> pembangunan
//  realisasi_pembangunan -> realisasi
//  layanan_surat -> surat
//  pengguna_akun stays pengguna_akun

import { MODULE_PRESETS } from '@/config/moduleRegistry';

export const PACKAGE_PRESETS = MODULE_PRESETS;

export default PACKAGE_PRESETS;
