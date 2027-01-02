import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  UserPlus,
  X,
  Loader2,
  User,
  Sliders,
  Lock,
  Save,
  LogIn,
} from 'lucide-react';
import { AuthAccount, CitationStyle, ReadingSurface, UserProfile, UserRole } from '../types';
import { apiUrl } from '../config/api';

type SettingsTab = 'profile' | 'team' | 'preferences' | 'security';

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
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [draft, setDraft] = useState<UserProfile>(user);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [teamUsers, setTeamUsers] = useState<AuthAccount[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [newMgrEmail, setNewMgrEmail] = useState('');
  const [newMgrFirst, setNewMgrFirst] = useState('');
  const [newMgrLast, setNewMgrLast] = useState('');
  const [newMgrPassword, setNewMgrPassword] = useState('');
  const [creatingMgr, setCreatingMgr] = useState(false);

  useEffect(() => {
    setDraft(user);
  }, [user]);

  const canManageTeam = Boolean(
    authToken && authAccount && (authAccount.role === 'admin' || authAccount.role === 'manager')
  );
  const isAdmin = Boolean(authToken && authAccount?.role === 'admin');

  const fetchTeamUsers = useCallback(async () => {
    if (!authToken || !canManageTeam) return;
    setLoadingTeam(true);
    try {
      const query = roleFilter !== 'all' ? `?role=${roleFilter}` : '';
      const res = await fetch(apiUrl(`/api/users/${query}`), {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const list = (await res.json()) as AuthAccount[];
        setTeamUsers(Array.isArray(list) ? list : []);
      }
    } catch {
      // Quiet fallback on transient fetch failure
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
      const res = await fetch(apiUrl('/api/users/managers/'), {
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
      const res = await fetch(apiUrl(`/api/users/${targetId}/role/`), {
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
    const parts = draft.name.replace(/^Dr\.\s+/i, '').trim().split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : draft.name.slice(0, 2).toUpperCase() || '';
    const sidebarSubtitle = draft.institution.split('—')[0].trim().slice(0, 24) || '';

    if (authToken && authAccount) {
      try {
        await fetch(apiUrl('/api/auth/users/me/'), {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            first_name: parts[0] || draft.name,
            last_name: parts.slice(1).join(' '),
            email: draft.email,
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

  const navTabs: Array<{ id: SettingsTab; label: string; icon: typeof User; hidden?: boolean }> = [
    { id: 'profile', label: 'Identity', icon: User },
    { id: 'team', label: 'Team & Roles', icon: Users, hidden: !canManageTeam },
    { id: 'preferences', label: 'Preferences', icon: Sliders },
    { id: 'security', label: 'Security', icon: Lock },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Studio Header */}
      <header className="surface-ivory rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t-4 border-t-brass-astrolabe">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-walnut-desk">
            Workspace Configuration
          </span>
          <h1 className="font-headline text-[34px] leading-tight font-semibold text-primary mt-0.5">
            Settings & Profile
          </h1>
          <p className="font-body text-[14.5px] text-on-surface-variant mt-1">
            Manage your scholarly identity, team roles, citation defaults, and account controls.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-[13px] font-semibold hover:bg-ocean-atlas-hover transition-editorial cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Save className="w-4 h-4 text-brass-astrolabe" />
          <span>Save Changes</span>
        </button>
      </header>

      {/* Tabbed Settings Shell */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Vertical Pill Navigation (3 cols) */}
        <nav className="md:col-span-3 surface-paper rounded-3xl p-3 flex md:flex-col gap-1 overflow-x-auto">
          {navTabs
            .filter((t) => !t.hidden)
            .map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl font-label text-[13px] font-semibold transition-editorial cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-low'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-brass-astrolabe' : ''}`} />
                  <span>{label}</span>
                </button>
              );
            })}
        </nav>

        {/* Right Active Tab Panel (9 cols) */}
        <div className="md:col-span-9 flex flex-col gap-6">
          {activeTab === 'profile' && (
            <section className="surface-paper rounded-3xl p-6 sm:p-7 flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline">
                <div>
                  <h2 className="font-headline text-[24px] font-semibold text-primary">
                    Academic Identity
                  </h2>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    Synced with your Django + Djoser user profile when signed in.
                  </p>
                </div>
                {authAccount ? (
                  <span className="px-3 py-1 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-mono text-[11px] uppercase font-semibold">
                    Role: {authAccount.role}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary/10 text-primary font-label text-[12px] font-semibold hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In with JWT</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">
                    Full Name
                  </span>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder="Enter your name"
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">
                    Institution
                  </span>
                  <input
                    type="text"
                    value={draft.institution}
                    onChange={(e) => setDraft({ ...draft, institution: e.target.value })}
                    placeholder="University or lab"
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">
                    Institutional Email
                  </span>
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    placeholder="researcher@institution.edu"
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[14px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">ORCID iD</span>
                  <input
                    type="text"
                    value={draft.orcid}
                    onChange={(e) => setDraft({ ...draft, orcid: e.target.value })}
                    placeholder="0000-0000-0000-0000"
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline font-mono text-[13px] text-on-surface focus:outline-none focus:border-primary"
                  />
                </label>
              </div>
            </section>
          )}

          {activeTab === 'team' && canManageTeam && (
            <section className="surface-paper rounded-3xl p-6 sm:p-7 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline">
                <div>
                  <h2 className="font-headline text-[24px] font-semibold text-primary">
                    {isAdmin ? 'User & Role Management' : 'Managed Researchers'}
                  </h2>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {isAdmin
                      ? 'Create Manager accounts and assign roles across the workspace.'
                      : 'View normal researcher accounts.'}
                  </p>
                </div>
                {isAdmin && (
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                    aria-label="Filter users by role"
                    className="px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline font-label text-[12px] font-semibold text-primary"
                  >
                    <option value="all">All Roles</option>
                    <option value="admin">Admin</option>
                    <option value="manager">Managers</option>
                    <option value="normal">Normal Users</option>
                  </select>
                )}
              </div>

              {loadingTeam ? (
                <div className="flex items-center gap-2 text-[13px] text-walnut-desk py-4">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading users...</span>
                </div>
              ) : teamUsers.length === 0 ? (
                <p className="font-body text-[13.5px] text-on-surface-variant py-4">
                  No users match this filter.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {teamUsers.map((u) => (
                    <div
                      key={u.id}
                      className="p-4 rounded-2xl bg-surface-container-low border border-outline flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-title text-[14px] font-semibold text-primary truncate">
                          {`${u.first_name} ${u.last_name}`.trim() || u.email}
                        </p>
                        <p className="font-mono text-[11.5px] text-on-surface-variant truncate">
                          {u.email}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-container border border-outline font-mono text-[10.5px] uppercase text-walnut-desk">
                          {u.role}
                        </span>
                        {isAdmin &&
                          (u.role === 'admin' ? (
                            <span className="font-mono text-[10.5px] text-on-surface-variant">
                              Single Admin
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleSwitchRole(u.id, u.role === 'normal' ? 'manager' : 'normal')
                              }
                              className="px-3 py-1 rounded-full bg-surface-container border border-primary/35 text-primary font-label text-[11.5px] font-semibold hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
                            >
                              {u.role === 'normal' ? 'Promote to Manager' : 'Set as Normal'}
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isAdmin && (
                <form
                  onSubmit={handleCreateManager}
                  className="pt-5 border-t border-outline flex flex-col gap-3"
                >
                  <div className="flex items-center gap-2 font-label text-[13px] font-semibold text-primary">
                    <UserPlus className="w-4 h-4 text-brass-astrolabe" />
                    <span>Create Manager Account</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="email"
                      required
                      placeholder="manager@domain.edu"
                      value={newMgrEmail}
                      onChange={(e) => setNewMgrEmail(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[13px]"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      placeholder="Password (8+ chars)"
                      value={newMgrPassword}
                      onChange={(e) => setNewMgrPassword(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[13px]"
                    />
                    <input
                      type="text"
                      placeholder="First name"
                      value={newMgrFirst}
                      onChange={(e) => setNewMgrFirst(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[13px]"
                    />
                    <input
                      type="text"
                      placeholder="Last name"
                      value={newMgrLast}
                      onChange={(e) => setNewMgrLast(e.target.value)}
                      className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[13px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={creatingMgr}
                    className="self-start inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary text-on-primary font-label text-[12.5px] font-semibold hover:bg-ocean-atlas-hover disabled:opacity-60 cursor-pointer"
                  >
                    {creatingMgr && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Create Manager</span>
                  </button>
                </form>
              )}
            </section>
          )}

          {activeTab === 'preferences' && (
            <section className="surface-paper rounded-3xl p-6 sm:p-7 flex flex-col gap-6">
              <div className="pb-4 border-b border-outline">
                <h2 className="font-headline text-[24px] font-semibold text-primary">
                  Reading & Citation Preferences
                </h2>
                <p className="font-body text-[13px] text-on-surface-variant">
                  Customize surface tone, bibliographic style, and workspace alerts.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">
                    Default Citation Style
                  </span>
                  <select
                    value={draft.citationStyle}
                    onChange={(e) =>
                      setDraft({ ...draft, citationStyle: e.target.value as CitationStyle })
                    }
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[14px]"
                  >
                    <option value="APA 7th Edition">APA 7th Edition</option>
                    <option value="Chicago (Notes & Bibliography)">
                      Chicago (Notes & Bibliography)
                    </option>
                    <option value="MLA 9th Edition">MLA 9th Edition</option>
                    <option value="IEEE">IEEE</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] font-semibold text-primary">
                    Reading Surface
                  </span>
                  <select
                    value={draft.readingSurface}
                    onChange={(e) => {
                      const surface = e.target.value as ReadingSurface;
                      setDraft({ ...draft, readingSurface: surface });
                      onSaveUser({ ...draft, readingSurface: surface });
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline text-[14px]"
                  >
                    <option value="parchment">Warm Parchment (Default)</option>
                    <option value="ivory">High-Clarity Ivory</option>
                  </select>
                </label>
              </div>

              <div className="pt-4 border-t border-outline flex flex-col gap-3">
                <label className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-surface-container-low border border-outline cursor-pointer">
                  <span className="font-body text-[13.5px] text-on-surface">
                    Notify when paper AI analysis completes
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.notifyAnalysisComplete}
                    onChange={(e) =>
                      setDraft({ ...draft, notifyAnalysisComplete: e.target.checked })
                    }
                    className="w-4 h-4 accent-primary"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-surface-container-low border border-outline cursor-pointer">
                  <span className="font-body text-[13.5px] text-on-surface">
                    Weekly digest of new citations in tracked topics
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.notifyWeeklyDigest}
                    onChange={(e) => setDraft({ ...draft, notifyWeeklyDigest: e.target.checked })}
                    className="w-4 h-4 accent-primary"
                  />
                </label>
              </div>
            </section>
          )}

          {activeTab === 'security' && (
            <section className="surface-paper rounded-3xl p-6 sm:p-7 flex flex-col gap-5">
              <div className="pb-4 border-b border-outline">
                <h2 className="font-headline text-[24px] font-semibold text-primary">
                  Security & Workspace Reset
                </h2>
                <p className="font-body text-[13px] text-on-surface-variant">
                  Configure authentication protection or clear local workspace data.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-surface-container-low border border-outline flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-label text-[14px] font-semibold text-primary">
                    Two-Factor Authentication (2FA)
                  </p>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {draft.twoFactorEnabled
                      ? 'Enabled via institutional authenticator'
                      : 'Currently disabled'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSecurityModal(true)}
                  className="px-4 py-2 rounded-full bg-surface-container border border-primary/35 font-label text-[12px] font-semibold text-primary hover:bg-primary hover:text-on-primary transition-editorial cursor-pointer"
                >
                  Manage 2FA
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-error-container/30 border border-error/30 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-label text-[14px] font-semibold text-error">
                    Reset Research Workspace
                  </p>
                  <p className="font-body text-[13px] text-on-surface-variant">
                    Sign out and clear local papers, comparisons, and draft reports from browser storage.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="px-4 py-2 rounded-full bg-error text-on-primary font-label text-[12px] font-semibold hover:opacity-90 transition-editorial cursor-pointer"
                >
                  Reset Workspace
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Security Modal */}
      {showSecurityModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0D2C54]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="surface-ivory rounded-3xl max-w-md w-full p-6 flex flex-col gap-4 animate-editorial-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-success" />
                <h3 className="font-headline text-[24px] font-semibold text-primary">
                  Security Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSecurityModal(false)}
                aria-label="Close security dialog"
                className="p-1.5 rounded-full text-on-surface-variant hover:text-primary cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="flex items-center justify-between gap-3 py-3 border-y border-outline cursor-pointer">
              <span className="text-[13.5px] text-on-surface">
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
              className="self-end px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0D2C54]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="surface-ivory rounded-3xl max-w-md w-full p-6 flex flex-col gap-4 animate-editorial-in">
            <h3 className="font-headline text-[24px] font-semibold text-error">
              Reset Research Workspace?
            </h3>
            <p className="text-[13.5px] text-on-surface-variant">
              This clears local customizations, saved papers, and draft reports stored in your browser and returns to the sign-in screen.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-full border border-outline text-on-surface text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  onResetWorkspace();
                }}
                className="px-5 py-2 rounded-full bg-error text-on-primary text-[13px] font-semibold cursor-pointer"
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
