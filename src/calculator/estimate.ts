/** Back-of-the-envelope capacity estimation — pure functions, no I/O. */

export type SizeUnit = 'KB' | 'MB';

export interface CapacityInput {
  dau: number;
  readsPerUser: number;
  writesPerUser: number;
  payload: number;
  unit: SizeUnit;
  retentionYears: number;
  /** Peak-to-average traffic multiplier. */
  peakFactor: number;
  /** Copies of every byte stored (replication / backups). */
  replication: number;
}

export interface Preset {
  id: string;
  name: string;
  note: string;
  input: CapacityInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'url',
    name: 'URL Shortener',
    note: '100:1 read-heavy; each record is tiny (short code → long URL, ~0.5 KB).',
    input: { dau: 10_000_000, readsPerUser: 10, writesPerUser: 0.1, payload: 0.5, unit: 'KB', retentionYears: 5, peakFactor: 3, replication: 3 },
  },
  {
    id: 'feed',
    name: 'Social Feed',
    note: 'Users scroll far more than they post; posts are ~2 KB of text + metadata (media stored separately).',
    input: { dau: 50_000_000, readsPerUser: 60, writesPerUser: 2, payload: 2, unit: 'KB', retentionYears: 3, peakFactor: 3, replication: 3 },
  },
  {
    id: 'video',
    name: 'Video Streaming',
    note: 'A few views per user per day; each view streams ~300 MB. Uploads are rare but huge.',
    input: { dau: 20_000_000, readsPerUser: 3, writesPerUser: 0.002, payload: 300, unit: 'MB', retentionYears: 10, peakFactor: 3, replication: 3 },
  },
  {
    id: 'custom',
    name: 'Custom',
    note: 'Start from a small product and change any input.',
    input: { dau: 100_000, readsPerUser: 20, writesPerUser: 2, payload: 5, unit: 'KB', retentionYears: 2, peakFactor: 3, replication: 3 },
  },
];

const SECONDS_PER_DAY = 86_400;
const KB = 1_000;
const MB = 1_000_000;

export interface Recommendation {
  level: 'ok' | 'add' | 'critical';
  title: string;
  why: string;
}

export interface CapacityResult {
  readQps: number;
  writeQps: number;
  avgQps: number;
  peakQps: number;
  peakReadQps: number;
  peakWriteQps: number;
  readWriteRatio: number;
  dailyStorageBytes: number;
  totalStorageBytes: number;
  ingressBps: number;
  egressBps: number;
  peakEgressBps: number;
  appServers: number;
  steps: { label: string; math: string; value: string }[];
  recommendations: Recommendation[];
}

export const fmtNum = (n: number) => {
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K`;
  if (n >= 10) return Math.round(n).toString();
  return n.toFixed(n >= 1 ? 1 : 2);
};

export const fmtBytes = (b: number) => {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
  let v = b;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
};

/** Bandwidth: MB/s below 125 MB/s (1 Gbps), Gbps above. */
export const fmtBandwidth = (bytesPerSec: number) => {
  const gbps = (bytesPerSec * 8) / 1e9;
  if (gbps >= 1) return `${gbps >= 100 ? Math.round(gbps) : gbps.toFixed(1)} Gbps`;
  const mbs = bytesPerSec / MB;
  return mbs >= 0.1 ? `${mbs.toFixed(mbs >= 10 ? 0 : 1)} MB/s` : `${(bytesPerSec / KB).toFixed(1)} KB/s`;
};

/** Rule of thumb: one stateless app server handles ~1,000 simple requests/s. */
const RPS_PER_SERVER = 1_000;

export function estimate(i: CapacityInput): CapacityResult {
  const payloadBytes = i.payload * (i.unit === 'MB' ? MB : KB);
  const dailyReads = i.dau * i.readsPerUser;
  const dailyWrites = i.dau * i.writesPerUser;
  const readQps = dailyReads / SECONDS_PER_DAY;
  const writeQps = dailyWrites / SECONDS_PER_DAY;
  const avgQps = readQps + writeQps;
  const peakQps = avgQps * i.peakFactor;
  const peakReadQps = readQps * i.peakFactor;
  const peakWriteQps = writeQps * i.peakFactor;
  const dailyStorageBytes = dailyWrites * payloadBytes;
  const totalStorageBytes = dailyStorageBytes * 365 * i.retentionYears * i.replication;
  const ingressBps = writeQps * payloadBytes;
  const egressBps = readQps * payloadBytes;
  const peakEgressBps = egressBps * i.peakFactor;
  // Only requests that reach origin need app servers; very large payloads are served by a CDN.
  const originQps = i.unit === 'MB' && i.payload >= 1 ? peakWriteQps + peakReadQps * 0.05 : peakQps;
  const appServers = Math.max(1, Math.ceil(originQps / RPS_PER_SERVER)) + 1;
  const readWriteRatio = writeQps > 0 ? readQps / writeQps : Infinity;

  const steps = [
    { label: 'Daily reads', math: `${fmtNum(i.dau)} DAU × ${i.readsPerUser} reads`, value: fmtNum(dailyReads) },
    { label: 'Daily writes', math: `${fmtNum(i.dau)} DAU × ${i.writesPerUser} writes`, value: fmtNum(dailyWrites) },
    { label: 'Average QPS', math: `(${fmtNum(dailyReads)} + ${fmtNum(dailyWrites)}) ÷ 86,400 s`, value: `${fmtNum(avgQps)} req/s` },
    { label: 'Peak QPS', math: `${fmtNum(avgQps)} × ${i.peakFactor} (peak factor)`, value: `${fmtNum(peakQps)} req/s` },
    { label: 'Storage per day', math: `${fmtNum(dailyWrites)} writes × ${i.payload} ${i.unit}`, value: fmtBytes(dailyStorageBytes) },
    {
      label: `Storage over ${i.retentionYears} yr`,
      math: `${fmtBytes(dailyStorageBytes)} × 365 × ${i.retentionYears} × ${i.replication} copies`,
      value: fmtBytes(totalStorageBytes),
    },
    { label: 'Egress (avg)', math: `${fmtNum(readQps)} reads/s × ${i.payload} ${i.unit}`, value: fmtBandwidth(egressBps) },
    { label: 'App servers', math: `⌈peak origin QPS ÷ ~1,000 per server⌉ + 1 spare (N+1)`, value: `${appServers}` },
  ];

  const rec: Recommendation[] = [];
  if (peakQps < 50 && totalStorageBytes < 100e9) {
    rec.push({ level: 'ok', title: 'A single server (plus backups) is enough', why: `At ~${fmtNum(peakQps)} req/s peak, one modest VM with the database alongside handles the load. Add redundancy when downtime starts to cost money.` });
  } else {
    rec.push({ level: 'add', title: `Load balancer + ${appServers} stateless app servers across 2 AZs`, why: `Peak origin load needs ~${appServers - 1} servers at ~1K req/s each, plus one spare so a failure or deploy never drops capacity.` });
  }
  if (peakReadQps > 1_000) {
    rec.push({ level: peakReadQps > 20_000 ? 'critical' : 'add', title: 'Add a Redis cache in front of the database', why: `${fmtNum(peakReadQps)} reads/s at peak is beyond what one database serves comfortably. A cache with a 90% hit rate cuts DB reads to ~${fmtNum(peakReadQps * 0.1)}/s.` });
  }
  if (peakReadQps > 5_000 && readWriteRatio > 5) {
    rec.push({ level: 'add', title: 'Add read replicas (read/write splitting)', why: `Reads outnumber writes ${Number.isFinite(readWriteRatio) ? `~${fmtNum(readWriteRatio)}:1` : 'massively'}. Replicas absorb cache misses and reporting queries so the primary only handles writes.` });
  }
  if (peakWriteQps > 3_000 || totalStorageBytes > 10e12) {
    rec.push({
      level: peakWriteQps > 20_000 || totalStorageBytes > 100e12 ? 'critical' : 'add',
      title: 'Shard the database (consistent hashing)',
      why: `${fmtNum(peakWriteQps)} writes/s and ${fmtBytes(totalStorageBytes)} stored exceed a single primary (~1–5K writes/s, low tens of TB). Partition by a high-cardinality key such as user id.`,
    });
  }
  if (peakEgressBps * 8 > 1e9 || (i.unit === 'MB' && i.payload >= 1)) {
    rec.push({ level: peakEgressBps * 8 > 50e9 ? 'critical' : 'add', title: 'Serve content from a CDN + object storage', why: `Peak egress of ${fmtBandwidth(peakEgressBps)} would saturate origin links and is expensive from compute. A CDN serves it from edge PoPs; object storage holds the bytes.` });
  }
  if (peakWriteQps > 500 || (i.unit === 'MB' && i.payload >= 5 && i.writesPerUser > 0)) {
    rec.push({ level: 'add', title: 'Put writes / heavy processing behind a queue', why: 'Bursty writes and slow processing (thumbnails, transcoding, fan-out) should be accepted fast and processed asynchronously by workers.' });
  }
  if (totalStorageBytes > 1e15) {
    rec.push({ level: 'critical', title: 'Tier cold data to archive storage', why: `${fmtBytes(totalStorageBytes)} over the retention period — lifecycle old data to cheaper archive tiers or reconsider retention.` });
  }

  return { readQps, writeQps, avgQps, peakQps, peakReadQps, peakWriteQps, readWriteRatio, dailyStorageBytes, totalStorageBytes, ingressBps, egressBps, peakEgressBps, appServers, steps, recommendations: rec };
}

/* ------------------------------------------------------------------ */
/* Rough monthly cloud cost                                            */
/* ------------------------------------------------------------------ */

export interface CostLine {
  label: string;
  detail: string;
  usd: number;
}

export interface CostEstimate {
  lines: CostLine[];
  total: number;
}

/** Ballpark on-demand list prices (USD), typical of the big public clouds in one region. */
export const PRICES = {
  appServerMonth: 70, // ~2 vCPU / 8 GB VM
  loadBalancerMonth: 25,
  dbNodeMonth: 200, // ~4 vCPU / 16 GB managed database instance
  cacheNodeMonth: 120, // ~13 GB managed Redis node
  blockGbMonth: 0.1, // database / SSD storage
  objectGbMonth: 0.023, // object storage (S3-class)
  egressGb: 0.09, // internet egress from origin
  cdnEgressGb: 0.02, // CDN egress at volume
  queueMillion: 0.4,
};

const SECONDS_PER_MONTH = 2_592_000;
const GB = 1e9;
const usd = (n: number) => '$' + n.toLocaleString();

export const fmtUsd = (n: number) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 10_000 ? '$' + Math.round(n / 1000) + 'K' : usd(Math.round(n)));

/** Order-of-magnitude monthly bill for the sizing above. Not a quote. */
export function estimateCost(i: CapacityInput, r: CapacityResult): CostEstimate {
  const lines: CostLine[] = [];
  const bigMedia = i.unit === 'MB' && i.payload >= 1;
  const useCdn = r.peakEgressBps * 8 > 1e9 || bigMedia;

  lines.push({ label: 'App servers', detail: `${r.appServers} × ~${usd(PRICES.appServerMonth)}/mo VM`, usd: r.appServers * PRICES.appServerMonth });
  if (r.appServers > 1) lines.push({ label: 'Load balancer', detail: 'Managed L7 load balancer', usd: PRICES.loadBalancerMonth });

  const shards = Math.max(1, Math.ceil(r.peakWriteQps / 3_000));
  const perShard = r.peakReadQps > 5_000 && r.readWriteRatio > 5 ? 3 : r.peakQps < 50 ? 1 : 2;
  const shape = perShard === 1 ? 'single node' : perShard === 2 ? 'primary + standby' : 'primary + standby + replica';
  lines.push({
    label: 'Database',
    detail: `${shards} shard${shards > 1 ? 's' : ''} × ${perShard} node${perShard > 1 ? 's' : ''} (${shape})`,
    usd: shards * perShard * PRICES.dbNodeMonth,
  });

  if (r.peakReadQps > 1_000) {
    const nodes = Math.ceil(r.peakReadQps / 50_000) + 1;
    lines.push({ label: 'Cache (Redis)', detail: `${nodes} nodes incl. 1 replica`, usd: nodes * PRICES.cacheNodeMonth });
  }

  const yearOneGb = (r.dailyStorageBytes * 365 * i.replication) / GB;
  const gbPrice = bigMedia ? PRICES.objectGbMonth : PRICES.blockGbMonth;
  lines.push({
    label: 'Storage (after 1 year)',
    detail: `${fmtNum(yearOneGb)} GB × ${usd(gbPrice)}/GB-mo (${bigMedia ? 'object storage' : 'database SSD'}); grows every year`,
    usd: yearOneGb * gbPrice,
  });

  const egressGb = (r.egressBps * SECONDS_PER_MONTH) / GB;
  const egressPrice = useCdn ? PRICES.cdnEgressGb : PRICES.egressGb;
  lines.push({ label: useCdn ? 'CDN bandwidth' : 'Internet egress', detail: `${fmtNum(egressGb)} GB/mo × ${usd(egressPrice)}/GB`, usd: egressGb * egressPrice });

  if (r.peakWriteQps > 500 || (i.unit === 'MB' && i.payload >= 5 && i.writesPerUser > 0)) {
    const msgs = (r.writeQps * SECONDS_PER_MONTH) / 1e6;
    lines.push({ label: 'Queue', detail: `${fmtNum(msgs)}M messages/mo`, usd: msgs * PRICES.queueMillion });
  }

  const total = lines.reduce((s, l) => s + l.usd, 0);
  return { lines, total };
}
