/**
 * Hand-written scenario questions ("what would you do?") for the quiz.
 * The first option is always the right answer; the quiz shuffles options at runtime.
 */
export interface ScenarioQ {
  /** Module id (m1 … m10). */
  m: string;
  /** Topic id the explanation links to. */
  t: string;
  q: string;
  /** options[0] is correct. */
  o: [string, string, string, string];
  why: string;
}

export const SCENARIOS: ScenarioQ[] = [
  /* ---------------- m1 Cloud foundations ---------------- */
  {
    m: 'm1',
    t: 'public-cloud',
    q: 'A startup expects traffic to grow 10× in the next year but does not know when. Which choice fits best?',
    o: ['Public cloud with pay-as-you-go and auto-scaling', 'Buy servers for 10× capacity today', 'Rent a single large dedicated server', 'Run everything on developer laptops until traffic arrives'],
    why: 'Public cloud lets you pay only for what you use and add capacity in minutes, so you do not have to guess future demand.',
  },
  {
    m: 'm1',
    t: 'private-cloud',
    q: 'A bank must keep customer data on hardware it fully controls for regulatory reasons. What fits?',
    o: ['A private cloud (virtualized servers in its own data center)', 'A public CDN', 'Serverless functions in any region', 'A shared hosting plan'],
    why: 'A private cloud gives cloud-style self-service and virtualization while the organization keeps full control of the hardware and location.',
  },
  {
    m: 'm1',
    t: 'hybrid-cloud',
    q: 'A company wants to keep its mainframe on-premises but run new web apps in the cloud. What is this called?',
    o: ['Hybrid cloud', 'Multi-tenant SaaS', 'Edge computing', 'Cold standby'],
    why: 'Hybrid cloud connects on-premises systems with public cloud resources so each workload runs where it fits best.',
  },
  {
    m: 'm1',
    t: 'vpn-direct-connect',
    q: 'You need a steady, low-latency 10 Gbps private link from your data center to the cloud. Which is best?',
    o: ['A dedicated Direct Connect line (with a VPN as backup)', 'A site-to-site VPN over the internet only', 'Public internet with HTTPS', 'Email the data nightly'],
    why: 'Direct Connect is a private physical circuit with predictable latency and high bandwidth. A VPN over the internet is a good, cheaper backup.',
  },
  {
    m: 'm1',
    t: 'vpc-peering-tgw',
    q: 'You have 30 VPCs that all need to talk to each other and to on-premises. What keeps this simple?',
    o: ['A Transit Gateway as a central hub', 'Peer every VPC with every other VPC', 'Put all apps in one subnet', 'Use public IPs for everything'],
    why: 'Full-mesh peering needs n(n-1)/2 connections (435 for 30 VPCs). A Transit Gateway is a hub-and-spoke router: one attachment per VPC.',
  },
  {
    m: 'm1',
    t: 'public-cloud',
    q: 'Which part of security is the cloud provider responsible for under the shared-responsibility model?',
    o: ['Physical security of the data centers and hardware', 'Your application’s user passwords', 'Your security group rules', 'Encrypting your database fields'],
    why: 'The provider secures the cloud itself (buildings, hardware, hypervisor). You secure what you put in the cloud (data, identities, configuration).',
  },

  /* ---------------- m2 Networking ---------------- */
  {
    m: 'm2',
    t: 'dns',
    q: 'You changed a DNS record but some users still reach the old server an hour later. Why?',
    o: ['Resolvers are still caching the old record until its TTL expires', 'DNS only updates once a day', 'The load balancer is down', 'HTTPS certificates block the change'],
    why: 'DNS answers are cached for their TTL. Lower the TTL before a planned change so caches refresh quickly.',
  },
  {
    m: 'm2',
    t: 'cdn',
    q: 'Users in Asia see slow image loads from your US-only servers. What is the quickest big win?',
    o: ['Serve images through a CDN with edge caches near users', 'Buy a bigger US server', 'Compress the database', 'Add more app servers in the US'],
    why: 'A CDN caches static content at edge locations close to users, cutting round-trip time and offloading your origin.',
  },
  {
    m: 'm2',
    t: 'load-balancers',
    q: 'You need to route /api to one service and /images to another. Which load balancer?',
    o: ['Layer 7 (application) load balancer', 'Layer 4 (network) load balancer', 'DNS round-robin', 'A NAT gateway'],
    why: 'Only an L7 load balancer reads HTTP paths and headers, so it can route by URL. L4 only sees IPs and ports.',
  },
  {
    m: 'm2',
    t: 'load-balancers',
    q: 'A game server needs millions of long-lived TCP/UDP connections with the lowest latency. Which fits?',
    o: ['Layer 4 network load balancer', 'Layer 7 load balancer with cookie stickiness', 'An API gateway', 'A CDN'],
    why: 'L4 load balancers forward packets without parsing HTTP, so they are faster and handle non-HTTP protocols like raw TCP/UDP.',
  },
  {
    m: 'm2',
    t: 'api-gateway',
    q: 'Ten microservices each implement their own login check and rate limiting. What simplifies this?',
    o: ['An API gateway that handles auth and rate limiting in one place', 'Copy the same code into every service', 'Remove authentication', 'Put all services on one server'],
    why: 'An API gateway centralizes cross-cutting concerns (auth, rate limits, routing, TLS) in front of all services.',
  },
  {
    m: 'm2',
    t: 'anycast',
    q: 'How does anycast get users to the nearest edge location?',
    o: [
      'Many locations announce the same IP and internet routing picks the closest',
      'DNS asks each user for their city',
      'The browser pings every server first',
      'A central server redirects every request',
    ],
    why: 'With anycast, the same IP is announced from many places and BGP routes each packet to the nearest one. It also absorbs DDoS traffic.',
  },
  {
    m: 'm2',
    t: 'load-balancers',
    q: 'A backend server crashes. How does the load balancer stop sending it traffic?',
    o: ['Health checks fail and it removes the server from the pool', 'Users report it', 'DNS TTL expires', 'It keeps sending traffic until a restart'],
    why: 'Load balancers probe targets regularly. After a few failed health checks the target is marked unhealthy and gets no new requests.',
  },

  /* ---------------- m3 Compute & scaling ---------------- */
  {
    m: 'm3',
    t: 'vertical-horizontal',
    q: 'Your single database server is at 95% CPU and you need a fix today with no code changes. What is fastest?',
    o: ['Scale vertically: move to a bigger instance', 'Shard the database', 'Rewrite the app as microservices', 'Switch to a NoSQL database'],
    why: 'Vertical scaling (a bigger machine) needs no code changes. It has a ceiling and a single point of failure, so plan horizontal scaling next.',
  },
  {
    m: 'm3',
    t: 'vertical-horizontal',
    q: 'What must be true before you can scale web servers horizontally behind a load balancer?',
    o: ['The servers are stateless (sessions stored outside them)', 'Each server has its own database', 'Servers use different code versions', 'Users always hit the same server'],
    why: 'If session state lives on one server, other servers cannot handle that user. Keep state in a shared store like Redis or a database.',
  },
  {
    m: 'm3',
    t: 'auto-scaling-groups',
    q: 'Traffic doubles every weekday at 9 AM. What makes the auto-scaling group react before users notice?',
    o: ['Scheduled scaling before 9 AM plus target-tracking on CPU', 'Only scale when CPU hits 100%', 'Manually add servers each morning', 'Turn off health checks'],
    why: 'Scheduled scaling pre-warms capacity for known peaks; target tracking handles surprises. New instances take minutes to boot.',
  },
  {
    m: 'm3',
    t: 'kubernetes',
    q: 'A container keeps crashing. What does Kubernetes do by default?',
    o: ['Restarts it automatically to keep the desired number of replicas', 'Deletes the whole cluster', 'Emails the developer and waits', 'Moves it to a VM'],
    why: 'Kubernetes is declarative: it constantly works to match the desired state, restarting failed containers and rescheduling them on healthy nodes.',
  },
  {
    m: 'm3',
    t: 'serverless',
    q: 'A function runs only a few times a day to resize uploaded images. What is the most cost-efficient choice?',
    o: ['Serverless function triggered by the upload event', 'A server running 24/7', 'A Kubernetes cluster', 'A dedicated GPU machine'],
    why: 'Serverless bills per invocation and scales to zero, so rare, event-driven jobs cost almost nothing.',
  },
  {
    m: 'm3',
    t: 'serverless',
    q: 'What is a "cold start" in serverless?',
    o: ['Extra latency when a new function instance has to start up', 'A function that runs at night', 'A database restart', 'A frozen CDN cache'],
    why: 'When no warm instance is available, the platform must start one, adding latency. Provisioned concurrency or keep-warm pings reduce it.',
  },

  /* ---------------- m4 Data ---------------- */
  {
    m: 'm4',
    t: 'sql-vs-nosql',
    q: 'You store bank transfers that must never be half-applied. Which database property matters most?',
    o: ['ACID transactions (a relational database)', 'Schemaless documents', 'Eventual consistency', 'Wide-column storage'],
    why: 'ACID transactions guarantee that both sides of a transfer commit together or not at all.',
  },
  {
    m: 'm4',
    t: 'sql-vs-nosql',
    q: 'You need to store billions of user activity events with flexible fields and huge write volume. What fits?',
    o: ['A NoSQL store designed for horizontal scale', 'A single SQL server with many joins', 'A spreadsheet', 'Block storage only'],
    why: 'NoSQL databases (key-value, wide-column, document) partition data across many nodes for massive writes and flexible schemas.',
  },
  {
    m: 'm4',
    t: 'read-replicas',
    q: 'Your app is 90% reads and the primary database is overloaded. What helps most?',
    o: ['Add read replicas and send reads to them', 'Add more write capacity only', 'Delete old indexes', 'Move to a smaller instance'],
    why: 'Read replicas copy data from the primary so reads can be spread across them. Writes still go to the primary.',
  },
  {
    m: 'm4',
    t: 'read-replicas',
    q: 'A user updates their profile but sees the old value right after. What is the likely cause?',
    o: ['Replication lag: the read went to a replica that has not caught up', 'The browser is offline', 'The CDN deleted the data', 'The primary lost the write'],
    why: 'Replicas are usually asynchronous. Read-your-own-writes from the primary (or wait for the replica) to avoid this.',
  },
  {
    m: 'm4',
    t: 'sharding-consistent-hashing',
    q: 'Why use consistent hashing instead of "hash(key) mod N" to pick a shard?',
    o: ['Adding or removing a node moves only a small share of keys', 'It makes every query faster', 'It removes the need for replicas', 'It encrypts the data'],
    why: 'With mod N, changing N remaps almost every key. On a hash ring, only keys next to the changed node move (about 1/N of them).',
  },
  {
    m: 'm4',
    t: 'cap-theorem',
    q: 'During a network partition, a shopping cart service keeps accepting writes on both sides. What did it choose?',
    o: ['Availability over consistency (AP)', 'Consistency over availability (CP)', 'Neither, partitions cannot happen', 'Both C and A fully'],
    why: 'When a partition happens you must pick: reject some requests (CP) or accept them and reconcile later (AP).',
  },
  {
    m: 'm4',
    t: 'object-vs-block-storage',
    q: 'Where should you store millions of user-uploaded photos?',
    o: ['Object storage (like S3), served through a CDN', 'Block storage attached to one server', 'Inside the SQL database as blobs', 'In server memory'],
    why: 'Object storage is cheap, durable, virtually unlimited and accessible over HTTP, which suits large media files.',
  },

  /* ---------------- m5 Caching ---------------- */
  {
    m: 'm5',
    t: 'cache-aside',
    q: 'In cache-aside, what happens on a cache miss?',
    o: ['The app reads the database, then writes the result into the cache', 'The cache reads the database by itself', 'The request fails', 'The database pushes all data to the cache'],
    why: 'In cache-aside (lazy loading) the application owns the logic: check cache, on miss load from DB and populate the cache.',
  },
  {
    m: 'm5',
    t: 'write-through-behind',
    q: 'Which write policy gives the fastest writes but can lose data if the cache crashes?',
    o: ['Write-behind (write-back)', 'Write-through', 'Write-around', 'No cache at all'],
    why: 'Write-behind acknowledges after writing to the cache and saves to the database later, so a cache crash can lose unsaved writes.',
  },
  {
    m: 'm5',
    t: 'eviction-stampede',
    q: 'A hot cache key expires and 10,000 requests hit the database at once. How do you prevent this?',
    o: ['Let one request rebuild the value (lock / single-flight) and add TTL jitter', 'Set all TTLs to the same second', 'Remove the cache', 'Increase the TTL to zero'],
    why: 'A cache stampede is fixed by request coalescing (only one refill), early refresh, and random TTL jitter so keys do not expire together.',
  },
  {
    m: 'm5',
    t: 'eviction-stampede',
    q: 'Your cache is full. Which eviction policy removes the item not used for the longest time?',
    o: ['LRU (least recently used)', 'LFU (least frequently used)', 'FIFO by size', 'Random with no rule'],
    why: 'LRU evicts the item whose last access is oldest. LFU instead evicts the item used the fewest times.',
  },
  {
    m: 'm5',
    t: 'redis-cluster',
    q: 'How does Redis Cluster decide which node stores a key?',
    o: ['It hashes the key into one of 16,384 hash slots owned by nodes', 'It picks a random node each time', 'All nodes store every key', 'By the key’s first letter'],
    why: 'Redis Cluster maps each key to a hash slot (CRC16 mod 16384); each master owns a range of slots and has replicas for failover.',
  },
  {
    m: 'm5',
    t: 'cache-aside',
    q: 'What is the hardest problem when caching database data?',
    o: ['Keeping the cache consistent when the data changes (invalidation)', 'Choosing a cache color', 'Caches are always slower than databases', 'Caches cannot store strings'],
    why: 'Stale data is the classic risk. Use TTLs plus delete-on-write (invalidate the key when the record changes).',
  },

  /* ---------------- m6 Messaging ---------------- */
  {
    m: 'm6',
    t: 'message-queues',
    q: 'Sending a welcome email takes 3 seconds and slows down sign-up. What is the best fix?',
    o: ['Put an email job on a queue and let a worker send it', 'Buy a faster email server', 'Skip the welcome email', 'Send the email from the browser'],
    why: 'A queue decouples slow work from the request: sign-up returns immediately and a background worker sends the email.',
  },
  {
    m: 'm6',
    t: 'kafka',
    q: 'A Kafka topic has 6 partitions. What is the most consumers in one consumer group that can work in parallel?',
    o: ['6, one per partition', 'Unlimited', '1', '12'],
    why: 'Each partition is consumed by at most one consumer in a group. Extra consumers sit idle, so partitions cap parallelism.',
  },
  {
    m: 'm6',
    t: 'kafka',
    q: 'You need all events for one user to be processed in order. How do you publish them to Kafka?',
    o: ['Use the user id as the message key so they land in the same partition', 'Send them to random partitions', 'Use one topic per event', 'Order does not matter in Kafka'],
    why: 'Kafka keeps order only within a partition. Same key → same partition → ordered processing for that user.',
  },
  {
    m: 'm6',
    t: 'pub-sub',
    q: 'One "order placed" event must reach billing, shipping and analytics. Which pattern fits?',
    o: ['Publish/subscribe: one topic, many subscribers', 'A single queue with one worker', 'Call each service one by one in the request', 'Write it to a log file'],
    why: 'Pub/sub fans a message out to every subscriber, and the publisher does not need to know who they are.',
  },
  {
    m: 'm6',
    t: 'dead-letter-queues',
    q: 'One malformed message keeps failing and blocks the queue. What should happen to it?',
    o: ['After a few retries, move it to a dead letter queue for inspection', 'Retry it forever', 'Delete the whole queue', 'Restart all workers'],
    why: 'A DLQ isolates "poison" messages after a retry limit, so healthy messages keep flowing and you can debug the bad one later.',
  },
  {
    m: 'm6',
    t: 'message-queues',
    q: 'Most queues deliver "at least once". What must your consumer be?',
    o: ['Idempotent: processing the same message twice has no extra effect', 'Stateless and slow', 'Written in a specific language', 'Single-threaded'],
    why: 'Duplicates can happen after retries. Idempotency keys or upserts make reprocessing safe.',
  },

  /* ---------------- m7 Reliability ---------------- */
  {
    m: 'm7',
    t: 'circuit-breakers',
    q: 'A payment service is timing out and your threads pile up waiting for it. What protects your service?',
    o: ['A circuit breaker that fails fast while the dependency is unhealthy', 'Retry every request 10 times immediately', 'Increase all timeouts to 5 minutes', 'Remove the timeout'],
    why: 'An open circuit returns errors (or a fallback) instantly instead of waiting, then half-opens to test recovery.',
  },
  {
    m: 'm7',
    t: 'circuit-breakers',
    q: 'Why add exponential backoff with jitter to retries?',
    o: ['So clients do not all retry at the same moment and overload the service', 'To make requests faster', 'To skip authentication', 'Jitter encrypts the request'],
    why: 'Synchronized retries create a thundering herd. Backoff spreads retries out, and jitter randomizes them.',
  },
  {
    m: 'm7',
    t: 'token-bucket',
    q: 'A token bucket holds 100 tokens and refills 10 per second. What does that allow?',
    o: ['Bursts of up to 100 requests, then a steady 10 per second', 'Exactly 10 requests per second, never more', '100 requests per second forever', 'Unlimited requests'],
    why: 'The bucket size sets the burst; the refill rate sets the long-term average.',
  },
  {
    m: 'm7',
    t: 'multi-region-failover',
    q: 'You need near-zero downtime if a whole region fails, and you can afford double cost. What fits?',
    o: ['Active-active across two regions', 'Active-passive with backups restored by hand', 'A single region with more servers', 'A bigger database instance'],
    why: 'Active-active serves traffic from both regions all the time, so losing one just shifts traffic. It is the most expensive and complex option.',
  },
  {
    m: 'm7',
    t: 'multi-region-failover',
    q: 'What do RPO and RTO measure?',
    o: ['How much data you can lose (RPO) and how long recovery may take (RTO)', 'Requests per operation and response time', 'Region priority and traffic order', 'They are the same thing'],
    why: 'RPO = maximum acceptable data loss in time; RTO = maximum acceptable downtime. They drive your DR design and cost.',
  },
  {
    m: 'm7',
    t: 'multi-region-failover',
    q: 'Which removes the single point of failure of one app server?',
    o: ['Run at least two servers in different Availability Zones behind a load balancer', 'Add more RAM', 'Take daily snapshots', 'Use a faster disk'],
    why: 'Redundancy across failure domains (AZs) keeps the service up when one server or zone goes down.',
  },

  /* ---------------- m8 Case studies ---------------- */
  {
    m: 'm8',
    t: 'url-shortener',
    q: 'How do you generate short, unique codes for a URL shortener at large scale?',
    o: ['Base62-encode an ID from a distributed counter or ID ranges', 'Use the full URL as the code', 'Pick random 2-letter codes', 'Ask the user to choose every code'],
    why: 'Base62 of a unique integer gives short codes (7 chars ≈ 3.5 trillion). Pre-allocated ID ranges avoid a single counter bottleneck.',
  },
  {
    m: 'm8',
    t: 'url-shortener',
    q: 'A URL shortener gets 100 reads per write. What helps the most?',
    o: ['Cache popular short codes in Redis and at the CDN', 'Add more write replicas', 'Use a queue for redirects', 'Store URLs in block storage'],
    why: 'Read-heavy traffic with hot keys is ideal for caching; most redirects never touch the database.',
  },
  {
    m: 'm8',
    t: 'video-streaming',
    q: 'Why split videos into small segments at several bitrates (HLS/DASH)?',
    o: ['So the player can switch quality as bandwidth changes and CDNs cache segments', 'To make files harder to copy', 'Because databases need it', 'To reduce the number of servers to one'],
    why: 'Adaptive bitrate lets the player pick the best quality the connection supports, reducing buffering, and small segments cache well.',
  },
  {
    m: 'm8',
    t: 'ride-matching',
    q: 'How do you quickly find drivers near a rider?',
    o: ['Index driver locations with a geospatial index (geohash / H3 / Redis GEO)', 'Scan every driver in the database', 'Ask drivers to call in', 'Sort drivers by name'],
    why: 'Geospatial indexes bucket locations into cells so you search only nearby cells instead of every driver.',
  },
  {
    m: 'm8',
    t: 'real-time-chat',
    q: 'How do chat servers push new messages to users instantly?',
    o: ['Keep a persistent WebSocket connection per user', 'Users refresh the page every minute', 'Send an email per message', 'Store messages only in the browser'],
    why: 'WebSockets keep a two-way connection open so the server can push messages the moment they arrive.',
  },
  {
    m: 'm8',
    t: 'real-time-chat',
    q: 'User A is connected to chat server 1 and user B to server 7. How does A’s message reach B?',
    o: ['Through a pub/sub layer (e.g. Redis) that routes it to B’s server', 'Server 1 broadcasts to every user', 'B polls server 1', 'It cannot be delivered'],
    why: 'A shared pub/sub channel or a session registry tells servers where each user is connected.',
  },

  /* ---------------- m9 Observability ---------------- */
  {
    m: 'm9',
    t: 'observability',
    q: 'A request is slow and passes through 8 services. Which signal shows where the time went?',
    o: ['A distributed trace', 'CPU metrics of one server', 'The DNS TTL', 'An uptime ping'],
    why: 'Traces follow one request across services with timed spans, so you see exactly which hop is slow.',
  },
  {
    m: 'm9',
    t: 'observability',
    q: 'Which is the best thing to alert an on-call engineer about?',
    o: ['User-facing symptoms, like error rate or latency SLO burn', 'Every single log line with "warning"', 'CPU above 50% for one second', 'Disk usage of 10%'],
    why: 'Alert on symptoms that hurt users (SLOs). Too many noisy alerts cause alert fatigue.',
  },
  {
    m: 'm9',
    t: 'observability',
    q: 'What are the "golden signals" of a service?',
    o: ['Latency, traffic, errors and saturation', 'Colors, fonts, icons and layout', 'CPU, RAM, disk and fan speed', 'Users, admins, guests and bots'],
    why: 'These four signals (from Google SRE) describe service health from the user’s point of view.',
  },
  {
    m: 'm9',
    t: 'observability',
    q: 'Your SLO is 99.9% availability per month. Roughly how much downtime is allowed?',
    o: ['About 43 minutes', 'About 4 hours', 'About 8 seconds', 'About 3 days'],
    why: '0.1% of 30 days (43,200 minutes) ≈ 43 minutes. That budget is your error budget.',
  },

  /* ---------------- m10 Security ---------------- */
  {
    m: 'm10',
    t: 'oauth-oidc',
    q: 'A web app wants users to "Sign in with Google" and get their name and email. What should it use?',
    o: ['OpenID Connect (on top of OAuth 2.0)', 'Plain OAuth access tokens only', 'Store users’ Google passwords', 'Basic auth'],
    why: 'OAuth 2.0 is for authorization (access). OIDC adds an ID token so the app can authenticate who the user is.',
  },
  {
    m: 'm10',
    t: 'oauth-oidc',
    q: 'Which OAuth flow should a single-page or mobile app use?',
    o: ['Authorization code flow with PKCE', 'Implicit flow', 'Password grant with the user’s password', 'Client credentials'],
    why: 'Public clients cannot keep a secret, so PKCE protects the authorization code from interception.',
  },
  {
    m: 'm10',
    t: 'zero-trust-iam',
    q: 'What is the core idea of zero trust?',
    o: [
      'Never trust by network location; verify every request and give least privilege',
      'Trust everything inside the office network',
      'Use one shared admin password',
      'Turn off logging to save cost',
    ],
    why: 'Zero trust checks identity, device and context on every request, and grants only the access needed.',
  },
  {
    m: 'm10',
    t: 'zero-trust-iam',
    q: 'An app server needs to read from one S3 bucket. What permission should it get?',
    o: ['Read access to that one bucket only (least privilege)', 'Full admin on the account', 'Read and write to all buckets', 'No role, use an admin’s keys'],
    why: 'Least privilege limits damage if the server is compromised. Use a role, not long-lived keys.',
  },
  {
    m: 'm10',
    t: 'zero-trust-iam',
    q: 'How should admins reach private servers without opening SSH to the internet?',
    o: ['Through a session manager / bastion with MFA and audit logs', 'Open port 22 to everyone', 'Give each server a public IP', 'Share one SSH key with the team'],
    why: 'A session manager or hardened bastion removes public SSH, enforces MFA and records every session.',
  },
];
