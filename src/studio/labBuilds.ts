import { CURRICULUM } from '../content/curriculum';
import { labPath } from '../router';
import { EMPTY_GRAPH, RESOURCES, type Graph, type ResourceTypeId } from './model';
import type { Mission, Objective } from './chaos';

/**
 * "Build it yourself" challenges: one per 3D lab topic. The learner starts from an empty
 * canvas and recreates the system from the ready-made lab. Each requirement is one objective;
 * the score is the share of requirements met, and 70% is a pass.
 */

type T = ResourceTypeId;
const name = (t: T) => RESOURCES[t]?.name ?? t;
const short = (t: T) => RESOURCES[t]?.short ?? t;
const of = (g: Graph, types: T[]) => g.nodes.filter((n) => types.includes(n.type));

/** At least one component of the type (or any of the types). */
const has = (t: T | T[], label?: string): Objective => {
  const types = Array.isArray(t) ? t : [t];
  const words = types.map(name).join(' or ');
  return { text: label ?? `Add ${/^[AEIOU]/i.test(words) ? 'an' : 'a'} ${words}`, rules: [], ok: (g) => of(g, types).length > 0 };
};
/** Total instances of a type (sum of each group's count). */
const atLeast = (t: T, n: number, label?: string): Objective => ({
  text: label ?? `Run at least ${n} × ${short(t)} (set count in the Inspector)`,
  rules: [],
  ok: (g) => of(g, [t]).reduce((sum, x) => sum + (x.count || 1), 0) >= n,
});
/** Separate components of a type (e.g. two different services). */
const separate = (t: T, n: number, label?: string): Objective => ({ text: label ?? `Add ${n} separate ${short(t)} components`, rules: [], ok: (g) => of(g, [t]).length >= n });
/** A direct connection between the two kinds, in either direction. */
const link = (a: T | T[], b: T | T[], label?: string): Objective => {
  const A = Array.isArray(a) ? a : [a];
  const B = Array.isArray(b) ? b : [b];
  return {
    text: label ?? `Connect ${A.map(short).join(' / ')} ↔ ${B.map(short).join(' / ')}`,
    rules: [],
    ok: (g) => {
      const type = (id: string) => g.nodes.find((n) => n.id === id)?.type;
      return g.links.some((l) => {
        const x = type(l.from);
        const y = type(l.to);
        return !!x && !!y && ((A.includes(x) && B.includes(y)) || (B.includes(x) && A.includes(y)));
      });
    },
  };
};
const multiAz = (t: T, label?: string): Objective => ({ text: label ?? `Make the ${short(t)} Multi-AZ`, rules: [], ok: (g) => of(g, [t]).some((n) => n.az === 'multi') });
const autoscale = (t: T, label?: string): Objective => ({ text: label ?? `Turn on auto-scaling for the ${short(t)}`, rules: [], ok: (g) => of(g, [t]).some((n) => n.autoscale) });

interface Spec {
  goal: string;
  objectives: Objective[];
  hint: string;
}

const SPECS: Record<string, Spec> = {
  'public-cloud': {
    goal: 'Build a simple web app on the public cloud: users reach a load balancer that spreads traffic over app servers backed by a database.',
    objectives: [has('users'), has('alb'), atLeast('app', 2), link('alb', 'app'), link('app', 'sqldb')],
    hint: 'Add Internet Users, an Application Load Balancer, App Servers (set count to 2) and a SQL Database, then connect ALB → App → DB.',
  },
  'private-cloud': {
    goal: 'Build a private cloud: hypervisor hosts run VMs, joined by a virtual switch and protected by a firewall.',
    objectives: [has('hypervisor'), has('vm'), has('vswitch'), has('firewall'), link('vswitch', ['hypervisor', 'vm'])],
    hint: 'Add a Hypervisor, VMs, a Virtual Switch and a Firewall, then connect the switch to the hypervisor.',
  },
  'hybrid-cloud': {
    goal: 'Connect an on-premises data center to cloud app servers over a private link.',
    objectives: [has('onprem'), has(['vpn', 'dx']), has('app'), link('onprem', ['vpn', 'dx']), link(['vpn', 'dx', 'tgw'], 'app')],
    hint: 'Add an On-Prem Data Center, a VPN (or Direct Connect) and App Servers. Connect On-Prem → VPN → App.',
  },
  'vpn-direct-connect': {
    goal: 'Give your data center two paths to the cloud: a fast Direct Connect line and a backup VPN.',
    objectives: [has('onprem'), has('vpn'), has('dx'), link('onprem', 'vpn'), link('onprem', 'dx')],
    hint: 'Add On-Prem, VPN and Direct Connect, then connect On-Prem to both.',
  },
  'vpc-peering-tgw': {
    goal: 'Use a Transit Gateway as a hub that joins your app network and your VPN.',
    objectives: [has('tgw'), has('vpn'), has('app'), link('tgw', 'app'), link('tgw', 'vpn')],
    hint: 'Add a Transit Gateway in the middle and connect both the VPN and the App Servers to it.',
  },
  dns: {
    goal: 'Show how a user finds your site: Users → DNS → load balancer.',
    objectives: [has('users'), has('dns'), has('alb'), link('users', 'dns'), link('dns', 'alb')],
    hint: 'Add Internet Users, DNS and an ALB and chain them in that order.',
  },
  anycast: {
    goal: 'Route users to the nearest edge location with DNS and a global CDN.',
    objectives: [has('users'), has('dns'), has('cdn'), link('users', 'dns'), link('dns', 'cdn')],
    hint: 'Users → DNS → CDN. The CDN edge locations share one anycast address.',
  },
  cdn: {
    goal: 'Serve images and videos from a CDN that caches files kept in object storage.',
    objectives: [has('users'), has('cdn'), has('object'), link(['users', 'dns'], 'cdn'), link('cdn', 'object')],
    hint: 'Users → CDN → Object Storage (the CDN origin).',
  },
  'load-balancers': {
    goal: 'Put an L7 load balancer in front of several app servers, and an L4 load balancer for raw TCP traffic.',
    objectives: [has('alb'), has('nlb'), atLeast('app', 2), link('alb', 'app'), link('nlb', ['app', 'service'])],
    hint: 'Add an ALB and an NLB, App Servers with count 2+, then connect both load balancers to the servers.',
  },
  'api-gateway': {
    goal: 'Put an API Gateway in front of a microservice and a serverless function.',
    objectives: [has('apigw'), has('service'), has('lambda'), link('apigw', 'service'), link('apigw', 'lambda')],
    hint: 'API Gateway → Microservice and API Gateway → Lambda.',
  },
  'vertical-horizontal': {
    goal: 'Scale out: run three app servers behind a load balancer sharing one database.',
    objectives: [has('alb'), atLeast('app', 3), link('alb', 'app'), has('sqldb'), link('app', 'sqldb')],
    hint: 'Set the App Servers count to 3 in the Inspector.',
  },
  'auto-scaling-groups': {
    goal: 'Build an auto-scaling group that grows and shrinks with traffic, watched by monitoring.',
    objectives: [has('alb'), atLeast('app', 2), autoscale('app'), link('alb', 'app'), has('monitor')],
    hint: 'Select the App Servers and switch on Auto-scaling in the Inspector. Add Monitoring for the scaling alarms.',
  },
  kubernetes: {
    goal: 'Run microservices on a Kubernetes cluster behind a load balancer.',
    objectives: [has('alb'), has('k8s'), has('service'), link('alb', 'k8s'), link('k8s', 'service')],
    hint: 'ALB → Kubernetes cluster → Microservice.',
  },
  serverless: {
    goal: 'Build a serverless API: API Gateway triggers a function that stores data in a NoSQL table.',
    objectives: [has('apigw'), has('lambda'), has('nosql'), link('apigw', 'lambda'), link('lambda', 'nosql')],
    hint: 'API Gateway → Lambda → NoSQL.',
  },
  'sql-vs-nosql': {
    goal: 'Use both kinds of database: SQL for orders, NoSQL for sessions or a product catalog.',
    objectives: [has('app'), has('sqldb'), has('nosql'), link('app', 'sqldb'), link('app', 'nosql')],
    hint: 'Connect the App Servers to both a SQL Database and a NoSQL store.',
  },
  'read-replicas': {
    goal: 'Add read replicas so reads scale while writes go to the primary.',
    objectives: [has('app'), has('sqldb'), has('replica'), link('sqldb', 'replica'), link('app', 'replica')],
    hint: 'Primary DB → Read Replica, and App → Read Replica for reads.',
  },
  'sharding-consistent-hashing': {
    goal: 'Spread data over several shards so no single database holds everything.',
    objectives: [has('alb'), has('app'), atLeast('nosql', 3, 'Run at least 3 NoSQL shards (count 3+)'), link('app', 'nosql'), link('alb', 'app')],
    hint: 'Set the NoSQL count to 3 or more; each instance is one shard on the hash ring.',
  },
  'cap-theorem': {
    goal: 'Build a replicated data store that keeps working when one zone is cut off.',
    objectives: [has('app'), has('nosql'), multiAz('nosql'), link('app', 'nosql'), has(['replica', 'standby'], 'Add a Read Replica or Standby copy')],
    hint: 'Make the NoSQL store Multi-AZ and add a replica: during a partition you choose consistency or availability.',
  },
  'object-vs-block-storage': {
    goal: 'Give your app both storage types: block storage for its disk, object storage for files.',
    objectives: [has('app'), has('object'), has('block'), link('app', 'object'), link('app', 'block')],
    hint: 'App → Block Storage (disk) and App → Object Storage (files).',
  },
  'cache-aside': {
    goal: 'Put a cache next to the database: the app checks Redis first and loads from the DB on a miss.',
    objectives: [has('app'), has('redis'), has('sqldb'), link('app', 'redis'), link('app', 'sqldb')],
    hint: 'Connect App → Redis and App → SQL Database (the app fills the cache itself).',
  },
  'write-through-behind': {
    goal: 'Write to the cache first and let a background worker save changes to the database.',
    objectives: [has('redis'), has('sqldb'), has('queue'), has('worker'), link('worker', 'sqldb')],
    hint: 'App → Redis → Queue → Worker → SQL Database is a write-behind pipeline.',
  },
  'redis-cluster': {
    goal: 'Build a highly available Redis cluster with several nodes across zones.',
    objectives: [has('app'), atLeast('redis', 3, 'Run at least 3 Redis nodes (count 3+)'), multiAz('redis'), link('app', 'redis')],
    hint: 'Set the Redis count to 3+ and its Availability Zone to Multi-AZ.',
  },
  'eviction-stampede': {
    goal: 'Protect the database from a cache stampede with a cache, a database and monitoring.',
    objectives: [has('alb'), has('app'), has('redis'), has('sqldb'), link('app', 'redis'), has('monitor')],
    hint: 'Same as cache-aside, plus Monitoring to watch the cache hit rate.',
  },
  'message-queues': {
    goal: 'Decouple the app from slow work with a queue and a background worker.',
    objectives: [has('app'), has('queue'), has('worker'), link('app', 'queue'), link('queue', 'worker')],
    hint: 'App → Queue → Worker.',
  },
  kafka: {
    goal: 'Stream events through a log to a group of consumers.',
    objectives: [has('service'), has('queue'), atLeast('worker', 2, 'Run at least 2 consumers (Worker count 2+)'), link('service', 'queue'), link('queue', 'worker')],
    hint: 'Producer service → Queue/stream → Workers (count 2 = a consumer group).',
  },
  'pub-sub': {
    goal: 'Publish one event and fan it out to several different subscribers.',
    objectives: [
      has('service'),
      has('queue'),
      link('service', 'queue'),
      link('queue', 'worker', 'Subscriber 1: connect the topic to a Worker'),
      link('queue', 'lambda', 'Subscriber 2: connect the topic to a Lambda'),
    ],
    hint: 'Service → Queue (topic) → Worker and Queue → Lambda.',
  },
  'dead-letter-queues': {
    goal: 'Send messages that keep failing to a dead letter queue so they do not block the rest.',
    objectives: [has('queue'), has('worker'), has('dlq'), link('queue', 'worker'), link('queue', 'dlq')],
    hint: 'Queue → Worker, and Queue → Dead Letter Queue.',
  },
  'circuit-breakers': {
    goal: 'Show two services calling each other, with monitoring to spot a failing dependency.',
    objectives: [has('alb'), separate('service', 2), link('service', 'service', 'Connect one service to the other'), has('monitor'), link('alb', 'service')],
    hint: 'Add two Microservices and connect them. The circuit breaker lives in the caller.',
  },
  'token-bucket': {
    goal: 'Rate-limit an API: the gateway keeps token counts in Redis before passing requests on.',
    objectives: [has('users'), has('apigw'), has('redis'), link('apigw', 'redis'), link('apigw', ['app', 'service'])],
    hint: 'Users → API Gateway → App, and API Gateway → Redis (token buckets).',
  },
  'multi-region-failover': {
    goal: 'Run in two regions: DNS sends users to either load balancer and the database is copied across.',
    objectives: [has('dns'), separate('alb', 2, 'Add 2 load balancers (one per region)'), link('dns', 'alb'), has('sqldb'), has(['replica', 'standby'], 'Add a cross-region Replica or Standby')],
    hint: 'Add two ALBs and connect DNS to both. Copy the database with a Replica or Standby.',
  },
  'url-shortener': {
    goal: 'Design a URL shortener: fast redirects from a cache, links stored in a NoSQL table.',
    objectives: [has('users'), has('alb'), has('app'), has('redis'), has('nosql'), link('app', 'redis'), link('app', 'nosql')],
    hint: 'Users → ALB → App, App → Redis (hot links), App → NoSQL (all links).',
  },
  'video-streaming': {
    goal: 'Design video streaming: uploads are transcoded by workers and served from a CDN.',
    objectives: [has('users'), has('cdn'), has('object'), has('queue'), has('worker'), link('cdn', 'object'), link('worker', 'object')],
    hint: 'Upload → Queue → Worker (transcode) → Object Storage → CDN → Users.',
  },
  'ride-matching': {
    goal: 'Design ride matching: a service keeps driver locations in a fast geo cache.',
    objectives: [has('users'), has('apigw'), has('service'), has('redis'), has('queue'), link('apigw', 'service'), link('service', 'redis')],
    hint: 'Users → API Gateway → Matching service → Redis (geo index), plus a Queue for trip events.',
  },
  'real-time-chat': {
    goal: 'Design real-time chat: connection servers, a pub/sub cache for delivery and a NoSQL message store.',
    objectives: [has('users'), has('alb'), atLeast('service', 2, 'Run at least 2 chat servers'), has('redis'), has('nosql'), link('service', 'redis'), link('service', 'nosql')],
    hint: 'Users → ALB → Chat service (count 2+), Service → Redis (pub/sub) and Service → NoSQL (history).',
  },
  observability: {
    goal: 'Make a system observable: send metrics and logs from the app to monitoring and log storage.',
    objectives: [has('app'), has('monitor'), has('logs'), link('app', 'monitor'), link('app', 'logs')],
    hint: 'App → Monitoring and App → Central Logs.',
  },
  'oauth-oidc': {
    goal: 'Add sign-in: the gateway checks tokens from an auth service before calling the app.',
    objectives: [has('users'), has('apigw'), has('service', 'Add an auth service (Microservice)'), link('apigw', 'service'), link('apigw', 'app')],
    hint: 'Users → API Gateway; API Gateway → Auth service and API Gateway → App.',
  },
  'zero-trust-iam': {
    goal: 'Build zero-trust access: every request passes a firewall and gateway, admins go through a bastion, and everything is logged.',
    objectives: [has('waf'), has('apigw'), has('bastion'), has('app'), link('waf', 'apigw'), has('logs')],
    hint: 'WAF → API Gateway → App, a Bastion for admin access and Central Logs for audit.',
  },
};

export const LAB_BUILDS: Mission[] = CURRICULUM.flatMap((m) =>
  m.topics
    .filter((t) => SPECS[t.id])
    .map((t): Mission => {
      const s = SPECS[t.id];
      return {
        id: `build:${t.id}`,
        kind: 'build',
        title: `Build: ${t.title}`,
        incident: s.goal,
        sev: 'SEV-2',
        pillar: 'reliability',
        brief: 'Start from an empty canvas. Add components from the Resource Library and connect them. Press “Check my build” at any time; 70% of the requirements is a pass.',
        objectives: s.objectives,
        hint: s.hint,
        explanation: `You rebuilt the ${t.title} system from scratch. Compare it with the ready-made 3D lab to see what the full version adds.`,
        setup: EMPTY_GRAPH,
        backTo: labPath(m.id, t.id),
      };
    }),
);

export const hasBuildChallenge = (topicId: string) => Boolean(SPECS[topicId]);
