import { EMPTY_GRAPH, addLink, addNode, type Graph, type Lane, type NodeSpec } from './model';
import { RULES, type PillarId } from './rules';
import { LAB_BUILDS } from './labBuilds';
import { isPass } from '../results/useResults';

export interface Objective {
  text: string;
  /** Advisor rules that must report no findings. */
  rules: string[];
  /** Extra condition (e.g. "a queue exists"). */
  ok?: (g: Graph) => boolean;
}

export interface Mission {
  id: string;
  /** 'build' = a "Build it yourself" lab challenge (empty canvas); default is a Chaos Labs incident. */
  kind?: 'chaos' | 'build';
  /** Where "back" goes for build challenges (the ready-made lab). */
  backTo?: string;
  title: string;
  incident: string;
  sev: 'SEV-1' | 'SEV-2';
  pillar: PillarId;
  brief: string;
  objectives: Objective[];
  hint: string;
  explanation: string;
  setup: Graph;
}

function g(nodes: NodeSpec[], links: [string, string][], extra: Partial<Graph> = {}): Graph {
  let out: Graph = { ...EMPTY_GRAPH, ...extra };
  for (const n of nodes) out = addNode(out, n);
  for (const [a, b] of links) out = addLink(out, a, b);
  return out;
}

const findingsOf = (graph: Graph, ruleIds: string[]) => RULES.filter((r) => ruleIds.includes(r.id)).flatMap((r) => r.run(graph));

export const objectiveMet = (graph: Graph, o: Objective) => findingsOf(graph, o.rules).length === 0 && (o.ok ? o.ok(graph) : true);

export function missionStatus(m: Mission, graph: Graph) {
  const results = m.objectives.map((o) => objectiveMet(graph, o));
  const score = Math.round((results.filter(Boolean).length / Math.max(1, results.length)) * 100);
  return { results, score, pass: isPass(score) };
}

/** Components to flag with red indicators: everything implicated by an unmet objective. */
export function missionAlerts(m: Mission, graph: Graph): string[] {
  const ids = new Set<string>();
  for (const o of m.objectives) {
    if (objectiveMet(graph, o)) continue;
    findingsOf(graph, o.rules)
      .flatMap((x) => x.nodeIds)
      .forEach((id) => ids.add(id));
  }
  return [...ids];
}

const byType = (graph: Graph, t: string) => graph.nodes.filter((n) => n.type === t).map((n) => n.id);
const EDGE: NodeSpec[] = [
  { id: 'users', type: 'users' },
  { id: 'dns', type: 'dns' },
];
const OPS: NodeSpec[] = [
  { id: 'mon', type: 'monitor' },
  { id: 'logs', type: 'logs' },
];
const HYBRID_ORDER: Lane[] = ['onprem', 'hybrid', 'public', 'private', 'data', 'ops', 'internet', 'edge'];

export const MISSIONS: Mission[] = [
  {
    id: 'viral-reads',
    title: 'Viral traffic melts the database',
    incident: 'A product went viral. Primary DB CPU is at 99%, p99 latency is 8 s and pages time out.',
    sev: 'SEV-1',
    pillar: 'performance',
    brief: 'Four auto-scaled app servers send every read straight to one primary database. Adding more app servers only makes it worse — the bottleneck is the database.',
    objectives: [
      { text: 'Serve hot reads from an in-memory cache between the app tier and the database', rules: ['perf-cache'] },
      { text: 'Move the remaining read queries off the primary (read/write splitting)', rules: ['perf-replica'] },
    ],
    hint: 'Select the App Servers and use “Connect this → …” to link them to a new Redis Cache from the library. Then add a Read Replica, linked from the Primary DB and from the app tier. The advisor’s Performance tab can also apply both fixes.',
    explanation:
      'Reads are now absorbed by Redis (cache-aside: < 1 ms for the hot set) and a read replica takes the rest, so the primary only handles writes. CPU drops from 99% to ~25% and latency returns to normal. This is the standard first response to read-heavy growth — cheaper and faster than a bigger database.',
    setup: g(
      [
        ...EDGE,
        { id: 'alb', type: 'alb', label: 'Public ALB', tls: true, waf: true },
        { id: 'app', type: 'app', label: 'App Servers', count: 4, az: 'multi', autoscale: true, rollout: 'blue-green' },
        { id: 'db', type: 'sqldb', label: 'Primary DB', az: 'az1', encrypted: true },
        { id: 'standby', type: 'standby', label: 'Standby DB', az: 'az2', encrypted: true },
        ...OPS,
      ],
      [
        ['users', 'dns'],
        ['dns', 'alb'],
        ['alb', 'app'],
        ['app', 'db'],
        ['db', 'standby'],
      ],
    ),
  },
  {
    id: 'az-outage',
    title: 'Availability Zone 1 goes dark',
    incident: 'A power event took out AZ-1. The whole site is returning 502s.',
    sev: 'SEV-1',
    pillar: 'reliability',
    brief: 'Both app servers and the only database live in AZ-1. The load balancer is healthy, but it has no healthy targets left.',
    objectives: [
      { text: 'Run the app tier in both Availability Zones (≥ 2 instances, Multi-AZ)', rules: ['rel-spof'] },
      { text: 'Give the database a synchronous standby in AZ-2 for automatic failover', rules: ['rel-db-standby'] },
    ],
    hint: 'Select the App Servers → Availability Zone → Multi-AZ. Then add a Standby DB in AZ-2 and connect Primary DB → Standby DB.',
    explanation:
      'With instances in both AZs, the ALB simply stops routing to AZ-1 and AZ-2 keeps serving. The Multi-AZ standby is promoted automatically in ~60–120 s with zero data loss (synchronous replication). An AZ outage becomes a capacity blip instead of a full outage.',
    setup: g(
      [
        ...EDGE,
        { id: 'alb', type: 'alb', label: 'Public ALB', tls: true, waf: true },
        { id: 'app', type: 'app', label: 'App Servers', count: 2, az: 'az1', autoscale: true, rollout: 'blue-green' },
        { id: 'db', type: 'sqldb', label: 'Primary DB', az: 'az1', encrypted: true },
        ...OPS,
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
    id: 'public-db',
    title: 'Database exposed to the Internet',
    incident: 'A security scan found your customer database answering on port 5432 from the public Internet — and no WAF in front of the site.',
    sev: 'SEV-1',
    pillar: 'security',
    brief: 'Someone put the database in the public subnet “temporarily” and opened a direct path from the Internet. Customer data is unencrypted at rest.',
    objectives: [
      { text: 'Move the database into the isolated data subnet', rules: ['sec-data-public'] },
      { text: 'Remove every direct Internet → database path', rules: ['sec-direct-internet'] },
      { text: 'Protect the public entry point with a WAF', rules: ['sec-waf'] },
      { text: 'Encrypt the data at rest with KMS', rules: ['sec-encrypt-rest'] },
    ],
    hint: 'Select the Customer DB → Subnet: Isolated Data Subnet and turn on encryption. Select Users and remove the link to the DB. Select the Public ALB and switch on “WAF attached”.',
    explanation:
      'Defense in depth restored: the database is unreachable from the Internet (no route, and its security group only admits the app tier), every request passes TLS + WAF at the load balancer, and stolen disks or snapshots are useless without the KMS key.',
    setup: g(
      [
        ...EDGE,
        { id: 'alb', type: 'alb', label: 'Public ALB', tls: true, waf: false },
        { id: 'app', type: 'app', label: 'App Servers', count: 2, az: 'multi', autoscale: true, rollout: 'blue-green' },
        { id: 'db', type: 'sqldb', label: 'Customer DB', lane: 'public', az: 'az1', encrypted: false },
        { id: 'standby', type: 'standby', label: 'Standby DB', az: 'az2', encrypted: true },
        ...OPS,
      ],
      [
        ['users', 'dns'],
        ['dns', 'alb'],
        ['alb', 'app'],
        ['app', 'db'],
        ['db', 'standby'],
        ['users', 'db'],
      ],
    ),
  },
  {
    id: 'sync-uploads',
    title: 'Video uploads time out the API',
    incident: 'Upload requests take 40–90 s while video is transcoded inline. The API is hitting its 30 s timeout and users retry, making it worse.',
    sev: 'SEV-2',
    pillar: 'performance',
    brief: 'The app servers call the transcoding workers synchronously and wait for each video to finish before responding.',
    objectives: [
      { text: 'Decouple the API from transcoding with a message queue', rules: ['perf-async'], ok: (x) => byType(x, 'queue').length > 0 },
      { text: 'Give the queue a dead-letter queue for corrupt files', rules: ['rel-dlq'], ok: (x) => byType(x, 'queue').length > 0 },
      { text: 'Let the transcoders scale on queue depth', rules: ['sus-scale-zero'] },
    ],
    hint: 'Delete the App → Transcoders link, add a Message Queue and connect App → Queue → Transcoders. Add a Dead-Letter Queue linked from the queue, and enable auto-scaling on the transcoders.',
    explanation:
      'The API now stores the upload, publishes a job and returns 202 Accepted in milliseconds. Transcoders drain the queue at their own pace and scale with its depth; corrupt files land in the DLQ instead of being retried forever. Slow work no longer sits on the request path.',
    setup: g(
      [
        ...EDGE,
        { id: 'alb', type: 'alb', label: 'Public ALB', tls: true, waf: true },
        { id: 'app', type: 'app', label: 'Upload API', count: 2, az: 'multi', autoscale: true, rollout: 'blue-green' },
        { id: 'workers', type: 'worker', label: 'Transcoders', count: 2, az: 'multi', autoscale: false },
        { id: 'media', type: 'object', label: 'Video Storage', encrypted: true, lifecycle: true },
        ...OPS,
      ],
      [
        ['users', 'dns'],
        ['dns', 'alb'],
        ['alb', 'app'],
        ['app', 'workers'],
        ['workers', 'media'],
      ],
    ),
  },
  {
    id: 'hypervisor-n1',
    title: 'One overloaded hypervisor, no failover',
    incident: 'The only ESXi host is at 100% CPU with 8 VMs. If it fails, every internal application goes down with it.',
    sev: 'SEV-2',
    pillar: 'reliability',
    brief: 'Eight 4-vCPU VMs (32 vCPU) are packed onto a single 32-vCPU host. There is no headroom and no second host for HA to restart VMs on.',
    objectives: [
      { text: 'Provide N+1 capacity so every VM can restart after a host failure', rules: ['rel-hv-n1'] },
      { text: 'Keep the cluster consolidated — no more hosts than N+1 needs', rules: ['sus-consolidate'], ok: (x) => x.nodes.some((n) => n.type === 'hypervisor' && n.count >= 2) },
    ],
    hint: 'Select the hypervisor and raise “Physical hosts” until the utilisation bars are green and the N+1 rule is met (32 vCPU of demand needs 2 hosts + 1 spare). Alternatively right-size the VMs to fewer vCPU.',
    explanation:
      'The cluster now has enough capacity to run every VM with one host down, so vSphere/KVM HA can restart a failed host’s VMs on the survivors from shared storage — and you are not paying to power idle hosts beyond the single spare.',
    setup: g(
      [
        { id: 'corp', type: 'users', label: 'Corp Users' },
        { id: 'fw', type: 'firewall', label: 'Perimeter FW', lane: 'edge' },
        { id: 'vds', type: 'vswitch', label: 'Virtual Switch' },
        { id: 'hv', type: 'hypervisor', label: 'ESXi Host', count: 1, vmCount: 8, vcpu: 4, ramGb: 16, az: 'regional' },
        { id: 'san', type: 'block', label: 'SAN / NAS', encrypted: true },
        ...OPS,
        { id: 'jump', type: 'bastion', label: 'Jump Host' },
      ],
      [
        ['corp', 'fw'],
        ['fw', 'vds'],
        ['vds', 'hv'],
        ['hv', 'san'],
      ],
      { laneLabels: { internet: 'Corporate network', edge: 'Perimeter', public: 'Network fabric', private: 'Hypervisor cluster', data: 'Shared storage', ops: 'Management' } },
    ),
  },
  {
    id: 'dx-cut',
    title: 'Direct Connect fibre cut',
    incident: 'A construction crew cut the Direct Connect fibre. On-prem systems cannot reach production in the cloud.',
    sev: 'SEV-1',
    pillar: 'reliability',
    brief: 'The data centre reaches the Transit Gateway over a single Direct Connect circuit. There is no second path for BGP to fail over to.',
    objectives: [{ text: 'Add an independent backup path between on-prem and the Transit Gateway', rules: ['rel-hybrid-backup'] }],
    hint: 'Add a Site-to-Site VPN from the library and connect Corp Apps → VPN → Transit Gateway (or let the advisor’s Reliability tab add it).',
    explanation:
      'With a Site-to-Site VPN as a backup, BGP detects the dead circuit (BFD in < 1 s), withdraws the Direct Connect routes and re-converges onto the IPsec tunnels over the Internet. Throughput is lower until the fibre is repaired, but the hybrid estate stays connected.',
    setup: g(
      [
        { id: 'corp', type: 'onprem', label: 'Corp Apps', count: 2 },
        { id: 'dx', type: 'dx', label: 'Direct Connect' },
        { id: 'tgw', type: 'tgw', label: 'Transit Gateway' },
        { id: 'nlb', type: 'nlb', label: 'Internal NLB' },
        { id: 'app', type: 'app', label: 'Prod Apps', count: 2, az: 'multi', autoscale: true, rollout: 'blue-green' },
        { id: 'redis', type: 'redis', label: 'Redis Cache', count: 2, az: 'multi', encrypted: true },
        { id: 'db', type: 'sqldb', label: 'Primary DB', az: 'az1', encrypted: true },
        { id: 'standby', type: 'standby', label: 'Standby DB', az: 'az2', encrypted: true },
        ...OPS,
        { id: 'ssm', type: 'bastion' },
      ],
      [
        ['corp', 'dx'],
        ['dx', 'tgw'],
        ['tgw', 'nlb'],
        ['nlb', 'app'],
        ['app', 'redis'],
        ['app', 'db'],
        ['db', 'standby'],
      ],
      { laneOrder: HYBRID_ORDER, laneLabels: { private: 'Prod App VPC', data: 'Prod Data VPC', hybrid: 'Hybrid connectivity', onprem: 'On-Prem Data Center' } },
    ),
  },
];

export const findMission = (id: string) => MISSIONS.find((m) => m.id === id) ?? LAB_BUILDS.find((m) => m.id === id);
