import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { O2C_MODULES, R2C_MODULES } from '../lib/constants';
import { motion } from 'framer-motion';
import {
  ShoppingCart, ShieldCheck, Package, PackageCheck, Truck, FileText,
  CreditCard, BookOpen, RotateCcw, ClipboardCheck, Search, Receipt,
  Banknote, Warehouse, BookMarked, ArrowRight, Layers, Box, Link2
} from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  ShoppingCart, ShieldCheck, Package, PackageCheck, Truck, FileText,
  CreditCard, BookOpen, RotateCcw, ClipboardCheck, Search, Receipt,
  Banknote, Warehouse, BookMarked, TruckIcon: Truck,
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const item = {
  hidden: { opacity: 0, scale: 0.95 },
  show: { opacity: 1, scale: 1 }
};

export default function ModuleExplorer() {
  const { process } = useParams<{ process: string }>();
  const isO2C = process === 'o2c';
  const modules = isO2C ? O2C_MODULES : R2C_MODULES;

  const { data: moduleCounts } = useQuery({
    queryKey: ['module-counts'],
    queryFn: () => api.dashboard.moduleCounts() as any,
  });

  const getCount = (moduleType: string) => {
    if (!moduleCounts) return 0;
    const found = moduleCounts.find((m: any) => m.moduleType === moduleType);
    return found?.count || 0;
  };

  const chainOrder = isO2C
    ? ['Sales Order', 'Credit Check', 'Inventory', 'Pick & Pack', 'Shipment', 'Invoice', 'Payment', 'GL Entry']
    : ['RMA Request', 'Authorization', 'Return Ship', 'QA Inspection', 'Credit Memo', 'Refund', 'Restock', 'GL Reversal'];

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-12 pb-12"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <motion.div variants={item} className="flex items-center gap-3 mb-4">
            <div className={`p-3 rounded-2xl ${isO2C ? 'bg-blue-500/20' : 'bg-amber-500/20'}`}>
              <Layers className={`w-6 h-6 ${isO2C ? 'text-blue-400' : 'text-amber-400'}`} />
            </div>
            <div className="h-px w-12 bg-white/10" />
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-[0.2em]">Business Process Architecture</span>
          </motion.div>
          <motion.h1 variants={item} className="text-4xl font-extrabold text-white tracking-tight">
            {isO2C ? 'Order to ' : 'Return to '} 
            <span className={isO2C ? 'text-blue-400' : 'text-amber-400'}>Cash</span> Lifecycle
          </motion.h1>
          <motion.p variants={item} className="text-slate-400 mt-2 max-w-2xl font-mono text-xs">
            {isO2C
              ? 'Comprehensive blockchain traceability across the entire value chain from order intake to final payment settlement and ledger posting.'
              : 'End-to-end return management protocol ensuring immutable verification from initial RMA request through inspection to final financial reconciliation.'}
          </motion.p>
        </div>
      </div>

      {/* Chain Visualization - Modern Timeline */}
      <motion.div variants={item} className="glass-card rounded-3xl p-8 relative overflow-hidden group">
        <div className={`absolute top-0 right-0 w-64 h-64 blur-[120px] -mr-32 -mt-32 opacity-20 transition-colors ${isO2C ? 'bg-blue-600' : 'bg-amber-600'}`} />
        <div className="flex items-center gap-2 mb-8">
          <Link2 className={`w-4 h-4 ${isO2C ? 'text-blue-400' : 'text-amber-400'}`} />
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Traceability Protocol Chain</h3>
        </div>
        
        <div className="flex items-center gap-2 overflow-x-auto pb-6 custom-scrollbar no-scrollbar">
          {chainOrder.map((step, i) => (
            <div key={step} className="flex items-center shrink-0">
              <div className={`relative px-5 py-3 rounded-2xl text-xs font-mono border transition-all duration-300 ${
                isO2C 
                  ? 'bg-blue-500/5 text-blue-400 border-blue-500/20 group-hover:border-blue-500/40' 
                  : 'bg-amber-500/5 text-amber-400 border-amber-500/20 group-hover:border-amber-500/40'
              }`}>
                <span className="opacity-40 mr-2">{String(i+1).padStart(2, '0')}</span>
                {step}
              </div>
              {i < chainOrder.length - 1 && (
                <div className="flex items-center px-2">
                  <div className={`h-[2px] w-6 ${isO2C ? 'bg-blue-900/50' : 'bg-amber-900/50'}`} />
                  <ArrowRight className={`w-4 h-4 mx-1 ${isO2C ? 'text-blue-500/50' : 'text-amber-500/50'}`} />
                  <div className={`h-[2px] w-6 ${isO2C ? 'bg-blue-900/50' : 'bg-amber-900/50'}`} />
                </div>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Module Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {modules.map((mod, idx) => {
          const Icon = ICON_MAP[mod.icon] || Package;
          const count = getCount(mod.type);
          return (
            <motion.div key={mod.type} variants={item}>
              <Link
                to={`/modules/${process}/${mod.type}`}
                className="group relative flex flex-col h-full glass-card rounded-3xl p-6 transition-all duration-500 hover:y-[-8px] hover:shadow-blue-500/10 active:scale-[0.98]"
              >
                {/* Accent line */}
                <div className={`absolute top-0 left-8 right-8 h-1 rounded-b-full transition-all duration-500 ${
                  isO2C ? 'bg-blue-500/20 group-hover:bg-blue-500 group-hover:shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 'bg-amber-500/20 group-hover:bg-amber-500 group-hover:shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                }`} />

                <div className="flex items-start justify-between mb-8">
                  <div className={`p-4 rounded-2xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3 ${isO2C ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-amber-500/10 border border-amber-500/20'}`}>
                    <Icon className={`w-6 h-6 ${isO2C ? 'text-blue-400' : 'text-amber-400'}`} />
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] font-mono text-slate-600 uppercase tracking-tighter">Chain Step</span>
                    <span className="text-xl font-black text-white/5 font-mono">{String(idx + 1).padStart(2, '0')}</span>
                  </div>
                </div>

                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">
                    {mod.label}
                  </h3>
                  <div className="flex items-baseline gap-2 mt-4">
                    <p className="text-3xl font-bold text-white tracking-tight">{count.toLocaleString()}</p>
                    <span className="text-[10px] text-slate-500 font-mono uppercase">Records</span>
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="w-6 h-6 rounded-full border-2 border-[#020617] bg-slate-800 flex items-center justify-center">
                        <div className="w-full h-full rounded-full bg-blue-500/10 flex items-center justify-center">
                          <Box className="w-2.5 h-2.5 text-slate-500" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isO2C ? 'bg-blue-500/10 text-blue-400 group-hover:bg-blue-500 group-hover:text-white' : 'bg-amber-500/10 text-amber-400 group-hover:bg-amber-500 group-hover:text-white'
                  }`}>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
