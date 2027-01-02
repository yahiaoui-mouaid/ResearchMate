import { useState } from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  BookOpen,
  GitCompareArrows,
  FileText,
  Settings,
  Menu,
  X,
  ChevronsUpDown,
  LogOut,
  UserCheck,
} from 'lucide-react';
import { AppRoute, UserProfile } from '../types';
import { LogoPlaque } from './LogoPlaque';

interface SidebarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user: UserProfile;
  savedCount: number;
  selectedCompareCount: number;
}

const NAV_ITEMS: Array<{
  route: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
  matchRoutes?: AppRoute[];
}> = [
  { route: 'overview', label: 'Overview', icon: LayoutDashboard },
  {
    route: 'new-research',
    label: 'New Research',
    icon: FilePlus2,
    matchRoutes: ['new-research', 'discovery'],
  },
  {
    route: 'library',
    label: 'My Library',
    icon: BookOpen,
    matchRoutes: ['library', 'analysis'],
  },
  { route: 'compare', label: 'Compare Papers', icon: GitCompareArrows },
  { route: 'reports', label: 'Research Reports', icon: FileText },
  { route: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  currentRoute,
  onNavigate,
  user,
  savedCount,
  selectedCompareCount,
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    setAccountMenuOpen(false);
  };

  return (
    <>
      {/* Mobile Top Header (< lg) */}
      <header className="print-hide lg:hidden flex items-center justify-between px-4 py-3 bg-primary text-on-primary border-b border-brass-astrolabe/25 sticky top-0 z-30">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe rounded-md"
        >
          <LogoPlaque compact />
          <span className="font-headline text-[22px] font-semibold text-on-primary whitespace-nowrap">
            ResearchMate
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center w-10 h-10 rounded-md text-on-primary hover:bg-ocean-atlas-hover transition-editorial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Fixed Ocean Atlas Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className={`${
          mobileOpen ? 'flex fixed inset-x-0 top-[64px] bottom-0 z-40' : 'hidden'
        } lg:flex lg:static lg:w-[260px] lg:shrink-0 bg-primary text-on-primary lg:min-h-screen flex-col justify-between border-r border-brass-astrolabe/20 print-hide`}
      >
        <div className="flex flex-col gap-6 p-6 overflow-y-auto">
          {/* Brand Logo Plaque */}
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="hidden lg:block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe rounded-[10px]"
          >
            <LogoPlaque />
          </button>

          {/* Primary Navigation Links */}
          <nav className="flex flex-col gap-1" aria-label="Main workspace sections">
            {NAV_ITEMS.map(({ route, label, icon: Icon, matchRoutes }) => {
              const isActive = matchRoutes
                ? matchRoutes.includes(currentRoute)
                : currentRoute === route;
              return (
                <button
                  key={route}
                  type="button"
                  onClick={() => handleNav(route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex items-center justify-between gap-3 px-3 py-3 rounded-md font-label text-[14px] font-medium transition-editorial text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe whitespace-nowrap ${
                    isActive
                      ? 'bg-ocean-atlas-active text-on-primary'
                      : 'text-on-primary/80 hover:text-on-primary hover:bg-ocean-atlas-hover'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-r-sm bg-brass-astrolabe"
                    />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-brass-astrolabe' : 'text-on-primary/75'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {route === 'library' && savedCount > 0 && (
                    <span className="font-mono text-[11px] tabular-nums text-on-primary/65">
                      {savedCount}
                    </span>
                  )}
                  {route === 'compare' && selectedCompareCount >= 2 && (
                    <span className="font-mono text-[11px] tabular-nums text-brass-astrolabe">
                      {selectedCompareCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Account Controls */}
        <div className="relative p-6 pt-4 border-t border-brass-astrolabe/25">
          {accountMenuOpen && (
            <div className="absolute left-4 right-4 bottom-20 bg-surface-container-low text-on-surface border border-outline rounded-[10px] p-2 shadow-lg z-50">
              <div className="px-3 py-2 border-b border-outline mb-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-primary truncate">{user.name}</p>
                  {user.role && (
                    <span className="px-2 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-mono text-[10px] uppercase">
                      {user.role}
                    </span>
                  )}
                </div>
                <p className="font-mono text-[11px] text-on-surface-variant truncate">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleNav('settings')}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-[13px] font-medium text-on-surface hover:bg-parchment/60 transition-editorial"
              >
                <UserCheck className="w-4 h-4 text-primary" />
                <span>Profile & Preferences</span>
              </button>
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-[13px] font-medium text-error hover:bg-error-container/50 transition-editorial"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out / Account Screen</span>
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="flex items-center gap-3 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe rounded-md"
            >
              <div className="w-9 h-9 rounded-full bg-ocean-atlas-active border border-brass-astrolabe/45 flex items-center justify-center shrink-0">
                <span className="font-label text-[12px] font-medium text-brass-astrolabe">
                  {user.initials}
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-[14px] font-medium text-on-primary truncate">
                  {user.name}
                </span>
                <span className="font-mono text-[11px] text-on-primary/70 truncate">
                  {user.sidebarSubtitle}
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              aria-label="Account controls"
              aria-expanded={accountMenuOpen}
              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-on-primary/75 hover:text-on-primary hover:bg-ocean-atlas-hover transition-editorial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe shrink-0"
            >
              <ChevronsUpDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
