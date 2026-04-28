import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Search, ShoppingCart, RotateCcw, Filter,
  ChevronLeft, ChevronRight, Blocks, Bell, Settings, User, Sun, Moon,
  ShieldCheck
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/search', label: 'Search', icon: Search },
  { path: '/modules/o2c', label: 'Order to Cash', icon: ShoppingCart },
  { path: '/modules/r2c', label: 'Return to Cash', icon: RotateCcw },
  { path: '/query', label: 'Query Builder', icon: Filter },
];

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = window.localStorage.getItem('codex-theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const todayLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('codex-theme', theme);
  }, [theme]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden text-[color:var(--app-text)]">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[8%] -left-[6%] h-[34%] w-[34%] rounded-full bg-blue-300/20 blur-[130px]" />
        <div className="absolute top-[16%] right-[2%] h-[24%] w-[24%] rounded-full bg-amber-300/18 blur-[110px]" />
        <div className="absolute bottom-[2%] left-[24%] h-[26%] w-[26%] rounded-full bg-cyan-300/12 blur-[120px]" />
      </div>

      {/* Sidebar */}
      <aside
        className={`relative z-20 m-4 flex flex-col glass rounded-[30px] transition-[width] duration-300 ease-out ${collapsed ? 'w-[92px]' : 'w-[248px]'}`}
      >
        {/* Logo */}
        <div className="flex h-24 items-center gap-3 border-b border-slate-700/70 px-6">
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-white shadow-[0_16px_32px_rgba(2,6,23,0.28)]">
            <Blocks className="relative h-6 w-6 shrink-0 text-amber-300" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="overflow-hidden"
              >
                <h1 className="theme-heading whitespace-nowrap text-lg font-extrabold tracking-[-0.04em]">
                  ERP TRACE
                </h1>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3 w-3 text-emerald-600" />
                  <p className="theme-muted font-mono text-[10px] uppercase tracking-[0.16em]">Blockchain Verified</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-2 px-3 py-6">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const isActive = path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(path);
            return (
              <Link
                key={path}
                to={path}
                className={`sidebar-nav-link group relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-all duration-300 ${
                  isActive
                    ? 'border border-blue-500/30 bg-blue-500/12 text-blue-300 shadow-[0_12px_30px_rgba(59,130,246,0.16)]'
                    : 'border border-transparent text-slate-400 hover:border-slate-700 hover:bg-white/5 hover:text-white'
                }`}
                title={collapsed ? label : undefined}
              >
                <Icon className={`h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-blue-300' : 'text-slate-500'}`} />
                {!collapsed && (
                  <span className="font-semibold">{label}</span>
                )}
                {isActive && (
                  <motion.div
                    layoutId="active-nav"
                    className="absolute left-0 h-6 w-1 rounded-r-full bg-blue-600"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="space-y-4 border-t border-slate-700/70 p-4">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="theme-control flex h-11 w-full items-center justify-center rounded-2xl transition-all hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10">
        {/* Top bar */}
        <header className={`mx-4 mb-2 mt-4 flex h-24 items-center justify-between gap-4 rounded-[28px] px-8 transition-all duration-300 ${
          scrolled ? 'glass-dark' : 'glass'
        }`}>
          <div className="min-w-0 flex-1">
            <p className="theme-muted mb-1 text-[10px] font-semibold uppercase tracking-[0.22em]">Enterprise Gateway</p>
            <h2 className="theme-heading truncate text-2xl font-extrabold tracking-[-0.05em]">Supply chain audit control room</h2>
            <p className="theme-muted mt-1 text-sm">{todayLabel}</p>
          </div>

          <form onSubmit={handleSearch} className="hidden max-w-xl flex-1 group xl:block">
            <div className="relative">
              <Search className="theme-muted absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 group-focus-within:text-blue-400 transition-colors" />
              <input
                type="text"
                placeholder="Track transaction hash, actor, or invoice..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="theme-control w-full rounded-2xl py-3 pl-12 pr-4 text-sm focus:border-blue-500/50 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
              />
            </div>
          </form>

          <div className="flex items-center gap-6">
            <div className="hidden items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-emerald-300 md:flex">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Connected
            </div>
            
            <div className="flex items-center gap-3 border-l border-slate-700 pl-6">
              <button
                onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
                className="theme-control rounded-2xl p-2.5 transition-all hover:text-white"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <button className="theme-control relative rounded-2xl p-2.5 transition-all hover:text-white">
                <Bell className="h-5 w-5" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-slate-900 bg-blue-500" />
              </button>
              <button className="theme-control rounded-2xl p-2.5 transition-all hover:text-white">
                <Settings className="h-5 w-5" />
              </button>
              <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 p-[1px]">
                <div className="user-core flex h-full w-full cursor-pointer items-center justify-center overflow-hidden rounded-[15px]">
                  <User className="h-4 w-4" />
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="custom-scrollbar flex-1 overflow-y-auto px-8 pb-8 pt-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
