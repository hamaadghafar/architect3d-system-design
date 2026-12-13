import { EMPTY_GRAPH, addLink, addNode, type Graph, type NodeSpec } from '../studio/model';

export interface EvolutionStage {
  users: string;
  title: string;
  qps: string;
  servers: string;
  cost: string;
  complexity: 1 | 2 | 3 | 4;
  /** What stopped working at the previous scale. */
  broke: string;
  /** What we added and why. */
  added: { what: string; why: string }[];
  tradeoff: string;
  terms: string[];
  graph: Graph;
}

function g(nodes: NodeSpec[], links: [string, string][]): Graph {
  let out: Graph = EMPTY_GRAPH;
  for (const n of nodes) out = addNode(out, n);
  for (const [a, b] of links) out = addLink(out, a, b);
  return out;
}

export const EVOLUTION: EvolutionStage[] = [
  {
    users: '100 users',
    title: 'One server does everything',
    qps: '~0.1–1 QPS (peak ~5)',
    servers: '1 VM',
    cost: '≈ $20–50 / month',
    complexity: 1,
    broke: 'Nothing yet — and that is the point. At day one the right architecture is the simplest one that works.',
    added: [
      { what: 'One VM running the web app and the database', why: 'Zero operational overhead: one thing to deploy, back up and monitor. Ship features, not infrastructure.' },
      { what: 'DNS pointing straight at the server', why: 'Users need a name to find you; nothing else is required yet.' },
    ],
    tradeoff: 'Accepted day-1 trade-offs: the server is a single point of failure, it sits in a public subnet, and app + DB compete for the same CPU. All fine for 100 users — fix them when they start to hurt.',
    terms: ['SPOF', 'QPS'],
    graph: g(
      [
        { id: 'users', type: 'users' },
        { id: 'dns', type: 'dns' },
        { id: 'app', type: 'vm', label: 'Web App + DB', lane: 'public', az: 'az1', vcpu: 2, ramGb: 4 },
      ],
      [
        ['users', 'dns'],
        ['dns', 'app'],
      ],
    ),
  },
  {
    users: '10K users',
    title: 'Split the tiers, add a load balancer',
    qps: '~10–50 QPS (peak ~150)',
    servers: '2 app VMs + 1 DB',
    cost: '≈ $300–600 / month',
    complexity: 2,
    broke: 'The database and web app fight for the same CPU and RAM; every deploy or crash means downtime; the server is directly exposed to the Internet.',
    added: [
      { what: 'Separate database server in an isolated data subnet', why: 'The DB gets dedicated resources and is no longer reachable from the Internet.' },
      { what: 'Two app servers in a private subnet', why: 'One can be deployed or fail while the other keeps serving.' },
      { what: 'Public load balancer', why: 'Spreads traffic, health-checks the app servers and terminates TLS — the only thing left in the public subnet.' },
    ],
    tradeoff: 'Still a single database and a single Availability Zone. You now operate three tiers instead of one.',
    terms: ['TLS termination', 'SPOF'],
    graph: g(
      [
        { id: 'users', type: 'users' },
        { id: 'dns', type: 'dns' },
        { id: 'alb', type: 'alb', label: 'Public LB', tls: true },
        { id: 'app', type: 'app', label: 'App Servers', count: 2, az: 'az1' },
        { id: 'db', type: 'sqldb', label: 'Primary DB', az: 'az1' },
      ],
      [
        ['users', 'dns'],
        ['dns', 'alb'],
        ['alb', 'app'],
        ['app', 'db'],
      ],
    ),
  },
  {
    users: '1M users',
    title: 'Cache, replicate, auto-scale across 2 AZs',
    qps: '~1K–5K QPS (peak ~15K)',
    servers: '4–12 auto-scaled app servers, Redis, primary + replica',
    cost: '≈ $5K–15K / month',
    complexity: 3,
    broke: 'The primary database hits 90%+ CPU on reads; traffic spikes overwhelm a fixed fleet; an AZ outage would take everything down.',
    added: [
      { what: 'Redis cache between app and DB', why: 'Serves the hot 20% of data that gets 80% of reads in under 1 ms — the DB sees a fraction of the traffic.' },
      { what: 'Read replica', why: 'Moves remaining read and reporting queries off the primary (read/write splitting).' },
      { what: 'Auto-Scaling app servers across AZ-1 and AZ-2', why: 'Capacity follows demand, and losing a whole AZ no longer means an outage.' },
    ],
    tradeoff: 'Cache invalidation and replica lag are now your problems; you need monitoring to see them.',
    terms: ['Availability Zone', 'Read Replica', 'Cache Stampede'],
    graph: g(
      [
        { id: 'users', type: 'users' },
        { id: 'dns', type: 'dns' },
        { id: 'alb', type: 'alb', label: 'Public LB', tls: true },
        { id: 'app', type: 'app', label: 'App ASG', count: 4, az: 'multi', autoscale: true },
        { id: 'redis', type: 'redis', label: 'Redis Cache', count: 2, az: 'multi' },
        { id: 'db', type: 'sqldb', label: 'Primary DB', az: 'az1' },
        { id: 'replica', type: 'replica', label: 'Read Replica', az: 'az2' },
      ],
      [
        ['users', 'dns'],
        ['dns', 'alb'],
        ['alb', 'app'],
        ['app', 'redis'],
        ['app', 'db'],
        ['db', 'replica'],
        ['app', 'replica'],
      ],
    ),
  },
  {
    users: '100M users',
    title: 'Global edge, sharded data, async events',
    qps: '~100K–1M QPS (peak ~3M)',
    servers: 'Hundreds of instances, many services',
    cost: '≈ $500K+ / month',
    complexity: 4,
    broke: 'Static media saturates origin bandwidth; one database cannot hold the data or absorb the writes; slow work (emails, feeds, video) blocks user requests; you are now a DDoS target.',
    added: [
      { what: 'Global CDN + WAF at the edge', why: 'Media and cacheable pages are served from PoPs near users; attacks are filtered before reaching your origin.' },
      { what: 'Database sharding', why: 'Data and writes are split across shards by key, so storage and write throughput scale horizontally.' },
      { what: 'Kafka event queue + worker fleet', why: 'Requests publish an event and return immediately; workers process heavy jobs asynchronously at their own pace.' },
    ],
    tradeoff: 'Cross-shard queries, eventual consistency and a large operational surface. Each piece needs an owning team, SLOs and runbooks.',
    terms: ['Sharding', 'Consistent Hashing', 'WAF', 'Back Pressure'],
    graph: g(
      [
        { id: 'users', type: 'users' },
        { id: 'dns', type: 'dns' },
        { id: 'cdn', type: 'cdn', label: 'Global CDN', tls: true },
        { id: 'waf', type: 'waf' },
        { id: 'alb', type: 'alb', label: 'Public LB', tls: true, waf: true },
        { id: 'app', type: 'app', label: 'App ASG', count: 8, az: 'multi', autoscale: true },
        { id: 'redis', type: 'redis', label: 'Redis Cluster', count: 4, az: 'multi' },
        { id: 'kafka', type: 'queue', label: 'Kafka', count: 3, az: 'multi' },
        { id: 'workers', type: 'worker', label: 'Workers', count: 4, az: 'multi', autoscale: true },
        { id: 'db', type: 'nosql', label: 'DB Shards', count: 4, az: 'az1' },
        { id: 'replica', type: 'replica', label: 'Shard Replicas', count: 2, az: 'az2' },
        { id: 'media', type: 'object', label: 'Media Storage' },
      ],
      [
        ['users', 'dns'],
        ['dns', 'cdn'],
        ['cdn', 'waf'],
        ['waf', 'alb'],
        ['cdn', 'media'],
        ['alb', 'app'],
        ['app', 'redis'],
        ['app', 'db'],
        ['db', 'replica'],
        ['app', 'kafka'],
        ['kafka', 'workers'],
        ['workers', 'db'],
      ],
    ),
  },
];
