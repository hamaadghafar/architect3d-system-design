import { topicRef, type TopicRef } from '../content/navigation';

/** A non-topic learning item on the roadmap (a tool, lab or milestone page). */
export interface RoadmapExtra {
  id: string;
  title: string;
  to: string;
  blurb: string;
}

export interface Stage {
  n: number;
  title: string;
  goal: string;
  covers: string;
  topicIds: string[];
  extras: RoadmapExtra[];
}

/** The 4-stage Zero-to-Hero path: the exact order to study from scratch. */
export const STAGES: Stage[] = [
  {
    n: 1,
    title: 'Cloud & Networking Foundations',
    goal: 'Know how a request finds your system and where your servers actually run.',
    covers: 'DNS, HTTP/HTTPS, public vs. private vs. hybrid cloud, VPCs & subnets, load balancers, VPN vs. Direct Connect',
    topicIds: ['dns', 'public-cloud', 'private-cloud', 'hybrid-cloud', 'vpc-peering-tgw', 'load-balancers', 'api-gateway', 'anycast', 'vpn-direct-connect'],
    extras: [{ id: 'x:compare-protocols', title: 'REST vs. gRPC vs. GraphQL vs. WebSockets', to: '/comparisons#protocols', blurb: 'How clients talk to servers over HTTP(S)' }],
  },
  {
    n: 2,
    title: 'Scaling, Virtualization & Data Systems',
    goal: 'Grow from one server to many, and keep data fast and consistent.',
    covers: 'Vertical vs. horizontal scaling, hypervisors & VMs, Redis caching, SQL vs. NoSQL, replication, sharding & consistent hashing, CDNs',
    topicIds: [
      'vertical-horizontal',
      'auto-scaling-groups',
      'kubernetes',
      'serverless',
      'cache-aside',
      'write-through-behind',
      'redis-cluster',
      'eviction-stampede',
      'sql-vs-nosql',
      'read-replicas',
      'sharding-consistent-hashing',
      'object-vs-block-storage',
      'cdn',
    ],
    extras: [
      { id: 'x:hypervisor-blueprint', title: 'Hypervisors & Virtual Machines (3D blueprint)', to: '/studio/blueprints/virtualized-private-cloud', blurb: 'How one physical host runs many VMs' },
      { id: 'x:calculator', title: 'Back-of-the-envelope capacity estimation', to: '/calculator', blurb: 'QPS, storage and bandwidth from first principles' },
    ],
  },
  {
    n: 3,
    title: 'Distributed Resilience & The 6 Pillars',
    goal: 'Keep the system correct and available when parts of it fail.',
    covers: 'Message queues (Kafka/SQS), rate limiting, circuit breakers, CAP theorem, multi-region failover, the 6 Well-Architected pillars',
    topicIds: ['message-queues', 'kafka', 'pub-sub', 'dead-letter-queues', 'token-bucket', 'circuit-breakers', 'cap-theorem', 'multi-region-failover'],
    extras: [
      { id: 'x:pillars', title: 'The 6 Well-Architected Pillars', to: '/studio#pillars', blurb: 'Operational Excellence, Security, Reliability, Performance, Cost, Sustainability' },
      { id: 'x:evolution', title: 'Watch a system evolve: 100 → 100M users', to: '/evolution', blurb: 'What breaks at each order of magnitude' },
    ],
  },
  {
    n: 4,
    title: 'Real-World Blueprints & Live 3D Builds',
    goal: 'Design complete systems end to end — and defend every decision.',
    covers: 'Observability (logs, metrics, traces), security (OAuth/OIDC, zero trust, IAM), Netflix/YouTube-style streaming, Uber, WhatsApp, URL shortener, plus hands-on builds, quizzes and mock interviews',
    topicIds: ['observability', 'oauth-oidc', 'zero-trust-iam', 'url-shortener', 'video-streaming', 'ride-matching', 'real-time-chat'],
    extras: [
      { id: 'x:blueprints', title: 'Reference 3D blueprints + packet tracer', to: '/studio#blueprints', blurb: 'Follow a request hop by hop' },
      { id: 'x:builder', title: 'Build your own architecture in 3D', to: '/studio/builder', blurb: 'Then run the 6-pillar advisor' },
      { id: 'x:chaos', title: 'Chaos Labs: fix 6 broken architectures', to: '/studio/chaos', blurb: 'Guided 5-minute incident missions' },
      { id: 'x:quiz-all', title: 'Pass a mixed quiz (70%+)', to: '/practice', blurb: '10 questions from every module' },
      { id: 'x:mock', title: 'Finish a timed mock interview', to: '/practice/mock-interview', blurb: '45 minutes, scored by the advisor' },
    ],
  },
];

export const stageTopics = (s: Stage): TopicRef[] => s.topicIds.map((id) => topicRef(id)).filter((r): r is TopicRef => Boolean(r));

export const stageItemIds = (s: Stage) => [...s.topicIds, ...s.extras.map((e) => e.id)];

export const ALL_ROADMAP_IDS = STAGES.flatMap(stageItemIds);
