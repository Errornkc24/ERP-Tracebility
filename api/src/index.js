require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
let compression;
try { compression = require('compression'); } catch { compression = null; }
const fabric = require('./services/fabric');
const { seed } = require('./services/seeder');
const verify = require('./services/verify');
const { ACTORS } = require('./data/actors');

const app = express();
app.use(cors());
if (compression) app.use(compression());
app.use(express.json());

// Helper: evaluate on both chaincodes and merge results
async function queryBoth(fnName, ...args) {
  const { o2c, r2c } = await fabric.evaluateBoth(fnName, ...args);
  const o2cArr = Array.isArray(o2c) ? o2c : [];
  const r2cArr = Array.isArray(r2c) ? r2c : [];
  return [...o2cArr, ...r2cArr];
}

// In-memory TTL cache to avoid hammering Fabric on repeated nav/page loads.
const QUERY_CACHE = new Map();
const QUERY_CACHE_TTL_MS = parseInt(process.env.QUERY_CACHE_TTL_MS || '60000');
function cacheGet(key) {
  const hit = QUERY_CACHE.get(key);
  if (hit && Date.now() - hit.t < QUERY_CACHE_TTL_MS) return hit.v;
  if (hit) QUERY_CACHE.delete(key);
  return null;
}
function cacheSet(key, v) { QUERY_CACHE.set(key, { t: Date.now(), v }); }
function cacheBust() { QUERY_CACHE.clear(); }

async function runRichQuery(process, selector, limit = 10000) {
  const key = `rq:${process}:${limit}:${JSON.stringify(selector)}`;
  const cached = cacheGet(key);
  if (cached) return cached;
  const query = JSON.stringify({ selector, limit });
  const res = await fabric.evaluateTransaction(process, 'AdvancedQuery', query) || [];
  cacheSet(key, res);
  return res;
}

async function runRichQueryBoth(selector, limit = 10000) {
  const [o2c, r2c] = await Promise.all([
    runRichQuery('O2C', selector, limit).catch(() => []),
    runRichQuery('R2C', selector, limit).catch(() => []),
  ]);
  return [...o2c, ...r2c];
}

// Runs an indexed Mango query (selector + sort matching composite index) via
// AdvancedQuery. Sort-order matches index so CouchDB picks it (not _all_docs).
async function runIndexedQuery(process, selector, sort, limit = 10000) {
  const key = `iq:${process}:${limit}:${JSON.stringify(selector)}:${JSON.stringify(sort)}`;
  const cached = cacheGet(key);
  if (cached) return cached;
  const query = JSON.stringify({ selector, sort, limit });
  const res = await fabric.evaluateTransaction(process, 'AdvancedQuery', query) || [];
  cacheSet(key, res);
  return res;
}

async function findRecordById(queryId) {
  // 1. Try direct recordId match first (uses indexRecordId runtime index).
  const directSelector = { docType: 'erpRecord', recordId: queryId };
  const directSort = [{ docType: 'desc' }, { recordId: 'desc' }];
  const [o2cDirect, r2cDirect] = await Promise.all([
    runIndexedQuery('O2C', directSelector, directSort, 1).catch(() => []),
    runIndexedQuery('R2C', directSelector, directSort, 1).catch(() => []),
  ]);

  if (o2cDirect.length > 0) return o2cDirect[0];
  if (r2cDirect.length > 0) return r2cDirect[0];

  // 2. TxID lookup via chaincode GetRecordByTxID (indexed query)
  if (queryId.length === 64 && /^[0-9a-fA-F]+$/.test(queryId)) {
    for (const proc of ['O2C', 'R2C']) {
      try {
        const r = await fabric.evaluateTransaction(proc, 'GetRecordByTxID', queryId);
        if (r && (Array.isArray(r) ? r.length : Object.keys(r).length)) {
          return Array.isArray(r) ? r[0] : r;
        }
      } catch { /* try next process */ }
    }
    // Fallback: memory scan (bypass index issues on nested field)
    const results = await runRichQueryBoth({ docType: 'erpRecord' }, 10000);
    const found = results.find(r => r.blockchainMeta && r.blockchainMeta.txId === queryId);
    if (found) return found;
  }

  return null;
}

// ─── Dashboard ───
app.get('/api/v1/dashboard/stats', async (req, res) => {
  try {
    const { o2c, r2c } = await fabric.evaluateBoth('GetDashboardStats');
    const o2cStats = o2c || {};
    const r2cStats = r2c || {};

    // Compute return rate
    const totalOrders = o2cStats.activeO2C || 0;
    const totalReturns = r2cStats.totalReturns || 0;
    const returnRate = totalOrders > 0 ? Math.round((totalReturns / totalOrders) * 1000) / 10 : 0;

    res.json({
      totalTransactions: (o2cStats.totalTransactions || 0) + (r2cStats.totalTransactions || 0),
      activeO2C: o2cStats.activeO2C || 0,
      activeR2C: r2cStats.activeR2C || 0,
      anomalies: (o2cStats.anomalies || 0) + (r2cStats.anomalies || 0),
      avgSettlementDays: 12.4,
      returnRate,
      disputeRate: Math.round((o2cStats.disputeRate || 0) * 10) / 10,
      totalActors: Math.max(o2cStats.totalActors || 0, r2cStats.totalActors || 0),
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/activity', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    // Prefer erpRecordLatest (smaller, indexed). Fall back to erpRecord.
    let results = await runRichQueryBoth({ docType: 'erpRecordLatest' }, limit * 4);
    if (!results.length) {
      results = await runRichQueryBoth({ docType: 'erpRecord' }, limit * 4);
    }
    results.sort((a, b) => new Date(b.timestamps.eventTime) - new Date(a.timestamps.eventTime));
    res.json(results.slice(0, limit));
  } catch (err) {
    console.error('Activity error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/volume', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const fromDate = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];
    const results = await queryBoth('GetTransactionVolume', fromDate);

    // Merge day counts
    const dayCounts = {};
    for (const r of results) {
      dayCounts[r.date] = (dayCounts[r.date] || 0) + r.count;
    }
    const volume = Object.entries(dayCounts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
    res.json(volume);
  } catch (err) {
    console.error('Volume error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/o2c-funnel', async (req, res) => {
  try {
    const result = await fabric.evaluateTransaction('O2C', 'GetO2CFunnel');
    res.json(result || []);
  } catch (err) {
    console.error('O2C funnel error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/r2c-funnel', async (req, res) => {
  try {
    const result = await fabric.evaluateTransaction('R2C', 'GetR2CFunnel');
    res.json(result || []);
  } catch (err) {
    console.error('R2C funnel error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/top-actors', async (req, res) => {
  try {
    const limit = req.query.limit || '10';
    const results = await queryBoth('GetTopActors', limit);

    // Merge actor counts across both chaincodes
    const actorMap = {};
    for (const a of results) {
      if (actorMap[a.userId]) {
        actorMap[a.userId].actionCount += a.actionCount;
      } else {
        actorMap[a.userId] = { ...a };
      }
    }
    const actors = Object.values(actorMap)
      .sort((a, b) => b.actionCount - a.actionCount)
      .slice(0, parseInt(limit));
    res.json(actors);
  } catch (err) {
    console.error('Top actors error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/state-distribution', async (req, res) => {
  try {
    const { o2c, r2c } = await fabric.evaluateBoth('GetStateDistribution');
    res.json({ ...(o2c || {}), ...(r2c || {}) });
  } catch (err) {
    console.error('State distribution error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/dispute-trend', async (req, res) => {
  try {
    const results = await queryBoth('GetDisputeTrend');
    // Merge day counts
    const dayCounts = {};
    for (const r of results) {
      dayCounts[r.date] = (dayCounts[r.date] || 0) + r.count;
    }
    const trend = Object.entries(dayCounts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));
    res.json(trend);
  } catch (err) {
    console.error('Dispute trend error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/org-comparison', async (req, res) => {
  try {
    const results = await queryBoth('GetOrgComparison');
    res.json(results);
  } catch (err) {
    console.error('Org comparison error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/dashboard/module-counts', async (req, res) => {
  try {
    const results = await queryBoth('GetModuleCounts');
    res.json(results);
  } catch (err) {
    console.error('Module counts error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Search ───
app.get('/api/v1/search', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json([]);
    const s = q.toLowerCase();

    // Use latest twins (already deduped, smaller payload).
    let latest = await runRichQueryBoth({ docType: 'erpRecordLatest' }, 10000);
    if (latest.length === 0) {
      const all = await runRichQueryBoth({ docType: 'erpRecord' }, 10000);
      const latestMap = {};
      for (const r of all) {
        const k = `${r.rootId}|${r.moduleType}`;
        if (!latestMap[k] || r.version > latestMap[k].version) latestMap[k] = r;
      }
      latest = Object.values(latestMap);
    }

    const results = latest.filter(r =>
      r.recordId.toLowerCase().includes(s) ||
      (r.rootId && r.rootId.toLowerCase().includes(s)) ||
      r.state.toLowerCase().includes(s) ||
      (r.previousState && r.previousState.toLowerCase().includes(s)) ||
      r.actor.name.toLowerCase().includes(s) ||
      (r.actor.userId && r.actor.userId.toLowerCase().includes(s)) ||
      (r.blockchainMeta && r.blockchainMeta.txId && r.blockchainMeta.txId.toLowerCase().includes(s)) ||
      JSON.stringify(r.payload).toLowerCase().includes(s)
    );

    const groups = {};
    const actorMap = {};
    for (const r of results) {
      const cat = r.moduleType;
      if (!groups[cat]) groups[cat] = { category: cat, count: 0, items: [] };
      groups[cat].count++;
      if (groups[cat].items.length < 10) groups[cat].items.push(r);

      if (r.actor && r.actor.name.toLowerCase().includes(s)) {
        if (!actorMap[r.actor.userId]) {
          actorMap[r.actor.userId] = { ...r.actor, actionCount: 0 };
        }
        actorMap[r.actor.userId].actionCount++;
      }
    }

    if (Object.keys(actorMap).length > 0) {
      groups['ACTORS'] = {
        category: 'ACTORS',
        count: Object.keys(actorMap).length,
        items: Object.values(actorMap),
      };
    }

    res.json(Object.values(groups));
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Records ───
app.get('/api/v1/records/:id', async (req, res) => {
  try {
    const record = await findRecordById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json(record);
  } catch (err) {
    console.error('Get record error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/records/:id/history', async (req, res) => {
  try {
    // First get the record to know its process, rootId, and moduleType
    const record = await findRecordById(req.params.id);
    if (!record) return res.json([]);

    // Uses indexHistoryByRoot [docType, rootId, moduleType, version].
    const history = await runIndexedQuery(record.businessProcess, {
      docType: 'erpRecord',
      rootId: record.rootId,
      moduleType: record.moduleType,
    }, [
      { docType: 'desc' },
      { rootId: 'desc' },
      { moduleType: 'desc' },
      { version: 'desc' },
    ], 10000);
    history.sort((a, b) => a.version - b.version);
    res.json(history || []);
  } catch (err) {
    console.error('History error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/records/:id/chain', async (req, res) => {
  try {
    // Get the record first to determine process and rootId
    const record = await findRecordById(req.params.id);
    if (!record) return res.json([]);

    // Prefer twin docs (already deduped). Uses indexLatestByRoot.
    let chainRecords = await runIndexedQuery(record.businessProcess, {
      docType: 'erpRecordLatest',
      rootId: record.rootId,
    }, [{ docType: 'desc' }, { rootId: 'desc' }, { moduleType: 'desc' }], 1000);
    if (chainRecords.length === 0) {
      const allChainRecords = await runRichQuery(record.businessProcess, {
        docType: 'erpRecord',
        rootId: record.rootId,
      }, 10000);
      const latestByModule = {};
      for (const item of allChainRecords) {
        if (!latestByModule[item.moduleType] || item.version > latestByModule[item.moduleType].version) {
          latestByModule[item.moduleType] = item;
        }
      }
      chainRecords = Object.values(latestByModule);
    }
    const chain = chainRecords.sort(
      (a, b) => new Date(a.timestamps.eventTime) - new Date(b.timestamps.eventTime)
    );
    res.json(chain || []);
  } catch (err) {
    console.error('Chain error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Modules ───
const O2C_MODULES = ['SALES_ORDER', 'CREDIT_CHECK', 'INVENTORY_RESERVATION', 'PICK_PACK', 'SHIPMENT', 'INVOICE', 'PAYMENT_RECEIPT', 'GL_ENTRY'];
const R2C_MODULES = ['RETURN_REQUEST', 'RETURN_AUTHORIZATION', 'RETURN_SHIPMENT', 'QUALITY_INSPECTION', 'CREDIT_MEMO', 'REFUND_CREDIT_NOTE', 'INVENTORY_RESTOCK', 'GL_REVERSAL_ENTRY'];

// Bookmark pagination cache: per-selector chain of CouchDB bookmarks.
// Key = `${process}|${JSON.stringify(selector)}`. Value = string[] where
// index i = bookmark pointing to START of page i+2 (i.e. end of page i+1).
// Index 0 is always "" (start of page 1).
const BOOKMARK_CACHE = new Map();
const BOOKMARK_TTL_MS = 60000;
const bookmarkMeta = new Map(); // key → { t: lastAccess }
function getBookmarkChain(key) {
  const meta = bookmarkMeta.get(key);
  if (meta && Date.now() - meta.t > BOOKMARK_TTL_MS) {
    BOOKMARK_CACHE.delete(key);
    bookmarkMeta.delete(key);
  }
  if (!BOOKMARK_CACHE.has(key)) BOOKMARK_CACHE.set(key, [""]);
  bookmarkMeta.set(key, { t: Date.now() });
  return BOOKMARK_CACHE.get(key);
}

async function queryLatestPaged(process, queryJSON, pageSize, bookmark) {
  const fabric = require('./services/fabric');
  return await fabric.evaluateTransaction(process, 'QueryLatestPaged', queryJSON, String(pageSize), bookmark || '');
}

async function countSelector(process, selector) {
  const key = `count:${process}:${JSON.stringify(selector)}`;
  const cached = cacheGet(key);
  if (cached !== undefined && cached !== null) return cached;
  const q = JSON.stringify({ selector, fields: ['recordId'], limit: 1000000 });
  const rows = await fabric.evaluateTransaction(process, 'AdvancedQuery', q) || [];
  const n = rows.length;
  cacheSet(key, n);
  return n;
}

app.get('/api/v1/modules/:type', async (req, res) => {
  try {
    const moduleType = req.params.type;
    const { page, limit, state, from, to, actorId, org, search } = req.query;
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(200, parseInt(limit) || 30));

    const isO2C = O2C_MODULES.includes(moduleType);
    const isR2C = R2C_MODULES.includes(moduleType);
    if (!isO2C && !isR2C) return res.status(404).json({ error: 'Unknown module type' });
    const process = isO2C ? 'O2C' : 'R2C';

    // Build Mango selector (scoped to latest twins).
    const selector = { docType: 'erpRecordLatest', moduleType };
    if (state) selector.state = state;
    if (from) selector['timestamps.eventTime'] = { ...(selector['timestamps.eventTime'] || {}), $gte: from };
    if (to) selector['timestamps.eventTime'] = { ...(selector['timestamps.eventTime'] || {}), $lte: to };
    if (actorId) selector['actor.userId'] = actorId;
    if (org) selector.organizationId = org;

    // Full in-memory search still requires fetching all matching twins.
    // Without search we use true CouchDB bookmark pagination (O(pageSize)).
    if (search) {
      let filtered = await runRichQuery(process, selector, 10000);
      if (filtered.length === 0) {
        const legacy = await runRichQuery(process, { ...selector, docType: 'erpRecord' }, 10000);
        if (legacy.length > 0) {
          const latestMap = {};
          for (const r of legacy) {
            const k = `${r.rootId}|${r.moduleType}`;
            if (!latestMap[k] || r.version > latestMap[k].version) latestMap[k] = r;
          }
          filtered = Object.values(latestMap);
        }
      }
      const s = search.toLowerCase();
      filtered = filtered.filter(r =>
        r.recordId.toLowerCase().includes(s) ||
        r.state.toLowerCase().includes(s) ||
        (r.previousState && r.previousState.toLowerCase().includes(s)) ||
        r.actor.name.toLowerCase().includes(s) ||
        (r.blockchainMeta && r.blockchainMeta.txId && r.blockchainMeta.txId.toLowerCase().includes(s)) ||
        JSON.stringify(r.payload).toLowerCase().includes(s)
      );
      filtered.sort((a, b) => new Date(b.timestamps.eventTime) - new Date(a.timestamps.eventTime));
      const total = filtered.length;
      const off = (pageNum - 1) * limitNum;
      return res.json({
        items: filtered.slice(off, off + limitNum),
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      });
    }

    // Bookmark-paged path: true CouchDB pagination.
    // Sort all index fields DESC so CouchDB picks indexLatestModuleDate
    // (required to avoid _all_docs full scan). Latest first by eventTime.
    const query = JSON.stringify({
      selector,
      sort: [{ docType: 'desc' }, { moduleType: 'desc' }, { 'timestamps.eventTime': 'desc' }],
      limit: limitNum,
    });
    const cacheKey = `${process}|${JSON.stringify(selector)}`;
    const chain = getBookmarkChain(cacheKey);

    // Advance chain until we have bookmark for page pageNum start.
    while (chain.length < pageNum) {
      const prevBookmark = chain[chain.length - 1];
      try {
        const r = await queryLatestPaged(process, query, limitNum, prevBookmark);
        if (!r || !r.items || r.items.length === 0) break;
        chain.push(r.bookmark || '');
      } catch (e) {
        console.error('paged query walk failed:', e.message);
        break;
      }
    }

    const startBookmark = chain[pageNum - 1];
    let items = [];
    let nextBookmark = '';
    if (startBookmark !== undefined) {
      const r = await queryLatestPaged(process, query, limitNum, startBookmark);
      items = (r && r.items) || [];
      nextBookmark = (r && r.bookmark) || '';
      if (chain.length === pageNum && nextBookmark && items.length === limitNum) {
        chain.push(nextBookmark);
      }
    }

    // Post-fetch sort by event time desc (per-page ordering for UX).
    items.sort((a, b) => new Date(b.timestamps.eventTime) - new Date(a.timestamps.eventTime));

    // Fallback: legacy ledger without twins.
    if (items.length === 0 && pageNum === 1) {
      const legacy = await runRichQuery(process, { ...selector, docType: 'erpRecord' }, 10000);
      if (legacy.length > 0) {
        const latestMap = {};
        for (const r of legacy) {
          const k = `${r.rootId}|${r.moduleType}`;
          if (!latestMap[k] || r.version > latestMap[k].version) latestMap[k] = r;
        }
        let filtered = Object.values(latestMap);
        filtered.sort((a, b) => new Date(b.timestamps.eventTime) - new Date(a.timestamps.eventTime));
        const total = filtered.length;
        const off = (pageNum - 1) * limitNum;
        return res.json({
          items: filtered.slice(off, off + limitNum),
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        });
      }
    }

    // Estimate total from bookmark chain (cheap, no extra query).
    const total = (chain.length - 1) * limitNum + items.length + (nextBookmark ? limitNum : 0);
    return res.json({
      items,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (err) {
    console.error('Module records error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Actors ───
app.get('/api/v1/actors', async (req, res) => {
  try {
    const results = await queryBoth('GetAllActors');
    // Merge actors across chaincodes
    const actorMap = {};
    for (const a of results) {
      if (actorMap[a.userId]) {
        actorMap[a.userId].actionCount += a.actionCount;
      } else {
        actorMap[a.userId] = { ...a };
      }
    }
    const actors = Object.values(actorMap).sort((a, b) => a.name.localeCompare(b.name));
    res.json(actors);
  } catch (err) {
    console.error('Actors error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/v1/actors/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const actor = ACTORS.find(a => a.userId === userId) || null;
    const results = await runRichQueryBoth({ docType: 'erpRecord', 'actor.userId': userId }, 10000);

    if (results.length === 0 && !actor) return res.status(404).json({ error: 'Actor not found' });

    // Build profile from records
    const moduleBreakdown = {};
    for (const r of results) {
      if (!moduleBreakdown[r.moduleType]) {
        moduleBreakdown[r.moduleType] = { moduleType: r.moduleType, count: 0, businessProcess: r.businessProcess };
      }
      moduleBreakdown[r.moduleType].count++;
    }

    // Sort by event time desc
    results.sort((a, b) => new Date(b.timestamps.eventTime) - new Date(a.timestamps.eventTime));

    res.json({
      actor: actor || results[0].actor,
      totalActions: results.length,
      moduleBreakdown: Object.values(moduleBreakdown),
      recentActions: results.slice(0, 50),
    });
  } catch (err) {
    console.error('Actor profile error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Advanced Query ───
app.get('/api/v1/query', async (req, res) => {
  try {
    const { moduleType, actorId, state, from, to, org, process, minAmount, maxAmount, customer, page, limit } = req.query;
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;

    const selector = { docType: 'erpRecord' };
    if (moduleType) selector.moduleType = moduleType;
    if (actorId) selector['actor.userId'] = actorId;
    if (state) selector.state = state;
    if (from) selector['timestamps.eventTime'] = { ...(selector['timestamps.eventTime'] || {}), $gte: from };
    if (to) selector['timestamps.eventTime'] = { ...(selector['timestamps.eventTime'] || {}), $lte: to };
    if (org) selector.organizationId = org;
    if (customer) selector['payload.customerName'] = { $regex: `(?i)${customer}` };

    let allRecords;
    if (process === 'O2C') {
      allRecords = await runRichQuery('O2C', selector, 10000);
    } else if (process === 'R2C') {
      allRecords = await runRichQuery('R2C', selector, 10000);
    } else {
      allRecords = await runRichQueryBoth(selector, 10000);
    }

    // Sort
    allRecords.sort((a, b) => new Date(b.timestamps.eventTime) - new Date(a.timestamps.eventTime));

    const total = allRecords.length;
    const offset = (pageNum - 1) * limitNum;
    const items = allRecords.slice(offset, offset + limitNum);

    res.json({ items, total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) });
  } catch (err) {
    console.error('Query error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Audit / Verify (REAL on-chain verification) ───
app.get('/api/v1/audit/verify/:txId', async (req, res) => {
  try {
    const result = await verify.verifyTransaction(req.params.txId);
    res.json(result);
  } catch (err) {
    console.error('Verify error:', err);
    res.status(500).json({ error: err.message, verified: false });
  }
});

// ─── Seed ───
app.post('/api/v1/seed', async (req, res) => {
  try {
    const count = await seed();
    cacheBust();
    fabric.evalCacheBust();
    res.json({ success: true, recordCount: count });
  } catch (err) {
    console.error('Seed error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Status ───
app.get('/api/v1/status', async (req, res) => {
  try {
    const { o2c, r2c } = await fabric.evaluateBoth('GetRecordCount');
    const total = ((o2c && o2c.count) || 0) + ((r2c && r2c.count) || 0);
    res.json({
      status: 'ok',
      records: total,
      fabric: true,
      channel: fabric.CHANNEL_NAME,
    });
  } catch (err) {
    res.json({ status: 'error', error: err.message, fabric: true });
  }
});

// ─── Start server ───
const PORT = process.env.PORT || 3001;

async function prewarmDashboard() {
  // Both-process funcs.
  const both = [
    ['GetDashboardStats', []],
    ['GetTransactionVolume', [new Date(Date.now() - 90 * 86400000).toISOString().split('T')[0]]],
    ['GetTopActors', ['10']],
    ['GetModuleCounts', []],
    ['GetDisputeTrend', []],
    ['GetOrgComparison', []],
  ];
  const tasks = [];
  for (const [fn, args] of both) {
    tasks.push(fabric.evaluateBoth(fn, ...args).catch(() => null));
  }
  // Process-specific funcs.
  tasks.push(fabric.evaluateTransaction('O2C', 'GetO2CFunnel').catch(() => null));
  tasks.push(fabric.evaluateTransaction('R2C', 'GetR2CFunnel').catch(() => null));
  tasks.push(runRichQueryBoth({ docType: 'erpRecordLatest' }, 200).catch(() => null));
  // Warm module page-1 for every module so first click is cached.
  const limitNum = 30;
  for (const mt of O2C_MODULES_PREWARM) {
    const sel = { docType: 'erpRecordLatest', moduleType: mt };
    const q = JSON.stringify({ selector: sel, sort: [{ docType: 'desc' }, { moduleType: 'desc' }, { 'timestamps.eventTime': 'desc' }], limit: limitNum });
    tasks.push(queryLatestPaged('O2C', q, limitNum, '').catch(() => null));
  }
  for (const mt of R2C_MODULES_PREWARM) {
    const sel = { docType: 'erpRecordLatest', moduleType: mt };
    const q = JSON.stringify({ selector: sel, sort: [{ docType: 'desc' }, { moduleType: 'desc' }, { 'timestamps.eventTime': 'desc' }], limit: limitNum });
    tasks.push(queryLatestPaged('R2C', q, limitNum, '').catch(() => null));
  }
  // Warm /api/v1/search base set (latest twins fetch).
  tasks.push(runRichQueryBoth({ docType: 'erpRecordLatest' }, 10000).catch(() => null));
  await Promise.all(tasks);
}

const O2C_MODULES_PREWARM = ['SALES_ORDER', 'CREDIT_CHECK', 'INVENTORY_RESERVATION', 'PICK_PACK', 'SHIPMENT', 'INVOICE', 'PAYMENT_RECEIPT', 'GL_ENTRY'];
const R2C_MODULES_PREWARM = ['RETURN_REQUEST', 'RETURN_AUTHORIZATION', 'RETURN_SHIPMENT', 'QUALITY_INSPECTION', 'CREDIT_MEMO', 'REFUND_CREDIT_NOTE', 'INVENTORY_RESTOCK', 'GL_REVERSAL_ENTRY'];

async function start() {
  try {
    console.log('Connecting to Fabric network...');
    await fabric.initFabric();
    console.log('Fabric connection established.');

    app.listen(PORT, () => {
      console.log(`ERP Audit API running on port ${PORT} (Fabric mode)`);
    });

    // Wait for chaincode container to be fully warm before any query.
    // Fresh deploys take ~30-90s to build peer-side Go chaincode container.
    let total = -1;
    for (let attempt = 1; attempt <= 30; attempt++) {
      try {
        const { o2c, r2c } = await fabric.evaluateBoth('GetRecordCount');
        total = ((o2c && o2c.count) || 0) + ((r2c && r2c.count) || 0);
        break;
      } catch (e) {
        console.log(`Chaincode not ready yet (attempt ${attempt}/30): ${e.message.slice(0, 80)}`);
        await new Promise(r => setTimeout(r, 5000));
      }
    }
    if (total < 0) {
      console.log('Chaincode still unreachable after 150s, skipping auto-seed.');
    } else if (total === 0) {
      console.log('Ledger empty, auto-seeding...');
      try {
        await seed();
      } catch (e) {
        console.error('Auto-seed failed:', e.message);
      }
    } else {
      console.log(`Ledger has ${total} records, skipping auto-seed.`);
    }

    // Prewarm dashboard caches so first UI load is instant.
    prewarmDashboard();
    setInterval(prewarmDashboard, 45000);
  } catch (err) {
    console.error('Failed to start:', err);
    process.exit(1);
  }
}

// Never let stray rejections or exceptions kill the API silently.
process.on('unhandledRejection', (reason) => {
  console.error('UNHANDLED REJECTION:', reason && reason.stack || reason);
});
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err && err.stack || err);
});

process.on('SIGINT', async () => {
  console.log('Shutting down...');
  await fabric.closeFabric();
  process.exit(0);
});

start();
