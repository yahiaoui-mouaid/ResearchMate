import { useState } from 'react';
import {
  Loader2,
  MailCheck,
  AlertCircle,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Compass,
  BookOpen,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { LogoPlaque } from '../components/LogoPlaque';
import { ServerStatusIcon } from '../components/ServerStatusIcon';
import { apiUrl } from '../config/api';
import { AuthAccount, UserProfile } from '../types';

type AuthTab = 'login' | 'register' | 'recovery';

interface AuthViewProps {
  defaultEmail: string;
  onAuthenticated: (
    partial?: Partial<UserProfile>,
    session?: { accessToken: string; refreshToken?: string; account: AuthAccount }
  ) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

function formatApiError(data: Record<string, unknown>, fallback: string): string {
  if (typeof data.detail === 'string') return data.detail;
  if (typeof data.error === 'string') return data.error;
  for (const val of Object.values(data)) {
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
    if (typeof val === 'string') return val;
  }
  return fallback;
}

function buildInitials(firstName: string, lastName: string, email: string): string {
  const f = firstName.trim();
  const l = lastName.trim();
  if (f && l) return `${f[0]}${l[0]}`.toUpperCase();
  if (f) return f.slice(0, 2).toUpperCase();
  return email.slice(0, 2).toUpperCase() || 'RM';
}

export function AuthView({ defaultEmail, onAuthenticated, onNotify }: AuthViewProps) {
  const [tab, setTab] = useState<AuthTab>('login');

  const [loginEmail, setLoginEmail] = useState(defaultEmail);
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [recEmail, setRecEmail] = useState(defaultEmail);
  const [recSent, setRecSent] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyAccountSession = (
    accessToken: string,
    account: AuthAccount,
    refreshToken?: string
  ) => {
    const fullName =
      `${account.first_name} ${account.last_name}`.trim() || account.email.split('@')[0];
    onAuthenticated(
      {
        name: fullName,
        initials: buildInitials(account.first_name, account.last_name, account.email),
        email: account.email,
        role: account.role,
        sidebarSubtitle:
          account.role === 'admin'
            ? 'System Admin'
            : account.role === 'manager'
              ? 'Research Manager'
              : 'Researcher',
      },
      { accessToken, refreshToken, account }
    );
  };

  const fetchCurrentUser = async (accessToken: string): Promise<AuthAccount> => {
    const meRes = await fetch(apiUrl('/api/auth/users/me/'), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const meData = await meRes.json();
    if (!meRes.ok) {
      throw new Error(formatApiError(meData, 'Signed in, but could not load user profile.'));
    }
    return meData as AuthAccount;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(apiUrl('/api/auth/jwt/create/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(formatApiError(data, 'Invalid email or password.'));
      }
      const account: AuthAccount = data.user ?? (await fetchCurrentUser(data.access));
      applyAccountSession(data.access, account, data.refresh);
      onNotify(`Signed in as ${account.email} (${account.role}).`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!regEmail.trim() || regPassword.length < 8) {
      setError('Please enter a valid email and a password of at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(apiUrl('/api/auth/users/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail.trim(),
          first_name: regFirstName.trim(),
          last_name: regLastName.trim(),
          password: regPassword,
          role: 'normal',
        }),
      });
      const created = await res.json();
      if (!res.ok) {
        throw new Error(formatApiError(created, 'Unable to create account.'));
      }

      const loginRes = await fetch(apiUrl('/api/auth/jwt/create/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail.trim(),
          password: regPassword,
        }),
      });
      const loginData = await loginRes.json();
      if (!loginRes.ok) {
        setLoginEmail(regEmail.trim());
        setTab('login');
        onNotify('Account created! Please sign in.', 'success');
        return;
      }

      const account: AuthAccount = loginData.user ?? (await fetchCurrentUser(loginData.access));
      applyAccountSession(loginData.access, account, loginData.refresh);
      onNotify('Account created as Normal User. Welcome to ResearchMate.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    setRecSent(true);
    onNotify(`Recovery instructions prepared for ${recEmail}.`, 'info');
  };

  const tabs: Array<{ id: AuthTab; label: string }> = [
    { id: 'login', label: 'Sign In' },
    { id: 'register', label: 'Create Account' },
    { id: 'recovery', label: 'Recovery' },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-hidden surface-ocean flex items-center justify-center p-4 sm:p-8">
      {/* Subtle Architectural Brass Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full border border-brass-astrolabe/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-32 w-[480px] h-[480px] rounded-full border border-brass-astrolabe/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[820px] h-[820px] rounded-full bg-brass-astrolabe/5 blur-3xl"
      />

      {/* Centered Floating Editorial Folio */}
      <div className="relative z-10 w-full max-w-4xl rounded-3xl overflow-hidden border border-brass-astrolabe/35 shadow-2xl shadow-black/40 grid grid-cols-1 lg:grid-cols-12 bg-surface-container-low animate-editorial-in">
        {/* Left Compact Editorial Bookmark */}
        <aside className="lg:col-span-5 bg-[#091E3A] text-on-primary p-8 lg:p-10 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-brass-astrolabe/25">
          <div className="flex flex-col gap-7">
            <div className="w-44">
              <LogoPlaque />
            </div>

            <div className="flex flex-col gap-3">
              <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-full bg-brass-astrolabe/15 border border-brass-astrolabe/35 font-mono text-[10px] uppercase tracking-widest text-brass-astrolabe">
                Scholarly Atelier
              </span>
              <h1 className="font-headline text-[34px] leading-[1.08] font-semibold text-on-primary">
                From papers to grounded synthesis.
              </h1>
              <p className="font-body text-[14px] leading-[22px] text-on-primary/75">
                Discover real OpenAlex studies, run structured multi-step AI analysis, and author citation-verified reports.
              </p>
            </div>

            <ul className="flex flex-col gap-3.5 pt-2">
              {[
                { icon: Compass, label: '7-step autonomous research agent' },
                { icon: BookOpen, label: 'Verbatim evidence & OpenAlex DOIs' },
                { icon: ShieldCheck, label: 'Normal, Manager & Admin JWT roles' },
              ].map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-[13px] text-on-primary/85">
                  <span className="w-7 h-7 rounded-lg bg-white/8 border border-brass-astrolabe/30 flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-brass-astrolabe" />
                  </span>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/10">
            <p className="font-mono text-[11px] text-on-primary/55">
              Django + Djoser JWT · Academic Edition
            </p>
            <ServerStatusIcon compact />
          </div>
        </aside>

        {/* Right Airy Ivory Form Studio */}
        <section className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center gap-6 bg-surface-container-low">
          {/* Segmented Pill Mode Switch */}
          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-full bg-parchment/70 border border-outline"
            role="tablist"
            aria-label="Authentication views"
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  setError(null);
                  setRecSent(false);
                }}
                className={`py-2 px-3 rounded-full font-label text-[12px] font-semibold transition-editorial cursor-pointer whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-error-container text-on-error-container text-[13px] border border-error/25">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'login' && (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="font-headline text-[30px] leading-tight font-semibold text-primary">
                  Welcome back
                </h2>
                <p className="font-body text-[13px] text-on-surface-variant mt-1">
                  Sign in with your ResearchMate credentials.
                </p>
              </div>

              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">Email</span>
                  <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/35 transition-editorial">
                    <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="name@institution.edu"
                      className="w-full bg-transparent text-[14px] text-on-surface focus:outline-none"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-[12px] font-semibold text-primary">
                      Password
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab('recovery')}
                      className="font-label text-[12px] font-medium text-walnut-desk hover:text-primary cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/35 transition-editorial">
                    <Lock className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent text-[14px] text-on-surface focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="text-on-surface-variant hover:text-primary cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-ocean-atlas-hover shadow-sm disabled:opacity-60 transition-editorial cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Sign In to Workspace</span>
                  {!busy && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              <div className="pt-4 border-t border-outline flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onAuthenticated()}
                  className="w-full py-2.5 rounded-xl bg-surface-container border border-outline hover:border-primary text-primary font-label text-[13px] font-medium transition-editorial cursor-pointer"
                >
                  Continue to Workspace
                </button>
              </div>
            </div>
          )}

          {tab === 'register' && (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="font-headline text-[30px] leading-tight font-semibold text-primary">
                  Create your account
                </h2>
                <p className="font-body text-[13px] text-on-surface-variant mt-1">
                  New accounts start as Normal Users. Managers are assigned by the Admin.
                </p>
              </div>

              <form onSubmit={handleRegister} className="flex flex-col gap-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-semibold text-primary">
                      First Name
                    </span>
                    <input
                      type="text"
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      placeholder="First name"
                      className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-[12px] font-semibold text-primary">
                      Last Name
                    </span>
                    <input
                      type="text"
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      placeholder="Last name"
                      className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-primary">Email</span>
                  <input
                    type="email"
                    required
                    placeholder="name@institution.edu"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-[12px] font-semibold text-primary">
                    Password
                  </span>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-ocean-atlas-hover shadow-sm disabled:opacity-60 transition-editorial cursor-pointer"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Create Normal Account</span>
                </button>
              </form>
            </div>
          )}

          {tab === 'recovery' && (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="font-headline text-[30px] leading-tight font-semibold text-primary">
                  Reset your password
                </h2>
                <p className="font-body text-[13px] text-on-surface-variant mt-1">
                  Enter your registered email to request a recovery link.
                </p>
              </div>

              <form onSubmit={handleRecovery} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">Email</span>
                  <input
                    type="email"
                    required
                    value={recEmail}
                    onChange={(e) => setRecEmail(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </label>

                {recSent && (
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-success-container text-on-success-container text-[13px]">
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>Recovery request noted for {recEmail}.</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer"
                >
                  Send Recovery Link
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
