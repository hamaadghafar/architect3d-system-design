import {
  HOST_VCPU,
  SUBNET_LANES,
  addLink,
  addNode,
  byId,
  degree,
  ensureNode,
  hasLink,
  incoming,
  insertBetween,
  outgoing,
  removeLink,
  removeNode,
  roleOf,
  uid,
  updateNode,
  type BNode,
  type Graph,
  type Role,
} from './model';

/* ------------------------------------------------------------------ */
/*  Well-Architected rule engine (client-side, deterministic)          */
/* ------------------------------------------------------------------ */

export type PillarId = 'operational' | 'security' | 'reliability' | 'performance' | 'cost' | 'sustainability';
export type Severity = 'high' | 'medium' | 'low';

export const PILLAR_ORDER: PillarId[] = ['operational', 'security', 'reliability', 'performance', 'cost', 'sustainability'];

export const PILLAR_META: Record<PillarId, { label: string; short: string; color: string }> = {
  operational: { label: 'Operational Excellence', short: 'Operations', color: '#38bdf8' },
  security: { label: 'Security', short: 'Security', color: '#fb7185' },
  reliability: { label: 'Reliability', short: 'Reliability', color: '#34d399' },
  performance: { label: 'Performance Efficiency', short: 'Performance', color: '#fbbf24' },
  cost: { label: 'Cost Optimization', short: 'Cost', color: '#a78bfa' },
  sustainability: { label: 'Sustainability', short: 'Sustainability', color: '#4ade80' },
};

export interface Finding {
  key: string;
  pillar: PillarId;
  severity: Severity;
  title: string;
  why: string;
  nodeIds: string[];
  fixLabel?: string;
  fix?: (g: Graph) => Graph;
}

export interface Rule {
  id: string;
  pillar: PillarId;
  /** What the rule checks — shown when the pillar is clean. */
  check: string;
  run: (g: Graph) => Finding[];
}

const COMPUTE_TYPES = new Set(['app', 'service', 'k8s', 'worker', 'vm']);
const ENTRY_TYPES = new Set(['alb', 'apigw', 'cdn']);
const DISTRIBUTORS = new Set(['alb', 'nlb', 'apigw', 'k8s', 'queue', 'tgw']);
const ENCRYPTABLE: Role[] = ['db', 'replica', 'standby', 'cache', 'queue', 'dlq', 'storage'];
const EXEMPT_FROM_IDLE: Role[] = ['ops', 'security', 'client'];
const DATA_ROLES: Role[] = ['db', 'replica', 'standby', 'cache', 'storage'];

const nodesOf = (g: Graph, pred: (n: BNode) => boolean) => g.nodes.filter(pred);
const isCompute = (n: BNode) => COMPUTE_TYPES.has(n.type);
const names = (ns: BNode[]) => ns.map((n) => n.label).join(', ');
const plural = (ns: unknown[], one: string, many: string) => (ns.length === 1 ? one : many);
const hasType = (g: Graph, t: BNode['type']) => g.nodes.some((n) => n.type === t);
const internetFacing = (g: Graph) => g.nodes.some((n) => n.type === 'alb' || n.type === 'apigw' || n.type === 'igw');

/** Apply a node patch to many nodes. */
const patchAll = (ids: string[], patch: Partial<BNode>) => (g: Graph) => ids.reduce((acc, id) => updateNode(acc, id, patch), g);

export const RULES: Rule[] = [
  /* ============================ SECURITY ============================ */
  {
    id: 'sec-data-public',
    pillar: 'security',
    check: 'Databases, caches and storage sit in an isolated data subnet — never in a public subnet or at the edge.',
    run: (g) => {
      const bad = nodesOf(g, (n) => DATA_ROLES.includes(roleOf(n)) && n.type !== 'object' && ['public', 'edge', 'internet'].includes(n.lane));
      if (!bad.length) return [];
      return [
        {
          key: 'sec-data-public',
          pillar: 'security',
          severity: 'high',
          title: `${names(bad)} ${plural(bad, 'is', 'are')} exposed in a public subnet`,
          why: 'Anything in a public subnet is one security-group mistake away from the Internet — that is how most database breaches happen (open 5432/3306/6379). Data stores belong in an isolated data subnet whose security group only accepts connections from the app tier.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Move to Isolated Data Subnet',
          fix: patchAll(
            bad.map((n) => n.id),
            { lane: 'data' },
          ),
        },
      ];
    },
  },
  {
    id: 'sec-compute-public',
    pillar: 'security',
    check: 'App servers, VMs and hypervisors run in private subnets with no direct Internet ingress.',
    run: (g) => {
      const bad = nodesOf(g, (n) => (isCompute(n) || n.type === 'hypervisor') && ['public', 'edge', 'internet'].includes(n.lane));
      if (!bad.length) return [];
      return [
        {
          key: 'sec-compute-public',
          pillar: 'security',
          severity: 'high',
          title: `Compute in a public subnet: ${names(bad)}`,
          why: 'Servers with public IPs can be scanned and attacked directly, bypassing your WAF and load balancer. Put them in private app subnets; only the load balancer (and NAT) should live in public subnets.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Move to Private App Subnet',
          fix: patchAll(
            bad.map((n) => n.id),
            { lane: 'private' },
          ),
        },
      ];
    },
  },
  {
    id: 'sec-direct-internet',
    pillar: 'security',
    check: 'Internet users never connect straight to compute or data — traffic enters through a load balancer / gateway.',
    run: (g) => {
      const out: Finding[] = [];
      for (const u of nodesOf(g, (n) => roleOf(n) === 'client')) {
        const targets = outgoing(g, u.id).filter((t) => isCompute(t) || t.type === 'hypervisor' || DATA_ROLES.includes(roleOf(t)) || roleOf(t) === 'queue');
        if (!targets.length) continue;
        out.push({
          key: `sec-direct-internet:${u.id}`,
          pillar: 'security',
          severity: 'high',
          title: `${u.label} connect directly to ${names(targets)}`,
          why: 'A direct path from the Internet means no TLS termination point, no WAF, no health checks and an exposed origin IP. Put a public L7 load balancer with WAF in the public subnets and keep the targets private.',
          nodeIds: [u.id, ...targets.map((t) => t.id)],
          fixLabel: 'Insert public ALB + WAF',
          fix: (g0) => {
            let [g1, alb] = ensureNode(g0, { type: 'alb', id: 'alb', label: 'Public ALB', waf: true, tls: true });
            g1 = updateNode(g1, alb, { waf: true, tls: true });
            const firstCompute = g1.nodes.find(isCompute);
            for (const t of targets) {
              g1 = removeLink(g1, u.id, t.id);
              g1 = addLink(g1, u.id, alb);
              if (isCompute(t) || t.type === 'hypervisor') g1 = addLink(g1, alb, t.id);
              else if (firstCompute) {
                g1 = addLink(g1, alb, firstCompute.id);
                g1 = addLink(g1, firstCompute.id, t.id);
              }
            }
            return g1;
          },
        });
      }
      return out;
    },
  },
  {
    id: 'sec-waf',
    pillar: 'security',
    check: 'Public entry points (CDN, ALB, API Gateway) are protected by a WAF.',
    run: (g) => {
      const wafInline = g.nodes.some((n) => n.type === 'waf' && degree(g, n.id) > 0);
      if (wafInline) return [];
      const bad = nodesOf(g, (n) => ENTRY_TYPES.has(n.type) && !n.waf);
      if (!bad.length) return [];
      return [
        {
          key: 'sec-waf',
          pillar: 'security',
          severity: 'medium',
          title: `No WAF on public entry ${plural(bad, 'point', 'points')}: ${names(bad)}`,
          why: 'Load balancers and CDNs forward whatever they receive. A WAF at the edge blocks SQL injection, XSS, credential-stuffing bots and abusive request rates before they reach your code.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Attach WAF',
          fix: patchAll(
            bad.map((n) => n.id),
            { waf: true },
          ),
        },
      ];
    },
  },
  {
    id: 'sec-tls',
    pillar: 'security',
    check: 'Encryption in transit: TLS terminates at every public entry point.',
    run: (g) => {
      const bad = nodesOf(g, (n) => ENTRY_TYPES.has(n.type) && !n.tls);
      if (!bad.length) return [];
      return [
        {
          key: 'sec-tls',
          pillar: 'security',
          severity: 'high',
          title: `Plain-text HTTP on ${names(bad)}`,
          why: 'Without TLS, credentials and session cookies cross the Internet readable by anyone on the path. Terminate TLS 1.2+ at the edge (ACM certificates) and re-encrypt to targets where compliance requires it.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Enable TLS',
          fix: patchAll(
            bad.map((n) => n.id),
            { tls: true },
          ),
        },
      ];
    },
  },
  {
    id: 'sec-encrypt-rest',
    pillar: 'security',
    check: 'Encryption at rest (KMS) on every database, cache, queue and storage bucket.',
    run: (g) => {
      const bad = nodesOf(g, (n) => ENCRYPTABLE.includes(roleOf(n)) && !n.encrypted);
      if (!bad.length) return [];
      return [
        {
          key: 'sec-encrypt-rest',
          pillar: 'security',
          severity: 'medium',
          title: `Data not encrypted at rest: ${names(bad)}`,
          why: 'Stolen snapshots, backups or disks are readable unless encrypted. KMS-managed keys add negligible latency, give you audit logs of every key use and let you revoke access by disabling a key.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Enable KMS encryption',
          fix: patchAll(
            bad.map((n) => n.id),
            { encrypted: true },
          ),
        },
      ];
    },
  },
  {
    id: 'sec-ddos',
    pillar: 'security',
    check: 'Internet-facing systems have DDoS protection at the edge.',
    run: (g) => {
      const entries = nodesOf(g, (n) => ENTRY_TYPES.has(n.type));
      if (!entries.length || hasType(g, 'shield')) return [];
      return [
        {
          key: 'sec-ddos',
          pillar: 'security',
          severity: 'low',
          title: 'No DDoS protection in front of public endpoints',
          why: 'Volumetric attacks can saturate a single origin in seconds. Edge DDoS protection absorbs L3/L4 floods across the provider’s global network, and its cost protection covers the scaling bill during an attack.',
          nodeIds: entries.map((n) => n.id),
          fixLabel: 'Add DDoS Shield at the edge',
          fix: (g0) => addNode(g0, { id: uid('shield'), type: 'shield' }),
        },
      ];
    },
  },
  {
    id: 'sec-nat',
    pillar: 'security',
    check: 'Private instances reach the Internet outbound-only through a NAT Gateway.',
    run: (g) => {
      if (!internetFacing(g) || hasType(g, 'nat')) return [];
      const priv = nodesOf(g, (n) => (isCompute(n) || n.type === 'hypervisor') && n.lane === 'private');
      if (!priv.length) return [];
      return [
        {
          key: 'sec-nat',
          pillar: 'security',
          severity: 'low',
          title: 'Private servers have no outbound path for patches',
          why: 'Private instances still need OS updates and calls to external APIs. Without a NAT Gateway, teams end up giving servers public IPs. NAT allows outbound connections only — nothing on the Internet can initiate a connection inwards.',
          nodeIds: priv.map((n) => n.id),
          fixLabel: 'Add NAT Gateways (one per AZ)',
          fix: (g0) => {
            const id = uid('nat');
            let g1 = addNode(g0, { id, type: 'nat', label: 'NAT Gateway', count: 2, az: 'multi' });
            for (const p of priv) g1 = addLink(g1, p.id, id);
            return g1;
          },
        },
      ];
    },
  },
  {
    id: 'sec-admin',
    pillar: 'security',
    check: 'Admin access uses SSM Session Manager / a bastion — no SSH open to the Internet.',
    run: (g) => {
      const servers = nodesOf(g, (n) => isCompute(n) || n.type === 'hypervisor');
      if (!servers.length || hasType(g, 'bastion')) return [];
      return [
        {
          key: 'sec-admin',
          pillar: 'security',
          severity: 'low',
          title: 'No controlled admin access path',
          why: 'Without a defined path, someone eventually opens port 22 to 0.0.0.0/0. SSM Session Manager (or a hardened bastion) gives IAM-controlled, fully audited shell access with no inbound ports.',
          nodeIds: servers.map((n) => n.id),
          fixLabel: 'Add SSM Session Manager',
          fix: (g0) => addNode(g0, { id: uid('bastion'), type: 'bastion' }),
        },
      ];
    },
  },
  {
    id: 'sec-hybrid-direct',
    pillar: 'security',
    check: 'On-premises systems connect to the cloud only through VPN / Direct Connect.',
    run: (g) => {
      const out: Finding[] = [];
      for (const o of nodesOf(g, (n) => n.lane === 'onprem')) {
        const raw = [...outgoing(g, o.id), ...incoming(g, o.id)].filter((t) => t.lane !== 'onprem' && roleOf(t) !== 'hybrid');
        if (!raw.length) continue;
        out.push({
          key: `sec-hybrid-direct:${o.id}`,
          pillar: 'security',
          severity: 'high',
          title: `${o.label} talks to the cloud without a private link`,
          why: 'Connecting on-prem to cloud resources over public endpoints exposes both sides. Use an encrypted Site-to-Site VPN or a Direct Connect circuit so traffic stays on private addressing.',
          nodeIds: [o.id, ...raw.map((t) => t.id)],
          fixLabel: 'Route through Site-to-Site VPN',
          fix: (g0) => {
            let [g1, vpn] = ensureNode(g0, { type: 'vpn', label: 'Site-to-Site VPN' });
            for (const t of raw) {
              if (hasLink(g1, o.id, t.id)) g1 = insertBetween(g1, o.id, t.id, vpn);
              if (hasLink(g1, t.id, o.id)) g1 = insertBetween(g1, t.id, o.id, vpn);
            }
            return g1;
          },
        });
      }
      return out;
    },
  },

  /* ========================== RELIABILITY ========================== */
  {
    id: 'rel-spof',
    pillar: 'reliability',
    check: 'No single points of failure: compute and cache run ≥ 2 instances across 2 AZs.',
    run: (g) =>
      nodesOf(g, (n) => isCompute(n) || n.type === 'redis' || n.type === 'onprem').flatMap((n): Finding[] => {
        const subnet = SUBNET_LANES.includes(n.lane);
        const single = n.count < 2;
        const oneAz = subnet && n.az !== 'multi';
        if (!single && !oneAz) return [];
        return [
          {
            key: `rel-spof:${n.id}`,
            pillar: 'reliability',
            severity: 'high',
            title: single ? `Single point of failure: only 1 × ${n.label}` : `${n.label} live in a single Availability Zone`,
            why: single
              ? 'One instance means any crash, deploy or host failure is a full outage. Run at least 2 instances behind a load balancer so one can fail (or be replaced) while the other serves traffic.'
              : 'An AZ is a whole data-centre failure domain (power, network, flooding). If every instance sits in one AZ, an AZ outage takes the tier down. Spread instances across AZ-1 and AZ-2.',
            nodeIds: [n.id],
            fixLabel: subnet ? 'Scale to ≥ 2 across 2 AZs' : 'Scale to 2 instances',
            fix: (g0) => updateNode(g0, n.id, { count: Math.max(2, n.count), ...(subnet ? { az: 'multi' as const } : {}) }),
          },
        ];
      }),
  },
  {
    id: 'rel-db-standby',
    pillar: 'reliability',
    check: 'Every primary database has a synchronous Multi-AZ standby.',
    run: (g) =>
      nodesOf(g, (n) => roleOf(n) === 'db').flatMap((db): Finding[] => {
        const linked = [...outgoing(g, db.id), ...incoming(g, db.id)];
        if (linked.some((n) => roleOf(n) === 'standby')) return [];
        return [
          {
            key: `rel-db-standby:${db.id}`,
            pillar: 'reliability',
            severity: 'high',
            title: `${db.label} has no Multi-AZ standby`,
            why: 'If the primary’s AZ or disk fails you restore from backup: minutes-to-hours of downtime and lost writes since the last snapshot. A synchronous standby in another AZ is promoted automatically in ~1–2 minutes with zero data loss (RPO ≈ 0).',
            nodeIds: [db.id],
            fixLabel: 'Add synchronous standby in the other AZ',
            fix: (g0) => {
              const id = uid('standby');
              const primaryAz = db.az === 'az2' ? 'az2' : 'az1';
              let g1 = updateNode(g0, db.id, { az: primaryAz, lane: 'data' });
              g1 = addNode(g1, { id, type: 'standby', label: 'Standby DB', az: primaryAz === 'az1' ? 'az2' : 'az1', encrypted: db.encrypted });
              return addLink(g1, db.id, id);
            },
          },
        ];
      }),
  },
  {
    id: 'rel-hv-n1',
    pillar: 'reliability',
    check: 'Hypervisor clusters keep N+1 hosts so VMs can restart elsewhere after a host failure.',
    run: (g) =>
      nodesOf(g, (n) => n.type === 'hypervisor').flatMap((h): Finding[] => {
        const demand = (h.vmCount ?? 0) * (h.vcpu ?? 0);
        const needed = Math.max(1, Math.ceil(demand / (HOST_VCPU * 0.85)));
        if (h.count >= needed + 1) return [];
        const overloaded = demand > HOST_VCPU * h.count * 0.85;
        return [
          {
            key: `rel-hv-n1:${h.id}`,
            pillar: 'reliability',
            severity: 'high',
            title: overloaded ? `${h.label} is overloaded (${demand} vCPU on ${h.count * HOST_VCPU} vCPU) with no failover host` : `${h.label}: no spare host (N+1)`,
            why: `${h.count === 1 ? 'Every VM runs on one physical host' : 'The cluster has no spare capacity'}: when a host dies (PSU, motherboard, kernel panic) its VMs have nowhere to restart. Keep N+1 hosts — enough capacity to run all VMs with one host down — so vSphere HA / KVM HA can restart them on survivors from shared storage.`,
            nodeIds: [h.id],
            fixLabel: `Scale to ${needed + 1} hosts (N+1)`,
            fix: (g0) => updateNode(g0, h.id, { count: needed + 1, az: h.az }),
          },
        ];
      }),
  },
  {
    id: 'rel-lb',
    pillar: 'reliability',
    check: 'Multi-instance tiers receive traffic through a health-checked load balancer.',
    run: (g) =>
      nodesOf(g, (n) => isCompute(n) && (n.count > 1 || n.az === 'multi')).flatMap((n): Finding[] => {
        const ins = incoming(g, n.id);
        if (!ins.length || ins.some((i) => DISTRIBUTORS.has(i.type))) return [];
        const fromEdge = ins.some((i) => ['client', 'edge', 'entry', 'security'].includes(roleOf(i)));
        return [
          {
            key: `rel-lb:${n.id}`,
            pillar: 'reliability',
            severity: 'medium',
            title: `Traffic reaches ${n.label} without a load balancer`,
            why: 'Without a load balancer, callers must know individual instance addresses, a dead instance keeps receiving requests and new instances get no traffic. A load balancer health-checks targets and only routes to healthy ones.',
            nodeIds: [n.id, ...ins.map((i) => i.id)],
            fixLabel: fromEdge ? 'Insert public ALB' : 'Insert internal NLB',
            fix: (g0) => {
              let g1: Graph;
              let lb: string;
              if (fromEdge) [g1, lb] = ensureNode(g0, { type: 'alb', id: 'alb', label: 'Public ALB', tls: true });
              else {
                lb = uid('nlb');
                g1 = addNode(g0, { id: lb, type: 'nlb' });
              }
              for (const i of ins) g1 = insertBetween(g1, i.id, n.id, lb);
              return g1;
            },
          },
        ];
      }),
  },
  {
    id: 'rel-health',
    pillar: 'reliability',
    check: 'Load balancers health-check their targets.',
    run: (g) => {
      const bad = nodesOf(g, (n) => (n.type === 'alb' || n.type === 'nlb') && n.healthChecks === false);
      if (!bad.length) return [];
      return [
        {
          key: 'rel-health',
          pillar: 'reliability',
          severity: 'medium',
          title: `Health checks disabled on ${names(bad)}`,
          why: 'Without health checks a crashed or hung instance keeps receiving its share of requests — users see errors until a human notices. Health checks remove failed targets within seconds.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Enable health checks',
          fix: patchAll(
            bad.map((n) => n.id),
            { healthChecks: true },
          ),
        },
      ];
    },
  },
  {
    id: 'rel-autoscale',
    pillar: 'reliability',
    check: 'Request-serving tiers auto-scale and self-heal (replace unhealthy instances).',
    run: (g) => {
      const bad = nodesOf(g, (n) => ['app', 'service', 'k8s'].includes(n.type) && !n.autoscale);
      if (!bad.length) return [];
      return [
        {
          key: 'rel-autoscale',
          pillar: 'reliability',
          severity: 'low',
          title: `No auto-scaling on ${names(bad)}`,
          why: 'Fixed fleets fall over during traffic spikes and are not replaced automatically when they fail. An Auto Scaling Group (or HPA in Kubernetes) adds capacity on demand and replaces unhealthy instances.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Enable auto-scaling',
          fix: patchAll(
            bad.map((n) => n.id),
            { autoscale: true },
          ),
        },
      ];
    },
  },
  {
    id: 'rel-dlq',
    pillar: 'reliability',
    check: 'Every queue has a dead-letter queue for poison messages.',
    run: (g) =>
      nodesOf(g, (n) => n.type === 'queue').flatMap((q): Finding[] => {
        if (outgoing(g, q.id).some((n) => n.type === 'dlq')) return [];
        return [
          {
            key: `rel-dlq:${q.id}`,
            pillar: 'reliability',
            severity: 'medium',
            title: `${q.label} has no dead-letter queue`,
            why: 'A single malformed (“poison”) message can be retried forever, blocking a partition and stalling every message behind it. After N failed attempts, move it to a DLQ for inspection and replay.',
            nodeIds: [q.id],
            fixLabel: 'Add dead-letter queue',
            fix: (g0) => {
              const id = uid('dlq');
              return addLink(addNode(g0, { id, type: 'dlq', encrypted: q.encrypted }), q.id, id);
            },
          },
        ];
      }),
  },
  {
    id: 'rel-hybrid-backup',
    pillar: 'reliability',
    check: 'Hybrid connectivity has a backup path (Direct Connect + VPN, or two tunnels).',
    run: (g) => {
      const links = nodesOf(g, (n) => n.type === 'vpn' || n.type === 'dx');
      if (!links.length || !g.nodes.some((n) => n.lane === 'onprem')) return [];
      const capacity = links.reduce((s, n) => s + n.count, 0);
      if (capacity >= 2) return [];
      const only = links[0];
      return [
        {
          key: 'rel-hybrid-backup',
          pillar: 'reliability',
          severity: 'medium',
          title: `Single connection to on-prem (${only.label})`,
          why: 'A fibre cut, router failure or provider maintenance isolates the data centre. Pair Direct Connect with a Site-to-Site VPN backup (BGP fails over automatically), or run redundant tunnels.',
          nodeIds: [only.id],
          fixLabel: only.type === 'dx' ? 'Add backup Site-to-Site VPN' : 'Add second VPN tunnel',
          fix: (g0) => {
            if (only.type === 'vpn') return updateNode(g0, only.id, { count: 2 });
            const id = uid('vpn');
            let g1 = addNode(g0, { id, type: 'vpn', label: 'Backup VPN' });
            for (const n of incoming(g0, only.id)) g1 = addLink(g1, n.id, id);
            for (const n of outgoing(g0, only.id)) g1 = addLink(g1, id, n.id);
            return g1;
          },
        },
      ];
    },
  },

  /* ========================== PERFORMANCE ========================== */
  {
    id: 'perf-cache',
    pillar: 'performance',
    check: 'Synchronous read paths to the primary database go through an in-memory cache.',
    run: (g) =>
      nodesOf(g, (n) => isCompute(n) && !incoming(g, n.id).some((i) => i.type === 'queue')).flatMap((c): Finding[] => {
        const outs = outgoing(g, c.id);
        const dbs = outs.filter((n) => roleOf(n) === 'db');
        if (!dbs.length || outs.some((n) => roleOf(n) === 'cache')) return [];
        return [
          {
            key: `perf-cache:${c.id}`,
            pillar: 'performance',
            severity: 'medium',
            title: `Every read from ${c.label} hits ${names(dbs)}`,
            why: 'Most workloads are read-heavy and skewed to a small hot set. A Redis cache between the app and database serves those reads in < 1 ms, absorbs spikes and protects the primary from read storms.',
            nodeIds: [c.id, ...dbs.map((d) => d.id)],
            fixLabel: 'Add Redis cache (cache-aside)',
            fix: (g0) => {
              let [g1, r] = ensureNode(g0, { type: 'redis', label: 'Redis Cache', count: 2, az: 'multi', encrypted: true });
              g1 = addLink(g1, c.id, r);
              return g1;
            },
          },
        ];
      }),
  },
  {
    id: 'perf-cdn',
    pillar: 'performance',
    check: 'Static and cacheable content is served from a CDN close to users.',
    run: (g) => {
      const users = nodesOf(g, (n) => roleOf(n) === 'client');
      const entries = nodesOf(g, (n) => n.type === 'alb' || n.type === 'apigw');
      if (!users.length || !entries.length || hasType(g, 'cdn')) return [];
      return [
        {
          key: 'perf-cdn',
          pillar: 'performance',
          severity: 'medium',
          title: 'Static media is served from your origin',
          why: 'Without a CDN every image, script and video crosses oceans to your load balancer and consumes app-server CPU. A CDN caches it at PoPs near users (~20 ms instead of 150–300 ms) and offloads 80–95% of origin traffic.',
          nodeIds: entries.map((n) => n.id),
          fixLabel: 'Add CDN at the edge',
          fix: (g0) => {
            const id = uid('cdn');
            let g1 = addNode(g0, { id, type: 'cdn', tls: true, waf: true });
            for (const l of g0.links) {
              const src = byId(g0, l.from);
              const dst = byId(g0, l.to);
              if (src && dst && (roleOf(src) === 'client' || src.type === 'dns' || src.type === 'waf') && (dst.type === 'alb' || dst.type === 'apigw')) g1 = insertBetween(g1, src.id, dst.id, id);
            }
            if (!g1.links.some((l) => l.to === id)) for (const u of users) g1 = addLink(g1, u.id, id);
            const obj = g1.nodes.find((n) => n.type === 'object');
            if (obj) g1 = addLink(g1, id, obj.id);
            return g1;
          },
        },
      ];
    },
  },
  {
    id: 'perf-dns',
    pillar: 'performance',
    check: 'Clients resolve the service through DNS with health-checked, latency-based routing.',
    run: (g) => {
      const users = nodesOf(g, (n) => roleOf(n) === 'client' && outgoing(g, n.id).length > 0);
      if (!users.length || !internetFacing(g) || hasType(g, 'dns')) return [];
      return [
        {
          key: 'perf-dns',
          pillar: 'performance',
          severity: 'low',
          title: 'No DNS layer in front of the entry point',
          why: 'Managed DNS (Route 53 / anycast) answers from the nearest edge, routes users to the lowest-latency region and fails over away from unhealthy endpoints — before a single request reaches your origin.',
          nodeIds: users.map((n) => n.id),
          fixLabel: 'Add DNS at the edge',
          fix: (g0) => {
            const id = uid('dns');
            let g1 = addNode(g0, { id, type: 'dns' });
            for (const u of users) for (const t of outgoing(g0, u.id)) g1 = insertBetween(g1, u.id, t.id, id);
            return g1;
          },
        },
      ];
    },
  },
  {
    id: 'perf-replica',
    pillar: 'performance',
    check: 'Large app fleets read from read replicas instead of the writer.',
    run: (g) =>
      nodesOf(g, (n) => n.type === 'sqldb').flatMap((db): Finding[] => {
        const readers = incoming(g, db.id).filter(isCompute);
        const instances = readers.reduce((s, n) => s + n.count, 0);
        if (instances < 4 || [...outgoing(g, db.id), ...incoming(g, db.id)].some((n) => n.type === 'replica')) return [];
        return [
          {
            key: `perf-replica:${db.id}`,
            pillar: 'performance',
            severity: 'low',
            title: `${instances} app instances read from one writer`,
            why: 'Reads and writes compete for the same CPU, memory and locks on the primary. Read replicas take reporting and read-heavy queries off the writer (read/write splitting) and scale reads horizontally.',
            nodeIds: [db.id, ...readers.map((r) => r.id)],
            fixLabel: 'Add read replica + split reads',
            fix: (g0) => {
              const id = uid('replica');
              let g1 = addNode(g0, { id, type: 'replica', az: 'az2', encrypted: db.encrypted });
              g1 = addLink(g1, db.id, id);
              for (const r of readers) g1 = addLink(g1, r.id, id);
              return g1;
            },
          },
        ];
      }),
  },
  {
    id: 'perf-async',
    pillar: 'performance',
    check: 'Heavy background work is handed to workers through a queue, not called synchronously.',
    run: (g) =>
      nodesOf(g, (n) => n.type === 'worker').flatMap((w): Finding[] => {
        const callers = incoming(g, w.id).filter((n) => isCompute(n) || n.type === 'apigw' || n.type === 'alb');
        if (!callers.length) return [];
        return [
          {
            key: `perf-async:${w.id}`,
            pillar: 'performance',
            severity: 'medium',
            title: `${names(callers)} call ${w.label} synchronously`,
            why: 'Calling slow jobs inline makes users wait for them and couples the two tiers — a worker slowdown becomes an API outage. Put a queue in between: the API returns immediately and workers drain the backlog at their own pace.',
            nodeIds: [w.id, ...callers.map((c) => c.id)],
            fixLabel: 'Insert message queue',
            fix: (g0) => {
              let [g1, q] = ensureNode(g0, { type: 'queue', label: 'Job Queue', encrypted: true });
              for (const c of callers) g1 = insertBetween(g1, c.id, w.id, q);
              return g1;
            },
          },
        ];
      }),
  },

  /* ===================== OPERATIONAL EXCELLENCE ===================== */
  {
    id: 'ops-monitor',
    pillar: 'operational',
    check: 'Metrics, dashboards, health checks and alarms cover the system.',
    run: (g) => {
      if (g.nodes.length < 3 || hasType(g, 'monitor')) return [];
      return [
        {
          key: 'ops-monitor',
          pillar: 'operational',
          severity: 'high',
          title: 'No monitoring or alarms',
          why: 'You cannot operate what you cannot see. Without metrics and alarms (latency, error rate, saturation) customers find outages before you do. Add monitoring with SLO-based alarms that page the on-call engineer.',
          nodeIds: [],
          fixLabel: 'Add Monitoring & Alarms',
          fix: (g0) => addNode(g0, { id: uid('monitor'), type: 'monitor' }),
        },
      ];
    },
  },
  {
    id: 'ops-logs',
    pillar: 'operational',
    check: 'Logs and traces from every component go to one central, searchable store.',
    run: (g) => {
      if (g.nodes.length < 3 || hasType(g, 'logs')) return [];
      return [
        {
          key: 'ops-logs',
          pillar: 'operational',
          severity: 'medium',
          title: 'No centralized logging',
          why: 'When instances are replaced by auto-scaling their local logs vanish, and debugging means SSH-ing into many machines. Ship logs and traces (OpenTelemetry) to a central store with retention and access control.',
          nodeIds: [],
          fixLabel: 'Add Centralized Logging',
          fix: (g0) => addNode(g0, { id: uid('logs'), type: 'logs' }),
        },
      ];
    },
  },
  {
    id: 'ops-rollout',
    pillar: 'operational',
    check: 'Deployments are automated (rolling / blue-green) with automatic rollback.',
    run: (g) => {
      const bad = nodesOf(g, (n) => ['app', 'service', 'k8s'].includes(n.type) && (n.rollout ?? 'manual') === 'manual');
      if (!bad.length) return [];
      return [
        {
          key: 'ops-rollout',
          pillar: 'operational',
          severity: 'medium',
          title: `Manual deployments on ${names(bad)}`,
          why: 'Hand-run deploys are the most common cause of outages. Automated blue-green or rolling deployments with health-check gates shift traffic gradually and roll back on rising error rates.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Use blue-green deployments',
          fix: patchAll(
            bad.map((n) => n.id),
            { rollout: 'blue-green' },
          ),
        },
      ];
    },
  },

  /* ======================== COST OPTIMIZATION ======================= */
  {
    id: 'cost-rightsize',
    pillar: 'cost',
    check: 'Instances and VMs are right-sized (no oversized vCPU/RAM without evidence).',
    run: (g) => {
      const bad = nodesOf(g, (n) => (isCompute(n) || n.type === 'hypervisor') && (n.vcpu ?? 0) > 8);
      if (!bad.length) return [];
      return [
        {
          key: 'cost-rightsize',
          pillar: 'cost',
          severity: 'medium',
          title: `Oversized instances: ${names(bad)}`,
          why: 'Large instances “just in case” typically run at 5–15% CPU. Start small (2–4 vCPU), scale out horizontally and resize from real utilisation data — you pay for provisioned capacity, not used capacity.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Right-size to 4 vCPU / 16 GB',
          fix: patchAll(
            bad.map((n) => n.id),
            { vcpu: 4, ramGb: 16 },
          ),
        },
      ];
    },
  },
  {
    id: 'cost-overprov',
    pillar: 'cost',
    check: 'Fleets scale with demand instead of running peak capacity 24/7.',
    run: (g) => {
      const bad = nodesOf(g, (n) => isCompute(n) && n.count >= 6);
      if (!bad.length) return [];
      return [
        {
          key: 'cost-overprov',
          pillar: 'cost',
          severity: 'medium',
          title: `Peak capacity provisioned around the clock: ${names(bad)}`,
          why: 'Traffic is usually 3–5× lower at night and at weekends. Keep a small baseline (≥ 2 for availability) and let auto-scaling add instances at peak — often a 40–60% compute saving.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Baseline 2 + auto-scale',
          fix: patchAll(
            bad.map((n) => n.id),
            { count: 2, autoscale: true },
          ),
        },
      ];
    },
  },
  {
    id: 'cost-idle',
    pillar: 'cost',
    check: 'No idle resources that are deployed but not connected to anything.',
    run: (g) => {
      const bad = nodesOf(g, (n) => !EXEMPT_FROM_IDLE.includes(roleOf(n)) && degree(g, n.id) === 0);
      if (!bad.length || g.nodes.length < 2) return [];
      return [
        {
          key: 'cost-idle',
          pillar: 'cost',
          severity: 'low',
          title: `Idle ${plural(bad, 'resource', 'resources')}: ${names(bad)}`,
          why: 'Resources that receive no traffic still bill every hour (and still need patching). Connect them to the architecture or remove them.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Remove idle resources',
          fix: (g0) => bad.reduce((acc, n) => removeNode(acc, n.id), g0),
        },
      ];
    },
  },

  /* ========================= SUSTAINABILITY ========================= */
  {
    id: 'sus-consolidate',
    pillar: 'sustainability',
    check: 'Hypervisor hosts are well consolidated (high utilisation, only N+1 spare).',
    run: (g) =>
      nodesOf(g, (n) => n.type === 'hypervisor').flatMap((h): Finding[] => {
        const demand = (h.vmCount ?? 0) * (h.vcpu ?? 0);
        const needed = Math.max(1, Math.ceil(demand / (HOST_VCPU * 0.85)));
        if (h.count <= needed + 1) return [];
        const util = Math.round((demand / (h.count * HOST_VCPU)) * 100);
        return [
          {
            key: `sus-consolidate:${h.id}`,
            pillar: 'sustainability',
            severity: 'medium',
            title: `${h.label}: ${h.count} hosts at ${util}% utilisation`,
            why: 'Every powered-on host draws 150–400 W even when idle. Consolidating VMs onto fewer, busier hosts (keeping one spare for N+1) cuts energy, cooling and licence cost with no loss of resilience.',
            nodeIds: [h.id],
            fixLabel: `Consolidate to ${needed + 1} hosts`,
            fix: (g0) => updateNode(g0, h.id, { count: needed + 1 }),
          },
        ];
      }),
  },
  {
    id: 'sus-scale-zero',
    pillar: 'sustainability',
    check: 'Background compute scales down (to zero) when there is no work.',
    run: (g) => {
      const bad = nodesOf(g, (n) => (n.type === 'worker' || n.type === 'vm') && !n.autoscale);
      if (!bad.length) return [];
      return [
        {
          key: 'sus-scale-zero',
          pillar: 'sustainability',
          severity: 'low',
          title: `Always-on compute: ${names(bad)}`,
          why: 'Workers and batch VMs often sit idle between jobs. Scale on queue depth (down to zero when empty) or schedule non-production VMs off out of hours so unused compute is shut down.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Scale on demand',
          fix: patchAll(
            bad.map((n) => n.id),
            { autoscale: true },
          ),
        },
      ];
    },
  },
  {
    id: 'sus-lifecycle',
    pillar: 'sustainability',
    check: 'Object storage tiers or expires old data automatically.',
    run: (g) => {
      const bad = nodesOf(g, (n) => n.type === 'object' && !n.lifecycle);
      if (!bad.length) return [];
      return [
        {
          key: 'sus-lifecycle',
          pillar: 'sustainability',
          severity: 'low',
          title: `No lifecycle policy on ${names(bad)}`,
          why: 'Data that is rarely read still occupies hot, replicated storage forever. Lifecycle rules move it to infrequent-access / archive tiers and expire what you no longer need — less hardware, less energy, lower bill.',
          nodeIds: bad.map((n) => n.id),
          fixLabel: 'Enable lifecycle tiering',
          fix: patchAll(
            bad.map((n) => n.id),
            { lifecycle: true },
          ),
        },
      ];
    },
  },
];

const SEVERITY_WEIGHT: Record<Severity, number> = { high: 30, medium: 15, low: 6 };
export const SEVERITY_ORDER: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

export interface Analysis {
  findings: Finding[];
  byPillar: Record<PillarId, Finding[]>;
  score: Record<PillarId, number>;
  overall: number;
}

export function analyze(g: Graph): Analysis {
  const findings = RULES.flatMap((r) => r.run(g)).sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  const byPillar = Object.fromEntries(PILLAR_ORDER.map((p) => [p, findings.filter((f) => f.pillar === p)])) as Record<PillarId, Finding[]>;
  const score = Object.fromEntries(
    PILLAR_ORDER.map((p) => [p, Math.max(0, 100 - byPillar[p].reduce((s, f) => s + SEVERITY_WEIGHT[f.severity], 0))]),
  ) as Record<PillarId, number>;
  const overall = Math.round(PILLAR_ORDER.reduce((s, p) => s + score[p], 0) / PILLAR_ORDER.length);
  return { findings, byPillar, score, overall };
}

/** Apply every available fix in a list, re-analysing between fixes so later fixes see earlier ones. */
export function applyAll(g: Graph, pillar: PillarId): Graph {
  let out = g;
  for (let i = 0; i < 12; i++) {
    const next = analyze(out).byPillar[pillar].find((f) => f.fix);
    if (!next?.fix) break;
    const applied = next.fix(out);
    if (applied === out) break;
    out = applied;
  }
  return out;
}
