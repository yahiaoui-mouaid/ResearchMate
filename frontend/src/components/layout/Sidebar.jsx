import { Logo } from '../ui/Logo';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'dashboard' },
  { id: 'new-research', label: 'New Research', icon: 'edit_document' },
  { id: 'library', label: 'My Library', icon: 'menu_book' },
  { id: 'compare', label: 'Compare Papers', icon: 'compare_arrows' },
  { id: 'reports', label: 'Research Reports', icon: 'description' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export function Sidebar({
  activeView,
  onNavigate,
  user,
  mobileOpen,
  onToggleMobile,
  onCloseMobile,
}) {
  const effectiveActive =
    activeView === 'discovery' || activeView === 'analysis' ? 'new-research' : activeView;

  const handleNav = (id) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      <header className="lg:hidden flex items-center justify-between px-space-4 py-space-3 bg-primary text-on-primary border-b border-brass-astrolabe/25 no-print">
        <div className="flex items-center gap-space-3">
          <div className="bg-ivory rounded-control p-space-1 flex items-center justify-center">
            <Logo compact />
          </div>
          <span className="font-headline text-headline-sm text-on-primary">ResearchMate</span>
        </div>
        <button
          type="button"
          onClick={onToggleMobile}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center w-10 h-10 rounded-control text-on-primary hover:bg-ocean-atlas-hover cursor-pointer"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            {mobileOpen ? 'close' : 'menu'}
          </span>
        </button>
      </header>

      <aside
        aria-label="Primary Navigation"
        className={`${
          mobileOpen ? 'flex' : 'hidden'
        } lg:flex lg:w-[260px] lg:shrink-0 bg-gradient-to-b from-[#0D2C54] via-[#0B2547] to-[#081C36] text-on-primary lg:min-h-screen flex-col justify-between border-r border-brass-astrolabe/25 shadow-lg shadow-ocean-atlas/15 no-print`}
      >
        <div className="flex flex-col gap-space-6 p-space-6">
          <button
            type="button"
            onClick={() => handleNav('new-research')}
            className="bg-ivory rounded-card p-space-4 border border-brass-astrolabe/40 shadow-sm hover:shadow-md flex items-center justify-center cursor-pointer hover:opacity-95 transition-all duration-150"
          >
            <Logo />
          </button>

          <nav className="flex flex-col gap-space-1" aria-label="Main workspace sections">
            {NAV_ITEMS.map((item) => {
              const isActive = effectiveActive === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex items-center gap-space-3 px-space-3 py-space-3 rounded-control font-label text-label-lg transition-all duration-150 ease-out text-left w-full whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-ocean-atlas-active/95 text-on-primary shadow-xs ring-1 ring-brass-astrolabe/25'
                      : 'text-on-primary/80 hover:text-on-primary hover:bg-ocean-atlas-hover/80'
                  }`}
                >
                  {isActive && (
                    <span
                      className="absolute left-0 top-space-2 bottom-space-2 w-1 rounded-r-sm bg-brass-astrolabe"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`material-symbols-outlined text-[20px] shrink-0 ${
                      isActive ? 'text-brass-astrolabe' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-space-6 pt-space-4 border-t border-brass-astrolabe/25 flex items-center justify-between gap-space-3">
          <button
            type="button"
            onClick={() => handleNav('settings')}
            className="flex items-center gap-space-3 min-w-0 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-ocean-atlas-active border border-brass-astrolabe/50 shadow-xs flex items-center justify-center shrink-0">
              {user.initials ? (
                <span className="font-label text-label-md text-brass-astrolabe">
                  {user.initials}
                </span>
              ) : (
                <span
                  className="material-symbols-outlined text-[18px] text-brass-astrolabe"
                  aria-hidden="true"
                >
                  person
                </span>
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-on-primary truncate">{user.name}</span>
              <span className="font-mono text-mono-sm text-on-primary/70 truncate">
                {user.institution}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => handleNav('auth')}
            aria-label="Account sign in view"
            title="Switch account"
            className="inline-flex items-center justify-center w-8 h-8 rounded-control text-on-primary/75 hover:text-on-primary hover:bg-ocean-atlas-hover shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              unfold_more
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
