import { useState } from 'react';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Logo } from '../../components/ui/Logo';

const TOKENS_KEY = 'researchmate_auth_tokens';

function getInitials(name, email) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (email || 'RM').slice(0, 2).toUpperCase();
}

function formatRoleLabel(role) {
  if (role === 'admin') return 'System Admin';
  if (role === 'manager') return 'Manager';
  return 'Normal User';
}

function extractErrorMessage(data, fallback) {
  if (!data || typeof data !== 'object') return fallback;
  if (typeof data.detail === 'string') return data.detail;
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length > 0) return `${firstKey}: ${val[0]}`;
    if (typeof val === 'string') return `${firstKey}: ${val}`;
  }
  return fallback;
}

export function AuthPage({ user, onSignIn, onCancel }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const regRes = await fetch('/api/auth/users/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            password,
            first_name: firstName.trim(),
            last_name: lastName.trim(),
          }),
        });
        const regData = await regRes.json().catch(() => ({}));
        if (!regRes.ok) {
          throw new Error(extractErrorMessage(regData, 'Registration failed.'));
        }
      }

      const tokenRes = await fetch('/api/auth/jwt/create/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const tokenData = await tokenRes.json().catch(() => ({}));
      if (!tokenRes.ok) {
        throw new Error(extractErrorMessage(tokenData, 'Invalid email or password.'));
      }

      window.localStorage.setItem(TOKENS_KEY, JSON.stringify(tokenData));

      const meRes = await fetch('/api/auth/users/me/', {
        headers: { Authorization: `Bearer ${tokenData.access}` },
      });
      const meData = await meRes.json().catch(() => ({}));
      if (!meRes.ok) {
        throw new Error(extractErrorMessage(meData, 'Signed in, but could not load user profile.'));
      }

      const fullName =
        [meData.first_name, meData.last_name].filter(Boolean).join(' ').trim() ||
        meData.email.split('@')[0];

      onSignIn({
        ...user,
        id: meData.id,
        name: fullName,
        initials: getInitials(fullName, meData.email),
        email: meData.email,
        role: meData.role,
        institution: formatRoleLabel(meData.role),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the authentication server. Make sure Django is running on port 8000.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-space-6">
      <div className="w-full max-w-md bg-surface-container rounded-card border border-outline shadow-sm p-space-8 flex flex-col gap-space-6">
        <div className="flex flex-col items-center text-center gap-space-3">
          <div className="bg-ivory rounded-card px-space-6 py-space-4 border border-brass-astrolabe/35">
            <Logo />
          </div>
          <div>
            <h1 className="font-headline text-headline-md text-primary">
              {mode === 'login' ? 'Sign In to ResearchMate' : 'Create Researcher Account'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-space-1">
              {mode === 'login'
                ? 'Authenticate with your ResearchMate credentials.'
                : 'New accounts start as Normal Users. Managers are assigned by the Admin.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-space-2 p-space-1 rounded-control bg-surface-container-low border border-outline">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setNotice(null);
            }}
            className={`py-space-2 rounded-sm font-label text-label-md cursor-pointer transition-colors ${
              mode === 'login'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
              setNotice(null);
            }}
            className={`py-space-2 rounded-sm font-label text-label-md cursor-pointer transition-colors ${
              mode === 'register'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-primary'
            }`}
          >
            Register
          </button>
        </div>

        <AlertBanner variant="error" message={error} />
        <AlertBanner variant="success" message={notice} />

        <form onSubmit={handleSubmit} className="flex flex-col gap-space-4">
          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-space-3">
              <label className="flex flex-col gap-space-1">
                <span className="font-label text-label-md text-primary">First Name</span>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-space-1">
                <span className="font-label text-label-md text-primary">Last Name</span>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
                />
              </label>
            </div>
          )}

          <label className="flex flex-col gap-space-1">
            <span className="font-label text-label-md text-primary">Email Address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="researcher@university.edu"
              className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-space-1">
            <span className="font-label text-label-md text-primary">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-space-2 w-full py-space-3 px-space-4 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover disabled:opacity-60 cursor-pointer transition-colors"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <button
          type="button"
          onClick={onCancel}
          className="w-full py-space-2 rounded-control border border-outline text-on-surface-variant font-label text-label-md hover:border-primary hover:text-primary cursor-pointer transition-colors"
        >
          Back to Workbench
        </button>
      </div>
    </div>
  );
}
