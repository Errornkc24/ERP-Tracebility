const BASE = '/api/v1';

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  dashboard: {
    stats: () => fetchJSON(`${BASE}/dashboard/stats`),
    activity: (limit = 50) => fetchJSON(`${BASE}/dashboard/activity?limit=${limit}`),
    volume: (days = 30) => fetchJSON(`${BASE}/dashboard/volume?days=${days}`),
    o2cFunnel: () => fetchJSON(`${BASE}/dashboard/o2c-funnel`),
    r2cFunnel: () => fetchJSON(`${BASE}/dashboard/r2c-funnel`),
    topActors: (limit = 10) => fetchJSON(`${BASE}/dashboard/top-actors?limit=${limit}`),
    stateDistribution: () => fetchJSON(`${BASE}/dashboard/state-distribution`),
    disputeTrend: () => fetchJSON(`${BASE}/dashboard/dispute-trend`),
    orgComparison: () => fetchJSON(`${BASE}/dashboard/org-comparison`),
    moduleCounts: () => fetchJSON(`${BASE}/dashboard/module-counts`),
  },
  search: (q: string) => fetchJSON(`${BASE}/search?q=${encodeURIComponent(q)}`),
  records: {
    get: (id: string) => fetchJSON(`${BASE}/records/${id}`),
    history: (id: string) => fetchJSON(`${BASE}/records/${id}/history`),
    chain: (id: string) => fetchJSON(`${BASE}/records/${id}/chain`),
  },
  modules: {
    list: (type: string, params: Record<string, string> = {}) => {
      const qs = new URLSearchParams(params).toString();
      return fetchJSON(`${BASE}/modules/${type}?${qs}`);
    },
  },
  actors: {
    list: () => fetchJSON(`${BASE}/actors`),
    get: (userId: string) => fetchJSON(`${BASE}/actors/${userId}`),
  },
  query: (params: Record<string, string>) => {
    const qs = new URLSearchParams(params).toString();
    return fetchJSON(`${BASE}/query?${qs}`);
  },
  audit: {
    verify: (txId: string) => fetchJSON(`${BASE}/audit/verify/${txId}`),
  },
  seed: () => fetch(`${BASE}/seed`, { method: 'POST' }).then(r => r.json()),
  status: () => fetchJSON(`${BASE}/status`),
};
