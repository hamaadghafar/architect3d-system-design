import { EMPTY_GRAPH, addLink, addNode, type Graph, type Lane, type NodeSpec } from './model';
import type { PillarId } from './rules';

export interface BlueprintStep {
  title: string;
  text: string;
  nodes: NodeSpec[];
  links: [string, string][];
}

export interface Blueprint {
  id: string;
  title: string;
  /** Imperative name used for the guided starter template. */
  starter: string;
  summary: string;
  flow: string[];
  pillars: Partial<Record<PillarId, string>>;
  laneLabels: Partial<Record<Lane, string>>;
  laneOrder?: Lane[];
  steps: BlueprintStep[];
}

/** One hop of a blueprint's request lifecycle (step-by-step packet tracer). */
export interface TraceHop {
  from: string;
  to: string;
  title: string;
  text: string;
}

export const TRACES: Record<string, TraceHop[]> = {
  'three-tier-ha': [
    { from: 'users', to: 'dns', title: 'DNS resolves the domain', text: 'The browser asks DNS for shop.example.com. Route 53 answers from the nearest edge with the CDN’s address — your origin IPs are never revealed.' },
    { from: 'dns', to: 'cdn', title: 'TLS handshake at the edge', text: 'The browser opens an HTTPS connection to a CDN PoP a few milliseconds away. TLS terminates here; cacheable responses (images, JS, CSS) are returned immediately.' },
    { from: 'cdn', to: 'waf', title: 'WAF inspects the request', text: 'A cache miss for a dynamic page is checked by the WAF: SQL injection, XSS, bad bots and rate limits are blocked before anything reaches the origin.' },
    { from: 'waf', to: 'alb', title: 'Public ALB receives it', text: 'The clean request enters the VPC through the public load balancer — the only component in the public subnets that accepts Internet traffic.' },
    { from: 'alb', to: 'app', title: 'ALB forwards to a private app server', text: 'The ALB picks a healthy target in AZ-1 or AZ-2 (health checks every few seconds) and forwards the request into the private app subnet.' },
    { from: 'app', to: 'redis', title: 'App checks the Redis cache', text: 'Cache-aside: the app looks up the product in Redis. A hit returns in under a millisecond and the database is never touched.' },
    { from: 'app', to: 'db', title: 'Cache miss → primary database', text: 'On a miss (or for a write), the app queries the primary database in the isolated data subnet, then stores the result in Redis with a TTL.' },
    { from: 'db', to: 'standby', title: 'Synchronous standby replication', text: 'Every committed write is copied synchronously to the standby in AZ-2 before the app gets its “OK”. If AZ-1 fails, the standby is promoted with zero data loss.' },
  ],
  'virtualized-private-cloud': [
    { from: 'corp', to: 'fw', title: 'Perimeter firewall', text: 'A user on the corporate network opens an internal app. The stateful firewall checks the source network, port and policy before allowing the flow into the data centre.' },
    { from: 'fw', to: 'vds', title: 'Virtual switch delivers to a VLAN', text: 'The packet reaches the distributed virtual switch, which tags it for the app’s VLAN / port group — the same on every host.' },
    { from: 'vds', to: 'hv', title: 'Hypervisor hands it to the VM', text: 'The hypervisor on whichever host currently runs the VM passes the packet to the VM’s virtual NIC. The VM sees an ordinary network card.' },
    { from: 'hv', to: 'san', title: 'VM disk I/O goes to shared storage', text: 'The VM reads and writes its virtual disk on the shared SAN/NAS. Because disks are shared, HA can restart this VM on the other host if this one dies.' },
  ],
  'zero-trust-hybrid': [
    { from: 'corp', to: 'dx', title: 'On-prem app sends over Direct Connect', text: 'An on-prem system calls a production API. Its route to the cloud prefix is learned via BGP over the Direct Connect circuit — private fibre, not the Internet.' },
    { from: 'dx', to: 'tgw', title: 'Transit Gateway routes the flow', text: 'The Transit Gateway’s on-prem route table sends all traffic destined for production to the inspection VPC first — never directly.' },
    { from: 'tgw', to: 'fw', title: 'Central firewall inspection', text: 'The inspection firewall checks identity, ports and payload against zero-trust policy and logs the decision. Only explicitly allowed flows continue.' },
    { from: 'fw', to: 'nlb', title: 'Internal NLB in the app VPC', text: 'Allowed traffic enters the production app VPC through an internal L4 load balancer — nothing here has a route to the Internet.' },
    { from: 'nlb', to: 'app', title: 'Private app servers', text: 'The NLB forwards the connection to a healthy app instance in either AZ.' },
    { from: 'app', to: 'redis', title: 'Cache lookup', text: 'The app checks Redis in the data VPC for a recent result before going to the database.' },
    { from: 'app', to: 'db', title: 'Query the primary database', text: 'The database’s security group only accepts the app VPC’s security group — on-prem systems can never reach it directly.' },
    { from: 'db', to: 'standby', title: 'Replicate to the standby', text: 'Writes are synchronously copied to the standby in AZ-2 for automatic failover.' },
  ],
  'event-driven': [
    { from: 'users', to: 'dns', title: 'DNS lookup', text: 'The mobile app resolves api.example.com through DNS to the nearest CDN edge.' },
    { from: 'dns', to: 'cdn', title: 'Edge TLS + WAF', text: 'TLS terminates at the CDN and the WAF filters abusive requests. API responses are usually not cached, so the request continues to the origin.' },
    { from: 'cdn', to: 'apigw', title: 'API Gateway authenticates', text: 'The gateway validates the JWT, enforces this client’s rate limit (429 if exceeded) and routes POST /orders to the auth/ingest service.' },
    { from: 'apigw', to: 'auth', title: 'Service accepts the request', text: 'The stateless service validates the order and builds an OrderPlaced event. It does not do the slow work itself.' },
    { from: 'auth', to: 'kafka', title: 'Publish the event, return 202', text: 'The event is written to a Kafka partition (replicated to 3 brokers). As soon as it is durable the API returns 202 Accepted — the user waits milliseconds, not seconds.' },
    { from: 'kafka', to: 'workers', title: 'Workers consume asynchronously', text: 'A worker in the consumer group reads the partition at its own pace — payments, emails, inventory. Bursts simply increase consumer lag; nothing times out.' },
    { from: 'workers', to: 'db', title: 'Write to the right shard', text: 'The worker writes the order to the shard that owns this customer’s key, so writes spread across all shards.' },
    { from: 'kafka', to: 'dlq', title: 'Poison messages go to the DLQ', text: 'If a message fails processing 5 times it is moved to the dead-letter queue for inspection, so it never blocks the partition.' },
  ],
};

export const BLUEPRINTS: Blueprint[] = [
  {
    id: 'three-tier-ha',
    title: '3-Tier Highly Available Web & App Architecture',
    starter: 'Build a Secure 3-Tier Web App',
    summary: 'The canonical production web stack: global edge, a public load balancer in two AZs, private auto-scaling app servers, a Redis cache and a Multi-AZ database with a synchronous standby.',
    flow: ['DNS', 'CDN + WAF', 'Public ALB', 'Private App ASG', 'Redis', 'Primary + Standby DB'],
    pillars: {
      security: 'Only the ALB is public; app and data tiers are private, WAF + Shield at the edge, KMS everywhere.',
      reliability: 'Every tier spans AZ-1 and AZ-2; standby DB promoted in ~60 s with zero data loss.',
      performance: 'CDN offloads static media, Redis absorbs hot reads, read replica takes reporting queries.',
      cost: 'Small instances with auto-scaling; static assets on cheap object storage.',
    },
    laneLabels: {},
    steps: [
      {
        title: 'Users and DNS',
        text: 'Everything starts with name resolution. Managed DNS (Route 53 / anycast) answers from the nearest edge and can fail over between endpoints using health checks — before any request reaches your servers.',
        nodes: [
          { id: 'users', type: 'users' },
          { id: 'dns', type: 'dns' },
        ],
        links: [['users', 'dns']],
      },
      {
        title: 'Edge: CDN, WAF and DDoS Shield',
        text: 'Place the CDN, WAF and DDoS protection at the outer edge so attacks and static-file traffic are absorbed globally, far from your origin. The CDN also hides your origin IPs and serves static assets from object storage.',
        nodes: [
          { id: 'cdn', type: 'cdn', tls: true },
          { id: 'waf', type: 'waf' },
          { id: 'shield', type: 'shield' },
        ],
        links: [
          ['dns', 'cdn'],
          ['cdn', 'waf'],
        ],
      },
      {
        title: 'Public ALB in two Availability Zones',
        text: 'The only component in the public subnets that receives Internet traffic is the L7 load balancer. It has a node in each AZ, terminates TLS and health-checks targets in the private subnets.',
        nodes: [{ id: 'alb', type: 'alb', label: 'Public ALB', tls: true, waf: true, az: 'multi' }],
        links: [['waf', 'alb']],
      },
      {
        title: 'Private auto-scaling app servers',
        text: 'Stateless app servers live in private subnets — no public IPs, no inbound route from the Internet. An Auto Scaling Group keeps ≥ 2 instances spread across both AZs, replaces unhealthy ones and deploys with blue-green.',
        nodes: [{ id: 'app', type: 'app', label: 'App Servers', count: 4, az: 'multi', autoscale: true, rollout: 'blue-green' }],
        links: [['alb', 'app']],
      },
      {
        title: 'Redis cache between app and data',
        text: 'A Multi-AZ Redis cluster sits between the app tier and the database. Cache-aside reads serve the hot set in under a millisecond and absorb read spikes that would otherwise hit the primary.',
        nodes: [{ id: 'redis', type: 'redis', label: 'Redis Cache', count: 2, az: 'multi', encrypted: true }],
        links: [['app', 'redis']],
      },
      {
        title: 'Multi-AZ database: primary, standby and read replica',
        text: 'The primary database accepts writes in AZ-1 and synchronously replicates to a standby in AZ-2 (automatic failover, RPO ≈ 0). An asynchronous read replica serves heavy read and reporting queries. Everything is encrypted with KMS inside an isolated data subnet.',
        nodes: [
          { id: 'db', type: 'sqldb', label: 'Primary DB', az: 'az1', encrypted: true },
          { id: 'standby', type: 'standby', label: 'Standby DB', az: 'az2', encrypted: true },
          { id: 'replica', type: 'replica', label: 'Read Replica', az: 'az2', encrypted: true },
          { id: 'media', type: 'object', label: 'Static Assets', encrypted: true, lifecycle: true },
        ],
        links: [
          ['app', 'db'],
          ['db', 'standby'],
          ['db', 'replica'],
          ['app', 'replica'],
          ['cdn', 'media'],
        ],
      },
      {
        title: 'Outbound access, admin access and observability',
        text: 'NAT Gateways (one per AZ) give private servers outbound-only access for patches. SSM Session Manager replaces SSH bastions. Central monitoring and logging close the loop for operations.',
        nodes: [
          { id: 'nat', type: 'nat', label: 'NAT Gateway', count: 2, az: 'multi' },
          { id: 'ssm', type: 'bastion' },
          { id: 'mon', type: 'monitor' },
          { id: 'logs', type: 'logs' },
        ],
        links: [['app', 'nat']],
      },
    ],
  },
  {
    id: 'virtualized-private-cloud',
    title: 'Enterprise Virtualized Private Cloud (Hypervisor & Multi-VM Cluster)',
    starter: 'Build a 4-VM Hypervisor Cluster',
    summary: 'How a private cloud is built from physical hosts: a perimeter firewall, a distributed virtual switch, an N+1 hypervisor cluster running configurable VMs, and shared SAN/NAS storage so any host can run any VM.',
    flow: ['Corp users', 'Perimeter firewall', 'Virtual switch', 'Hypervisor cluster (N+1)', 'VMs', 'SAN / NAS'],
    pillars: {
      reliability: 'Two hosts (N+1): if one dies, HA restarts its VMs on the survivor from shared storage.',
      sustainability: 'VMs consolidated onto few busy hosts instead of one idle server per app.',
      security: 'Perimeter firewall, segmented VLANs on the virtual switch, encrypted storage.',
      cost: 'Right-sized VMs (4 vCPU / 16 GB) on owned hardware.',
    },
    laneLabels: { internet: 'Corporate network', edge: 'Perimeter', public: 'Network fabric', private: 'Hypervisor cluster', data: 'Shared storage', ops: 'Management' },
    steps: [
      {
        title: 'Corporate users and the perimeter firewall',
        text: 'In a private cloud, traffic arrives from the corporate WAN. A stateful perimeter firewall is the first control point and enforces which networks may reach which workloads.',
        nodes: [
          { id: 'corp', type: 'users', label: 'Corp Users' },
          { id: 'fw', type: 'firewall', label: 'Perimeter FW', lane: 'edge' },
        ],
        links: [['corp', 'fw']],
      },
      {
        title: 'Distributed virtual switch',
        text: 'A distributed virtual switch (VMware vDS / Open vSwitch) spans every host. VM NICs connect to port groups / VLANs, so network segmentation follows a VM wherever it runs.',
        nodes: [{ id: 'vds', type: 'vswitch', label: 'Virtual Switch' }],
        links: [['fw', 'vds']],
      },
      {
        title: 'Hypervisor host running 4 VMs',
        text: 'A bare-metal host runs a type-1 hypervisor (ESXi / KVM) that carves its 32 vCPU / 256 GB into four right-sized VMs (4 vCPU / 16 GB each). Select the host in the builder to change the VM count and size.',
        nodes: [{ id: 'hv', type: 'hypervisor', label: 'ESXi Cluster', count: 1, vmCount: 4, vcpu: 4, ramGb: 16, az: 'regional' }],
        links: [['vds', 'hv']],
      },
      {
        title: 'Shared SAN / NAS storage',
        text: 'VM disks live on shared, encrypted storage rather than on a host’s local disks. That is what makes live migration (vMotion) and HA restarts possible.',
        nodes: [{ id: 'san', type: 'block', label: 'SAN / NAS', encrypted: true }],
        links: [['hv', 'san']],
      },
      {
        title: 'Add the N+1 host',
        text: 'One host is a single point of failure for every VM on it. A second host provides N+1 capacity: if either host fails, HA restarts its VMs on the survivor in minutes.',
        nodes: [{ id: 'hv', type: 'hypervisor', count: 2 }],
        links: [],
      },
      {
        title: 'Management plane',
        text: 'vCenter-style monitoring, central logs and a jump host for audited admin access complete the cluster.',
        nodes: [
          { id: 'mon', type: 'monitor', label: 'vCenter / Monitoring' },
          { id: 'logs', type: 'logs' },
          { id: 'jump', type: 'bastion', label: 'Jump Host' },
        ],
        links: [],
      },
    ],
  },
  {
    id: 'zero-trust-hybrid',
    title: 'Zero-Trust Hybrid Cloud Enterprise Architecture',
    starter: 'Build a Zero-Trust Hybrid Cloud',
    summary: 'An on-prem data centre connected by Direct Connect with a backup VPN to a Transit Gateway. Every flow is inspected in a shared security VPC before reaching isolated production app and data VPCs.',
    flow: ['On-prem DC', 'Direct Connect + backup VPN', 'Transit Gateway', 'Security VPC (inspection)', 'Prod App VPC', 'Prod Data VPC'],
    pillars: {
      security: 'Zero trust: no VPC trusts another; all east-west traffic is inspected by the central firewall.',
      reliability: 'Direct Connect with BGP failover to an IPsec VPN; app and data tiers Multi-AZ.',
      performance: 'Dedicated circuit for predictable latency; Redis keeps hot reads in the app VPC.',
      operational: 'Central monitoring and logging across both environments.',
    },
    laneLabels: { public: 'Shared Security VPC', private: 'Prod App VPC', data: 'Prod Data VPC', hybrid: 'Hybrid connectivity', onprem: 'On-Prem Data Center' },
    laneOrder: ['onprem', 'hybrid', 'public', 'private', 'data', 'ops', 'internet', 'edge'],
    steps: [
      {
        title: 'On-premises data centre',
        text: 'Corporate applications and regulated systems stay on-prem. They will reach the cloud only over private connectivity.',
        nodes: [{ id: 'corp', type: 'onprem', label: 'Corp Apps', count: 2 }],
        links: [],
      },
      {
        title: 'Direct Connect with a backup VPN',
        text: 'A dedicated Direct Connect circuit carries production traffic with predictable latency. A Site-to-Site IPsec VPN over the Internet is the backup path — BGP fails over automatically if the circuit drops.',
        nodes: [
          { id: 'dx', type: 'dx', label: 'Direct Connect' },
          { id: 'vpn', type: 'vpn', label: 'Backup VPN' },
        ],
        links: [
          ['corp', 'dx'],
          ['corp', 'vpn'],
        ],
      },
      {
        title: 'Transit Gateway hub',
        text: 'Both links terminate on a Transit Gateway. Its route tables decide which networks can talk — no VPC peering mesh, no implicit trust.',
        nodes: [{ id: 'tgw', type: 'tgw', label: 'Transit Gateway' }],
        links: [
          ['dx', 'tgw'],
          ['vpn', 'tgw'],
        ],
      },
      {
        title: 'Shared security (inspection) VPC',
        text: 'All traffic between on-prem and production — and between production VPCs — is routed through a central firewall in a shared security VPC. This is where zero-trust policy is enforced and logged.',
        nodes: [{ id: 'fw', type: 'firewall', label: 'Inspection FW', lane: 'public' }],
        links: [['tgw', 'fw']],
      },
      {
        title: 'Isolated production app VPC',
        text: 'An internal NLB fronts Multi-AZ app servers in the production app VPC. Nothing here has an Internet route; it is reachable only through the inspection VPC.',
        nodes: [
          { id: 'nlb', type: 'nlb', label: 'Internal NLB' },
          { id: 'app', type: 'app', label: 'Prod Apps', count: 2, az: 'multi', autoscale: true, rollout: 'blue-green' },
        ],
        links: [
          ['fw', 'nlb'],
          ['nlb', 'app'],
        ],
      },
      {
        title: 'Isolated production data VPC',
        text: 'Databases live in a separate data VPC: Multi-AZ primary + standby, a Redis cache, all KMS-encrypted. Only the app VPC’s security group may connect.',
        nodes: [
          { id: 'redis', type: 'redis', label: 'Redis Cache', count: 2, az: 'multi', encrypted: true },
          { id: 'db', type: 'sqldb', label: 'Primary DB', az: 'az1', encrypted: true },
          { id: 'standby', type: 'standby', label: 'Standby DB', az: 'az2', encrypted: true },
        ],
        links: [
          ['app', 'redis'],
          ['app', 'db'],
          ['db', 'standby'],
        ],
      },
      {
        title: 'Shared operations',
        text: 'Central monitoring, logging and SSM-based admin access cover both the cloud and on-prem estates.',
        nodes: [
          { id: 'mon', type: 'monitor' },
          { id: 'logs', type: 'logs' },
          { id: 'ssm', type: 'bastion' },
        ],
        links: [],
      },
    ],
  },
  {
    id: 'event-driven',
    title: 'High-Throughput Event-Driven Microservices Architecture',
    starter: 'Build an Event-Driven Microservices App',
    summary: 'An API Gateway authenticates and rate-limits requests, an auth service publishes events to a Kafka cluster, and auto-scaling workers consume them into a sharded database — with a dead-letter queue for poison messages.',
    flow: ['API Gateway', 'Auth Service', 'Kafka Cluster', 'Worker Consumers', 'Sharded DB', 'Dead Letter Queue'],
    pillars: {
      performance: 'The API returns as soon as the event is durable; workers absorb bursts asynchronously.',
      reliability: 'Kafka replicates every partition across AZs; DLQ isolates poison messages.',
      sustainability: 'Workers scale on queue depth, down to a small floor when idle.',
      security: 'JWT auth and rate limiting at the gateway, WAF at the edge, encrypted topics.',
    },
    laneLabels: {},
    steps: [
      {
        title: 'Clients, DNS and CDN',
        text: 'Clients resolve the API through DNS and reach it through a CDN that terminates TLS close to them and applies WAF rules.',
        nodes: [
          { id: 'users', type: 'users', label: 'Clients' },
          { id: 'dns', type: 'dns' },
          { id: 'cdn', type: 'cdn', tls: true, waf: true },
          { id: 'shield', type: 'shield' },
        ],
        links: [
          ['users', 'dns'],
          ['dns', 'cdn'],
        ],
      },
      {
        title: 'API Gateway',
        text: 'The API Gateway is the single front door: validates JWTs, enforces per-client rate limits and quotas, and routes to services.',
        nodes: [{ id: 'apigw', type: 'apigw', label: 'API Gateway', tls: true, waf: true }],
        links: [['cdn', 'apigw']],
      },
      {
        title: 'Auth service',
        text: 'A stateless auth/ingest service (2+ instances across AZs) handles the request, writes an event and returns immediately.',
        nodes: [{ id: 'auth', type: 'service', label: 'Auth Service', count: 2, az: 'multi', autoscale: true, rollout: 'blue-green' }],
        links: [['apigw', 'auth']],
      },
      {
        title: 'Kafka cluster',
        text: 'Events land in a Kafka cluster with 3 brokers across AZs. Partitions are replicated (RF = 3), so a broker or AZ loss does not lose events.',
        nodes: [{ id: 'kafka', type: 'queue', label: 'Kafka Cluster', count: 3, az: 'multi', encrypted: true }],
        links: [['auth', 'kafka']],
      },
      {
        title: 'Worker consumers + dead-letter queue',
        text: 'A consumer group of workers processes partitions in parallel and scales on consumer lag. Messages that fail repeatedly go to a dead-letter queue instead of blocking the partition.',
        nodes: [
          { id: 'workers', type: 'worker', label: 'Workers', count: 3, az: 'multi', autoscale: true },
          { id: 'dlq', type: 'dlq', encrypted: true },
        ],
        links: [
          ['kafka', 'workers'],
          ['kafka', 'dlq'],
        ],
      },
      {
        title: 'Sharded database',
        text: 'Workers write to a sharded NoSQL store (partitioned by key) with replicas in a second AZ. Throughput scales by adding shards.',
        nodes: [
          { id: 'db', type: 'nosql', label: 'Sharded DB', count: 3, az: 'az1', encrypted: true },
          { id: 'dbstandby', type: 'standby', label: 'Shard Replicas', az: 'az2', encrypted: true },
        ],
        links: [
          ['workers', 'db'],
          ['db', 'dbstandby'],
        ],
      },
      {
        title: 'Egress and observability',
        text: 'NAT for outbound calls from private workers, plus central monitoring (consumer lag is the key alarm), logging and SSM admin access.',
        nodes: [
          { id: 'nat', type: 'nat', label: 'NAT Gateway', count: 2, az: 'multi' },
          { id: 'mon', type: 'monitor' },
          { id: 'logs', type: 'logs' },
          { id: 'ssm', type: 'bastion' },
        ],
        links: [['workers', 'nat']],
      },
    ],
  },
];

export const findBlueprint = (id: string) => BLUEPRINTS.find((b) => b.id === id);

/** Apply one step additively. A node spec whose id already exists patches that node. */
export function applyStep(g: Graph, step: BlueprintStep): Graph {
  let out = g;
  for (const spec of step.nodes) {
    const existing = out.nodes.find((n) => n.id === spec.id);
    out = existing ? { ...out, nodes: out.nodes.map((n) => (n.id === spec.id ? { ...n, ...spec } : n)) } : addNode(out, spec);
  }
  for (const [a, b] of step.links) out = addLink(out, a, b);
  return out;
}

/** Graph after the first `upTo` steps (all steps by default). */
export function buildBlueprint(bp: Blueprint, upTo = bp.steps.length): Graph {
  let g: Graph = { ...EMPTY_GRAPH, laneLabels: bp.laneLabels, laneOrder: bp.laneOrder };
  for (const step of bp.steps.slice(0, upTo)) g = applyStep(g, step);
  return g;
}
