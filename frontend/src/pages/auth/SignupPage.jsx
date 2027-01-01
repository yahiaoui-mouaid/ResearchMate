import { useState } from 'react';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Logo } from '../../components/ui/Logo';
import {
  getCurrentUser,
  loginWithDjoser,
  mapApiUserToProfile,
  signupWithDjoser,
} from '../../services/authApi';

export function SignupPage({ user, onSignIn, onSwitchToLogin, onCancel }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signupWithDjoser({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
      });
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
                Create Researcher Account
              </h1>
              <p className="font-body text-body-md text-on-surface-variant mt-space-1">
                New accounts start as Normal Users. Managers are assigned by the Admin.
              </p>
            </div>
          </div>

          <AlertBanner variant="error" message={error} />

          <form onSubmit={handleSubmit} className="flex flex-col gap-space-4">
            <div className="grid grid-cols-2 gap-space-3">
              <label className="flex flex-col gap-space-1">
                <span className="font-label text-label-md text-primary">First Name</span>
                <input
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/35 transition-all"
                />
              </label>
              <label className="flex flex-col gap-space-1">
                <span className="font-label text-label-md text-primary">Last Name</span>
                <input
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/35 transition-all"
                />
              </label>
            </div>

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
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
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

            <label className="flex flex-col gap-space-1">
              <span className="font-label text-label-md text-primary">Confirm Password</span>
              <div className="flex items-center gap-space-2 px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-brass-astrolabe/35 transition-all">
                <span
                  className="material-symbols-outlined text-[18px] text-on-surface-variant"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-space-2 w-full py-space-3 px-space-4 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover shadow-sm hover:shadow disabled:opacity-60 cursor-pointer transition-all"
            >
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="pt-space-4 border-t border-outline flex flex-col gap-space-3 text-center">
            <p className="font-body text-body-md text-on-surface-variant">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="font-label text-primary hover:underline cursor-pointer"
              >
                Sign In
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
