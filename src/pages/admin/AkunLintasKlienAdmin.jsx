import { createSupabaseEntity } from '@/api/supabaseAdapter';
import React, { useState, useEffect } from 'react';
import {
  UserCog, Plus, Search, ExternalLink, ShieldCheck,
  Users, Building2, KeyRound, Trash2, RefreshCw
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { masterDesaKemendagri } from '@/data/masterDesaKemendagri';

export default function AkunLintasKlienAdmin() {
  const [accounts, setAccounts] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppId, setSelectedAppId] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formTab, setFormTab] = useState('desa');
  const refKabupaten = React.useMemo(() => {
    const map = new Map();
    (masterDesaKemendagri || []).forEach((d) => {
      const k4 = String(d.kode_desa || '').slice(0, 4);
      if (k4.length === 4 && !map.has(k4)) map.set(k4, { kode: k4, nama: d.kabupaten_kota || k4 });
    });
    return Array.from(map.values());
  }, []);
  const refKecamatan = React.useMemo(() => {
    const map = new Map();
    (masterDesaKemendagri || []).forEach((d) => {
      const k6 = String(d.kode_desa || '').slice(0, 6);
      if (k6.length === 6 && !map.has(k6)) map.set(k6, { kode: k6, nama: d.kecamatan || k6, kabupaten: d.kabupaten_kota || '' });
    });
    return Array.from(map.values());
  }, []);
  const [form, setForm] = useState({
    app_id: '',
    full_name: '',
    email: '',
    password: '',
    grup_kode: 'ADM',
    jabatan: 'Admin Desa',
    kabupaten: '',
    kecamatan: '',
  });

  const loadAll = async () => {
    setLoading(true);
    const akunEntity = createSupabaseEntity('AkunAkses');
    const [accList, clientRes] = await Promise.all([
      akunEntity.list('created_at', 500).catch(() => []),
      supabase.from('WebsiteSetting').select('*'),
    ]);

    const parsedAcc = (Array.isArray(accList) ? accList : []).map((r) => ({
      ...r,
      app_id: r.app_id || r.kode_wilayah || 'default',
      email: r.email || r.username || '',
      full_name: r.nama || r.full_name || r.username || '',
      grup_kode: (r.grup_kode || r.group_code || 'ADM').toUpperCase(),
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
    const isWilayah = formTab === 'wilayah' || form.grup_kode === 'KAB' || form.grup_kode === 'KEC';
    if (!isWilayah && !form.app_id) return alert('Pilih klien desa (10 digit Kemendagri) terlebih dahulu.');
    if (isWilayah && !form.app_id.trim()) return alert('Masukkan Kode Kemendagri Wilayah (4 digit Kabupaten / 6 digit Kecamatan).');
    const cleanCode = form.app_id.replace(/[^0-9]/g, '') || form.app_id.trim();
    const resolvedGrup = isWilayah ? (cleanCode.length === 6 ? 'KEC' : 'KAB') : form.grup_kode;
    try {
      const akunEntity = createSupabaseEntity('AkunAkses');
      await akunEntity.create({
        app_id: cleanCode,
        kode_wilayah: cleanCode,
        nama: form.full_name.trim(),
        full_name: form.full_name.trim(),
        username: form.email.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        grup_kode: resolvedGrup,
        grup_nama: resolvedGrup === 'KAB' ? 'Pemerintah Kabupaten' : resolvedGrup === 'KEC' ? 'Pemerintah Kecamatan' : form.jabatan,
        jabatan: form.jabatan,
        kabupaten: form.kabupaten.trim(),
        kecamatan: form.kecamatan.trim(),
        status: 'Aktif',
        is_active: true,
      });
    } catch (error) {
      alert('Gagal menambah akun: ' + (error?.message || 'Terjadi kesalahan penyimpanan'));
      return;
    }
    alert(`Akun ${form.full_name.trim()} (${resolvedGrup} — ${cleanCode}) berhasil dibuat dan siap digunakan untuk login.`);
    setForm({ app_id: '', full_name: '', email: '', password: '', grup_kode: 'ADM', jabatan: 'Admin Desa', kabupaten: '', kecamatan: '' });
    setShowForm(false);
    await loadAll();
  };

  const handleResetPassword = async (acc) => {
    const newPass = window.prompt(`Masukkan kata sandi baru untuk ${acc.full_name} (${acc.email}):`);
    if (!newPass || newPass.trim().length < 6) return alert('Kata sandi minimal 6 karakter.');
    await createSupabaseEntity('AkunAkses').update(acc.id, { password: newPass.trim() });
    alert('Kata sandi berhasil diperbarui.');
    loadAll();
  };

  const handleDelete = async (acc) => {
    if (!window.confirm(`Hapus akun ${acc.full_name} (${acc.email})?`)) return;
    await createSupabaseEntity('AkunAkses').delete(acc.id);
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
            <Plus className="w-4 h-4" /> {showForm ? 'Tutup Form' : 'Buat Akun Desa / Wilayah'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Akun Klien', val: nonSuAccounts.length, icon: Users, color: 'text-slate-700 bg-slate-100' },
          { label: 'Admin Utama (ADM)', val: nonSuAccounts.filter((a) => a.grup_kode === 'ADM').length, icon: ShieldCheck, color: 'text-blue-600 bg-blue-50' },
          { label: 'Perangkat & Staf', val: nonSuAccounts.filter((a) => ['KADES', 'SEKDES', 'STAF'].includes(a.grup_kode)).length, icon: UserCog, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Akun Wilayah (KAB/KEC)', val: nonSuAccounts.filter((a) => ['KAB', 'KEC'].includes(a.grup_kode)).length, icon: Building2, color: 'text-amber-600 bg-amber-50' },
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="font-bold text-sm text-slate-900">Buat Akun Pengelola Baru (Standar Kode Kemendagri)</div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 text-xs font-bold">
              <button type="button" onClick={() => { setFormTab('desa'); setForm({ app_id: '', full_name: '', email: '', password: '', grup_kode: 'ADM', jabatan: 'Admin Desa', kabupaten: '', kecamatan: '' }); }} className={`px-3 py-1.5 rounded-lg ${formTab === 'desa' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}>1. Akun Desa (10 Digit)</button>
              <button type="button" onClick={() => { setFormTab('wilayah'); setForm({ app_id: '', full_name: '', email: '', password: '', grup_kode: 'KAB', jabatan: 'Admin Dinas PMD / Diskominfo', kabupaten: '', kecamatan: '' }); }} className={`px-3 py-1.5 rounded-lg ${formTab === 'wilayah' ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-600'}`}>2. Akun Wilayah Kemendagri (Kab / Kec)</button>
            </div>
          </div>
          {formTab === 'desa' ? (
            <div className="grid md:grid-cols-3 gap-3">
              <div><label className="block font-semibold text-slate-700 mb-1">Pilih Klien Desa (10 Digit Kemendagri) *</label><select required value={form.app_id} onChange={(e) => setForm({ ...form, app_id: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"><option value="">-- Pilih Desa Klien --</option>{clients.map((c) => <option key={c.app_id} value={c.app_id}>{c.nama_desa} ({c.app_id})</option>)}</select></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Kode Grup Perangkat Desa *</label><select value={form.grup_kode} onChange={(e) => setForm({ ...form, grup_kode: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"><option value="ADM">ADM (Admin Desa Utama)</option><option value="KADES">KADES (Kepala Desa)</option><option value="SEKDES">SEKDES (Sekretaris Desa)</option><option value="STAF">STAF (Perangkat / Operator)</option></select></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Nama Lengkap *</label><input required type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Admin Desa Tagog Apu" className="w-full px-3 py-2 border border-slate-200 rounded-xl" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Email Login *</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="admin@desa.id" className="w-full px-3 py-2 border border-slate-200 rounded-xl" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Kata Sandi Awal *</label><input required type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimal 6 karakter" className="w-full px-3 py-2 border border-slate-200 rounded-xl" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Jabatan</label><input type="text" value={form.jabatan} onChange={(e) => setForm({ ...form, jabatan: e.target.value })} placeholder="Operator Desa" className="w-full px-3 py-2 border border-slate-200 rounded-xl" /></div>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-3">
              <div><label className="block font-semibold text-slate-700 mb-1">Level Otoritas Wilayah *</label><select value={form.grup_kode} onChange={(e) => { const g = e.target.value; setForm({ ...form, grup_kode: g, app_id: '', jabatan: g === 'KAB' ? 'Admin Dinas PMD / Diskominfo' : 'Camat / Kasi Pemerintahan' }); }} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"><option value="KAB">KAB — Kabupaten (4 Digit Kemendagri)</option><option value="KEC">KEC — Kecamatan (6 Digit Kemendagri)</option></select></div>
              <div><label className="block font-semibold text-slate-700 mb-1">{form.grup_kode === 'KAB' ? 'Kode Kabupaten Kemendagri (4 Digit) *' : 'Kode Kecamatan Kemendagri (6 Digit) *'}</label><input required list={form.grup_kode === 'KAB' ? 'kemendagri-kab-list' : 'kemendagri-kec-list'} value={form.app_id} onChange={(e) => { const val = e.target.value; if (form.grup_kode === 'KAB') { const f = refKabupaten.find((r) => r.kode === val); setForm({ ...form, app_id: val, kabupaten: f ? `Kabupaten ${f.nama}` : form.kabupaten }); } else { const f = refKecamatan.find((r) => r.kode === val); setForm({ ...form, app_id: val, kecamatan: f ? f.nama : form.kecamatan, kabupaten: f ? `Kabupaten ${f.kabupaten}` : form.kabupaten }); } }} placeholder={form.grup_kode === 'KAB' ? 'Contoh: 3217 atau 7110' : 'Contoh: 321708'} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" /><datalist id="kemendagri-kab-list">{refKabupaten.map((k) => <option key={k.kode} value={k.kode}>{k.kode} — Kabupaten {k.nama}</option>)}</datalist><datalist id="kemendagri-kec-list">{refKecamatan.map((k) => <option key={k.kode} value={k.kode}>{k.kode} — Kec. {k.nama} (Kab. {k.kabupaten})</option>)}</datalist></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Nama Wilayah Administratif *</label><input required type="text" value={form.grup_kode === 'KAB' ? form.kabupaten : form.kecamatan} onChange={(e) => form.grup_kode === 'KAB' ? setForm({ ...form, kabupaten: e.target.value }) : setForm({ ...form, kecamatan: e.target.value })} placeholder={form.grup_kode === 'KAB' ? 'Kabupaten Bandung Barat / Boltim' : 'Kecamatan Padalarang'} className="w-full px-3 py-2 border border-slate-200 rounded-xl" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Nama Pejabat / Admin Wilayah *</label><input required type="text" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Dinas PMD / Diskominfo / Camat" className="w-full px-3 py-2 border border-slate-200 rounded-xl" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Email Login *</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="pmd@kabupaten.go.id" className="w-full px-3 py-2 border border-slate-200 rounded-xl" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Kata Sandi Awal *</label><input required type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimal 6 karakter" className="w-full px-3 py-2 border border-slate-200 rounded-xl" /></div>
            </div>
          )}
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold">Batal</button><button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Simpan Akun</button></div>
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
