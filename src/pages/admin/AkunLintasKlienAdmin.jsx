import React, { useState, useEffect } from 'react';
import {
  UserCog, Plus, Search, ExternalLink, ShieldCheck,
  Users, Building2, KeyRound, Trash2, RefreshCw
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function AkunLintasKlienAdmin() {
  const [accounts, setAccounts] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppId, setSelectedAppId] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    app_id: '',
    full_name: '',
    email: '',
    password: '',
    grup_kode: 'ADM',
    jabatan: 'Admin Desa',
  });

  const loadAll = async () => {
    setLoading(true);
    const [accRes, clientRes] = await Promise.all([
      supabase.from('UserAccount').select('*').order('created_at', { ascending: false }),
      supabase.from('WebsiteSetting').select('*'),
    ]);

    const parsedAcc = (accRes.data || []).map((r) => ({
      id: r.id,
      created_at: r.created_at,
      ...(r.data || {}),
      app_id: r.app_id || r.data?.app_id || 'default',
      email: r.email || r.data?.email || '',
      full_name: r.full_name || r.data?.full_name || '',
      grup_kode: r.group_code || r.grup_kode || r.data?.group_code || r.data?.grup_kode || 'ADM',
    }));

    const clientMap = new Map();
    (clientRes.data || []).forEach((c) => {
      const id = c.app_id || c.data?.app_id;
      const nama = c.nama_desa || c.data?.nama_desa || id;
      if (id && !id.startsWith('saas_') && !clientMap.has(id)) clientMap.set(id, { app_id: id, nama_desa: nama });
    });

    setAccounts(parsedAcc);
    setClients(Array.from(clientMap.values()));
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.app_id) return alert('Pilih klien desa terlebih dahulu.');
    const payload = {
      app_id: form.app_id,
      full_name: form.full_name,
      email: form.email.trim().toLowerCase(),
      password: form.password,
      grup_kode: form.grup_kode,
      jabatan: form.jabatan,
      is_active: true,
    };
    const { error } = await supabase.from('UserAccount').insert({
      app_id: payload.app_id,
      email: payload.email,
      full_name: payload.full_name,
      grup_kode: payload.grup_kode,
      data: payload,
    });
    if (error) {
      alert('Gagal menambah akun: ' + error.message);
      return;
    }
    setForm({ app_id: '', full_name: '', email: '', password: '', grup_kode: 'ADM', jabatan: 'Admin Desa' });
    setShowForm(false);
    loadAll();
  };

  const handleResetPassword = async (acc) => {
    const newPass = window.prompt(`Masukkan kata sandi baru untuk ${acc.full_name} (${acc.email}):`);
    if (!newPass || newPass.trim().length < 6) return alert('Kata sandi minimal 6 karakter.');
    const updatedData = { ...acc, password: newPass.trim() };
    delete updatedData.id;
    await supabase.from('UserAccount').update({ data: updatedData }).eq('id', acc.id);
    alert('Kata sandi berhasil diperbarui.');
    loadAll();
  };

  const handleDelete = async (acc) => {
    if (!window.confirm(`Hapus akun ${acc.full_name} (${acc.email})?`)) return;
    await supabase.from('UserAccount').delete().eq('id', acc.id);
    loadAll();
  };

  const filtered = accounts.filter((a) => {
    if (a.grup_kode === 'SU') return false;
    const matchApp = selectedAppId === 'ALL' || a.app_id === selectedAppId;
    const q = searchQuery.toLowerCase();
    const matchQ =
      !q ||
      (a.full_name || '').toLowerCase().includes(q) ||
      (a.email || '').toLowerCase().includes(q) ||
      (a.app_id || '').toLowerCase().includes(q);
    return matchApp && matchQ;
  });

  const nonSuAccounts = accounts.filter((a) => a.grup_kode !== 'SU');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Akun Admin Lintas Klien</h1>
          <p className="text-sm text-slate-500 mt-0.5">Kelola akun admin pengelola (ADM) dan perangkat desa di seluruh klien dari satu kendali terpusat.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={loadAll} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Segarkan
          </button>
          <button type="button" onClick={() => setShowForm((v) => !v)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm">
            <Plus className="w-4 h-4" /> {showForm ? 'Tutup Form' : 'Buat Akun Admin Desa'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Akun Klien', val: nonSuAccounts.length, icon: Users, color: 'text-slate-700 bg-slate-100' },
          { label: 'Admin Utama (ADM)', val: nonSuAccounts.filter((a) => a.grup_kode === 'ADM').length, icon: ShieldCheck, color: 'text-blue-600 bg-blue-50' },
          { label: 'Perangkat & Staf', val: nonSuAccounts.filter((a) => ['KADES', 'SEKDES', 'STAF'].includes(a.grup_kode)).length, icon: UserCog, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Instansi Klien', val: clients.length, icon: Building2, color: 'text-amber-600 bg-amber-50' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-slate-500 block">{kpi.label}</span>
                <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{kpi.val}</span>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.color}`}><Icon className="w-5 h-5" /></div>
            </div>
          );
        })}
      </div>
      {showForm && (
        <form onSubmit={handleCreate} className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-4 text-xs">
          <div className="font-bold text-sm text-slate-900">Buat Akun Pengelola Klien Baru</div>
          <div className="grid md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pilih Klien Desa (App ID) *</label>
              <select required value={form.app_id} onChange={(e) => setForm({ ...form, app_id: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="">-- Pilih Desa Klien --</option>
                {clients.map((c) => (
                  <option key={c.app_id} value={c.app_id}>{c.nama_desa} ({c.app_id})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
              <input required type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Admin Desa Kertamulya" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kode Grup RBAC *</label>
              <select value={form.grup_kode} onChange={(e) => setForm({ ...form, grup_kode: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="ADM">ADM (Admin Desa Utama)</option>
                <option value="KADES">KADES (Kepala Desa)</option>
                <option value="SEKDES">SEKDES (Sekretaris Desa)</option>
                <option value="STAF">STAF (Perangkat / Operator)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Email Login *</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="admin@kertamulya.desa.id" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kata Sandi Awal *</label>
              <input required type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimal 6 karakter" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Jabatan</label>
              <input type="text" value={form.jabatan} onChange={(e) => setForm({ ...form, jabatan: e.target.value })} placeholder="Operator Desa" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Simpan Akun</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <select value={selectedAppId} onChange={(e) => setSelectedAppId(e.target.value)} className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl">
            <option value="ALL">Semua Klien Desa ({clients.length})</option>
            {clients.map((c) => (
              <option key={c.app_id} value={c.app_id}>{c.nama_desa} ({c.app_id})</option>
            ))}
          </select>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari nama, email, kode desa..." className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Tidak ada akun pengguna yang sesuai filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Nama & Email Login</th>
                  <th className="py-3 px-4">Instansi Klien (App ID)</th>
                  <th className="py-3 px-4">Grup & Jabatan</th>
                  <th className="py-3 px-4 text-right">Kendali Darurat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((acc) => {
                  const clientObj = clients.find((c) => c.app_id === acc.app_id);
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{String(acc.full_name || '').replace(/Desa Desa/gi, 'Desa')}</div>
                        <div className="font-mono text-[11px] text-slate-500">@{acc.email?.split('@')?.[0] || acc.username || '-'}</div>
                        <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${acc.is_demo ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{acc.is_demo ? 'Akun Demo' : 'Aktif Live'}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{clientObj?.nama_desa || acc.app_id}</div>
                        <div className="font-mono text-[11px] text-blue-600">{acc.app_id}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/70">{acc.grup_kode}</span>
                        <span className="text-slate-500 ml-2">{acc.jabatan || '-'}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button type="button" onClick={() => handleResetPassword(acc)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">
                          <KeyRound className="w-3.5 h-3.5" /> Reset Sandi
                        </button>
                        <a href={`/login?app_id=${acc.app_id}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
                          Portal Login <ExternalLink className="w-3 h-3" />
                        </a>
                        <button type="button" onClick={() => handleDelete(acc)} className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
