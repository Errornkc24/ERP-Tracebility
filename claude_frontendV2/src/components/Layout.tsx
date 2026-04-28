import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Search, ShoppingCart, RotateCcw, Filter,
  ChevronLeft, ChevronRight, Bell, Settings, User,
  ShieldCheck, Sun, Moon, Boxes, Sparkles, Command
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

type NavItem = { path: string; label: string; icon: any; hint?: string };

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Analytics',
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard, hint: 'Network overview' },
      { path: '/search', label: 'Search', icon: Search, hint: 'Find any record' },
    ],
  },
  {
    title: 'Processes',
    items: [
      { path: '/modules/o2c', label: 'Order to Cash', icon: ShoppingCart, hint: 'O2C pipeline' },
      { path: '/modules/r2c', label: 'Return to Cash', icon: RotateCcw, hint: 'R2C pipeline' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { path: '/query', label: 'Query Builder', icon: Filter, hint: 'Custom queries' },
    ],
  },
];

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const { theme, toggle } = useTheme();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ color: 'var(--text-primary)' }}>
      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 84 : 210 }}
        transition={{ duration: 0.28, ease: [0.32, 0.72, 0.24, 0.98] }}
        className="relative z-20 flex flex-col shrink-0"
        style={{
          backgroundColor: 'var(--bg-base-2)',
          borderRight: '1px solid var(--border-subtle)',
        }}
      >
        {/* Brand */}
        <div
          className="flex items-center gap-3 px-5 h-[72px]"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="relative shrink-0">
            <div
              className="absolute inset-0 rounded-2xl blur-md opacity-60"
              style={{ background: 'var(--gradient-rail)' }}
            />
            <div
              className="relative w-11 h-11 rounded-2xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-3) 100%)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
              }}
            >
              <Boxes className="w-5 h-5 text-white" strokeWidth={2.4} />
            </div>
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden flex-1 min-w-0"
              >
                <h1
                  className="font-display text-[17px] font-bold tracking-tight whitespace-nowrap leading-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  ERP Trace
                </h1>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <ShieldCheck className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                  <p
                    className="text-[10px] font-mono tracking-wider uppercase"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    Verified Ledger
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nav (grouped) */}
        <nav className="flex-1 py-5 px-3 space-y-6 overflow-y-auto custom-scrollbar">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!collapsed && (
                <div
                  className="px-3 mb-2 text-[10px] font-mono font-semibold uppercase tracking-[0.18em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {group.title}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map(({ path, label, icon: Icon, hint }) => {
                  const isActive = path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(path);
                  return (
                    <Link
                      key={path}
                      to={path}
                      title={collapsed ? label : undefined}
                      className="group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200"
                      style={{
                        color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
                        backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'var(--text-tertiary)';
                        }
                      }}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="active-rail"
                          className="absolute -left-3 top-1/2 -translate-y-1/2 w-[3px] h-7 rounded-r-full"
                          style={{ background: 'var(--gradient-rail)' }}
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-all"
                        style={{
                          backgroundColor: isActive ? 'var(--bg-card)' : 'transparent',
                          border: isActive ? '1px solid var(--border-default)' : '1px solid transparent',
                          color: isActive ? 'var(--accent)' : 'inherit',
                        }}
                      >
                        <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.2 : 1.8} />
                      </div>
                      {!collapsed && (
                        <div className="flex-1 min-w-0">
                          <div className="font-medium leading-tight">{label}</div>
                          {hint && (
                            <div
                              className="text-[10px] leading-tight mt-0.5 truncate"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {hint}
                            </div>
                          )}
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer — collapse + upsell card */}
        <div
          className="p-3 space-y-2"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          {!collapsed && (
            <div
              className="rounded-xl p-3 relative overflow-hidden"
              style={{
                background: 'var(--gradient-hero)',
                border: '1px solid var(--border-default)',
              }}
            >
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent-2)' }} />
                <span
                  className="text-[10px] font-mono font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Live Network
                </span>
              </div>
              <p className="text-[11px] leading-snug" style={{ color: 'var(--text-tertiary)' }}>
                Real-time blockchain validation active
              </p>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex items-center justify-center w-full h-9 rounded-lg transition-all"
            style={{
              backgroundColor: 'var(--bg-hover)',
              color: 'var(--text-tertiary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </motion.aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10 min-w-0">
        {/* Top bar */}
        <header
          className="flex items-center justify-between gap-4 px-6 lg:px-8 h-[72px] transition-all duration-300 shrink-0"
          style={{
            backgroundColor: scrolled ? 'var(--bg-overlay)' : 'transparent',
            backdropFilter: scrolled ? 'blur(20px) saturate(140%)' : 'none',
            WebkitBackdropFilter: scrolled ? 'blur(20px) saturate(140%)' : 'none',
            borderBottom: scrolled ? '1px solid var(--border-subtle)' : '1px solid transparent',
          }}
        >
          {/* Search — distinct pill with kbd hint */}
          <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
            <div className="relative group">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors pointer-events-none"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="text"
                placeholder="Search hash, actor, invoice, record id..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-20 py-2.5 rounded-xl text-sm transition-all focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent)';
                  e.currentTarget.style.boxShadow = '0 0 0 4px var(--accent-ring)';
                  e.currentTarget.style.backgroundColor = 'var(--bg-elevated)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.backgroundColor = 'var(--bg-input)';
                }}
              />
              <kbd
                className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-muted)',
                }}
              >
                <Command className="w-3 h-3" /> K
              </kbd>
            </div>
          </form>

          {/* Right cluster */}
          <div className="flex items-center gap-3">
            {/* Connection chip */}
            <div
              className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-widest"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--border-default)',
                color: 'var(--accent)',
              }}
            >
              <span className="relative flex w-2 h-2">
                <span
                  className="absolute inset-0 rounded-full animate-ping opacity-60"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
                <span
                  className="relative inline-flex rounded-full w-2 h-2"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
              </span>
              Live
            </div>

            {/* Theme toggle — segmented pill */}
            <div
              className="relative flex items-center p-0.5 rounded-full"
              style={{
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <motion.div
                className="absolute top-0.5 bottom-0.5 w-8 rounded-full"
                style={{
                  background: 'linear-gradient(135deg, var(--accent), var(--accent-3))',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                }}
                animate={{ x: theme === 'dark' ? 32 : 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              />
              <button
                onClick={() => theme === 'dark' && toggle()}
                aria-label="Switch to light theme"
                className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                style={{ color: theme === 'light' ? '#fff' : 'var(--text-tertiary)' }}
              >
                <Sun className="w-[15px] h-[15px]" />
              </button>
              <button
                onClick={() => theme === 'light' && toggle()}
                aria-label="Switch to dark theme"
                className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                style={{ color: theme === 'dark' ? '#fff' : 'var(--text-tertiary)' }}
              >
                <Moon className="w-[15px] h-[15px]" />
              </button>
            </div>

            <div
              className="flex items-center gap-1 pl-3 ml-1"
              style={{ borderLeft: '1px solid var(--border-default)' }}
            >
              <IconBtn ariaLabel="Notifications" badge>
                <Bell className="w-[18px] h-[18px]" />
              </IconBtn>
              <IconBtn ariaLabel="Settings">
                <Settings className="w-[18px] h-[18px]" />
              </IconBtn>
              <div
                className="h-9 w-9 rounded-xl flex items-center justify-center cursor-pointer ml-1.5"
                style={{
                  background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-3) 100%)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                }}
                title="Profile"
              >
                <User className="w-[16px] h-[16px] text-white" strokeWidth={2.2} />
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto px-6 lg:px-8 py-6 custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function IconBtn({
  children,
  ariaLabel,
  badge,
}: {
  children: React.ReactNode;
  ariaLabel: string;
  badge?: boolean;
}) {
  return (
    <button
      aria-label={ariaLabel}
      className="relative p-2 rounded-lg transition-all"
      style={{ color: 'var(--text-tertiary)' }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
        e.currentTarget.style.color = 'var(--text-primary)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = 'transparent';
        e.currentTarget.style.color = 'var(--text-tertiary)';
      }}
    >
      {children}
      {badge && (
        <span
          className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
          style={{
            backgroundColor: 'var(--accent-2)',
            boxShadow: '0 0 0 2px var(--bg-base)',
          }}
        />
      )}
    </button>
  );
}
