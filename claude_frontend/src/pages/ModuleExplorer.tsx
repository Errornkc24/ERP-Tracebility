import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { O2C_MODULES, R2C_MODULES } from '../lib/constants';
import { motion } from 'framer-motion';
import {
  ShoppingCart, ShieldCheck, Package, PackageCheck, Truck, FileText,
  CreditCard, BookOpen, RotateCcw, ClipboardCheck, Search, Receipt,
  Banknote, Warehouse, BookMarked, ArrowRight,
} from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  ShoppingCart, ShieldCheck, Package, PackageCheck, Truck, FileText,
  CreditCard, BookOpen, RotateCcw, ClipboardCheck, Search, Receipt,
  Banknote, Warehouse, BookMarked, TruckIcon: Truck,
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
};

export default function ModuleExplorer() {
  const { process } = useParams<{ process: string }>();
  const isO2C = process === 'o2c';
  const modules = isO2C ? O2C_MODULES : R2C_MODULES;
  const accent = isO2C ? 'var(--accent)' : 'var(--accent-2)';

  const { data: moduleCounts } = useQuery({
    queryKey: ['module-counts'],
    queryFn: () => api.dashboard.moduleCounts() as any,
  });

  const getCount = (moduleType: string) => {
    if (!moduleCounts) return 0;
    const found = moduleCounts.find((m: any) => m.moduleType === moduleType);
    return found?.count || 0;
  };

  const totalRecords = modules.reduce((s, m) => s + getCount(m.type), 0);

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="pb-12 max-w-[1600px] mx-auto"
    >
      {/* MASTHEAD */}
      <motion.header variants={item} className="mb-8 pt-2">
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <div className="label-tag" style={{ color: accent }}>
            {isO2C ? 'Process / O2C' : 'Process / R2C'}
          </div>
          <div className="label-tag hidden md:block">{modules.length} Stages</div>
        </div>
        <div
          className="border-y"
          style={{ borderColor: 'var(--text-primary)', borderTopWidth: '3px', borderBottomWidth: '1px' }}
        >
          <div className="py-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h1 className="text-display text-[48px] md:text-[64px] leading-[0.95]" style={{ color: 'var(--text-primary)' }}>
              {isO2C ? 'Order ' : 'Return '}
              <span className="italic" style={{ color: accent }}>to Cash</span>
              <span className="text-[32px] md:text-[44px] block md:inline ml-0 md:ml-3" style={{ color: 'var(--text-secondary)' }}>
                — lifecycle.
              </span>
            </h1>
            <div className="flex flex-col items-start md:items-end gap-1 shrink-0">
              <div className="num-feature text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
                {totalRecords.toLocaleString('en-IN')} total records
              </div>
              <p className="text-[12px] max-w-md md:text-right leading-snug" style={{ color: 'var(--text-tertiary)' }}>
                {isO2C
                  ? 'Order intake → settlement → ledger.'
                  : 'RMA request → inspection → reconciliation.'}
              </p>
            </div>
          </div>
        </div>
      </motion.header>

      {/* CHAIN STRIP */}
      <motion.section variants={item} className="mb-10">
        <div className="section-head">
          <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
            Protocol <span className="italic" style={{ color: accent }}>chain</span>
          </h2>
          <span className="label-tag ml-auto">Sequential</span>
        </div>
        <div
          className="overflow-x-auto custom-scrollbar"
          style={{ border: '1px solid var(--rule)', borderRadius: '4px', backgroundColor: 'var(--bg-card)' }}
        >
          <div className="flex items-stretch min-w-max">
            {modules.map((mod, i) => {
              const Icon = ICON_MAP[mod.icon] || Package;
              const isLast = i === modules.length - 1;
              return (
                <div key={mod.type} className="flex items-stretch">
                  <div className="px-5 py-4 flex items-center gap-3 min-w-[180px]">
                    <span className="num-feature text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <Icon className="w-4 h-4 shrink-0" style={{ color: accent }} strokeWidth={1.8} />
                    <span className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {mod.label}
                    </span>
                  </div>
                  {!isLast && (
                    <div
                      className="flex items-center px-1"
                      style={{ borderRight: '1px solid var(--rule)' }}
                    >
                      <ArrowRight className="w-3 h-3" style={{ color: 'var(--text-faint)' }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* MODULES */}
      <motion.section variants={item}>
        <div className="section-head">
          <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
            Module <span className="italic" style={{ color: accent }}>library</span>
          </h2>
          <span className="label-tag ml-auto">{modules.length} modules</span>
        </div>
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px"
          style={{
            backgroundColor: 'var(--rule)',
            border: '1px solid var(--rule)',
            borderRadius: '4px',
            overflow: 'hidden',
          }}
        >
          {modules.map((mod, idx) => {
            const Icon = ICON_MAP[mod.icon] || Package;
            const count = getCount(mod.type);
            const pct = totalRecords > 0 ? (count / totalRecords) * 100 : 0;
            return (
              <Link
                key={mod.type}
                to={`/modules/${process}/${mod.type}`}
                className="group relative p-5 flex flex-col gap-4 transition-colors"
                style={{ backgroundColor: 'var(--bg-card)', minHeight: 220 }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card-2)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card)')}
              >
                {/* Top: stage number + icon */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="num-feature text-[11px] px-1.5 py-0.5"
                      style={{
                        color: accent,
                        backgroundColor: 'var(--bg-base-2)',
                        border: '1px solid var(--rule)',
                        borderRadius: '3px',
                      }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="label-tag">Stage</span>
                  </div>
                  <Icon className="w-5 h-5" style={{ color: accent }} strokeWidth={1.6} />
                </div>

                {/* Body: title + count */}
                <div className="flex-1">
                  <h3
                    className="text-display text-xl leading-tight mb-3"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {mod.label}
                  </h3>
                  <div className="flex items-baseline gap-2">
                    <span
                      className="num-feature text-3xl font-bold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {count.toLocaleString('en-IN')}
                    </span>
                    <span className="label-tag">records</span>
                  </div>
                </div>

                {/* Footer: % bar + arrow */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="num-feature text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                      {pct.toFixed(1)}% of total
                    </span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                      style={{ color: accent }}
                    />
                  </div>
                  <div className="h-[2px] w-full" style={{ backgroundColor: 'var(--rule)' }}>
                    <div className="h-full" style={{ width: `${Math.max(pct, 1)}%`, backgroundColor: accent }} />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </motion.section>
    </motion.div>
  );
}
