import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Users, UserPlus, X, Loader2 } from 'lucide-react';
import { AuthAccount, CitationStyle, ReadingSurface, UserProfile, UserRole } from '../types';

interface SettingsViewProps {
  user: UserProfile;
  authToken: string | null;
  authAccount: AuthAccount | null;
  onSaveUser: (updated: UserProfile) => void;
  onResetWorkspace: () => void;
  onOpenAuth: () => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'error') => void;
}

export function SettingsView({
  user,
  authToken,
  authAccount,
  onSaveUser,
  onResetWorkspace,
  onOpenAuth,
  onNotify,
}: SettingsViewProps) {
  const [draft, setDraft] = useState<UserProfile>(user);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Role-based User Management state (mirrors Django users/views.py)
  const [teamUsers, setTeamUsers] = useState<AuthAccount[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [newMgrEmail, setNewMgrEmail] = useState('');
  const [newMgrFirst, setNewMgrFirst] = useState('');
  const [newMgrLast, setNewMgrLast] = useState('');
  const [newMgrPassword, setNewMgrPassword] = useState('');
  const [creatingMgr, setCreatingMgr] = useState(false);

  const canManageTeam = Boolean(
    authToken && authAccount && (authAccount.role === 'admin' || authAccount.role === 'manager')
  );
  const isAdmin = Boolean(authToken && authAccount?.role === 'admin');

  const fetchTeamUsers = useCallback(async () => {
    if (!authToken || !canManageTeam) return;
    setLoadingTeam(true);
    try {
      const query = roleFilter !== 'all' ? `?role=${roleFilter}` : '';
      const res = await fetch(`/api/users/${query}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const list = (await res.json()) as AuthAccount[];
        setTeamUsers(Array.isArray(list) ? list : []);
      }
    } catch {
      // Keep UI quiet on transient fetch failure
    } finally {
      setLoadingTeam(false);
    }
  }, [authToken, canManageTeam, roleFilter]);

  useEffect(() => {
    fetchTeamUsers();
  }, [fetchTeamUsers]);

  const handleCreateManager = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !isAdmin) return;
    setCreatingMgr(true);
    try {
      const res = await fetch('/api/users/managers/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          email: newMgrEmail.trim(),
          first_name: newMgrFirst.trim(),
          last_name: newMgrLast.trim(),
          password: newMgrPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const firstErr =
          data.detail ||
          (Array.isArray(data.email) && data.email[0]) ||
          (Array.isArray(data.password) && data.password[0]) ||
          'Unable to create manager.';
        throw new Error(firstErr);
      }
      setNewMgrEmail('');
      setNewMgrFirst('');
      setNewMgrLast('');
      setNewMgrPassword('');
      onNotify(`Created manager account for ${data.email}.`, 'success');
      fetchTeamUsers();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to create manager.', 'error');
    } finally {
      setCreatingMgr(false);
    }
  };

  const handleSwitchRole = async (targetId: number, nextRole: 'normal' | 'manager') => {
    if (!authToken || !isAdmin) return;
    try {
      const res = await fetch(`/api/users/${targetId}/role/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Could not update role.');
      }
      setTeamUsers((prev) => prev.map((u) => (u.id === targetId ? data : u)));
      onNotify(`Updated role for ${data.email} to ${data.role}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update role.', 'error');
    }
  };

  const handleSave = async () => {
    const parts = draft.name.replace(/^Dr\.\s+/i, '').trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : draft.name.slice(0, 2).toUpperCase() || 'RM';
    const sidebarSubtitle = draft.institution.split('—')[0].trim().slice(0, 24) || 'Researcher';

    if (authToken && authAccount) {
      try {
        await fetch('/api/auth/users/me/', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            first_name: parts[0] || draft.name,
            last_name: parts.slice(1).join(' '),
          }),
        });
      } catch {
        // Local preferences still save below
      }
    }

    onSaveUser({
      ...draft,
      initials,
      sidebarSubtitle,
    });
    onNotify('Profile and workspace preferences saved.', 'success');
  };

  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-12 py-8 lg:py-12 flex flex-col gap-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-brass-astrolabe/40">
        <div className="flex flex-col gap-2">
          <h1 className="font-headline text-[32px] lg:text-[36px] leading-[1.16] font-semibold text-primary">
            Settings & Profile
          </h1>
          <p className="font-body text-[16px] text-walnut-desk">
            Manage your academic identity, citation preferences, team roles, and account security.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center justify-center px-4 py-3 rounded-md bg-primary text-on-primary font-label text-[14px] font-medium hover:bg-ocean-atlas-hover transition-editorial shrink-0 whitespace-nowrap"
        >
          Save Preferences
        </button>
      </header>

      {/* 1. Personal Information */}
      <section className="bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-[22px] font-semibold text-primary">
            Personal Information
          </h2>
          {authAccount ? (
            <span className="px-2.5 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-mono text-[11px] uppercase">
              Role: {authAccount.role}
            </span>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="font-label text-[12px] font-medium text-primary underline"
            >
              Sign in with JWT account
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-name" className="font-label text-[12px] font-medium text-on-surface">
              Full Name
            </label>
            <input
              id="set-name"
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-inst" className="font-label text-[12px] font-medium text-on-surface">
              Institution
            </label>
            <input
              id="set-inst"
              type="text"
              value={draft.institution}
              onChange={(e) => setDraft({ ...draft, institution: e.target.value })}
              className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-email" className="font-label text-[12px] font-medium text-on-surface">
              Institutional Email
            </label>
            <input
              id="set-email"
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-orcid" className="font-label text-[12px] font-medium text-on-surface">
              ORCID iD
            </label>
            <input
              id="set-orcid"
              type="text"
              value={draft.orcid}
              onChange={(e) => setDraft({ ...draft, orcid: e.target.value })}
              className="px-3 py-2 rounded-md bg-surface-container border border-outline font-mono text-[13px] text-on-surface focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      </section>

      {/* Role-Based Team Management (Admin & Manager only) */}
      {canManageTeam && (
        <section className="bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <h2 className="font-headline text-[22px] font-semibold text-primary">
                {isAdmin ? 'User & Role Management' : 'Managed Researchers'}
              </h2>
            </div>
            {isAdmin && (
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                aria-label="Filter users by role"
                className="px-3 py-1.5 rounded-md bg-surface-container border border-outline font-label text-[12px] text-primary"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="manager">Managers</option>
                <option value="normal">Normal Users</option>
              </select>
            )}
          </div>

          {loadingTeam ? (
            <div className="flex items-center gap-2 text-[13px] text-walnut-desk py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading users...</span>
            </div>
          ) : teamUsers.length === 0 ? (
            <p className="font-body text-[14px] text-on-surface-variant">
              No users match this view yet.
            </p>
          ) : (
            <div className="overflow-x-auto border border-outline rounded-md bg-surface-container">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline font-label text-[11px] text-on-surface-variant">
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">Role</th>
                    {isAdmin && <th className="py-2.5 px-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  {teamUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 px-3 font-mono text-[12px] text-primary">{u.email}</td>
                      <td className="py-2.5 px-3 text-on-surface">
                        {`${u.first_name} ${u.last_name}`.trim() || '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] uppercase text-walnut-desk">
                        {u.role}
                      </td>
                      {isAdmin && (
                        <td className="py-2.5 px-3 text-right">
                          {u.role === 'admin' ? (
                            <span className="font-mono text-[11px] text-on-surface-variant">
                              Locked (single admin)
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleSwitchRole(u.id, u.role === 'normal' ? 'manager' : 'normal')
                              }
                              className="px-2.5 py-1 rounded-md border border-primary/30 text-primary font-label text-[11px] font-medium hover:border-primary"
                            >
                              {u.role === 'normal' ? 'Promote to Manager' : 'Set as Normal'}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {isAdmin && (
            <form
              onSubmit={handleCreateManager}
              className="pt-4 border-t border-outline flex flex-col gap-3"
            >
              <div className="flex items-center gap-2 font-label text-[13px] font-medium text-primary">
                <UserPlus className="w-4 h-4 text-brass-astrolabe" />
                <span>Create Manager Account (Admin Only)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <input
                  type="email"
                  required
                  placeholder="manager@domain.edu"
                  value={newMgrEmail}
                  onChange={(e) => setNewMgrEmail(e.target.value)}
                  className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[13px]"
                />
                <input
                  type="text"
                  placeholder="First name"
                  value={newMgrFirst}
                  onChange={(e) => setNewMgrFirst(e.target.value)}
                  className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[13px]"
                />
                <input
                  type="text"
                  placeholder="Last name"
                  value={newMgrLast}
                  onChange={(e) => setNewMgrLast(e.target.value)}
                  className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[13px]"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Password (8+ chars)"
                  value={newMgrPassword}
                  onChange={(e) => setNewMgrPassword(e.target.value)}
                  className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[13px]"
                />
              </div>
              <button
                type="submit"
                disabled={creatingMgr}
                className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary font-label text-[12px] font-medium hover:bg-ocean-atlas-hover disabled:opacity-60"
              >
                {creatingMgr && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Create Manager</span>
              </button>
            </form>
          )}
        </section>
      )}

      {/* 2. Research & Appearance Preferences */}
      <section className="bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-6">
        <h2 className="font-headline text-[22px] font-semibold text-primary">
          Research & Appearance Preferences
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-citation" className="font-label text-[12px] font-medium text-on-surface">
              Default Citation Style
            </label>
            <select
              id="set-citation"
              value={draft.citationStyle}
              onChange={(e) =>
                setDraft({ ...draft, citationStyle: e.target.value as CitationStyle })
              }
              className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="APA 7th Edition">APA 7th Edition</option>
              <option value="Chicago (Notes & Bibliography)">Chicago (Notes & Bibliography)</option>
              <option value="MLA 9th Edition">MLA 9th Edition</option>
              <option value="IEEE">IEEE</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="set-theme" className="font-label text-[12px] font-medium text-on-surface">
              Reading Surface
            </label>
            <select
              id="set-theme"
              value={draft.readingSurface}
              onChange={(e) => {
                const surface = e.target.value as ReadingSurface;
                setDraft({ ...draft, readingSurface: surface });
                onSaveUser({ ...draft, readingSurface: surface });
              }}
              className="px-3 py-2 rounded-md bg-surface-container border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
            >
              <option value="parchment">Warm Parchment (Default)</option>
              <option value="ivory">High-Clarity Ivory</option>
            </select>
          </div>
        </div>
      </section>

      {/* 3. Notifications */}
      <section className="bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-4">
        <h2 className="font-headline text-[22px] font-semibold text-primary">Notifications</h2>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span className="font-body text-[14px] text-on-surface">
            Notify when paper AI analysis completes
          </span>
          <input
            type="checkbox"
            checked={draft.notifyAnalysisComplete}
            onChange={(e) => setDraft({ ...draft, notifyAnalysisComplete: e.target.checked })}
            className="w-4 h-4 rounded-sm accent-primary"
          />
        </label>
        <label className="flex items-center justify-between gap-4 pt-3 border-t border-outline cursor-pointer">
          <span className="font-body text-[14px] text-on-surface">
            Weekly digest of new citations in tracked topics
          </span>
          <input
            type="checkbox"
            checked={draft.notifyWeeklyDigest}
            onChange={(e) => setDraft({ ...draft, notifyWeeklyDigest: e.target.checked })}
            className="w-4 h-4 rounded-sm accent-primary"
          />
        </label>
      </section>

      {/* 4. Security & Account Management */}
      <section className="bg-surface-container-low border border-outline rounded-[10px] p-6 flex flex-col gap-4">
        <h2 className="font-headline text-[22px] font-semibold text-primary">
          Security & Account Management
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-label text-[14px] font-medium text-primary">
              Two-Factor Authentication (2FA)
            </span>
            <span className="font-body text-[14px] text-on-surface-variant">
              {draft.twoFactorEnabled
                ? 'Enabled via institutional authenticator'
                : 'Currently disabled'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSecurityModal(true)}
            className="px-4 py-2 rounded-md bg-surface-container border border-primary/30 font-label text-[12px] font-medium text-primary hover:border-primary transition-editorial"
          >
            Manage Security
          </button>
        </div>
        <div className="pt-4 border-t border-outline flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-label text-[14px] font-medium text-error">
              Delete Research Account
            </span>
            <span className="font-body text-[14px] text-on-surface-variant">
              Permanently remove saved papers and generated reports from this browser workspace.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 rounded-md bg-error-container text-on-error-container font-label text-[12px] font-medium hover:opacity-90 transition-editorial"
          >
            Delete Account
          </button>
        </div>
      </section>

      {/* Security Modal */}
      {showSecurityModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface-container-low border border-outline rounded-[12px] max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-success" />
                <h3 className="font-headline text-[22px] font-semibold text-primary">
                  Security Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSecurityModal(false)}
                aria-label="Close security dialog"
                className="p-1 text-on-surface-variant hover:text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="flex items-center justify-between gap-3 py-3 border-y border-outline cursor-pointer">
              <span className="text-[14px] text-on-surface">
                Require institutional 2FA authenticator
              </span>
              <input
                type="checkbox"
                checked={draft.twoFactorEnabled}
                onChange={(e) => {
                  const next = { ...draft, twoFactorEnabled: e.target.checked };
                  setDraft(next);
                  onSaveUser(next);
                }}
                className="w-4 h-4 accent-primary"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setShowSecurityModal(false);
                onNotify('Security configuration updated.', 'success');
              }}
              className="self-end px-4 py-2 rounded-md bg-primary text-on-primary text-[13px] font-medium"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface-container-low border border-outline rounded-[12px] max-w-md w-full p-6 flex flex-col gap-4">
            <h3 className="font-headline text-[22px] font-semibold text-error">
              Reset Research Workspace?
            </h3>
            <p className="text-[14px] text-on-surface-variant">
              This will clear local customizations, saved papers, and reports stored in your browser and return to the sign-in screen.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-md border border-outline text-on-surface text-[13px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  onResetWorkspace();
                }}
                className="px-4 py-2 rounded-md bg-error text-on-primary text-[13px] font-medium"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
