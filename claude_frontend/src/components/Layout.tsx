import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Search, ShoppingCart, RotateCcw, Filter,
  ChevronLeft, ChevronRight, Bell, Settings, User,
  Sun, Moon, Command, Slash
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

type NavItem = { path: string; label: string; icon: any; tag?: string };

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Analytics',
    items: [
      { path: '/', label: 'Dashboard', icon: LayoutDashboard, tag: '01' },
      { path: '/search', label: 'Search', icon: Search, tag: '02' },
    ],
  },
  {
    title: 'Processes',
    items: [
      { path: '/modules/o2c', label: 'Order to Cash', icon: ShoppingCart, tag: '03' },
      { path: '/modules/r2c', label: 'Return to Cash', icon: RotateCcw, tag: '04' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { path: '/query', label: 'Query Builder', icon: Filter, tag: '05' },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/search': 'Search',
  '/query': 'Query Builder',
};

function getCrumb(pathname: string): string {
  if (pathname.startsWith('/modules/o2c')) return 'Order to Cash';
  if (pathname.startsWith('/modules/r2c')) return 'Return to Cash';
  if (pathname.startsWith('/records/')) return 'Record Detail';
  if (pathname.startsWith('/actors/')) return 'Actor Profile';
  return PAGE_TITLES[pathname] || 'Dashboard';
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const { theme, toggle } = useTheme();

  useEffect(() => {
    const main = document.getElementById('main-scroll');
    if (!main) return;
    const handleScroll = () => setScrolled(main.scrollTop > 12);
    main.addEventListener('scroll', handleScroll);
    return () => main.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const crumb = getCrumb(location.pathname);

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ color: 'var(--text-primary)' }}>
      {/* Sidebar — flat editorial */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 72 : 200 }}
        transition={{ duration: 0.24, ease: [0.32, 0.72, 0.24, 0.98] }}
        className="relative z-20 flex flex-col shrink-0"
        style={{
          backgroundColor: 'var(--bg-base-2)',
          borderRight: '1px solid var(--rule)',
        }}
      >
        {/* Brand */}
        <div
          className="flex items-center gap-3 px-5 h-[64px]"
          style={{ borderBottom: '1px solid var(--rule)' }}
        >
          <div
            className="w-8 h-8 flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-base)',
              borderRadius: '4px',
            }}
          >
            <span className="font-display text-[18px] font-bold leading-none italic">E</span>
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden flex-1 min-w-0"
              >
                <div
                  className="font-display text-[18px] leading-none whitespace-nowrap"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Erp <span className="italic" style={{ color: 'var(--accent)' }}>Trace</span>
                </div>
                <div
                  className="text-[9px] font-mono font-semibold uppercase tracking-[0.22em] mt-1.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Ledger / v.01
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto custom-scrollbar">
          {NAV_GROUPS.map((group, gi) => (
            <div key={group.title} className={gi > 0 ? 'mt-5 pt-5' : ''} style={{ borderTop: gi > 0 ? '1px solid var(--rule)' : 'none' }}>
              {!collapsed && (
                <div
                  className="px-5 mb-2 flex items-center gap-2 label-tag"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>{group.title}</span>
                  <span className="flex-1 h-px" style={{ backgroundColor: 'var(--rule)' }} />
                </div>
              )}
              <div className="px-2">
                {group.items.map(({ path, label, icon: Icon, tag }) => {
                  const isActive = path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(path);
                  return (
                    <Link
                      key={path}
                      to={path}
                      title={collapsed ? label : undefined}
                      className="group relative flex items-center gap-3 px-3 py-2 text-[13px] transition-colors duration-150"
                      style={{
                        color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
                        backgroundColor: isActive ? 'var(--bg-selected)' : 'transparent',
                        borderRadius: '4px',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <Icon
                        className="w-[16px] h-[16px] shrink-0"
                        strokeWidth={isActive ? 2 : 1.6}
                        style={{ color: isActive ? 'var(--accent)' : 'inherit' }}
                      />
                      {!collapsed && (
                        <>
                          <span className="font-medium tracking-tight">{label}</span>
                          <span
                            className="ml-auto text-[10px] font-mono"
                            style={{ color: isActive ? 'var(--text-tertiary)' : 'var(--text-muted)' }}
                          >
                            {tag}
                          </span>
                        </>
                      )}
                      {isActive && (
                        <motion.div
                          layoutId="active-mark"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2px]"
                          style={{ backgroundColor: 'var(--accent)' }}
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3" style={{ borderTop: '1px solid var(--rule)' }}>
          {!collapsed && (
            <div
              className="px-2 py-2.5 mb-2 flex items-center justify-between"
              style={{ fontSize: '10px' }}
            >
              <span className="font-mono uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Network
              </span>
              <span className="flex items-center gap-1.5 font-mono font-semibold" style={{ color: 'var(--pos)' }}>
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{ backgroundColor: 'var(--pos)' }}
                />
                ONLINE
              </span>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex items-center justify-center w-full h-8 transition-colors"
            style={{
              backgroundColor: 'var(--bg-hover)',
              color: 'var(--text-tertiary)',
              border: '1px solid var(--rule)',
              borderRadius: '4px',
            }}
          >
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>
      </motion.aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10 min-w-0">
        {/* Top bar — split into two thin rails */}
        <header
          className="shrink-0"
          style={{
            backgroundColor: scrolled ? 'var(--bg-overlay)' : 'var(--bg-base)',
            backdropFilter: scrolled ? 'blur(12px)' : 'none',
            WebkitBackdropFilter: scrolled ? 'blur(12px)' : 'none',
            borderBottom: '1px solid var(--rule)',
            transition: 'background-color 200ms ease',
          }}
        >
          {/* Rail 1 — breadcrumb + status + actions */}
          <div
            className="flex items-center justify-between gap-4 px-6 lg:px-8 h-[36px]"
            style={{ borderBottom: '1px solid var(--rule)' }}
          >
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <span>Erp.Trace</span>
              <Slash className="w-3 h-3" />
              <span style={{ color: 'var(--text-secondary)' }}>{crumb}</span>
            </div>
            <div className="flex items-center gap-4 text-[10px] font-mono uppercase tracking-widest" style={{ color: 'var(--text-tertiary)' }}>
              <span className="hidden md:inline-flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full" style={{ backgroundColor: 'var(--pos)' }} />
                LIVE
              </span>
              <span className="hidden md:inline">{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>
          </div>

          {/* Rail 2 — search + actions */}
          <div className="flex items-center justify-between gap-4 px-6 lg:px-8 h-[60px]">
            <form onSubmit={handleSearch} className="flex-1 max-w-2xl">
              <div className="relative group">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  placeholder="Search hash, actor, invoice, record id"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-20 py-2 text-[13px] transition-all focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                    borderRadius: '4px',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent)';
                    e.currentTarget.style.boxShadow = '0 0 0 3px var(--accent-ring)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
                <kbd
                  className="absolute right-2 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono"
                  style={{
                    backgroundColor: 'var(--bg-base)',
                    border: '1px solid var(--rule)',
                    color: 'var(--text-muted)',
                    borderRadius: '3px',
                  }}
                >
                  <Command className="w-3 h-3" /> K
                </kbd>
              </div>
            </form>

            <div className="flex items-center gap-1.5">
              {/* Theme segmented */}
              <div
                className="relative flex items-center"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  padding: '2px',
                }}
              >
                <motion.div
                  className="absolute top-[2px] bottom-[2px] w-7"
                  style={{
                    backgroundColor: 'var(--accent)',
                    borderRadius: '3px',
                  }}
                  animate={{ x: theme === 'dark' ? 28 : 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                />
                <button
                  onClick={() => theme === 'dark' && toggle()}
                  aria-label="Light theme"
                  className="relative z-10 w-7 h-7 flex items-center justify-center"
                  style={{ color: theme === 'light' ? '#fff' : 'var(--text-tertiary)' }}
                >
                  <Sun className="w-[14px] h-[14px]" />
                </button>
                <button
                  onClick={() => theme === 'light' && toggle()}
                  aria-label="Dark theme"
                  className="relative z-10 w-7 h-7 flex items-center justify-center"
                  style={{ color: theme === 'dark' ? '#0c0c0e' : 'var(--text-tertiary)' }}
                >
                  <Moon className="w-[14px] h-[14px]" />
                </button>
              </div>

              <IconBtn ariaLabel="Notifications" badge>
                <Bell className="w-[16px] h-[16px]" />
              </IconBtn>
              <IconBtn ariaLabel="Settings">
                <Settings className="w-[16px] h-[16px]" />
              </IconBtn>
              <div
                className="h-8 w-8 flex items-center justify-center cursor-pointer ml-1"
                style={{
                  backgroundColor: 'var(--text-primary)',
                  color: 'var(--bg-base)',
                  borderRadius: '4px',
                }}
              >
                <User className="w-[14px] h-[14px]" strokeWidth={2.2} />
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main id="main-scroll" className="flex-1 overflow-y-auto custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="px-6 lg:px-8 py-6"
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
      className="relative w-8 h-8 flex items-center justify-center transition-colors"
      style={{ color: 'var(--text-tertiary)', borderRadius: '4px' }}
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
          className="absolute top-1 right-1 w-1.5 h-1.5"
          style={{
            backgroundColor: 'var(--accent)',
            borderRadius: '50%',
          }}
        />
      )}
    </button>
  );
}
