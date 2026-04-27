import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';
import { ArrowLeft, Building2, Shield, Activity } from 'lucide-react';
import type { ActorProfile as ActorProfileType } from '../types';

export default function ActorProfile() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['actor', userId],
    queryFn: () => api.actors.get(userId!) as Promise<ActorProfileType>,
    enabled: !!userId,
  });

  if (isLoading || !profile) {
    return <div className="flex items-center justify-center h-64 text-slate-500">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-4 flex-1">
          <div className="w-14 h-14 rounded-full bg-blue-500/20 flex items-center justify-center text-xl font-bold text-blue-400">
            {profile.actor.name.split(' ').map(n => n[0]).join('')}
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{profile.actor.name}</h1>
            <div className="flex items-center gap-4 mt-1 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Shield className="w-3 h-3" /> {profile.actor.role.replace(/_/g, ' ')}
              </span>
              <span className="flex items-center gap-1">
                <Building2 className="w-3 h-3" /> {profile.actor.orgId}
              </span>
              <span className="flex items-center gap-1">
                <Activity className="w-3 h-3" /> {profile.totalActions} total actions
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Module Breakdown */}
      <div>
        <h2 className="text-sm font-semibold text-white mb-3">Module Activity Breakdown</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {profile.moduleBreakdown.map((mod: any) => (
            <Link
              key={mod.moduleType}
              to={`/modules/${mod.businessProcess.toLowerCase()}/${mod.moduleType}`}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 hover:border-blue-500/50 transition-colors"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                  mod.businessProcess === 'O2C' ? 'bg-blue-500/20 text-blue-400' : 'bg-amber-500/20 text-amber-400'
                }`}>
                  {mod.businessProcess}
                </span>
              </div>
              <p className="text-xs text-slate-400">{getModuleLabel(mod.moduleType)}</p>
              <p className="text-2xl font-bold text-white mt-1">{mod.count}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-white mb-4">Activity Timeline</h2>
        <div className="space-y-1 max-h-[500px] overflow-auto">
          {profile.recentActions.map((record: any) => (
            <Link
              key={record.recordId + record.version}
              to={`/records/${record.recordId}`}
              className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-800/50 transition-colors"
            >
              <div className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">{getModuleLabel(record.moduleType)}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${getStateColor(record.state)}`}>
                    {record.previousState ? `${record.previousState} → ${record.state}` : record.state}
                  </span>
                  <span className="text-[10px] text-slate-600">v{record.version}</span>
                </div>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">{record.recordId.slice(0, 16)}...</p>
              </div>
              <span className="text-[10px] text-slate-500 whitespace-nowrap">{formatDateTime(record.timestamps.eventTime)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
