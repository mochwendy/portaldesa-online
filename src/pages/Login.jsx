import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, Loader2, Eye, EyeOff, Mail, Lock } from 'lucide-react';
import AuthLayout from '@/components/AuthLayout';
import GoogleIcon from '@/components/GoogleIcon';
import { safeReturnTo } from '@/lib/authReturnTo';
import { signInWithProvider } from '@/lib/authMfaFlow';
import { useAuth } from '@/lib/AuthContext';

export default function Login() {
  const { login, isAuthenticated, user, isLoadingAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = searchParams.get('returnTo') || safeReturnTo() || '/admin';

  // Clear any stale session on login page load to prevent auto-redirect
  useEffect(() => {
    sessionStorage.clear();
  }, []);

  const redirectByRole = (loggedUser) => {
    const gKode = (loggedUser?.grup_kode || loggedUser?.group_code || '').toUpperCase();
    if (gKode === 'KAB' || gKode === 'KEC') {
      localStorage.removeItem('simdesta_tenant_override');
      sessionStorage.removeItem('simdesta_tenant_override');
      window.location.href = '/wilayah/dashboard';
      return;
    }
    const adminGroups = ['SU', 'ADM', 'KADES', 'SEKDES', 'STAF'];
    const explicitAppId = searchParams.get('app_id');
    const userAppId = loggedUser?.app_id && loggedUser.app_id !== 'default' ? loggedUser.app_id : null;

    if (loggedUser?.grup_kode === 'SU') {
      if (explicitAppId && explicitAppId !== 'reset') {
        localStorage.setItem('simdesta_tenant_override', explicitAppId);
        window.location.href = `/admin/dashboard?app_id=${explicitAppId}`;
      } else {
        localStorage.removeItem('simdesta_tenant_override');
        sessionStorage.removeItem('simdesta_tenant_override');
        window.location.href = '/admin/dashboard';
      }
      return;
    }

    const targetAppId = userAppId || (explicitAppId && explicitAppId !== 'reset' ? explicitAppId : null);
    if (targetAppId) {
      localStorage.setItem('simdesta_tenant_override', targetAppId);
    }

    if (loggedUser?.grup_kode && adminGroups.includes(loggedUser.grup_kode)) {
      window.location.href = targetAppId ? `/admin/dashboard?app_id=${targetAppId}` : '/admin/dashboard';
    } else {
      window.location.href = targetAppId ? `/?app_id=${targetAppId}` : '/';
    }
  };

  useEffect(() => {
    if (!isLoadingAuth && isAuthenticated && user) {
      redirectByRole(user);
    }
  }, [isAuthenticated, user, isLoadingAuth]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);
      if (result?.user) {
        redirectByRole(result.user);
      } else {
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa koneksi jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      icon={Lock}
      title="Masuk ke KELOLA DESA"
      subtitle="Gunakan email/username terdaftar di Akun Pengguna"
      footer={
        <>
          <Link to="/forgot-password" className="text-primary font-medium hover:underline block mb-2">
            Lupa kata sandi?
          </Link>
          Belum punya akun?{' '}
          <Link to={"/register" + (returnTo !== "/" ? "?returnTo=" + encodeURIComponent(returnTo) : "")} className="text-primary font-medium hover:underline">
            Daftar
          </Link>
        </>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Button
        variant="outline"
        className="w-full h-12 text-sm font-medium mb-6"
        onClick={() => signInWithProvider("google", returnTo)}
      >
        <GoogleIcon className="w-5 h-5 mr-2" />
        Masuk dengan Google
      </Button>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-3 text-muted-foreground">atau</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">Email atau Username</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="login-email"
              type="text"
              autoComplete="username"
              autoFocus
              placeholder="email@desa.go.id atau username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="login-password">Kata Sandi</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10 h-12 pr-12"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Masuk...
            </>
          ) : (
            'Masuk'
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}