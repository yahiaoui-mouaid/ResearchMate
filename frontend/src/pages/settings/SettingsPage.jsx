import { useCallback, useEffect, useState } from 'react';
import { AlertBanner } from '../../components/ui/AlertBanner';
import {
  changePassword,
  createManagerAccount,
  deleteCurrentUser,
  formatRoleLabel,
  getCurrentUser,
  listManagedUsers,
  mapApiUserToProfile,
  updateCurrentUser,
  updateManagedUserRole,
} from '../../services/authApi';

export function SettingsPage({
  user,
  onUpdateUser,
  onSignOut,
  onOpenLogin,
  onOpenSignup,
  onResetWorkspace,
}) {
  const isAuthenticated = Boolean(user?.isAuthenticated);
  const isAdmin = user?.role === 'admin';
  const isManagerOrAdmin = isAdmin || user?.role === 'manager';

  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    email: user?.email || '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  const [prefsForm, setPrefsForm] = useState({
    defaultCitationStyle: user?.defaultCitationStyle || 'APA 7',
    defaultExportFormat: user?.defaultExportFormat || 'PDF (Scholarly)',
    autoSaveDrafts: Boolean(user?.autoSaveDrafts),
  });
  const [prefsNotice, setPrefsNotice] = useState('');

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [managedUsers, setManagedUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [usersNotice, setUsersNotice] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [updatingRoleId, setUpdatingRoleId] = useState(null);

  const [managerForm, setManagerForm] = useState({
    email: '',
    first_name: '',
    last_name: '',
    password: '',
  });
  const [creatingManager, setCreatingManager] = useState(false);

  useEffect(() => {
    setProfileForm({
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      email: user?.email || '',
    });
    setPrefsForm({
      defaultCitationStyle: user?.defaultCitationStyle || 'APA 7',
      defaultExportFormat: user?.defaultExportFormat || 'PDF (Scholarly)',
      autoSaveDrafts: Boolean(user?.autoSaveDrafts),
    });
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    getCurrentUser()
      .then((apiUser) => {
        if (!cancelled) {
          onUpdateUser((prev) => mapApiUserToProfile(apiUser, prev));
        }
      })
      .catch(() => {
        // Handled cleanly if session expired
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, onUpdateUser]);

  const fetchManagedUsers = useCallback(async () => {
    if (!isAuthenticated || !isManagerOrAdmin) return;
    setUsersLoading(true);
    setUsersError('');
    try {
      const data = await listManagedUsers(isAdmin ? roleFilter : '');
      setManagedUsers(data);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Could not load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [isAuthenticated, isManagerOrAdmin, isAdmin, roleFilter]);

  useEffect(() => {
    void fetchManagedUsers();
  }, [fetchManagedUsers]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileNotice('');
    setProfileSaving(true);
    try {
      const updated = await updateCurrentUser(profileForm);
      onUpdateUser((prev) => mapApiUserToProfile(updated, prev));
      setProfileNotice('Profile updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSavePreferences = (e) => {
    e.preventDefault();
    onUpdateUser((prev) => ({
      ...prev,
      ...prefsForm,
    }));
    setPrefsNotice('Workspace settings saved.');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordNotice('');

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
      setPasswordNotice('Password changed successfully.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Enter your current password to confirm account deletion.');
      return;
    }
    setDeletingAccount(true);
    try {
      await deleteCurrentUser({ current_password: deletePassword });
      setDeletePassword('');
      onSignOut?.();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete account.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleCreateManager = async (e) => {
    e.preventDefault();
    setUsersError('');
    setUsersNotice('');
    setCreatingManager(true);
    try {
      const created = await createManagerAccount(managerForm);
      setManagerForm({ email: '', first_name: '', last_name: '', password: '' });
      setUsersNotice(`Manager account created for ${created.email}.`);
      await fetchManagedUsers();
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Could not create manager account.');
    } finally {
      setCreatingManager(false);
    }
  };

  const handleToggleUserRole = async (targetUser) => {
    setUsersError('');
    setUsersNotice('');
    const nextRole = targetUser.role === 'manager' ? 'normal' : 'manager';
    setUpdatingRoleId(targetUser.id);
    try {
      await updateManagedUserRole(targetUser.id, nextRole);
      setUsersNotice(`Updated ${targetUser.email} to ${formatRoleLabel(nextRole)}.`);
      await fetchManagedUsers();
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Could not update user role.');
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const joinedLabel = user?.date_joined
    ? new Date(user.date_joined).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

  return (
    <div className="max-w-4xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-6">
      <header className="pb-space-6 border-b border-brass-astrolabe/40 flex flex-col sm:flex-row sm:items-end justify-between gap-space-4">
        <div>
          <h1 className="font-headline text-headline-lg text-primary">Settings</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-space-1">
            Configure your researcher profile, citation defaults, and local workspace state.
          </p>
        </div>
        {isAuthenticated && (
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-space-2 px-space-4 py-space-2 rounded-control border border-outline bg-surface-container text-primary font-label text-label-md hover:border-primary shadow-xs cursor-pointer transition-all shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span>Sign Out</span>
          </button>
        )}
      </header>

      {!isAuthenticated ? (
        <section className="p-space-6 rounded-card bg-surface-container border border-outline shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-space-4">
          <div className="flex flex-col gap-space-1">
            <h2 className="font-title text-title-lg text-primary">Researcher Profile</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Sign in or create an account to load and manage your profile via Django &amp; Djoser.
            </p>
          </div>
          <div className="flex items-center gap-space-3 shrink-0">
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-md hover:bg-ocean-atlas-hover shadow-sm cursor-pointer transition-all"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onOpenSignup}
              className="px-space-4 py-space-2 rounded-control border border-outline bg-surface-container-low text-primary font-label text-label-md hover:border-primary cursor-pointer transition-colors"
            >
              Create Account
            </button>
          </div>
        </section>
      ) : (
        <>
          <AlertBanner variant="success" message={profileNotice} />
          <AlertBanner variant="error" message={profileError} />

          <form
            onSubmit={handleSaveProfile}
            className="p-space-6 rounded-card bg-surface-container border border-outline shadow-sm flex flex-col gap-space-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-space-3">
              <div className="flex flex-col">
                <h2 className="font-title text-title-lg text-primary">Researcher Profile</h2>
                {joinedLabel && (
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    Member since {joinedLabel}
                  </span>
                )}
              </div>
              {user?.role && (
                <span className="px-space-3 py-space-1 rounded-sm bg-brass-astrolabe-soft text-warning border border-brass-astrolabe/40 font-mono text-mono-sm uppercase">
                  Role: {formatRoleLabel(user.role)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-4">
              <label className="flex flex-col gap-space-1">
                <span className="font-label text-label-md text-primary">First Name</span>
                <input
                  type="text"
                  value={profileForm.first_name}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, first_name: e.target.value }))
                  }
                  className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/35 transition-all"
                />
              </label>

              <label className="flex flex-col gap-space-1">
                <span className="font-label text-label-md text-primary">Last Name</span>
                <input
                  type="text"
                  value={profileForm.last_name}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, last_name: e.target.value }))
                  }
                  className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/35 transition-all"
                />
              </label>
            </div>

            <label className="flex flex-col gap-space-1">
              <span className="font-label text-label-md text-primary">Email</span>
              <input
                type="email"
                required
                value={profileForm.email}
                onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
                className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/35 transition-all"
              />
            </label>

            <div className="pt-space-2">
              <button
                type="submit"
                disabled={profileSaving}
                className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover shadow-sm disabled:opacity-60 cursor-pointer transition-all"
              >
                {profileSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="p-space-6 rounded-card bg-surface-container border border-outline shadow-sm flex flex-col gap-space-4"
          >
            <h2 className="font-title text-title-lg text-primary">Change Password</h2>
            <AlertBanner variant="success" message={passwordNotice} />
            <AlertBanner variant="error" message={passwordError} />

            <label className="flex flex-col gap-space-1">
              <span className="font-label text-label-md text-primary">Current Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={passwordForm.current_password}
                onChange={(e) =>
                  setPasswordForm((f) => ({ ...f, current_password: e.target.value }))
                }
                className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/35 transition-all"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-4">
              <label className="flex flex-col gap-space-1">
                <span className="font-label text-label-md text-primary">New Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={passwordForm.new_password}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, new_password: e.target.value }))
                  }
                  className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/35 transition-all"
                />
              </label>

              <label className="flex flex-col gap-space-1">
                <span className="font-label text-label-md text-primary">Confirm New Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={passwordForm.confirm_password}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, confirm_password: e.target.value }))
                  }
                  className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-brass-astrolabe/35 transition-all"
                />
              </label>
            </div>

            <div className="pt-space-2">
              <button
                type="submit"
                disabled={passwordSaving}
                className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-md hover:bg-ocean-atlas-hover shadow-sm disabled:opacity-60 cursor-pointer transition-all"
              >
                {passwordSaving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>

          {isManagerOrAdmin && (
            <section className="p-space-6 rounded-card bg-surface-container border border-outline shadow-sm flex flex-col gap-space-5">
              <div className="flex flex-wrap items-center justify-between gap-space-3">
                <div>
                  <h2 className="font-title text-title-lg text-primary">User Management</h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {isAdmin
                      ? 'View all accounts, create managers, and switch user roles.'
                      : 'View normal user accounts.'}
                  </p>
                </div>
                {isAdmin && (
                  <select
                    aria-label="Filter users by role"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline font-label text-label-md text-primary focus:outline-none focus:border-primary"
                  >
                    <option value="">All Roles</option>
                    <option value="normal">Normal Users</option>
                    <option value="manager">Managers</option>
                    <option value="admin">Admin</option>
                  </select>
                )}
              </div>

              <AlertBanner variant="success" message={usersNotice} />
              <AlertBanner variant="error" message={usersError} />

              {isAdmin && (
                <form
                  onSubmit={handleCreateManager}
                  className="p-space-4 rounded-card bg-surface-container-low border border-outline flex flex-col gap-space-3"
                >
                  <h3 className="font-title text-title-md text-primary">Create Manager</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-3">
                    <input
                      type="text"
                      value={managerForm.first_name}
                      onChange={(e) =>
                        setManagerForm((f) => ({ ...f, first_name: e.target.value }))
                      }
                      placeholder="First name"
                      className="px-space-3 py-space-2 rounded-control bg-surface-container border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      value={managerForm.last_name}
                      onChange={(e) =>
                        setManagerForm((f) => ({ ...f, last_name: e.target.value }))
                      }
                      placeholder="Last name"
                      className="px-space-3 py-space-2 rounded-control bg-surface-container border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
                    />
                    <input
                      type="email"
                      required
                      value={managerForm.email}
                      onChange={(e) => setManagerForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="manager@university.edu"
                      className="px-space-3 py-space-2 rounded-control bg-surface-container border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={managerForm.password}
                      onChange={(e) =>
                        setManagerForm((f) => ({ ...f, password: e.target.value }))
                      }
                      placeholder="Temporary password (min 8 chars)"
                      className="px-space-3 py-space-2 rounded-control bg-surface-container border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <button
                      type="submit"
                      disabled={creatingManager}
                      className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-md hover:bg-ocean-atlas-hover disabled:opacity-60 cursor-pointer transition-all"
                    >
                      {creatingManager ? 'Creating...' : 'Add Manager'}
                    </button>
                  </div>
                </form>
              )}

              {usersLoading ? (
                <p className="font-body text-body-md text-on-surface-variant">Loading users...</p>
              ) : managedUsers.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant">No users found.</p>
              ) : (
                <div className="divide-y divide-outline border border-outline rounded-control overflow-hidden">
                  {managedUsers.map((u) => {
                    const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
                    return (
                      <div
                        key={u.id}
                        className="p-space-4 bg-surface-container-low/50 hover:bg-surface-container-low flex flex-wrap items-center justify-between gap-space-3 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-primary truncate">
                            {name || u.email}
                          </p>
                          <p className="font-mono text-mono-sm text-on-surface-variant truncate">
                            {u.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-space-3 shrink-0">
                          <span className="px-space-2 py-space-1 rounded-sm bg-surface-container border border-outline font-mono text-mono-sm text-walnut-desk uppercase">
                            {formatRoleLabel(u.role)}
                          </span>
                          {isAdmin && u.role !== 'admin' && (
                            <button
                              type="button"
                              disabled={updatingRoleId === u.id}
                              onClick={() => handleToggleUserRole(u)}
                              className="px-space-3 py-space-1 rounded-control border border-primary/30 bg-surface-container text-primary font-label text-label-md hover:border-primary disabled:opacity-60 cursor-pointer transition-colors"
                            >
                              {updatingRoleId === u.id
                                ? 'Updating...'
                                : u.role === 'manager'
                                  ? 'Make Normal User'
                                  : 'Make Manager'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}

      <form
        onSubmit={handleSavePreferences}
        className="p-space-6 rounded-card bg-surface-container border border-outline shadow-sm flex flex-col gap-space-4"
      >
        <h2 className="font-title text-title-lg text-primary">Workspace Preferences</h2>
        <AlertBanner variant="success" message={prefsNotice} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-4">
          <label className="flex flex-col gap-space-1">
            <span className="font-label text-label-md text-primary">Default Citation Style</span>
            <select
              value={prefsForm.defaultCitationStyle}
              onChange={(e) =>
                setPrefsForm((f) => ({ ...f, defaultCitationStyle: e.target.value }))
              }
              className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="APA 7">APA 7</option>
              <option value="IEEE">IEEE</option>
              <option value="Chicago">Chicago</option>
              <option value="MLA 9">MLA 9</option>
            </select>
          </label>

          <label className="flex flex-col gap-space-1">
            <span className="font-label text-label-md text-primary">Default Export Format</span>
            <select
              value={prefsForm.defaultExportFormat}
              onChange={(e) =>
                setPrefsForm((f) => ({ ...f, defaultExportFormat: e.target.value }))
              }
              className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="PDF (Scholarly)">PDF (Scholarly)</option>
              <option value="Markdown">Markdown</option>
              <option value="BibTeX">BibTeX</option>
            </select>
          </label>
        </div>

        <label className="flex items-center gap-space-3 cursor-pointer mt-space-1">
          <input
            type="checkbox"
            checked={prefsForm.autoSaveDrafts}
            onChange={(e) => setPrefsForm((f) => ({ ...f, autoSaveDrafts: e.target.checked }))}
            className="w-4 h-4 accent-primary cursor-pointer"
          />
          <span className="font-body text-body-md text-on-surface">
            Automatically save workspace drafts in browser storage
          </span>
        </label>

        <div className="pt-space-2">
          <button
            type="submit"
            className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-md hover:bg-ocean-atlas-hover shadow-sm cursor-pointer transition-all"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {isAuthenticated && !isAdmin && (
        <form
          onSubmit={handleDeleteAccount}
          className="p-space-6 rounded-card bg-surface-container border border-error/30 shadow-sm flex flex-col gap-space-4"
        >
          <div>
            <h2 className="font-title text-title-md text-error">Delete Account</h2>
            <p className="font-body text-body-md text-on-surface-variant mt-space-1">
              Permanently remove your account from ResearchMate.
            </p>
          </div>
          <AlertBanner variant="error" message={deleteError} />
          <div className="flex flex-col sm:flex-row gap-space-3">
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Confirm current password"
              className="flex-1 px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-error"
            />
            <button
              type="submit"
              disabled={deletingAccount}
              className="px-space-4 py-space-2 rounded-control border border-error text-error hover:bg-error-container font-label text-label-md disabled:opacity-60 cursor-pointer shrink-0 transition-colors"
            >
              {deletingAccount ? 'Deleting...' : 'Delete Account'}
            </button>
          </div>
        </form>
      )}

      <section className="p-space-6 rounded-card bg-surface-container border border-error/30 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-space-4">
        <div>
          <h2 className="font-title text-title-md text-error">Reset Workspace</h2>
          <p className="font-body text-body-md text-on-surface-variant mt-space-1">
            Clear your local inquiry, papers, comparison matrix, and draft report.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetWorkspace}
          className="px-space-4 py-space-2 rounded-control border border-error text-error hover:bg-error-container font-label text-label-md cursor-pointer shrink-0 transition-colors"
        >
          Reset Workspace
        </button>
      </section>
    </div>
  );
}
