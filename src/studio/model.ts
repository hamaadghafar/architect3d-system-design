import type { NodeKind } from '../components/three/ServerNode';
import { C } from '../three/palette';

/* ------------------------------------------------------------------ */
/*  Architecture graph shared by the builder, blueprints and advisor   */
/* ------------------------------------------------------------------ */

/** Placement lanes, left → right in 3D. Public/Private/Data are VPC subnets and honour Availability Zones. */
export type Lane = 'internet' | 'edge' | 'public' | 'private' | 'data' | 'ops' | 'hybrid' | 'onprem';
export const LANE_ORDER: Lane[] = ['internet', 'edge', 'public', 'private', 'data', 'ops', 'hybrid', 'onprem'];
export const SUBNET_LANES: Lane[] = ['public', 'private', 'data'];

export const LANE_META: Record<Lane, { label: string; color: string; hint: string }> = {
  internet: { label: 'Internet', color: '#e2e8f0', hint: 'Users and clients outside your network' },
  edge: { label: 'Edge & Perimeter', color: C.edge, hint: 'Global services in front of your origin (DNS, CDN, WAF, DDoS)' },
  public: { label: 'Public Subnet', color: C.public, hint: 'Has a route to the Internet Gateway; only load balancers / NAT belong here' },
  private: { label: 'Private App Subnet', color: C.private, hint: 'No inbound Internet route; compute lives here' },
  data: { label: 'Isolated Data Subnet', color: C.db, hint: 'Reachable only from the app tier security group' },
  ops: { label: 'Operations & Shared Services', color: '#94a3b8', hint: 'Monitoring, logging and admin access' },
  hybrid: { label: 'Hybrid Connectivity', color: C.vpn, hint: 'VPN, Direct Connect, Transit Gateway' },
  onprem: { label: 'On-Premises Data Center', color: '#34d399', hint: 'Your own facility' },
};

/** regional = not tied to an AZ (global/managed); multi = instances spread across AZ-1 and AZ-2. */
export type AzMode = 'regional' | 'az1' | 'az2' | 'multi';
export const AZ_LABEL: Record<AzMode, string> = { regional: 'Regional / global', az1: 'AZ-1 only', az2: 'AZ-2 only', multi: 'Multi-AZ (AZ-1 + AZ-2)' };

export type Rollout = 'manual' | 'rolling' | 'blue-green';

export type ResourceTypeId =
  | 'users'
  | 'dns'
  | 'cdn'
  | 'waf'
  | 'shield'
  | 'igw'
  | 'nat'
  | 'alb'
  | 'nlb'
  | 'apigw'
  | 'firewall'
  | 'vswitch'
  | 'vpn'
  | 'dx'
  | 'tgw'
  | 'hypervisor'
  | 'vm'
  | 'app'
  | 'service'
  | 'k8s'
  | 'worker'
  | 'lambda'
  | 'redis'
  | 'sqldb'
  | 'nosql'
  | 'replica'
  | 'standby'
  | 'queue'
  | 'dlq'
  | 'object'
  | 'block'
  | 'monitor'
  | 'logs'
  | 'bastion'
  | 'onprem';

export type Role =
  | 'client'
  | 'edge'
  | 'entry'
  | 'lb'
  | 'security'
  | 'network'
  | 'hybrid'
  | 'hypervisor'
  | 'compute'
  | 'serverless'
  | 'cache'
  | 'db'
  | 'replica'
  | 'standby'
  | 'queue'
  | 'dlq'
  | 'storage'
  | 'ops'
  | 'onprem';

export type Category = 'network' | 'compute' | 'data' | 'ops';

export interface BNode {
  id: string;
  type: ResourceTypeId;
  label: string;
  lane: Lane;
  az: AzMode;
  /** Instances in this group (servers, cache nodes, hypervisor hosts…). */
  count: number;
  vmCount?: number;
  vcpu?: number;
  ramGb?: number;
  encrypted?: boolean;
  waf?: boolean;
  tls?: boolean;
  healthChecks?: boolean;
  autoscale?: boolean;
  rollout?: Rollout;
  lifecycle?: boolean;
}

export interface BLink {
  id: string;
  from: string;
  to: string;
}

export type ZoneKey = Lane | 'az1' | 'az2';

export interface Graph {
  nodes: BNode[];
  links: BLink[];
  /** Optional relabelling of lanes (e.g. "Prod App VPC" instead of "Private App Subnet"). */
  laneLabels: Partial<Record<Lane, string>>;
  /** Optional left → right lane order (defaults to LANE_ORDER). */
  laneOrder?: Lane[];
  /** Zones added explicitly from the library, even if still empty. */
  extraZones: ZoneKey[];
}

export const EMPTY_GRAPH: Graph = { nodes: [], links: [], laneLabels: {}, extraZones: [] };

export interface ResourceDef {
  type: ResourceTypeId;
  name: string;
  short: string;
  category: Category;
  role: Role;
  kind: NodeKind | 'hypervisor';
  color: string;
  lane: Lane;
  az: AzMode;
  description: string;
  keywords?: string;
  /** Can be placed per-AZ / Multi-AZ inside a subnet. */
  azAware?: boolean;
  /** Instance count is adjustable. */
  scalable?: boolean;
  defaults?: Partial<BNode>;
}

const D = (d: ResourceDef) => d;

export const RESOURCES: Record<ResourceTypeId, ResourceDef> = {
  users: D({ type: 'users', name: 'Internet Users', short: 'Users', category: 'network', role: 'client', kind: 'client', color: C.client, lane: 'internet', az: 'regional', description: 'Browsers and mobile apps on the public Internet — untrusted traffic that must pass your edge controls.', keywords: 'clients browser mobile internet' }),
  dns: D({ type: 'dns', name: 'DNS (Route 53 / Anycast)', short: 'DNS', category: 'network', role: 'edge', kind: 'dns', color: C.edge, lane: 'edge', az: 'regional', description: 'Resolves your domain to the edge. Health-checked, latency- or geo-based records give global failover before a packet reaches your origin.', keywords: 'route53 domain anycast' }),
  cdn: D({ type: 'cdn', name: 'CDN (Edge Cache)', short: 'CDN', category: 'network', role: 'entry', kind: 'cdn', color: C.edge, lane: 'edge', az: 'regional', description: 'Caches static and cacheable content at PoPs near users, terminates TLS at the edge and hides origin IPs.', keywords: 'cloudfront cloudflare akamai edge cache static', defaults: { tls: true, waf: false } }),
  waf: D({ type: 'waf', name: 'WAF (Web App Firewall)', short: 'WAF', category: 'network', role: 'security', kind: 'firewall', color: C.security, lane: 'edge', az: 'regional', description: 'Layer-7 filtering (OWASP Top 10, SQLi, XSS, bot and rate rules) attached at the CDN or load balancer.', keywords: 'firewall owasp security' }),
  shield: D({ type: 'shield', name: 'DDoS Shield', short: 'DDoS Shield', category: 'network', role: 'security', kind: 'firewall', color: '#f97316', lane: 'edge', az: 'regional', description: 'Always-on volumetric (L3/L4) DDoS mitigation across the provider edge (AWS Shield, Cloudflare).', keywords: 'ddos shield protection' }),
  igw: D({ type: 'igw', name: 'Internet Gateway', short: 'IGW', category: 'network', role: 'network', kind: 'gateway', color: C.public, lane: 'public', az: 'regional', description: 'Gives the public subnets a route to the Internet. Subnets without a route to it are private.', keywords: 'internet gateway igw' }),
  nat: D({ type: 'nat', name: 'NAT Gateway', short: 'NAT', category: 'network', role: 'network', kind: 'router', color: C.public, lane: 'public', az: 'multi', azAware: true, scalable: true, description: 'Outbound-only Internet access for private subnets (OS patches, external APIs). Nothing can initiate a connection inwards. One per AZ.', keywords: 'nat egress outbound patching', defaults: { count: 2 } }),
  alb: D({ type: 'alb', name: 'Public Load Balancer (L7 ALB)', short: 'ALB', category: 'network', role: 'lb', kind: 'loadbalancer', color: C.gateway, lane: 'public', az: 'multi', azAware: true, description: 'Internet-facing L7 load balancer in the public subnets of every AZ. Terminates TLS, routes by host/path and health-checks targets in private subnets.', keywords: 'alb load balancer l7 application elb', defaults: { tls: true, waf: false, healthChecks: true } }),
  nlb: D({ type: 'nlb', name: 'Internal Load Balancer (L4 NLB)', short: 'Internal NLB', category: 'network', role: 'lb', kind: 'loadbalancer', color: C.gateway, lane: 'private', az: 'multi', azAware: true, description: 'Internal L4 load balancer between tiers (web → app, app → service). Never reachable from the Internet.', keywords: 'nlb internal l4 network load balancer', defaults: { healthChecks: true } }),
  apigw: D({ type: 'apigw', name: 'API Gateway', short: 'API Gateway', category: 'network', role: 'entry', kind: 'gateway', color: C.gateway, lane: 'public', az: 'multi', azAware: true, description: 'Managed front door for APIs: JWT/OAuth auth, rate limiting and quotas, request validation and routing to services.', keywords: 'api gateway jwt rate limit', defaults: { tls: true, waf: false } }),
  firewall: D({ type: 'firewall', name: 'Network Firewall', short: 'Firewall', category: 'network', role: 'security', kind: 'firewall', color: C.security, lane: 'public', az: 'regional', description: 'Stateful L3–L7 inspection between networks (east-west and north-south), e.g. in a central security/inspection VPC or at the DC perimeter.', keywords: 'firewall palo alto inspection security' }),
  vswitch: D({ type: 'vswitch', name: 'Virtual Switch', short: 'vSwitch', category: 'network', role: 'network', kind: 'router', color: C.hybrid, lane: 'public', az: 'regional', description: 'Distributed virtual switch (VMware vDS / Open vSwitch) connecting VM NICs to VLANs/port groups across hypervisor hosts.', keywords: 'vswitch vds ovs vlan virtual network' }),
  vpn: D({ type: 'vpn', name: 'Site-to-Site VPN', short: 'VPN', category: 'network', role: 'hybrid', kind: 'vpn', color: C.vpn, lane: 'hybrid', az: 'regional', scalable: true, description: 'Encrypted IPsec tunnels over the Internet between on-prem and the cloud. Quick to set up; ideal as backup to Direct Connect.', keywords: 'vpn ipsec tunnel hybrid' }),
  dx: D({ type: 'dx', name: 'Direct Connect', short: 'Direct Connect', category: 'network', role: 'hybrid', kind: 'vpn', color: C.dx, lane: 'hybrid', az: 'regional', scalable: true, description: 'Dedicated private fibre circuit to the cloud: predictable latency and high bandwidth. Add MACsec or IPsec for encryption.', keywords: 'direct connect dx expressroute interconnect hybrid' }),
  tgw: D({ type: 'tgw', name: 'Transit Gateway', short: 'Transit GW', category: 'network', role: 'hybrid', kind: 'hub', color: C.hybrid, lane: 'hybrid', az: 'regional', description: 'Hub router connecting many VPCs and on-prem links, with route tables enforcing segmentation between them.', keywords: 'transit gateway tgw hub vpc' }),

  hypervisor: D({ type: 'hypervisor', name: 'Hypervisor Host (ESXi / KVM)', short: 'Hypervisor', category: 'compute', role: 'hypervisor', kind: 'hypervisor', color: C.hybrid, lane: 'private', az: 'az1', azAware: true, scalable: true, description: 'A bare-metal host running a type-1 hypervisor (VMware ESXi / KVM) that carves CPU and RAM into virtual machines.', keywords: 'hypervisor esxi kvm vmware bare metal host vm', defaults: { vmCount: 4, vcpu: 4, ramGb: 16 } }),
  vm: D({ type: 'vm', name: 'Virtual Machine', short: 'VM', category: 'compute', role: 'compute', kind: 'server', color: C.server, lane: 'private', az: 'az1', azAware: true, scalable: true, description: 'A standalone virtual machine (EC2 instance / VM) with its own OS.', keywords: 'vm ec2 instance virtual machine', defaults: { vcpu: 4, ramGb: 16, autoscale: false } }),
  app: D({ type: 'app', name: 'App Servers (Auto-Scaling)', short: 'App Servers', category: 'compute', role: 'compute', kind: 'server', color: C.server, lane: 'private', az: 'az1', azAware: true, scalable: true, description: 'Stateless application servers in private subnets behind a load balancer, scaled by an Auto Scaling Group.', keywords: 'app server web ec2 asg auto scaling', defaults: { vcpu: 2, ramGb: 8, autoscale: false, rollout: 'manual' } }),
  service: D({ type: 'service', name: 'Microservice', short: 'Service', category: 'compute', role: 'compute', kind: 'server', color: C.server, lane: 'private', az: 'az1', azAware: true, scalable: true, description: 'An independently deployable service (e.g. Auth, Orders) with its own data and scaling.', keywords: 'microservice service auth orders', defaults: { vcpu: 2, ramGb: 4, autoscale: false, rollout: 'manual' } }),
  k8s: D({ type: 'k8s', name: 'Kubernetes Cluster', short: 'K8s Cluster', category: 'compute', role: 'compute', kind: 'hub', color: '#60a5fa', lane: 'private', az: 'az1', azAware: true, scalable: true, description: 'Container orchestration: schedules pods across worker nodes, self-heals and rolls out new versions.', keywords: 'kubernetes k8s eks gke aks containers pods', defaults: { vcpu: 4, ramGb: 16, autoscale: false, rollout: 'manual' } }),
  worker: D({ type: 'worker', name: 'Worker Nodes', short: 'Workers', category: 'compute', role: 'compute', kind: 'server', color: '#818cf8', lane: 'private', az: 'az1', azAware: true, scalable: true, description: 'Background consumers that process jobs/events asynchronously (thumbnails, emails, ETL).', keywords: 'worker consumer background job batch', defaults: { vcpu: 2, ramGb: 4, autoscale: false } }),
  lambda: D({ type: 'lambda', name: 'Serverless Functions', short: 'Functions', category: 'compute', role: 'serverless', kind: 'pop', color: '#fbbf24', lane: 'private', az: 'regional', description: 'Event-driven functions (Lambda / Cloud Functions): scale to zero and run across AZs automatically.', keywords: 'lambda serverless functions faas' }),

  redis: D({ type: 'redis', name: 'Redis / Memcached Cache', short: 'Redis Cache', category: 'data', role: 'cache', kind: 'cache', color: C.cache, lane: 'data', az: 'az1', azAware: true, scalable: true, description: 'In-memory cache between the app tier and the database: sub-millisecond reads that absorb read spikes.', keywords: 'redis memcached elasticache cache', defaults: { encrypted: false } }),
  sqldb: D({ type: 'sqldb', name: 'Primary SQL Database', short: 'Primary DB', category: 'data', role: 'db', kind: 'database', color: C.db, lane: 'data', az: 'az1', azAware: true, description: 'Relational primary (PostgreSQL / MySQL / Aurora) that accepts all writes.', keywords: 'sql postgres mysql rds aurora database primary', defaults: { encrypted: false } }),
  nosql: D({ type: 'nosql', name: 'NoSQL Database', short: 'NoSQL DB', category: 'data', role: 'db', kind: 'database', color: C.db, lane: 'data', az: 'az1', azAware: true, scalable: true, description: 'Key-value / document store (DynamoDB, Cassandra, MongoDB) partitioned into shards for horizontal scale.', keywords: 'nosql dynamodb cassandra mongodb shard', defaults: { encrypted: false } }),
  replica: D({ type: 'replica', name: 'Read Replica', short: 'Read Replica', category: 'data', role: 'replica', kind: 'database', color: C.replicate, lane: 'data', az: 'az2', azAware: true, scalable: true, description: 'Asynchronous copy of the primary that serves read queries, offloading the writer.', keywords: 'read replica scale reads', defaults: { encrypted: false } }),
  standby: D({ type: 'standby', name: 'Standby DB (Multi-AZ)', short: 'Standby DB', category: 'data', role: 'standby', kind: 'database', color: '#94a3b8', lane: 'data', az: 'az2', azAware: true, description: 'Synchronous standby in another AZ. Not used for reads — it is promoted automatically if the primary fails (RPO ≈ 0).', keywords: 'standby failover multi-az synchronous', defaults: { encrypted: false } }),
  queue: D({ type: 'queue', name: 'Message Queue (Kafka / SQS)', short: 'Queue', category: 'data', role: 'queue', kind: 'storage', color: C.replicate, lane: 'private', az: 'multi', azAware: true, scalable: true, description: 'Durable buffer that decouples producers from consumers: absorbs bursts and lets heavy work happen asynchronously.', keywords: 'kafka sqs rabbitmq queue stream event', defaults: { encrypted: false } }),
  dlq: D({ type: 'dlq', name: 'Dead-Letter Queue', short: 'DLQ', category: 'data', role: 'dlq', kind: 'storage', color: C.error, lane: 'private', az: 'regional', description: 'Holds messages that failed processing N times so they can be inspected and replayed instead of blocking the queue.', keywords: 'dlq dead letter poison', defaults: { encrypted: false } }),
  object: D({ type: 'object', name: 'Object Storage (S3)', short: 'Object Storage', category: 'data', role: 'storage', kind: 'storage', color: '#2dd4bf', lane: 'data', az: 'regional', description: 'Durable, cheap storage for media, backups and static assets (11 nines). Often the CDN origin for static files.', keywords: 's3 blob gcs object storage media static', defaults: { encrypted: false, lifecycle: false } }),
  block: D({ type: 'block', name: 'Block Storage / SAN-NAS', short: 'SAN / NAS', category: 'data', role: 'storage', kind: 'storage', color: '#2dd4bf', lane: 'data', az: 'regional', description: 'Shared block or file storage (EBS / SAN / NAS) — lets any hypervisor host run any VM disk.', keywords: 'ebs san nas block disk storage', defaults: { encrypted: false } }),

  monitor: D({ type: 'monitor', name: 'Monitoring & Alarms', short: 'Monitoring', category: 'ops', role: 'ops', kind: 'hub', color: '#38bdf8', lane: 'ops', az: 'regional', description: 'Metrics, dashboards, health checks and alarms (CloudWatch / Prometheus + Grafana) with on-call paging.', keywords: 'monitoring metrics alarms cloudwatch prometheus grafana observability' }),
  logs: D({ type: 'logs', name: 'Centralized Logging', short: 'Central Logs', category: 'ops', role: 'ops', kind: 'storage', color: '#38bdf8', lane: 'ops', az: 'regional', description: 'Every component ships logs and traces to one searchable, access-controlled store (ELK / CloudWatch Logs / OpenTelemetry).', keywords: 'logging logs elk tracing opentelemetry observability' }),
  bastion: D({ type: 'bastion', name: 'SSM Session Manager / Bastion', short: 'SSM / Bastion', category: 'ops', role: 'ops', kind: 'gateway', color: '#94a3b8', lane: 'ops', az: 'regional', description: 'Audited admin access to private instances without opening SSH to the Internet (SSM Session Manager or a hardened bastion).', keywords: 'bastion ssm ssh admin jump host' }),
  onprem: D({ type: 'onprem', name: 'On-Prem Servers', short: 'On-Prem Apps', category: 'compute', role: 'onprem', kind: 'server', color: '#34d399', lane: 'onprem', az: 'regional', scalable: true, description: 'Workloads that stay in your own data centre (legacy systems, regulated data, mainframes).', keywords: 'on-prem datacenter legacy corporate' }),
};

export const CATEGORY_META: Record<Category | 'zones', { label: string }> = {
  zones: { label: 'Zones & Containers' },
  network: { label: 'Networking & Edge' },
  compute: { label: 'Compute & Virtualization' },
  data: { label: 'Data & Caching' },
  ops: { label: 'Operations' },
};

export const ZONE_ITEMS: { zone: ZoneKey; name: string; description: string }[] = [
  { zone: 'public', name: 'Public Subnet', description: LANE_META.public.hint },
  { zone: 'private', name: 'Private App Subnet', description: LANE_META.private.hint },
  { zone: 'data', name: 'Isolated Data Subnet', description: LANE_META.data.hint },
  { zone: 'az1', name: 'Availability Zone 1', description: 'An isolated data centre group in the region' },
  { zone: 'az2', name: 'Availability Zone 2', description: 'A second, independent AZ for redundancy' },
  { zone: 'onprem', name: 'On-Premises Data Center', description: LANE_META.onprem.hint },
];

/* ------------------------------------------------------------------ */
/*  Pure graph helpers (immutable)                                     */
/* ------------------------------------------------------------------ */

export const uid = (prefix = 'n') => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

export const HOST_VCPU = 32;
export const HOST_RAM = 256;

export type NodeSpec = Partial<BNode> & { id: string; type: ResourceTypeId };

export function makeNode(spec: NodeSpec): BNode {
  const def = RESOURCES[spec.type];
  return {
    label: def.short,
    lane: def.lane,
    az: def.az,
    count: 1,
    ...def.defaults,
    ...spec,
  };
}

export const def = (n: BNode) => RESOURCES[n.type];
export const roleOf = (n: BNode) => RESOURCES[n.type].role;
export const byId = (g: Graph, id: string) => g.nodes.find((n) => n.id === id);
export const outgoing = (g: Graph, id: string) => g.links.filter((l) => l.from === id).map((l) => byId(g, l.to)).filter((n): n is BNode => Boolean(n));
export const incoming = (g: Graph, id: string) => g.links.filter((l) => l.to === id).map((l) => byId(g, l.from)).filter((n): n is BNode => Boolean(n));
export const degree = (g: Graph, id: string) => g.links.filter((l) => l.from === id || l.to === id).length;
export const hasLink = (g: Graph, from: string, to: string) => g.links.some((l) => l.from === from && l.to === to);

export function addNode(g: Graph, spec: NodeSpec): Graph {
  if (byId(g, spec.id)) return g;
  return { ...g, nodes: [...g.nodes, makeNode(spec)] };
}

export function addLink(g: Graph, from: string, to: string): Graph {
  if (from === to || hasLink(g, from, to) || !byId(g, from) || !byId(g, to)) return g;
  return { ...g, links: [...g.links, { id: `${from}>${to}`, from, to }] };
}

export function removeLink(g: Graph, from: string, to: string): Graph {
  return { ...g, links: g.links.filter((l) => !(l.from === from && l.to === to)) };
}

export function updateNode(g: Graph, id: string, patch: Partial<BNode>): Graph {
  return { ...g, nodes: g.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) };
}

export function removeNode(g: Graph, id: string): Graph {
  return { ...g, nodes: g.nodes.filter((n) => n.id !== id), links: g.links.filter((l) => l.from !== id && l.to !== id) };
}

/** Re-route every link `from → to` through `via` (from → via → to). */
export function insertBetween(g: Graph, from: string, to: string, via: string): Graph {
  let out = removeLink(g, from, to);
  out = addLink(out, from, via);
  return addLink(out, via, to);
}

/** First node of a type, or create one with the given spec. Returns [graph, id]. */
export function ensureNode(g: Graph, spec: Omit<NodeSpec, 'id'> & { id?: string }): [Graph, string] {
  const existing = g.nodes.find((n) => n.type === spec.type);
  if (existing) return [g, existing.id];
  const id = spec.id && !byId(g, spec.id) ? spec.id : uid(spec.type);
  return [addNode(g, { ...spec, id }), id];
}

/** Short spec line for hover pills / inspector. */
export function specLine(n: BNode): string {
  const d = def(n);
  const parts: string[] = [];
  if (n.type === 'hypervisor') parts.push(`${n.count} host${n.count > 1 ? 's' : ''} · ${n.vmCount ?? 0} VMs/host · ${n.vcpu} vCPU / ${n.ramGb} GB per VM`);
  else if (d.scalable && n.count > 1) parts.push(`×${n.count}`);
  if (d.azAware && SUBNET_LANES.includes(n.lane)) parts.push(AZ_LABEL[n.az]);
  if (n.vcpu && n.type !== 'hypervisor') parts.push(`${n.vcpu} vCPU / ${n.ramGb} GB`);
  if (n.encrypted) parts.push('KMS-encrypted');
  if (n.waf) parts.push('WAF');
  if (n.tls) parts.push('TLS');
  if (n.autoscale) parts.push('auto-scaling');
  return parts.join(' · ');
}

/** Short label shown in 3D (one per component). */
export function displayLabel(n: BNode): string {
  if (n.type === 'hypervisor') return `${n.label} · ${n.vmCount ?? 0} VMs${n.count > 1 ? ` ×${n.count}` : ''}`;
  return def(n).scalable && n.count > 1 ? `${n.label} ×${n.count}` : n.label;
}
