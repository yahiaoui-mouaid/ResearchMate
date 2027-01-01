import { useState } from 'react';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Logo } from '../../components/ui/Logo';
import {
  getCurrentUser,
  loginWithDjoser,
  mapApiUserToProfile,
} from '../../services/authApi';

export function LoginPage({ user, onSignIn, onSwitchToSignup, onCancel }) {
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithDjoser({ email, password });
      const apiUser = await getCurrentUser();
      const profile = mapApiUserToProfile(apiUser, user);
      onSignIn(profile);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the authentication server. Make sure Django is running.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-space-6">
      <div className="w-full max-w-md bg-surface-container rounded-card border border-outline shadow-lg shadow-ocean-atlas/10 overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-primary via-brass-astrolabe to-primary" />

        <div className="p-space-8 flex flex-col gap-space-6">
          <div className="flex flex-col items-center text-center gap-space-3">
            <div className="bg-ivory rounded-card px-space-6 py-space-4 border border-brass-astrolabe/40 shadow-xs">
              <Logo />
            </div>
            <div>
              <h1 className="font-headline text-headline-md text-primary">
                Sign In to ResearchMate
              </h1>
              <p className="font-body text-body-md text-on-surface-variant mt-space-1">
                Authenticate with your ResearchMate credentials.
              </p>
            </div>
          </div>

          <AlertBanner variant="error" message={error} />

          <form onSubmit={handleSubmit} className="flex flex-col gap-space-4">
            <label className="flex flex-col gap-space-1">
              <span className="font-label text-label-md text-primary">Email Address</span>
              <div className="flex items-center gap-space-2 px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/35 transition-all">
                <span
                  className="material-symbols-outlined text-[18px] text-on-surface-variant"
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="researcher@university.edu"
                  className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                />
              </div>
            </label>

            <label className="flex flex-col gap-space-1">
              <span className="font-label text-label-md text-primary">Password</span>
              <div className="flex items-center gap-space-2 px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/35 transition-all">
                <span
                  className="material-symbols-outlined text-[18px] text-on-surface-variant"
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="text-on-surface-variant hover:text-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-space-2 w-full py-space-3 px-space-4 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover shadow-sm hover:shadow disabled:opacity-60 cursor-pointer transition-all"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="pt-space-4 border-t border-outline flex flex-col gap-space-3 text-center">
            <p className="font-body text-body-md text-on-surface-variant">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToSignup}
                className="font-label text-primary hover:underline cursor-pointer"
              >
                Create Account
              </button>
            </p>
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-space-2 rounded-control border border-outline text-on-surface-variant font-label text-label-md hover:border-primary hover:text-primary cursor-pointer transition-colors"
            >
              Back to Workbench
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
