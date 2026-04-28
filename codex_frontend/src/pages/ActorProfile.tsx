import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';
import { ArrowLeft, Building2, Shield, Activity, Calendar, Award, ExternalLink, Layers, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ActorProfile as ActorProfileType } from '../types';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 }
};

export default function ActorProfile() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const { data: profile, isLoading } = useQuery({
    queryKey: ['actor', userId],
    queryFn: () => api.actors.get(userId!) as Promise<ActorProfileType>,
    enabled: !!userId,
  });

  if (isLoading || !profile) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-slate-500 font-mono text-sm">Loading entity profile...</p>
      </div>
    );
  }

  const totalPages = Math.ceil(profile.recentActions.length / itemsPerPage);
  const paginatedActions = profile.recentActions.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12 max-w-6xl mx-auto"
    >
      {/* Profile Header */}
      <div className="flex flex-col md:flex-row items-center gap-8 md:items-end">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate(-1)}
          className="p-3 rounded-2xl glass-card border-white/5 text-slate-400 hover:text-white transition-all shadow-xl self-start md:self-auto"
        >
          <ArrowLeft className="w-6 h-6" />
        </motion.button>

        <motion.div variants={item} className="relative group">
          <div className="absolute inset-0 bg-blue-500/30 blur-3xl rounded-full opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="relative w-32 h-32 rounded-[2.5rem] bg-gradient-to-br from-blue-500 to-indigo-600 p-1">
            <div className="w-full h-full rounded-[2.3rem] bg-[#020617] flex items-center justify-center text-4xl font-extrabold text-white">
              {profile.actor.name.split(' ').map(n => n[0]).join('')}
            </div>
          </div>
          <div className="absolute -bottom-2 -right-2 p-2 bg-emerald-500 rounded-xl border-4 border-[#020617] shadow-xl">
            <Award className="w-5 h-5 text-white" />
          </div>
        </motion.div>

        <div className="flex-1 text-center md:text-left">
          <motion.h1 variants={item} className="text-4xl font-extrabold text-white tracking-tight mb-2">
            {profile.actor.name}
          </motion.h1>
          <motion.div variants={item} className="flex flex-wrap items-center justify-center md:justify-start gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-widest">
              <Shield className="w-3.5 h-3.5" />
              {profile.actor.role.replace(/_/g, ' ')}
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/5 text-slate-400 text-xs font-bold uppercase tracking-widest">
              <Building2 className="w-3.5 h-3.5" />
              {profile.actor.orgId}
            </div>
          </motion.div>
        </div>

        <motion.div variants={item} className="glass-card display-card rounded-3xl p-6 text-center border-white/5">
          <p className="text-[10px] font-mono text-slate-500 uppercase tracking-[0.2em] mb-1">On-Chain Activity</p>
          <p className="text-3xl font-black text-white">{profile.totalActions}</p>
          <p className="text-[10px] text-slate-600 font-mono">Ledger Mutations</p>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Module Activity Bento */}
        <div className="lg:col-span-12 space-y-4">
          <motion.h2 variants={item} className="text-lg font-bold text-white flex items-center gap-3">
            <Layers className="w-5 h-5 text-blue-400" />
            Module Engagement
          </motion.h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {profile.moduleBreakdown.map((mod: any) => (
              <motion.div key={mod.moduleType} variants={item}>
                <Link
                  to={`/modules/${mod.businessProcess.toLowerCase()}/${mod.moduleType}`}
                  className="group block glass-card display-card rounded-3xl p-5 border-white/5 hover:bg-white/5 transition-all relative overflow-hidden h-full"
                >
                  <div className={`absolute top-0 right-0 w-16 h-16 blur-2xl -mr-8 -mt-8 opacity-20 ${mod.businessProcess === 'O2C' ? 'bg-blue-500' : 'bg-amber-500'}`} />
                  <div className="flex items-center gap-2 mb-4">
                    <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full border ${
                      mod.businessProcess === 'O2C' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }`}>
                      {mod.businessProcess}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-500 group-hover:text-slate-300 transition-colors">{getModuleLabel(mod.moduleType)}</p>
                  <div className="flex items-baseline gap-2 mt-2">
                    <p className="text-3xl font-black text-white tracking-tighter">{mod.count}</p>
                    <span className="text-[10px] text-slate-600 font-mono uppercase">TX</span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Recent Ledger History */}
        <motion.div variants={item} className="lg:col-span-12 glass-card display-card rounded-[2.5rem] p-8 border-white/5 shadow-2xl overflow-hidden relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-600 opacity-30" />
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-bold text-white">Cryptographic Activity Ledger</h2>
            </div>
            <div className="flex gap-2 items-center">
              <span className="text-[10px] font-mono text-slate-500 uppercase mr-4">Page {page} of {totalPages}</span>
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white disabled:opacity-20 border border-white/5 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white disabled:opacity-20 border border-white/5 transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          <div className="space-y-3 min-h-[400px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={page}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                {paginatedActions.map((record: any) => (
                  <motion.div key={record.recordId + record.version} whileHover={{ x: 5 }} className="group">
                    <Link
                      to={`/records/${record.recordId}`}
                      className="flex items-center gap-6 p-4 rounded-2xl bg-white/2 border border-white/5 hover:bg-blue-500/[0.03] hover:border-blue-500/20 transition-all"
                    >
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-blue-500/10 transition-colors">
                        <ExternalLink className="w-4 h-4 text-slate-600 group-hover:text-blue-400" />
                      </div>
                      
                      <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                        <div>
                          <p className="text-xs font-bold text-slate-300 group-hover:text-white transition-colors">{getModuleLabel(record.moduleType)}</p>
                          <p className="text-[10px] text-slate-600 font-mono truncate">{record.recordId}</p>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${getStateColor(record.state)} uppercase tracking-tighter`}>
                            {record.state}
                          </span>
                          {record.previousState && (
                            <div className="flex items-center gap-1.5">
                              <div className="w-3 h-[1px] bg-slate-700" />
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full border border-slate-800 text-slate-500 uppercase tracking-tighter">
                                {record.previousState}
                              </span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex flex-col items-end">
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                            <Calendar className="w-3 h-3 text-slate-700" />
                            {formatDateTime(record.timestamps.eventTime).split(',')[0]}
                          </div>
                          <div className="text-[10px] text-slate-600 font-mono">
                            {formatDateTime(record.timestamps.eventTime).split(',')[1]}
                          </div>
                        </div>
                      </div>
                      
                      <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/5">
                        <span className="text-[10px] font-mono text-slate-500">REV</span>
                        <span className="text-[10px] font-mono font-bold text-blue-400">{record.version}</span>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
