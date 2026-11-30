import React from 'react';
import { Bell, ArrowRight, FileText, FilePlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';
import { useRoleAccess } from '@/lib/AuthContext';
import { GROUP_CODES } from '@/lib/AuthContext';

export default function ActionCenter({ data }) {
  const { surat, usulan, realisasi } = data;
  const { user } = useAuth();
  
  // Always call hooks at top level (React hooks rules)
  const roleAccess = useRoleAccess('ADMIN_DESA');
  
  // Role-based access control: SU (Super Admin), ADM, KADES, SEKDES, STAF can see action center
  // Check for Super Admin (SU) first - full access
  const isSuperAdmin = user?.grup_kode === GROUP_CODES.SU;
  const hasAccess = isSuperAdmin || roleAccess || user?.role_level >= 1; // SUPER_ADMIN, ADMIN_DESA, OPERATOR

  if (!hasAccess) {
    return null; // Don't render for non-authorized roles
  }

  // Pending surat verification
  const suratPending = surat.filter(s => s.status === 'Menunggu Verifikasi' || s.status === 'Diproses' || s.status === 'Diajukan');
  
  // Usulan belum disetujui
  const usulanBelumDisetujui = usulan.filter(u => 
    ['Diajukan', 'Diverifikasi', 'Menunggu'].includes(u.status)
  );

  // Realisasi belum disetujui (jika ada status persetujuan)
  const realisasiBelumDisetujui = realisasi.filter(r => 
    r.status === 'Menunggu Verifikasi' || r.status === 'Diproses'
  );

  return (
    <div className="bg-card rounded-2xl border border-border p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-lg">Pusat Tindak Lanjut Pimpinan</h3>
        <div className="flex gap-2">
          <Link 
            to="/admin/surat" 
            className="btn-link text-sm text-primary font-medium flex items-center gap-1 hover:underline"
          >
            Lihat Surat <ArrowRight className="w-4 h-4" />
          </Link>
          <Link 
            to="/admin/pembangunan" 
            className="btn-link text-sm text-primary font-medium flex items-center gap-1 hover:underline"
          >
            Lihat Usulan <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Surat Pending */}
        <div className="bg-muted/50 rounded-xl p-4 border border-border">
          <div className="flex items-start gap-3 mb-3">
            <Bell className="w-6 h-6 text-red-500" />
            <div className="min-w-0">
              <p className="font-medium">Surat Menunggu Verifikasi</p>
              <p className="text-xs text-muted-foreground">{suratPending.length} surat</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="w-full text-left"
            onClick={() => window.location.href = "/admin/surat"}
          >
            {suratPending.length > 0 ? (
              <>
                <FileText className="w-4 h-4 mr-2" />
                Tangani Surat Pending
              </>
            ) : (
              <>
                <FilePlus className="w-4 h-4 mr-2" />
                Semua Surat Selesai
              </>
            )}
          </Button>
        </div>

        {/* Usulan Pending */}
        <div className="bg-muted/50 rounded-xl p-4 border border-border">
          <div className="flex items-start gap-3 mb-3">
            <FileText className="w-6 h-6 text-blue-500" />
            <div className="min-w-0">
              <p className="font-medium">Usulan Belum Disetujui</p>
              <p className="text-xs text-muted-foreground">{usulanBelumDisetujui.length} usulan</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="w-full text-left"
            onClick={() => window.location.href = "/admin/pembangunan"}
          >
            {usulanBelumDisetujui.length > 0 ? (
              <>
                <ArrowRight className="w-4 h-4 mr-2" />
                Tinjau Usulan
              </>
            ) : (
              <>
                <Bell className="w-4 h-4 mr-2" />
                Semua Usulan Disetujui
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Helper component for link styling
const btnLink = 'text-sm text-primary font-medium flex items-center gap-1 hover:underline';