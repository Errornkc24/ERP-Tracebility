import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import {
  Search, User, ChevronRight, Clock, Hash, Tag, ChevronLeft,
  Fingerprint, CheckCircle2, FileX,
} from 'lucide-react';
import { getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';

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
    queryFn: () => api.records.get(q).catch(() => null),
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

    if (directMatch && (directMatch as any).recordId) {
      const dm: any = directMatch;
      const isHashMatch = dm.blockchainMeta?.txId === q;
      const cat = isHashMatch ? 'BLOCKCHAIN_MATCH' : (dm.moduleType || 'MATCH');
      const existingGroup = baseResults.find((g) => g.category === cat);
      if (existingGroup) {
        if (!existingGroup.items.find((i: any) => i.recordId === dm.recordId)) {
          existingGroup.items.unshift(dm);
          existingGroup.count++;
        }
      } else {
        baseResults.unshift({ category: cat, count: 1, items: [dm] });
      }
    }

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
    if (query.trim()) setSearchParams({ q: query.trim() });
  };

  const totalRecords = results.reduce((s, g) => s + (g.count || g.items?.length || 0), 0);

  return (
    <div className="pb-12 max-w-[1600px] mx-auto">
      {/* MASTHEAD */}
      <header className="mb-8 pt-2">
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <div className="label-tag" style={{ color: 'var(--accent)' }}>Search</div>
          {q && <div className="label-tag hidden md:block">Query: "{q}"</div>}
        </div>
        <div
          className="border-y"
          style={{ borderColor: 'var(--text-primary)', borderTopWidth: '3px', borderBottomWidth: '1px' }}
        >
          <div className="py-4">
            <h1 className="text-display text-[44px] md:text-[56px] leading-[0.95]" style={{ color: 'var(--text-primary)' }}>
              Ledger <span className="italic" style={{ color: 'var(--accent)' }}>explorer</span>
            </h1>
            <p className="text-[13px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
              Query immutable blockchain audit trail by hash, record id, or entity.
            </p>
          </div>
        </div>
      </header>

      {/* SEARCH BAR */}
      <form onSubmit={handleSubmit} className="mb-10">
        <div className="relative">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            placeholder="Search TX hash, record ID, or entity..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-11 pr-32 py-3 text-[14px] focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-primary)',
              borderRadius: '4px',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = 'var(--accent)';
              e.currentTarget.style.boxShadow = '0 0 0 3px var(--accent-ring)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-default)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 text-[12px] font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--text-primary)',
              color: 'var(--bg-base)',
              borderRadius: '3px',
            }}
          >
            Run Query
          </button>
        </div>
      </form>

      <div className="min-h-[200px]">
        {isLoading && q && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div
              className="w-9 h-9 border-2 rounded-full animate-spin"
              style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
            />
            <p className="label-tag">Scanning distributed nodes</p>
          </div>
        )}

        {results.length === 0 && q && !isLoading && (
          <div
            className="text-center py-16"
            style={{ border: '1px solid var(--rule)', borderRadius: '4px', backgroundColor: 'var(--bg-card)' }}
          >
            <FileX className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
            <h3 className="text-display text-2xl mb-1" style={{ color: 'var(--text-primary)' }}>
              No <span className="italic" style={{ color: 'var(--neg)' }}>match</span>
            </h3>
            <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
              "{q}" not found on the ledger.
            </p>
          </div>
        )}

        {results.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-4">
              <span className="label-tag">
                {totalRecords} result{totalRecords !== 1 ? 's' : ''} across {results.length} group{results.length !== 1 ? 's' : ''}
              </span>
              <span
                className="label-tag"
                style={{
                  color: 'var(--accent)',
                  backgroundColor: 'var(--accent-soft)',
                  border: '1px solid var(--rule)',
                  padding: '3px 6px',
                  borderRadius: '3px',
                }}
              >
                MAINNET-1
              </span>
            </div>

            <div className="space-y-8">
              {results.map((group: any) => {
                const isActors = group.category === 'ACTORS';
                const isHashMatch = group.category === 'BLOCKCHAIN_MATCH';
                const groupItems = Array.isArray(group.items) ? group.items : [];
                const totalPages = Math.max(1, Math.ceil(groupItems.length / itemsPerPage));
                const items = isActors
                  ? groupItems.slice((actorPage - 1) * itemsPerPage, actorPage * itemsPerPage)
                  : groupItems;

                return (
                  <div key={group.category}>
                    <div className="section-head">
                      <h3 className="text-display text-xl flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                        {isHashMatch && <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--pos)' }} />}
                        {isHashMatch ? 'Direct Hash Match' : isActors ? 'Entities' : getModuleLabel(group.category)}
                      </h3>
                      <span className="label-tag ml-auto">{group.count || groupItems.length} records</span>

                      {isActors && totalPages > 1 && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setActorPage((p) => Math.max(1, p - 1))}
                            disabled={actorPage === 1}
                            className="w-7 h-7 flex items-center justify-center"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--rule)',
                              color: 'var(--text-tertiary)',
                              borderRadius: '3px',
                              opacity: actorPage === 1 ? 0.4 : 1,
                            }}
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="label-tag">
                            {actorPage} / {totalPages}
                          </span>
                          <button
                            onClick={() => setActorPage((p) => Math.min(totalPages, p + 1))}
                            disabled={actorPage === totalPages}
                            className="w-7 h-7 flex items-center justify-center"
                            style={{
                              backgroundColor: 'var(--bg-card)',
                              border: '1px solid var(--rule)',
                              color: 'var(--text-tertiary)',
                              borderRadius: '3px',
                              opacity: actorPage === totalPages ? 0.4 : 1,
                            }}
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div style={{ border: '1px solid var(--rule)', borderRadius: '4px', overflow: 'hidden' }}>
                      {items.map((entry: any, i: number) => (
                        <Link
                          key={isActors ? entry.userId : entry.recordId + (entry.version || 1)}
                          to={isActors ? `/actors/${entry.userId}` : `/records/${entry.recordId}`}
                          className="flex items-center gap-4 px-5 py-3 transition-colors group"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            borderTop: i > 0 ? '1px solid var(--rule)' : 'none',
                            borderLeft: isHashMatch ? `3px solid ${'var(--pos)'}` : '3px solid transparent',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card)')}
                        >
                          {isActors ? (
                            <>
                              <div
                                className="w-9 h-9 flex items-center justify-center font-display text-[18px] italic font-bold shrink-0"
                                style={{
                                  backgroundColor: 'var(--text-primary)',
                                  color: 'var(--bg-base)',
                                  borderRadius: '3px',
                                }}
                              >
                                {entry.name ? entry.name[0] : 'U'}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[14px] font-medium" style={{ color: 'var(--text-primary)' }}>
                                  {entry.name}
                                </p>
                                <p className="label-tag truncate">
                                  {entry.role?.replace(/_/g, ' ')} · {entry.orgId}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="num-feature text-[14px]" style={{ color: 'var(--accent)' }}>
                                  {entry.actionCount}
                                </span>
                                <p className="label-tag">actions</p>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-1.5">
                                  {isHashMatch ? (
                                    <Hash className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--pos)' }} />
                                  ) : (
                                    <Fingerprint className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                                  )}
                                  <span
                                    className="num-feature text-[12px] truncate"
                                    style={{ color: isHashMatch ? 'var(--pos)' : 'var(--accent)' }}
                                  >
                                    {isHashMatch ? entry.blockchainMeta?.txId : entry.recordId}
                                  </span>
                                  <span
                                    className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 ${getStateColor(entry.state)}`}
                                    style={{ borderRadius: '2px' }}
                                  >
                                    {entry.state}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-4 label-tag">
                                  <span className="flex items-center gap-1">
                                    <User className="w-3 h-3" /> {entry.actor?.name || 'Node'}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Tag className="w-3 h-3" /> v{entry.version}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> {entry.timestamps ? formatDateTime(entry.timestamps.eventTime) : 'N/A'}
                                  </span>
                                </div>
                              </div>
                            </>
                          )}
                          <ChevronRight
                            className="w-4 h-4 transition-transform group-hover:translate-x-1 shrink-0"
                            style={{ color: 'var(--text-muted)' }}
                          />
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
