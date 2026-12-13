export interface Option {
  id: string;
  name: string;
  tagline: string;
  bestFor: string;
  strengths: string[];
  weaknesses: string[];
  examples: string;
}

export interface Question {
  q: string;
  answers: { label: string; favors: Record<string, number> }[];
}

export interface Comparison {
  id: string;
  title: string;
  intro: string;
  options: Option[];
  questions: Question[];
  rule: string;
}

export const COMPARISONS: Comparison[] = [
  {
    id: 'sql-nosql',
    title: 'SQL vs. NoSQL',
    intro: 'Relational databases give you joins, transactions and a strict schema; NoSQL stores trade some of that for horizontal scale and flexible data models.',
    options: [
      {
        id: 'sql',
        name: 'SQL (PostgreSQL, MySQL, Aurora)',
        tagline: 'Strong consistency, rich queries',
        bestFor: 'Payments, orders, inventory — anything relational that must never be wrong.',
        strengths: ['ACID transactions across rows and tables', 'Ad-hoc queries, joins and aggregates', 'Mature tooling, constraints protect data quality'],
        weaknesses: ['Writes scale vertically until you shard by hand', 'Schema migrations on huge tables need care'],
        examples: 'Stripe ledgers, Shopify orders, most SaaS back-ends',
      },
      {
        id: 'nosql',
        name: 'NoSQL (DynamoDB, Cassandra, MongoDB)',
        tagline: 'Horizontal scale, simple access patterns',
        bestFor: 'Massive key-based workloads: sessions, feeds, IoT, user profiles at global scale.',
        strengths: ['Scales writes and storage horizontally by partition key', 'Predictable single-digit-ms latency at any size', 'Flexible / schemaless documents'],
        weaknesses: ['Limited joins and multi-item transactions', 'You must design tables around known query patterns', 'Often eventually consistent by default'],
        examples: 'Discord messages (Cassandra/ScyllaDB), Amazon carts (DynamoDB)',
      },
    ],
    questions: [
      { q: 'Do you need multi-row transactions or joins?', answers: [{ label: 'Yes — correctness is critical', favors: { sql: 3 } }, { label: 'Rarely', favors: { nosql: 1, sql: 1 } }, { label: 'No — single-key reads/writes', favors: { nosql: 3 } }] },
      { q: 'Expected write volume?', answers: [{ label: '< 5K writes/s', favors: { sql: 2 } }, { label: '5K–50K writes/s', favors: { nosql: 1, sql: 1 } }, { label: '> 50K writes/s', favors: { nosql: 3 } }] },
      { q: 'How well do you know your query patterns?', answers: [{ label: 'They will evolve — need ad-hoc queries', favors: { sql: 2 } }, { label: 'Fixed and key-based', favors: { nosql: 2 } }] },
    ],
    rule: 'Default to SQL; reach for NoSQL when a specific access pattern needs scale or latency SQL cannot give you.',
  },
  {
    id: 'l4-l7',
    title: 'L4 NLB vs. L7 ALB',
    intro: 'A Layer-4 load balancer forwards TCP/UDP connections by IP and port; a Layer-7 load balancer understands HTTP and routes each request by its content.',
    options: [
      {
        id: 'l4',
        name: 'L4 Network Load Balancer',
        tagline: 'Connections, not requests',
        bestFor: 'Raw TCP/UDP, extreme throughput, static IPs, non-HTTP protocols, TLS passthrough.',
        strengths: ['Millions of connections/s at microsecond latency', 'Static / elastic IPs per AZ', 'Any protocol: gRPC over TCP, databases, games, MQTT'],
        weaknesses: ['Cannot route by path/host/header', 'No WAF, no HTTP-level health checks or retries'],
        examples: 'Gaming servers, internal service meshes, IoT brokers',
      },
      {
        id: 'l7',
        name: 'L7 Application Load Balancer',
        tagline: 'Smart HTTP routing',
        bestFor: 'Web apps and APIs: path/host routing, TLS termination, WAF, canary releases.',
        strengths: ['Route /api, /img, /video to different services', 'Terminates TLS; attaches WAF and auth', 'HTTP health checks, sticky sessions, weighted canaries'],
        weaknesses: ['Higher per-request latency (~ms)', 'HTTP(S)/gRPC/WebSocket only'],
        examples: 'Almost every public web front end',
      },
    ],
    questions: [
      { q: 'What protocol is the traffic?', answers: [{ label: 'HTTP / HTTPS / gRPC-web', favors: { l7: 3 } }, { label: 'Raw TCP / UDP', favors: { l4: 3 } }] },
      { q: 'Do you need routing by path, host or header?', answers: [{ label: 'Yes', favors: { l7: 3 } }, { label: 'No', favors: { l4: 1 } }] },
      { q: 'Do you need a WAF or TLS termination at the balancer?', answers: [{ label: 'Yes', favors: { l7: 2 } }, { label: 'No — end-to-end TLS passthrough', favors: { l4: 2 } }] },
    ],
    rule: 'Public HTTP traffic → L7 ALB (with WAF). Non-HTTP, ultra-low latency or internal TCP → L4 NLB.',
  },
  {
    id: 'protocols',
    title: 'REST vs. gRPC vs. GraphQL vs. WebSockets',
    intro: 'How clients and services talk. Each style optimises for a different thing: simplicity, speed, flexible data fetching, or real-time push.',
    options: [
      {
        id: 'rest',
        name: 'REST (HTTP + JSON)',
        tagline: 'Universal and cacheable',
        bestFor: 'Public APIs and CRUD over resources.',
        strengths: ['Works everywhere; easy to debug with curl', 'HTTP caching (CDN, ETags) for free', 'Simple mental model: resources + verbs'],
        weaknesses: ['Over/under-fetching across many endpoints', 'Text JSON is larger and slower to parse'],
        examples: 'Stripe, GitHub and most public APIs',
      },
      {
        id: 'grpc',
        name: 'gRPC (HTTP/2 + Protobuf)',
        tagline: 'Fast, typed service-to-service',
        bestFor: 'Internal microservice calls with strict contracts and high volume.',
        strengths: ['Binary Protobuf: small and fast', 'Generated clients in every language', 'Bi-directional streaming over HTTP/2'],
        weaknesses: ['Not browser-native (needs gRPC-web)', 'Harder to inspect by hand; no HTTP caching'],
        examples: 'Google internal services, Netflix and Uber microservices',
      },
      {
        id: 'graphql',
        name: 'GraphQL',
        tagline: 'Client asks for exactly what it needs',
        bestFor: 'Rich front ends aggregating many back-end services.',
        strengths: ['One round trip for nested data', 'Strong schema and tooling', 'Front-end teams move without new endpoints'],
        weaknesses: ['Caching and rate limiting are harder', 'Expensive queries need depth/cost limits'],
        examples: 'GitHub API v4, Shopify storefronts, Meta',
      },
      {
        id: 'ws',
        name: 'WebSockets',
        tagline: 'Persistent two-way connection',
        bestFor: 'Real-time push: chat, live dashboards, multiplayer, collaborative editing.',
        strengths: ['Server pushes instantly — no polling', 'Low per-message overhead after the handshake'],
        weaknesses: ['Stateful connections complicate load balancing and scaling', 'Needs reconnect / back-off logic'],
        examples: 'Slack, WhatsApp Web, trading dashboards',
      },
    ],
    questions: [
      { q: 'Does the server need to push updates instantly?', answers: [{ label: 'Yes — real-time', favors: { ws: 4 } }, { label: 'No — request / response', favors: { rest: 1, grpc: 1, graphql: 1 } }] },
      { q: 'Who is the client?', answers: [{ label: 'Public developers / browsers', favors: { rest: 3, graphql: 1 } }, { label: 'Our own rich front end', favors: { graphql: 3 } }, { label: 'Internal services', favors: { grpc: 3 } }] },
      { q: 'What matters most?', answers: [{ label: 'Simplicity & HTTP caching', favors: { rest: 2 } }, { label: 'Raw performance & typed contracts', favors: { grpc: 2 } }, { label: 'Flexible data fetching', favors: { graphql: 2 } }] },
    ],
    rule: 'REST at the edge, gRPC between services, GraphQL for complex front ends, WebSockets only for real-time push.',
  },
  {
    id: 'queues',
    title: 'Kafka vs. SQS / RabbitMQ',
    intro: 'Both decouple producers from consumers, but a log (Kafka) keeps an ordered, replayable history while a queue (SQS, RabbitMQ) deletes each message once it is handled.',
    options: [
      {
        id: 'kafka',
        name: 'Kafka (distributed log)',
        tagline: 'Ordered, replayable event streams',
        bestFor: 'Event streaming, many independent consumers, analytics pipelines, event sourcing.',
        strengths: ['Millions of events/s; ordered per partition', 'Messages retained — consumers can replay', 'Many consumer groups read the same stream'],
        weaknesses: ['More operations (or pay for managed MSK / Confluent)', 'Per-message routing and delays are limited'],
        examples: 'LinkedIn activity feeds, Uber trip events, CDC pipelines',
      },
      {
        id: 'sqs',
        name: 'SQS / RabbitMQ (task queue)',
        tagline: 'Simple work distribution',
        bestFor: 'Background jobs: send email, resize image, process payment — each done once.',
        strengths: ['Zero-ops (SQS) and scales automatically', 'Per-message ack, retries, delays and DLQs built in', 'Flexible routing (RabbitMQ exchanges)'],
        weaknesses: ['No replay once consumed', 'Ordering only with FIFO queues (lower throughput)'],
        examples: 'Job queues in most web apps',
      },
    ],
    questions: [
      { q: 'Do several independent systems need the same events?', answers: [{ label: 'Yes — fan-out to many consumers', favors: { kafka: 3 } }, { label: 'No — each job is done once', favors: { sqs: 3 } }] },
      { q: 'Do you need to replay history?', answers: [{ label: 'Yes', favors: { kafka: 3 } }, { label: 'No', favors: { sqs: 1 } }] },
      { q: 'How much operational effort can you afford?', answers: [{ label: 'Minimal — fully managed, simple', favors: { sqs: 2 } }, { label: 'We can run a platform', favors: { kafka: 1 } }] },
    ],
    rule: 'Jobs → SQS/RabbitMQ. Facts that many systems react to (events) → Kafka.',
  },
  {
    id: 'vpn-dx',
    title: 'Site-to-Site VPN vs. Direct Connect',
    intro: 'Two ways to connect a data centre to the cloud: encrypted tunnels over the Internet, or a dedicated private circuit.',
    options: [
      {
        id: 'vpn',
        name: 'Site-to-Site VPN',
        tagline: 'Minutes to set up, rides the Internet',
        bestFor: 'Getting started, low/medium bandwidth, and as the backup path for Direct Connect.',
        strengths: ['Encrypted (IPsec) by default', 'Live in minutes, cheap', 'Two tunnels across AZs for redundancy'],
        weaknesses: ['~1.25 Gbps per tunnel', 'Latency and jitter depend on the Internet'],
        examples: 'Branch offices, dev/test connectivity, DX backup',
      },
      {
        id: 'dx',
        name: 'Direct Connect',
        tagline: 'Dedicated fibre, predictable performance',
        bestFor: 'High, steady bandwidth and latency-sensitive hybrid workloads.',
        strengths: ['1–100 Gbps with consistent latency', 'Lower data-transfer cost at volume', 'Traffic never touches the public Internet'],
        weaknesses: ['Weeks to provision', 'Not encrypted by default (add MACsec/IPsec)', 'One circuit is a single point of failure'],
        examples: 'Banks, media pipelines, large hybrid enterprises',
      },
    ],
    questions: [
      { q: 'How much steady bandwidth do you need?', answers: [{ label: '< 1 Gbps', favors: { vpn: 3 } }, { label: '1–10+ Gbps', favors: { dx: 3 } }] },
      { q: 'How soon do you need it?', answers: [{ label: 'Today', favors: { vpn: 3 } }, { label: 'We can wait weeks', favors: { dx: 1 } }] },
      { q: 'Is consistent latency critical?', answers: [{ label: 'Yes', favors: { dx: 2 } }, { label: 'Not really', favors: { vpn: 2 } }] },
    ],
    rule: 'Production hybrid: Direct Connect as primary with a Site-to-Site VPN as automatic BGP backup.',
  },
];

export function recommend(c: Comparison, picks: (number | null)[]) {
  const score: Record<string, number> = Object.fromEntries(c.options.map((o) => [o.id, 0]));
  picks.forEach((p, i) => {
    if (p === null) return;
    for (const [id, n] of Object.entries(c.questions[i].answers[p].favors)) score[id] += n;
  });
  const best = [...c.options].sort((a, b) => score[b.id] - score[a.id])[0];
  return { best, score };
}
