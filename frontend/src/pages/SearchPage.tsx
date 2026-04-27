import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Search, User, ChevronRight } from 'lucide-react';
import { getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const q = searchParams.get('q') || '';

  const { data: results, isLoading } = useQuery({
    queryKey: ['search', q],
    queryFn: () => api.search(q) as any,
    enabled: q.length > 0,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) setSearchParams({ q: query.trim() });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Search Bar */}
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name, ID, invoice number, customer, state..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full pl-12 pr-4 py-4 bg-slate-900 border border-slate-700 rounded-xl text-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </form>

      {/* Results */}
      {isLoading && q && (
        <div className="text-center py-12 text-slate-500">Searching...</div>
      )}

      {results && results.length === 0 && q && (
        <div className="text-center py-12 text-slate-500">No results for "{q}"</div>
      )}

      {results && results.length > 0 && (
        <div className="space-y-6">
          <p className="text-sm text-slate-400">
            {results.reduce((s: number, r: any) => s + r.count, 0)} results for "<span className="text-white">{q}</span>"
          </p>

          {results.map((group: any) => (
            <div key={group.category} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              {/* Group Header */}
              <div className="flex items-center justify-between px-5 py-3 bg-slate-800/50 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  {group.category === 'ACTORS' ? (
                    <User className="w-4 h-4 text-blue-400" />
                  ) : (
                    <div className="w-4 h-4 rounded bg-blue-500/20" />
                  )}
                  <span className="text-sm font-medium text-white">
                    {group.category === 'ACTORS' ? 'People' : getModuleLabel(group.category)}
                  </span>
                </div>
                <span className="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">
                  {group.count}
                </span>
              </div>

              {/* Group Items */}
              <div className="divide-y divide-slate-800/50">
                {group.category === 'ACTORS' ? (
                  group.items.map((actor: any) => (
                    <Link
                      key={actor.userId}
                      to={`/actors/${actor.userId}`}
                      className="flex items-center gap-4 px-5 py-3 hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-full bg-blue-500/20 flex items-center justify-center text-sm font-medium text-blue-400">
                        {actor.name.split(' ').map((n: string) => n[0]).join('')}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-white">{actor.name}</p>
                        <p className="text-xs text-slate-500">{actor.role.replace(/_/g, ' ')} — {actor.orgId}</p>
                      </div>
                      <span className="text-xs text-slate-400">{actor.actionCount} actions</span>
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    </Link>
                  ))
                ) : (
                  group.items.map((record: any) => (
                    <Link
                      key={record.recordId + record.version}
                      to={`/records/${record.recordId}`}
                      className="flex items-center gap-4 px-5 py-3 hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono text-slate-400">{record.recordId.slice(0, 12)}...</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getStateColor(record.state)}`}>
                            {record.state}
                          </span>
                          {record.tags?.length > 0 && record.tags.map((t: string, i: number) => (
                            <span key={`${t}-${i}`} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">{t}</span>
                          ))}
                        </div>
                        <p className="text-xs text-slate-500">
                          {record.actor.name} — v{record.version} — {formatDateTime(record.timestamps.eventTime)}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    </Link>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
