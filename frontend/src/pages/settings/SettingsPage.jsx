import { useState } from 'react';
import { AlertBanner } from '../../components/ui/AlertBanner';

export function SettingsPage({ user, onUpdateUser, onResetWorkspace }) {
  const [form, setForm] = useState({
    name: user?.name || '',
    institution: user?.institution || '',
    email: user?.email || '',
    defaultCitationStyle: user?.defaultCitationStyle || 'APA 7',
    defaultExportFormat: user?.defaultExportFormat || 'PDF (Scholarly)',
    autoSaveDrafts: Boolean(user?.autoSaveDrafts),
  });
  const [savedNotice, setSavedNotice] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const parts = form.name.trim().split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : (form.name || 'RM').slice(0, 2).toUpperCase();

    onUpdateUser({
      ...user,
      ...form,
      initials,
    });
    setSavedNotice('Workspace settings saved.');
  };

  return (
    <div className="max-w-3xl mx-auto px-space-6 lg:px-space-12 py-space-8 lg:py-space-12 flex flex-col gap-space-6">
      <header className="pb-space-6 border-b border-brass-astrolabe/40">
        <h1 className="font-headline text-headline-lg text-primary">Settings</h1>
        <p className="font-body text-body-md text-on-surface-variant mt-space-1">
          Configure your researcher profile, citation defaults, and local workspace state.
        </p>
      </header>

      <AlertBanner variant="success" message={savedNotice} />

      <form
        onSubmit={handleSubmit}
        className="p-space-6 rounded-card bg-surface-container border border-outline flex flex-col gap-space-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-lg text-primary">Researcher Profile</h2>
          {user?.role && (
            <span className="px-space-3 py-space-1 rounded-sm bg-brass-astrolabe-soft text-warning font-mono text-mono-sm uppercase">
              Role: {user.role}
            </span>
          )}
        </div>

        <label className="flex flex-col gap-space-1">
          <span className="font-label text-label-md text-primary">Full Name</span>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
          />
        </label>

        <label className="flex flex-col gap-space-1">
          <span className="font-label text-label-md text-primary">Institution / Role</span>
          <input
            type="text"
            value={form.institution}
            onChange={(e) => setForm((f) => ({ ...f, institution: e.target.value }))}
            className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
          />
        </label>

        <label className="flex flex-col gap-space-1">
          <span className="font-label text-label-md text-primary">Email</span>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className="px-space-3 py-space-2 rounded-control bg-surface-container-low border border-outline text-body-md text-on-surface focus:outline-none focus:border-primary"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-4">
          <label className="flex flex-col gap-space-1">
            <span className="font-label text-label-md text-primary">Default Citation Style</span>
            <select
              value={form.defaultCitationStyle}
              onChange={(e) => setForm((f) => ({ ...f, defaultCitationStyle: e.target.value }))}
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
              value={form.defaultExportFormat}
              onChange={(e) => setForm((f) => ({ ...f, defaultExportFormat: e.target.value }))}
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
            checked={form.autoSaveDrafts}
            onChange={(e) => setForm((f) => ({ ...f, autoSaveDrafts: e.target.checked }))}
            className="w-4 h-4 accent-primary cursor-pointer"
          />
          <span className="font-body text-body-md text-on-surface">
            Automatically save workspace drafts in browser storage
          </span>
        </label>

        <div className="pt-space-2">
          <button
            type="submit"
            className="px-space-4 py-space-2 rounded-control bg-primary text-on-primary font-label text-label-lg hover:bg-ocean-atlas-hover cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </form>

      <section className="p-space-6 rounded-card bg-surface-container border border-error/30 flex flex-col sm:flex-row sm:items-center justify-between gap-space-4">
        <div>
          <h2 className="font-title text-title-md text-error">Reset Workspace</h2>
          <p className="font-body text-body-md text-on-surface-variant mt-space-1">
            Clear your local inquiry, papers, comparison matrix, and draft report.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetWorkspace}
          className="px-space-4 py-space-2 rounded-control border border-error text-error hover:bg-error-container font-label text-label-md cursor-pointer shrink-0"
        >
          Reset Workspace
        </button>
      </section>
    </div>
  );
}
