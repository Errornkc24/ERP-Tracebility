import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { O2C_MODULES, R2C_MODULES } from '../lib/constants';
import {
  ShoppingCart, ShieldCheck, Package, PackageCheck, Truck, FileText,
  CreditCard, BookOpen, RotateCcw, ClipboardCheck, Search, Receipt,
  Banknote, Warehouse, BookMarked, ArrowRight
} from 'lucide-react';
const ICON_MAP: Record<string, any> = {
  ShoppingCart, ShieldCheck, Package, PackageCheck, Truck, FileText,
  CreditCard, BookOpen, RotateCcw, ClipboardCheck, Search, Receipt,
  Banknote, Warehouse, BookMarked, TruckIcon: Truck,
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
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">
          {isO2C ? 'Order to Cash (O2C)' : 'Return to Cash (R2C)'}
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          {isO2C
            ? 'Full lifecycle from customer order to payment receipt'
            : 'Full lifecycle from return request to refund processing'}
        </p>
      </div>

      {/* Chain Visualization */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Traceability Chain</h3>
        <div className="flex items-center gap-1 overflow-x-auto pb-2">
          {chainOrder.map((step, i) => (
            <div key={step} className="flex items-center shrink-0">
              <div className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                isO2C ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30' : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}>
                {step}
              </div>
              {i < chainOrder.length - 1 && (
                <ArrowRight className={`w-4 h-4 mx-1 ${isO2C ? 'text-blue-800' : 'text-amber-800'}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Module Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {modules.map((mod, idx) => {
          const Icon = ICON_MAP[mod.icon] || Package;
          const count = getCount(mod.type);
          return (
            <Link
              key={mod.type}
              to={`/modules/${process}/${mod.type}`}
              className="group bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-blue-500/50 hover:bg-slate-800/50 transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-2.5 rounded-lg ${isO2C ? 'bg-blue-500/10' : 'bg-amber-500/10'}`}>
                  <Icon className={`w-5 h-5 ${isO2C ? 'text-blue-400' : 'text-amber-400'}`} />
                </div>
                <span className="text-xs text-slate-600 bg-slate-800 px-2 py-0.5 rounded-full">
                  Step {idx + 1}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-white mb-1 group-hover:text-blue-400 transition-colors">
                {mod.label}
              </h3>
              <p className="text-2xl font-bold text-white mt-2">{count.toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-slate-500 mt-1">lifecycle records</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
