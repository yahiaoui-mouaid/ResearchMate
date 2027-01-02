import { useState } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  BookOpen,
  GitCompareArrows,
  FileText,
  Settings,
  Menu,
  X,
  ChevronDown,
  LogOut,
  UserCheck,
  User,
  Plus,
} from 'lucide-react';
import { AppRoute, UserProfile } from '../types';
import { LogoPlaque } from './LogoPlaque';
import { ServerStatusIcon } from './ServerStatusIcon';

interface SidebarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onStartNewResearch: () => void;
  user: UserProfile;
  savedCount: number;
  selectedCompareCount: number;
}

const PRIMARY_NAV: Array<{
  route: AppRoute;
  label: string;
  icon: typeof LayoutDashboard;
  matchRoutes?: AppRoute[];
}> = [
  { route: 'overview', label: 'Overview', icon: LayoutDashboard },
  {
    route: 'new-research',
    label: 'Research',
    icon: Sparkles,
    matchRoutes: ['new-research', 'discovery'],
  },
  {
    route: 'library',
    label: 'Library',
    icon: BookOpen,
    matchRoutes: ['library', 'analysis'],
  },
  { route: 'compare', label: 'Compare', icon: GitCompareArrows },
  { route: 'reports', label: 'Reports', icon: FileText },
];

export function Sidebar({
  currentRoute,
  onNavigate,
  onStartNewResearch,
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
    <header className="print-hide sticky top-0 z-40 w-full bg-[#0D2C54]/96 backdrop-blur-md text-on-primary border-b border-brass-astrolabe/30 shadow-md shadow-ocean-atlas/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Crest & Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-3 shrink-0 cursor-pointer group"
        >
          <LogoPlaque compact />
          <div className="flex flex-col text-left">
            <span className="font-headline text-[22px] leading-none font-semibold tracking-tight text-on-primary group-hover:text-brass-astrolabe-soft transition-editorial">
              ResearchMate
            </span>
            <span className="hidden sm:block font-mono text-[10px] tracking-[0.14em] uppercase text-brass-astrolabe/90 mt-0.5">
              Scholarly Atelier
            </span>
          </div>
        </button>

        {/* Center Floating Pill Navigation (Desktop) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/8 border border-white/12"
        >
          {PRIMARY_NAV.map(({ route, label, icon: Icon, matchRoutes }) => {
            const isActive = matchRoutes
              ? matchRoutes.includes(currentRoute)
              : currentRoute === route;
            return (
              <button
                key={route}
                type="button"
                onClick={() => handleNav(route)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-label text-[13px] font-medium transition-editorial cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-ivory text-primary shadow-sm ring-1 ring-brass-astrolabe/60'
                    : 'text-on-primary/80 hover:text-on-primary hover:bg-white/10'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-primary' : 'text-brass-astrolabe/85'
                  }`}
                />
                <span>{label}</span>
                {route === 'library' && savedCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] leading-none tabular-nums ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'bg-white/15 text-on-primary'
                    }`}
                  >
                    {savedCount}
                  </span>
                )}
                {route === 'compare' && selectedCompareCount >= 2 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] leading-none tabular-nums ${
                      isActive
                        ? 'bg-brass-astrolabe text-primary font-semibold'
                        : 'bg-brass-astrolabe/25 text-brass-astrolabe-soft'
                    }`}
                  >
                    {selectedCompareCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setAccountMenuOpen(false);
              onStartNewResearch();
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brass-astrolabe text-primary font-label text-[12px] font-semibold hover:bg-brass-astrolabe-soft transition-editorial shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>New Inquiry</span>
          </button>

          <ServerStatusIcon />

          <button
            type="button"
            onClick={() => handleNav('settings')}
            aria-label="Settings"
            title="Settings"
            className={`hidden md:inline-flex items-center justify-center w-9 h-9 rounded-full border transition-editorial cursor-pointer ${
              currentRoute === 'settings'
                ? 'bg-ivory text-primary border-brass-astrolabe'
                : 'bg-white/8 text-on-primary/85 border-white/12 hover:bg-white/15 hover:text-on-primary'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Account Pill + Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              aria-expanded={accountMenuOpen}
              aria-label="Account menu"
              className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 transition-editorial cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-ocean-atlas-active border border-brass-astrolabe/60 flex items-center justify-center shrink-0">
                {user.initials ? (
                  <span className="font-label text-[11px] font-semibold text-brass-astrolabe">
                    {user.initials}
                  </span>
                ) : (
                  <User className="w-3.5 h-3.5 text-brass-astrolabe" />
                )}
              </span>
              <span className="hidden xl:block max-w-[120px] truncate font-label text-[12px] font-medium text-on-primary">
                {user.name || 'Sign In'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-on-primary/70" />
            </button>

            {accountMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-surface-container-low text-on-surface border border-outline shadow-xl shadow-ocean-atlas/20 p-2 z-50 animate-editorial-in">
                <div className="px-3 py-2.5 border-b border-outline mb-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-primary truncate">
                      {user.name || 'Guest Session'}
                    </p>
                    {user.role && (
                      <span className="px-2 py-0.5 rounded-full bg-brass-astrolabe-soft text-on-warning-container font-mono text-[10px] uppercase">
                        {user.role}
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[11px] text-on-surface-variant truncate mt-0.5">
                    {user.email || 'Not authenticated'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleNav('settings')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-on-surface hover:bg-parchment/70 transition-editorial cursor-pointer"
                >
                  <UserCheck className="w-4 h-4 text-primary" />
                  <span>Profile & Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('auth')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-error hover:bg-error-container/50 transition-editorial cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{user.email ? 'Sign Out / Switch Account' : 'Sign In / Register'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 text-on-primary hover:bg-white/20 transition-editorial cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Down Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-brass-astrolabe/25 bg-[#091E3A] px-4 py-4 flex flex-col gap-1.5 animate-editorial-in">
          {[...PRIMARY_NAV, { route: 'settings' as AppRoute, label: 'Settings', icon: Settings }].map(
            ({ route, label, icon: Icon, matchRoutes }) => {
              const isActive = matchRoutes
                ? matchRoutes.includes(currentRoute)
                : currentRoute === route;
              return (
                <button
                  key={route}
                  type="button"
                  onClick={() => handleNav(route)}
                  className={`flex items-center justify-between px-4 py-2.5 rounded-xl font-label text-[14px] font-medium transition-editorial cursor-pointer ${
                    isActive
                      ? 'bg-ivory text-primary'
                      : 'text-on-primary/85 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </span>
                  {route === 'library' && savedCount > 0 && (
                    <span className="font-mono text-[11px]">{savedCount}</span>
                  )}
                  {route === 'compare' && selectedCompareCount >= 2 && (
                    <span className="font-mono text-[11px]">{selectedCompareCount}</span>
                  )}
                </button>
              );
            }
          )}
        </div>
      )}
    </header>
  );
}
