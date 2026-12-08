import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, UserPlus, Edit3, Trash2, KeyRound,
  CheckCircle2, XCircle, Building2, Users, RefreshCw
} from 'lucide-react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { useAuth, SUPER_ADMIN_CREDENTIALS } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';

const OFFICIAL_ROLES = [
  { code: 'SU', label: 'Super Admin (Direksi / Owner)', desc: 'Akses penuh ke seluruh kendali pusat, tarif paket, akun official & klien desa.' },
  { code: 'OFFICIAL_SUPPORT', label: 'Staf Onboarding & Helpdesk', desc: 'Mengelola tiket helpdesk, konfigurasi modul klien desa & pendampingan teknis.' },
  { code: 'OFFICIAL_SALES', label: 'Tim Marketing & Kemitraan', desc: 'Mengelola prospek demo, proposal penawaran PDF, dan kemitraan wilayah.' },
  { code: 'OFFICIAL_MITRA', label: 'Mitra Wilayah (Kabupaten / Kecamatan)', desc: 'Memantau prospek & desa binaan di wilayah cakupan kemitraan.' },
];

export default function PenggunaOfficialAdmin() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [form, setForm] = useState({
    full_name: '', username: '', email: '', password: '',
    group_code: 'OFFICIAL_SALES', jabatan: '', status: 'active',
  });

  const loadOfficialAccounts = async () => {
    setLoading(true);
    try {
      const akunEntity = createSupabaseEntity('AkunAkses');
      const allRows = await akunEntity.list('created_at', 500);
      const list = (Array.isArray(allRows) ? allRows : [])
        .filter((r) => String(r.app_id || '').toLowerCase() === 'official')
        .map((r) => ({ ...r, group_code: (r.grup_kode || r.group_code || 'SU').toUpperCase() }));
      setAccounts(list);
    } catch (err) {
      console.error(err);
      setAccounts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadOfficialAccounts(); }, []);

  const rootDbAccount = accounts.find(
    (a) => String(a.email || '').toLowerCase() === SUPER_ADMIN_CREDENTIALS.email.toLowerCase() ||
      String(a.username || '').toLowerCase() === 'superadmin'
  );

  const openCreateModal = () => {
    setEditingRow(null);
    setForm({ full_name: '', username: '', email: '', password: '', group_code: 'OFFICIAL_SALES', jabatan: 'Tim Marketing & Kemitraan', status: 'active' });
    setShowModal(true);
  };

  const openEditModal = (row) => {
    setEditingRow(row);
    setForm({
      full_name: row.full_name || row.nama || '',
      username: row.username || '',
      email: row.email || '',
      password: '',
      group_code: (row.group_code || 'OFFICIAL_SALES').toUpperCase(),
      jabatan: row.jabatan || '',
      status: row.status || 'active',
    });
    setShowModal(true);
  };

  const openEditRootModal = () => {
    if (rootDbAccount) {
      openEditModal({ ...rootDbAccount, isRootOwner: true });
    } else {
      setEditingRow({ isRootOwner: true });
      setForm({
        full_name: user?.full_name || 'Pemilik Aplikasi',
        username: 'superadmin',
        email: SUPER_ADMIN_CREDENTIALS.email,
        password: '',
        group_code: 'SU',
        jabatan: 'Direktur / Pemilik Aplikasi',
        status: 'active',
      });
      setShowModal(true);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.email.trim()) {
      toast({ title: 'Data Belum Lengkap', description: 'Nama lengkap dan email wajib diisi.', variant: 'destructive' });
      return;
    }
    if (!editingRow?.id && !form.password.trim()) {
      toast({ title: 'Kata Sandi Wajib', description: 'Masukkan kata sandi awal untuk akun baru.', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const roleMeta = OFFICIAL_ROLES.find((r) => r.code === form.group_code);
      const resolvedRole = editingRow?.isRootOwner ? 'SU' : form.group_code;
      const resolvedTitle = form.jabatan.trim() || roleMeta?.label || 'Tim Official';
      const payload = {
        app_id: 'official',
        kode_wilayah: 'official',
        full_name: form.full_name.trim(),
        nama: form.full_name.trim(),
        username: (form.username.trim() || form.email.split('@')[0]).toLowerCase(),
        email: form.email.trim().toLowerCase(),
        grup_kode: resolvedRole,
        group_code: resolvedRole,
        grup_nama: resolvedTitle,
        jabatan: resolvedTitle,
        status: editingRow?.isRootOwner ? 'Aktif' : (form.status === 'inactive' ? 'Nonaktif' : 'Aktif'),
        is_active: editingRow?.isRootOwner ? true : form.status !== 'inactive',
      };
      if (form.password.trim()) {
        payload.password = form.password.trim();
      } else if (!editingRow?.id && editingRow?.isRootOwner) {
        payload.password = SUPER_ADMIN_CREDENTIALS.password;
      }
      const akunEntity = createSupabaseEntity('AkunAkses');
      if (editingRow?.id) {
        await akunEntity.update(editingRow.id, payload);
      } else {
        await akunEntity.create(payload);
      }
      toast({ title: 'Berhasil Disimpan', description: `Akun official ${payload.full_name} telah diperbarui.` });
      setShowModal(false);
      await loadOfficialAccounts();
    } catch (err) {
      toast({ title: 'Gagal Menyimpan', description: err?.message || 'Gagal menyimpan akun.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (String(row.email || '').toLowerCase() === SUPER_ADMIN_CREDENTIALS.email.toLowerCase() || String(row.username || '').toLowerCase() === 'superadmin') {
      toast({ title: 'Dilindungi Sistem', description: 'Akun Super Admin Utama tidak dapat dihapus.', variant: 'destructive' });
      return;
    }
    if (!window.confirm(`Hapus akun official "${row.full_name || row.email}"?`)) return;
    try {
      await createSupabaseEntity('AkunAkses').delete(row.id);
      toast({ title: 'Akun Dihapus', description: 'Akun official telah dihapus.' });
      await loadOfficialAccounts();
    } catch (err) {
      toast({ title: 'Gagal Menghapus', description: err?.message || 'Gagal menghapus akun.', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-extrabold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Kendali Akses Internal PT CKK
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Pengguna &amp; Mitra Official</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Kelola akun Super Admin, Staf Onboarding/Helpdesk, Tim Marketing, dan Mitra Wilayah (jalur Official).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={loadOfficialAccounts} className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat Ulang
          </button>
          <button type="button" onClick={openCreateModal} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold shadow-sm">
            <UserPlus className="w-4 h-4" /> Tambah Akun Official
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-blue-950 text-white p-5 sm:p-6 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
            Akun Pemilik Aplikasi (Root Super Admin)
          </div>
          <h2 className="text-lg font-extrabold">{rootDbAccount?.full_name || user?.full_name || 'Pemilik Aplikasi'}</h2>
          <p className="text-xs text-slate-300">
            Email Login: <strong className="text-white">{rootDbAccount?.email || SUPER_ADMIN_CREDENTIALS.email}</strong> • Username: <code className="text-amber-300">{rootDbAccount?.username || 'superadmin'}</code> • Password: <span className="text-emerald-300 font-semibold">{rootDbAccount ? 'Kustom Tersimpan di Database' : 'Default Sistem (Siap Diubah)'}</span>
          </p>
        </div>
        <button type="button" onClick={openEditRootModal} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shrink-0">
          <KeyRound className="w-4 h-4" /> Edit Profil &amp; Kata Sandi Utama
        </button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {OFFICIAL_ROLES.map((r) => (
          <div key={r.code} className="p-4 rounded-2xl bg-white border border-slate-200/90 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">{r.code}</div>
            <div className="text-xs font-extrabold text-slate-900">{r.label}</div>
            <p className="text-[11px] text-slate-500 leading-relaxed">{r.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-200/80 flex items-center justify-between">
          <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-700" /> Daftar Akun Terdaftar di Jalur Official ({accounts.length})
          </div>
        </div>
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-500">Memuat data pengguna official...</div>
        ) : accounts.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">Belum ada akun tambahan di jalur Official</p>
            <p className="text-xs text-slate-500">Klik <strong>Tambah Akun Official</strong> untuk membuat akun Staf Marketing, Staf Helpdesk, atau Mitra Wilayah.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-extrabold">Nama &amp; Jabatan</th>
                  <th className="text-left px-4 py-3 font-extrabold">Email / Username</th>
                  <th className="text-left px-4 py-3 font-extrabold">Peran Official</th>
                  <th className="text-left px-4 py-3 font-extrabold">Status</th>
                  <th className="text-right px-4 py-3 font-extrabold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((acc) => {
                  const isRoot = String(acc.email || '').toLowerCase() === SUPER_ADMIN_CREDENTIALS.email.toLowerCase() || String(acc.username || '').toLowerCase() === 'superadmin';
                  const roleMeta = OFFICIAL_ROLES.find((r) => r.code === (acc.group_code || '').toUpperCase());
                  const isActive = acc.status !== 'inactive' && acc.status !== 'nonaktif';
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{acc.full_name || acc.nama}</div>
                        <div className="text-[11px] text-slate-500">{roleMeta?.label || acc.group_code || 'Tim Official'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{acc.email}</div>
                        <div className="text-[11px] font-mono text-slate-500">@{acc.username}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-[11px]">
                          {roleMeta?.label || acc.group_code || 'SU'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold"><CheckCircle2 className="w-3.5 h-3.5" /> Aktif</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-600 font-bold"><XCircle className="w-3.5 h-3.5" /> Nonaktif</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5">
                        <button type="button" onClick={() => openEditModal({ ...acc, isRootOwner: isRoot })} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold">
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        {!isRoot && (
                          <button type="button" onClick={() => handleDelete(acc)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-700" />
                {editingRow?.isRootOwner ? 'Edit Profil & Kata Sandi Super Admin Utama' : editingRow?.id ? 'Edit Akun Pengguna Official' : 'Tambah Akun Tim / Mitra Official'}
              </div>
              <button type="button" onClick={() => setShowModal(false)} className="text-xs font-bold text-slate-500 hover:text-slate-900">Tutup</button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-extrabold uppercase tracking-wider text-slate-700 mb-1">Nama Lengkap *</label>
                <input type="text" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Contoh: Rina Marlina" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-extrabold uppercase tracking-wider text-slate-700 mb-1">Email Login *</label>
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@kelola-desa.id" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="block font-extrabold uppercase tracking-wider text-slate-700 mb-1">Username</label>
                  <input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="otomatis dari email" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-extrabold uppercase tracking-wider text-slate-700 mb-1">Peran Official *</label>
                  <select disabled={editingRow?.isRootOwner} value={form.group_code} onChange={(e) => setForm({ ...form, group_code: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white disabled:bg-slate-100">
                    {OFFICIAL_ROLES.map((r) => (<option key={r.code} value={r.code}>{r.label}</option>))}
                  </select>
                </div>
                <div>
                  <label className="block font-extrabold uppercase tracking-wider text-slate-700 mb-1">Jabatan / Wilayah</label>
                  <input type="text" value={form.jabatan} onChange={(e) => setForm({ ...form, jabatan: e.target.value })} placeholder="Contoh: Koordinator Wilayah Jabar" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-extrabold uppercase tracking-wider text-slate-700 mb-1">{editingRow ? 'Kata Sandi Baru (Kosongkan jika tetap)' : 'Kata Sandi Login *'}</label>
                  <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
                </div>
                {!editingRow?.isRootOwner && (
                  <div>
                    <label className="block font-extrabold uppercase tracking-wider text-slate-700 mb-1">Status Akun</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white">
                      <option value="active">Aktif</option>
                      <option value="inactive">Nonaktif</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600">Batal</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-extrabold">{saving ? 'Menyimpan...' : 'Simpan Akun Official'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
