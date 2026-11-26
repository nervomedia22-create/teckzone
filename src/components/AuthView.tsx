import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, Shield, UserPlus } from 'lucide-react';
import type { Language, UserProfile } from '../types.ts';
import { EGYPT_GOVERNORATES } from '../data/seedCatalog.ts';
import { api, setAuthToken } from '../lib/api.ts';

interface AuthViewProps {
  lang: Language;
  onAuthenticated: (user: UserProfile) => void;
  onBackToStore: () => void;
}

export function AuthView({ lang, onAuthenticated, onBackToStore }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'admin-setup'>('login');
  const [adminStatus, setAdminStatus] = useState<{
    adminEmail: string;
    requiresBootstrap: boolean;
  } | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('Cairo');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getAdminAuthStatus()
      .then((res) => setAdminStatus(res))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (
      adminStatus?.requiresBootstrap &&
      email.trim().toLowerCase() === adminStatus.adminEmail.toLowerCase()
    ) {
      setMode('admin-setup');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await api.login(email, password);
      setAuthToken(token);
      onAuthenticated(user);
    } catch (err: any) {
      setError(err?.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token, user } = await api.register({
        email,
        password,
        fullName,
        phone,
        governorate,
        city,
        address,
        preferredLanguage: lang,
      });
      setAuthToken(token);
      onAuthenticated(user);
    } catch (err: any) {
      setError(err?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError(
        lang === 'ar'
          ? 'كلمة مرور المدير يجب أن لا تقل عن 8 أحرف.'
          : 'Admin password must be at least 8 characters.',
      );
      return;
    }
    if (password !== adminConfirmPassword) {
      setError(lang === 'ar' ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await api.bootstrapAdmin(password);
      setAuthToken(token);
      onAuthenticated(user);
    } catch (err: any) {
      setError(err?.message || 'Admin setup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex flex-col items-center justify-center px-4 py-12 bg-zinc-50">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 mb-6"
        >
          {lang === 'ar' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{lang === 'ar' ? 'العودة إلى تيك زون' : 'Back to TECHZONE Store'}</span>
        </button>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <div className="text-lg font-bold tracking-tight text-zinc-900">
              TECH<span className="text-amber-500">ZONE</span>
            </div>
            <h1 className="text-2xl font-bold text-zinc-900 mt-2">
              {mode === 'login'
                ? lang === 'ar'
                  ? 'تسجيل الدخول'
                  : 'Sign in to your account'
                : mode === 'register'
                  ? lang === 'ar'
                    ? 'إنشاء حساب عميل جديد'
                    : 'Create your customer account'
                  : lang === 'ar'
                    ? 'إعداد كلمة مرور المدير لأول مرة'
                    : 'First-Run Admin Setup'}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              {mode === 'login'
                ? lang === 'ar'
                  ? 'سيتم توجيه حسابات العملاء للمتجر وحساب الإدارة للوحة التحكم تلقائياً.'
                  : 'Customers redirect to the storefront; admin accounts redirect straight to the Admin Panel.'
                : mode === 'register'
                  ? lang === 'ar'
                    ? 'احفظ مفضلتك وتتبع طلباتك في جميع محافظات مصر.'
                    : 'Save your wishlist, checkout faster in EGP, and track deliveries live.'
                  : lang === 'ar'
                    ? `عيّن كلمة مرور آمنة لحساب المدير (${adminStatus?.adminEmail || 'admin@techzone.com'}).`
                    : `Claim and set a secure password for ${adminStatus?.adminEmail || 'admin@techzone.com'}.`}
            </p>
          </div>

          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`min-h-[38px] text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1.5 ${
                mode === 'login'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`min-h-[38px] text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1.5 ${
                mode === 'register'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'حساب جديد' : 'Create Account'}</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors disabled:opacity-50"
              >
                {loading
                  ? lang === 'ar'
                    ? 'جاري تسجيل الدخول...'
                    : 'Signing in...'
                  : lang === 'ar'
                    ? 'دخول'
                    : 'Sign In'}
              </button>

              {adminStatus?.requiresBootstrap && (
                <div className="pt-4 mt-4 border-t border-zinc-100">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(adminStatus.adminEmail);
                      setPassword('');
                      setAdminConfirmPassword('');
                      setMode('admin-setup');
                    }}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold text-zinc-800 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Shield className="w-4 h-4 text-amber-600" />
                    <span>
                      {lang === 'ar'
                        ? `إعداد حساب المدير لأول مرة (${adminStatus.adminEmail})`
                        : `First-run Admin Setup (${adminStatus.adminEmail})`}
                    </span>
                  </button>
                </div>
              )}
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  {lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={lang === 'ar' ? 'يوسف طارق' : 'Youssef Tarek'}
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {lang === 'ar' ? 'رقم الهاتف' : 'Egypt Phone'}
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+20 10..."
                    className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {lang === 'ar' ? 'المحافظة' : 'Governorate'}
                  </label>
                  <select
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-zinc-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {lang === 'ar' ? g.nameAr : g.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {lang === 'ar' ? 'الحي / المدينة' : 'Area / City'}
                  </label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={lang === 'ar' ? 'مدينة نصر، المعادي...' : 'Nasr City, Maadi...'}
                    className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  {lang === 'ar' ? 'العنوان (اختياري)' : 'Delivery Address (Optional)'}
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={lang === 'ar' ? 'الشارع ورقم العمارة' : 'Street and apartment'}
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors disabled:opacity-50"
              >
                {loading
                  ? lang === 'ar'
                    ? 'جاري إنشاء الحساب...'
                    : 'Creating Account...'
                  : lang === 'ar'
                    ? 'إنشاء الحساب والمتابعة للمتجر'
                    : 'Create Account & Start Shopping'}
              </button>
            </form>
          )}

          {mode === 'admin-setup' && (
            <form onSubmit={handleAdminBootstrap} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                {lang === 'ar'
                  ? 'سيتم تشفير كلمة المرور على الخادم (scrypt) وقفل إعداد المدير لمرة واحدة. يمكنك أيضاً ضبط ADMIN_PASSWORD من إعدادات الأسرار.'
                  : 'Your admin password is hashed securely on the server (scrypt) and locks this one-time setup. You can also set ADMIN_PASSWORD in Settings → Secrets.'}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {lang === 'ar' ? 'بريد المدير' : 'Admin Email'}
                </label>
                <input
                  type="email"
                  readOnly
                  value={adminStatus?.adminEmail || 'admin@techzone.com'}
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 bg-zinc-50 text-sm font-mono text-zinc-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {lang === 'ar' ? 'اختر كلمة مرور المدير (8 أحرف على الأقل)' : 'Set Admin Password (min 8 chars)'}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  {lang === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm Admin Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={adminConfirmPassword}
                  onChange={(e) => setAdminConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3.5 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-sm transition-colors disabled:opacity-50"
              >
                {loading
                  ? lang === 'ar'
                    ? 'جاري تفعيل حساب المدير...'
                    : 'Activating Admin...'
                  : lang === 'ar'
                    ? 'حفظ كلمة المرور وفتح لوحة الإدارة'
                    : 'Claim Admin Account & Open Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
