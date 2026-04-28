import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Search, User, ChevronRight, Clock, Hash, Tag, Filter, ChevronLeft, Fingerprint, CheckCircle2 } from 'lucide-react';
import { getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';
import type { ERPRecord } from '../types';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const [query, setQuery] = useState(q);
  const [actorPage, setActorPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setQuery(q);
    setActorPage(1);
  }, [q]);

  const { data: searchResults, isLoading: isSearchLoading } = useQuery({
    queryKey: ['search', q],
    queryFn: () => api.search(q),
    enabled: q.trim().length > 0,
  });

  const { data: directMatch, isLoading: isDirectLoading } = useQuery({
    queryKey: ['direct-record', q],
    queryFn: () => api.records.get(q).catch(() => null) as Promise<ERPRecord | null>,
    enabled: q.trim().length > 10,
  });

  const isLoading = isSearchLoading || isDirectLoading;

  const { data: activityStream } = useQuery({
    queryKey: ['activity-stream'],
    queryFn: () => api.dashboard.activity(5000),
    enabled: q.trim().length === 64,
  });

  const results = useMemo(() => {
    let baseResults = Array.isArray(searchResults) ? [...searchResults] : [];
    
    // 1. Direct API Match
    if (directMatch && directMatch.recordId) {
      const isHashMatch = directMatch.blockchainMeta?.txId === q;
      const cat = isHashMatch ? 'BLOCKCHAIN_MATCH' : (directMatch.moduleType || 'MATCH');
      const existingGroup = baseResults.find(g => g.category === cat);
      
      if (existingGroup) {
         if (!existingGroup.items.find((i: any) => i.recordId === directMatch.recordId)) {
            existingGroup.items.unshift(directMatch);
            existingGroup.count++;
         }
      } else {
        baseResults.unshift({ category: cat, count: 1, items: [directMatch] });
      }
    }

    // 2. Client-side Scan Fallback (Final Safety Net)
    if (q.length === 64 && baseResults.length === 0 && Array.isArray(activityStream)) {
      const found = activityStream.find((r: any) => r.blockchainMeta?.txId === q);
      if (found) {
        baseResults.push({ category: 'BLOCKCHAIN_MATCH', count: 1, items: [found] });
      }
    }

    return baseResults;
  }, [searchResults, directMatch, activityStream, q]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchParams({ q: query.trim() });
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-20">
      <div className="text-center space-y-4">
        <h1 className="theme-heading text-4xl font-extrabold tracking-tight">
          Ledger <span className="bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">Explorer</span>
        </h1>
        <p className="theme-muted max-w-xl mx-auto font-mono text-xs uppercase tracking-widest">
          Query the immutable blockchain audit trail
        </p>
      </div>

      <form onSubmit={handleSubmit} className="relative group">
        <div className="absolute inset-0 bg-blue-500/10 blur-3xl opacity-0 group-focus-within:opacity-100 transition-opacity" />
        <div className="relative">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
          <input
            type="text"
            placeholder="Search TX Hash, Record ID, or Entity..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-16 pr-6 py-6 glass-card rounded-3xl text-xl text-slate-950 placeholder-slate-400 focus:outline-none focus:border-blue-500/50 transition-all shadow-2xl"
          />
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
            <button type="submit" className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl text-sm font-bold transition-all">
              SEARCH
            </button>
          </div>
        </div>
      </form>

      <div className="min-h-[200px]">
        {isLoading && q && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
            <p className="text-slate-500 font-mono text-sm animate-pulse">Scanning distributed nodes...</p>
          </div>
        )}

        {results.length === 0 && q && !isLoading && (
          <div className="glass-card display-card rounded-3xl py-20 text-center">
            <Filter className="w-12 h-12 text-slate-700 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-white">No cryptographic match</h3>
            <p className="text-slate-500">The query "{q}" does not match any record on the ledger</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="space-y-8">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
               <p className="text-sm text-slate-400 font-mono">
                 Search Results
               </p>
               <span className="text-[10px] font-mono text-blue-500 bg-blue-500/10 px-2 py-1 rounded">
                  CHANNEL: MAINNET-1
               </span>
            </div>

            {results.map((group: any) => {
              const isActors = group.category === 'ACTORS';
              const isHashMatch = group.category === 'BLOCKCHAIN_MATCH';
              const groupItems = Array.isArray(group.items) ? group.items : [];
              const totalPages = Math.ceil(groupItems.length / itemsPerPage);
              const items = isActors 
                ? groupItems.slice((actorPage - 1) * itemsPerPage, actorPage * itemsPerPage)
                : groupItems;

              return (
                <div key={group.category} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className={`px-3 py-1 rounded-lg flex items-center gap-2 border ${isHashMatch ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-blue-500/10 border-blue-500/20'}`}>
                      {isHashMatch && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                      <span className={`text-[10px] font-bold uppercase tracking-widest font-mono ${isHashMatch ? 'text-emerald-400' : 'text-blue-400'}`}>
                        {isHashMatch ? 'Direct Hash Match' : isActors ? 'Entities' : getModuleLabel(group.category)}
                      </span>
                      <span className={`w-1 h-1 rounded-full ${isHashMatch ? 'bg-emerald-500' : 'bg-blue-500'}`} />
                      <span className="text-[10px] font-mono text-slate-500">{group.count || groupItems.length} records</span>
                    </div>

                    {isActors && totalPages > 1 && (
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setActorPage(p => Math.max(1, p - 1))}
                          disabled={actorPage === 1}
                          className="p-1.5 rounded-lg bg-white/5 text-slate-400 hover:text-white disabled:opacity-20 border border-white/5 transition-all"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-[10px] font-mono text-slate-500">{actorPage} / {totalPages}</span>
                        <button 
                          onClick={() => setActorPage(p => Math.min(totalPages, p + 1))}
                          disabled={actorPage === totalPages}
                          className="p-1.5 rounded-lg bg-white/5 text-slate-400 hover:text-white disabled:opacity-20 border border-white/5 transition-all"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {items.map((entry: any) => (
                      <Link
                        key={isActors ? entry.userId : (entry.recordId + (entry.version || 1))}
                        to={isActors ? `/actors/${entry.userId}` : `/records/${entry.recordId}`}
                        className={`glass-card display-card flex items-center gap-4 rounded-2xl border-l-4 px-6 py-4 transition-all group hover:bg-white/5 ${isHashMatch ? 'border-l-emerald-500' : 'border-l-blue-300'}`}
                      >
                        {isActors ? (
                          <>
                            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-lg font-bold text-blue-400 border border-blue-500/20">
                              {entry.name ? entry.name[0] : 'U'}
                            </div>
                            <div className="flex-1">
                              <p className="text-base font-bold text-white group-hover:text-blue-400 transition-colors">{entry.name}</p>
                              <p className="text-[10px] font-mono text-slate-500 uppercase tracking-tighter">
                                {entry.role?.replace(/_/g, ' ')} — {entry.orgId}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="block text-sm font-mono text-white">{entry.actionCount}</span>
                              <span className="block text-[10px] text-slate-600 font-mono uppercase">Actions</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-1">
                                <div className="flex items-center gap-2">
                                   {isHashMatch ? <Hash className="w-3.5 h-3.5 text-emerald-400" /> : <Fingerprint className="w-3.5 h-3.5 text-blue-400" />}
                                   <span className={`text-sm font-mono group-hover:text-blue-300 transition-colors truncate ${isHashMatch ? 'text-emerald-400' : 'text-blue-400'}`}>
                                     {isHashMatch ? entry.blockchainMeta?.txId : entry.recordId}
                                   </span>
                                </div>
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${getStateColor(entry.state)} uppercase`}>
                                  {entry.state}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-4 text-[10px] text-slate-500 font-mono">
                                <span className="flex items-center gap-1.5"><User className="w-3 h-3" /> {entry.actor?.name || 'Node'}</span>
                                <span className="flex items-center gap-1.5"><Tag className="w-3 h-3" /> v{entry.version}</span>
                                <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" /> {entry.timestamps ? formatDateTime(entry.timestamps.eventTime) : 'N/A'}</span>
                              </div>
                            </div>
                          </>
                        )}
                        <ChevronRight className="w-5 h-5 text-slate-700 group-hover:text-white transition-colors" />
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
