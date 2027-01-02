import { useState } from 'react';
import { Loader2, MailCheck, AlertCircle } from 'lucide-react';
import { LogoPlaque } from '../components/LogoPlaque';
import { AuthAccount, UserProfile } from '../types';

type AuthTab = 'login' | 'register' | 'recovery';

interface AuthViewProps {
  defaultEmail: string;
  onAuthenticated: (
    partial?: Partial<UserProfile>,
    session?: { accessToken: string; account: AuthAccount }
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

  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [recEmail, setRecEmail] = useState(defaultEmail);
  const [recSent, setRecSent] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyAccountSession = (accessToken: string, account: AuthAccount) => {
    const fullName = `${account.first_name} ${account.last_name}`.trim() || account.email.split('@')[0];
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
      { accessToken, account }
    );
  };

  const fetchCurrentUser = async (accessToken: string): Promise<AuthAccount> => {
    const meRes = await fetch('/api/auth/users/me/', {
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
      const res = await fetch('/api/auth/jwt/create/', {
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
      applyAccountSession(data.access, account);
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
      const res = await fetch('/api/auth/users/', {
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

      // Immediately sign in with JWT create endpoint
      const loginRes = await fetch('/api/auth/jwt/create/', {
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
      applyAccountSession(loginData.access, account);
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
    { id: 'register', label: 'Register' },
    { id: 'recovery', label: 'Recovery' },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface">
      {/* Left Editorial Brand Panel */}
      <aside className="lg:w-[44%] bg-primary text-on-primary p-8 lg:p-12 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-brass-astrolabe/30">
        <div className="flex flex-col gap-8">
          <div className="self-start w-48">
            <LogoPlaque />
          </div>

          <div className="flex flex-col gap-4 max-w-md">
            <span className="font-mono text-[12px] text-brass-astrolabe tracking-wider">
              Scholarly Research Workspace
            </span>
            <h1 className="font-headline text-[34px] lg:text-[44px] leading-[1.09] tracking-[-0.5px] font-medium text-on-primary">
              Make serious research feel more navigable.
            </h1>
            <p className="font-body text-[16px] leading-[24px] text-on-primary/80">
              Discover OpenAlex literature, run grounded multi-step AI analysis, and manage Normal, Manager, and single Admin roles.
            </p>
          </div>
        </div>

        <div className="pt-8 border-t border-brass-astrolabe/25 flex flex-col gap-2">
          <p className="font-body text-[14px] leading-[22px] text-on-primary/85">
            “Role-based JWT authentication matching the ResearchMate backend specification.”
          </p>
          <span className="font-mono text-[12px] text-brass-astrolabe">
            Academic Edition · RBAC Enabled
          </span>
        </div>
      </aside>

      {/* Right Authentication Workspace */}
      <main className="flex-1 flex flex-col justify-center items-center p-6 lg:p-12">
        <div className="w-full max-w-md flex flex-col gap-6">
          <div
            className="flex flex-wrap items-center gap-1 bg-surface-container-low border border-outline rounded-md p-1"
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
                className={`flex-1 px-3 py-2 rounded-sm font-label text-[12px] font-medium transition-editorial whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe ${
                  tab === t.id
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-md bg-error-container text-on-error-container text-[13px] border border-error/20">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Sign In Panel */}
          {tab === 'login' && (
            <section className="bg-surface-container-low border border-outline rounded-[10px] p-8 flex flex-col gap-6">
              <header className="flex flex-col gap-1">
                <h2 className="font-headline text-[26px] leading-[32px] font-semibold text-primary">
                  Welcome back
                </h2>
                <p className="font-body text-[14px] text-on-surface-variant">
                  Sign in with JWT credentials (<span className="font-mono text-[12px]">/api/auth/jwt/create/</span>).
                </p>
              </header>

              <form onSubmit={handleLogin} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="login-email" className="font-label text-[12px] font-medium text-on-surface">
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@institution.edu"
                    className="w-full px-3 py-3 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-brass-astrolabe"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="login-password" className="font-label text-[12px] font-medium text-on-surface">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setTab('recovery')}
                      className="font-label text-[12px] font-medium text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3 py-3 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-brass-astrolabe"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium transition-editorial hover:bg-ocean-atlas-hover disabled:opacity-60"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Sign In to Workspace</span>
                </button>
              </form>

              <div className="pt-4 border-t border-outline flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onAuthenticated()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-surface-container text-primary border border-primary/25 font-label text-[13px] font-medium hover:border-primary transition-editorial"
                >
                  <span>Continue to Workspace</span>
                </button>
                <p className="text-center font-body text-[12px] text-on-surface-variant">
                  Admin accounts are created locally via <span className="font-mono">python manage.py create_admin</span>.
                </p>
              </div>
            </section>
          )}

          {/* 2. Register Panel (Normal Users Only) */}
          {tab === 'register' && (
            <section className="bg-surface-container-low border border-outline rounded-[10px] p-8 flex flex-col gap-6">
              <header className="flex flex-col gap-1">
                <h2 className="font-headline text-[26px] leading-[32px] font-semibold text-primary">
                  Create your account
                </h2>
                <p className="font-body text-[14px] text-on-surface-variant">
                  Public registration creates Normal User accounts only. Only the Admin can assign Manager roles.
                </p>
              </header>

              <form onSubmit={handleRegister} className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="reg-first" className="font-label text-[12px] font-medium text-on-surface">
                      First Name
                    </label>
                    <input
                      id="reg-first"
                      type="text"
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="reg-last" className="font-label text-[12px] font-medium text-on-surface">
                      Last Name
                    </label>
                    <input
                      id="reg-last"
                      type="text"
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-email" className="font-label text-[12px] font-medium text-on-surface">
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    placeholder="name@institution.edu"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="reg-password" className="font-label text-[12px] font-medium text-on-surface">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium hover:bg-ocean-atlas-hover disabled:opacity-60 transition-editorial"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Create Normal Account</span>
                </button>
              </form>
            </section>
          )}



          {/* 4. Recovery Panel */}
          {tab === 'recovery' && (
            <section className="bg-surface-container-low border border-outline rounded-[10px] p-8 flex flex-col gap-6">
              <header className="flex flex-col gap-1">
                <h2 className="font-headline text-[26px] leading-[32px] font-semibold text-primary">
                  Reset your password
                </h2>
                <p className="font-body text-[14px] text-on-surface-variant">
                  Enter your registered email to request password recovery through your mail backend.
                </p>
              </header>

              <form onSubmit={handleRecovery} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="rec-email" className="font-label text-[12px] font-medium text-on-surface">
                    Email
                  </label>
                  <input
                    id="rec-email"
                    type="email"
                    required
                    value={recEmail}
                    onChange={(e) => setRecEmail(e.target.value)}
                    className="w-full px-3 py-3 rounded-md bg-surface-container border border-outline text-[14px] focus:outline-none focus:border-primary"
                  />
                </div>
                {recSent && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-success-container text-on-success-container text-[13px]">
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>Recovery request noted for {recEmail}.</span>
                  </div>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center justify-center px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium hover:bg-ocean-atlas-hover transition-editorial"
                >
                  Send Recovery Link
                </button>
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-md text-primary font-label text-[12px] font-medium hover:underline"
                >
                  Return to Sign In
                </button>
              </form>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
