import type { PillarId } from './rules';

export interface PlacementLayer {
  n: number;
  title: string;
  where: string;
  when: string;
  why: string;
  components: string[];
  rule: string;
  pillars: PillarId[];
}

/** Part 1 — where, when & why to place every building block (outside → in). */
export const LAYERS: PlacementLayer[] = [
  {
    n: 1,
    title: 'Edge & Perimeter Security',
    where: 'At the outer edge, globally distributed, before traffic reaches any origin IP.',
    when: 'Always, for anything reachable from the Internet. Add the CDN as soon as you serve static assets or global users.',
    why: 'Attacks and static-file traffic are absorbed by a provider network with far more capacity than your origin, and your real IPs stay hidden.',
    components: ['DNS (Route 53 / Anycast)', 'CDN', 'WAF', 'DDoS Shield'],
    rule: 'If an attacker can reach your origin IP directly, the edge is decorative — lock the origin to accept traffic only from the CDN / load balancer.',
    pillars: ['security', 'performance', 'reliability'],
  },
  {
    n: 2,
    title: 'Traffic Distribution & Gateways',
    where: 'Public L7 load balancers in the public subnets of every AZ; API gateways at the API front door; internal L4 NLBs between tiers.',
    when: 'As soon as a tier has more than one instance, or you need TLS termination, path routing, auth or rate limiting.',
    why: 'One hardened, health-checking entry point per tier: unhealthy targets are removed in seconds and backends never need public IPs.',
    components: ['Public L7 ALB', 'API Gateway (JWT, rate limiting)', 'Internal L4 NLB'],
    rule: 'The load balancer is the only thing in a public subnet that accepts inbound Internet traffic.',
    pillars: ['reliability', 'security', 'performance'],
  },
  {
    n: 3,
    title: 'Compute & Virtualization',
    where: 'Strictly inside private app subnets, with zero direct inbound Internet access, spread across ≥ 2 AZs.',
    when: 'Choose by workload: auto-scaling VMs for steady web apps, Kubernetes for many services, serverless for spiky/event work, hypervisor clusters for private cloud.',
    why: 'Compute holds your code and credentials. Keeping it private shrinks the attack surface to the load balancer; spreading it removes single points of failure.',
    components: ['Bare-metal hosts', 'Hypervisors (ESXi / KVM) + VMs', 'Auto-Scaling App Servers', 'Kubernetes', 'Serverless'],
    rule: 'Stateless instances, ≥ 2 per tier, in ≥ 2 AZs, replaced automatically — never patched by hand.',
    pillars: ['security', 'reliability', 'cost', 'sustainability'],
  },
  {
    n: 4,
    title: 'Caching & Performance',
    where: 'Between the private app tier and the database tier, Multi-AZ, in a private/data subnet.',
    when: 'When reads dominate (most web apps are 10:1–100:1 read-heavy) or the database CPU climbs with traffic.',
    why: 'Memory is ~100× faster than disk. A cache serves the hot set in < 1 ms and absorbs read spikes that would otherwise overwhelm the primary.',
    components: ['Redis / Memcached cluster (Multi-AZ)', 'Read replicas', 'Connection pooling'],
    rule: 'Cache what is read often and changes rarely; give every key a TTL and protect against stampedes.',
    pillars: ['performance', 'cost'],
  },
  {
    n: 5,
    title: 'Data & Storage',
    where: 'Isolated data subnets, reachable only from the app tier’s security group. Object storage via private endpoints.',
    when: 'Always isolate. Add a synchronous standby for anything you cannot lose; add read replicas when reads outgrow the primary.',
    why: 'Data is what attackers want and what you can never regenerate. Isolation, encryption and synchronous replication protect both confidentiality and durability.',
    components: ['Primary SQL / NoSQL', 'Multi-AZ synchronous standby', 'Read replicas', 'Object / block storage + KMS'],
    rule: 'Primary in AZ-1, synchronous standby in AZ-2, encrypted at rest with KMS, backups tested by restoring them.',
    pillars: ['security', 'reliability', 'performance', 'sustainability'],
  },
  {
    n: 6,
    title: 'Hybrid & Private Connectivity',
    where: 'NAT Gateways in public subnets (one per AZ); admin access via SSM; VPN / Direct Connect into a Transit Gateway hub.',
    when: 'NAT whenever private instances need outbound updates; Direct Connect for steady high-bandwidth on-prem traffic, with VPN as the backup path.',
    why: 'Private systems still need patches, admin access and links to on-prem — without opening any inbound path from the Internet.',
    components: ['NAT Gateway', 'Bastion / SSM Session Manager', 'Site-to-Site VPN', 'Direct Connect', 'Transit Gateway'],
    rule: 'Outbound-only for patching, identity-based admin access, and two independent paths to on-prem.',
    pillars: ['security', 'reliability', 'operational'],
  },
];

export interface MatrixRow {
  component: string;
  placement: string;
  when: string;
  pillars: PillarId[];
}

export const MATRIX: MatrixRow[] = [
  { component: 'DNS (Route 53 / Anycast)', placement: 'Global edge', when: 'Always — health-checked failover & latency routing', pillars: ['reliability', 'performance'] },
  { component: 'CDN', placement: 'Global edge (PoPs)', when: 'Static assets, global users, origin offload', pillars: ['performance', 'cost', 'security'] },
  { component: 'WAF', placement: 'Attached to CDN / ALB / API GW', when: 'Any public HTTP endpoint', pillars: ['security'] },
  { component: 'DDoS Shield', placement: 'Provider edge', when: 'Internet-facing production systems', pillars: ['security', 'reliability'] },
  { component: 'Public ALB (L7)', placement: 'Public subnets, every AZ', when: '≥ 2 web/app instances; TLS termination; path routing', pillars: ['reliability', 'security'] },
  { component: 'API Gateway', placement: 'API front door', when: 'Public/partner APIs needing auth, quotas, rate limits', pillars: ['security', 'operational'] },
  { component: 'Internal NLB (L4)', placement: 'Private subnets', when: 'Between web and app / service tiers', pillars: ['reliability', 'performance'] },
  { component: 'App servers / ASG', placement: 'Private app subnets, ≥ 2 AZs', when: 'Stateless request handling', pillars: ['reliability', 'cost'] },
  { component: 'Hypervisor + VMs', placement: 'Private subnets / on-prem racks (N+1)', when: 'Private cloud, licensing, legacy OS, consolidation', pillars: ['sustainability', 'cost', 'reliability'] },
  { component: 'Kubernetes', placement: 'Private subnets, nodes in ≥ 2 AZs', when: 'Many services, frequent deploys, bin-packing', pillars: ['operational', 'cost'] },
  { component: 'Serverless functions', placement: 'Managed, attached to private subnets if needed', when: 'Spiky / event-driven work, scale to zero', pillars: ['cost', 'sustainability'] },
  { component: 'Redis / Memcached', placement: 'Between app and DB tiers, Multi-AZ', when: 'Read-heavy workloads, sessions, rate counters', pillars: ['performance'] },
  { component: 'Primary DB + standby', placement: 'Isolated data subnets, AZ-1 + AZ-2', when: 'Any data you cannot lose', pillars: ['reliability', 'security'] },
  { component: 'Read replicas', placement: 'Data subnets, other AZ', when: 'Reads outgrow the primary; reporting', pillars: ['performance'] },
  { component: 'Message queue / Kafka', placement: 'Private subnets, Multi-AZ', when: 'Slow or bursty work; decoupling services', pillars: ['performance', 'reliability'] },
  { component: 'Object / block storage + KMS', placement: 'Private endpoints / data tier', when: 'Media, backups, VM disks', pillars: ['security', 'cost', 'sustainability'] },
  { component: 'NAT Gateway', placement: 'Public subnets, one per AZ', when: 'Private instances need outbound updates', pillars: ['security'] },
  { component: 'SSM / Bastion', placement: 'Management plane', when: 'Any admin shell access', pillars: ['security', 'operational'] },
  { component: 'VPN / Direct Connect', placement: 'Hybrid edge → Transit Gateway', when: 'On-prem integration (DX primary, VPN backup)', pillars: ['reliability', 'performance', 'security'] },
  { component: 'Monitoring & logging', placement: 'Shared operations account', when: 'Day one — before the first incident', pillars: ['operational'] },
];

export interface PillarGuide {
  id: PillarId;
  question: string;
  conditions: string[];
}

/** The six Well-Architected pillars and the conditions that satisfy each. */
export const PILLARS: PillarGuide[] = [
  {
    id: 'operational',
    question: 'Can you see, change and recover the system safely?',
    conditions: [
      'Observability: metrics, dashboards and SLO-based alarms that page on-call',
      'Centralized logging and distributed tracing from every component',
      'Health checks on every load-balanced target',
      'Automated rollouts (rolling / blue-green) with automatic rollback',
      'Infrastructure as code and runbooks for common failures',
    ],
  },
  {
    id: 'security',
    question: 'Is every layer protected, even if another layer fails?',
    conditions: [
      'Defense in depth: edge (WAF, DDoS) → load balancer → private compute → isolated data',
      'Network isolation: public vs. private app vs. isolated data subnets',
      'Zero-trust security groups: each tier accepts traffic only from the tier in front of it',
      'Encryption in transit (TLS / IPsec) and at rest (KMS)',
      'IAM least privilege; SSM instead of open SSH',
    ],
  },
  {
    id: 'reliability',
    question: 'What happens when any single component fails?',
    conditions: [
      'No single points of failure: ≥ 2 instances of everything stateful or serving traffic',
      'Multi-AZ (and Multi-Region for critical tiers) redundancy',
      'Auto-scaling and self-healing replacement of unhealthy instances',
      'Primary + synchronous standby database replication',
      'N+1 hypervisor hosts; dead-letter queues for poison messages',
    ],
  },
  {
    id: 'performance',
    question: 'Is each request served from the fastest place that can answer it?',
    conditions: [
      'Global CDN edge caching for static and cacheable content',
      'Redis in-memory cache in front of the database',
      'Database read replicas (read/write splitting) and connection pooling',
      'Load balancing across horizontally scaled instances',
      'Async queues so heavy work never blocks a user request',
    ],
  },
  {
    id: 'cost',
    question: 'Are you paying only for capacity you actually use?',
    conditions: [
      'Right-sized VMs/instances based on measured utilisation',
      'Auto-scaling down during low traffic (nights, weekends)',
      'No idle or over-provisioned resources left running',
      'Managed services and storage tiers matched to access patterns',
    ],
  },
  {
    id: 'sustainability',
    question: 'Is the energy you consume doing useful work?',
    conditions: [
      'High hypervisor / server consolidation (busy hosts, only N+1 spare)',
      'Shut down or scale to zero unused compute',
      'Energy-efficient instance sizing and modern hardware generations',
      'Lifecycle policies that move cold data to archive tiers',
    ],
  },
];

/** A request’s journey through the layers, outside → in. */
export const REQUEST_PATH = ['User', 'DNS', 'CDN + WAF + Shield', 'Public ALB', 'Private app tier', 'Redis cache', 'Primary DB → Standby'];
