export interface MockPrompt {
  id: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  brief: string;
  hints: string[];
  /** [moduleId, topicId] lessons worth reading first. */
  study: [string, string][];
  /** Questions an interviewer typically asks once your first design is on the board. */
  followUps: string[];
}

export const MOCK_PROMPTS: MockPrompt[] = [
  {
    id: 'url-shortener',
    title: 'Design a URL shortener (like bit.ly)',
    level: 'Beginner',
    brief: '100M new links per month, 10:1 read/write ratio, links never expire, redirects must be fast worldwide.',
    hints: ['Short code generation: base62 counter vs. hash', 'Read-heavy: cache hot links + CDN', 'Database choice and sharding key'],
    study: [
      ['m8', 'url-shortener'],
      ['m5', 'cache-aside'],
      ['m4', 'sharding-consistent-hashing'],
    ],
    followUps: [
      'How do you stop two servers generating the same code?',
      'How would you support custom aliases and expiry dates?',
      'How do you count clicks without slowing down redirects?',
      '301 or 302 redirect, and why?',
    ],
  },
  {
    id: 'instagram',
    title: 'Design Instagram (photo feed)',
    level: 'Intermediate',
    brief: '500M daily users upload photos and scroll a home feed of people they follow. Feed should load in under 300 ms.',
    hints: ['Object storage + CDN for images', 'Fan-out on write vs. fan-out on read for the feed', 'Celebrity accounts (hot keys)'],
    study: [
      ['m4', 'object-vs-block-storage'],
      ['m2', 'cdn'],
      ['m6', 'pub-sub'],
    ],
    followUps: [
      'A celebrity with 100M followers posts. What happens to your fan-out?',
      'How do you rank the feed instead of showing it by time?',
      'How do you generate thumbnails in several sizes?',
      'How do you delete a post from every feed?',
    ],
  },
  {
    id: 'chat',
    title: 'Design a chat app (like WhatsApp)',
    level: 'Intermediate',
    brief: '1-to-1 and group chats, online presence, delivered/read receipts, offline delivery, 100M concurrent connections.',
    hints: ['WebSocket gateway and connection routing', 'Message ordering and storage per conversation', 'Push notifications for offline users'],
    study: [
      ['m8', 'real-time-chat'],
      ['m6', 'kafka'],
      ['m2', 'load-balancers'],
    ],
    followUps: [
      'How do you keep messages in order in a group of 500 people?',
      'How does a message reach a user who is offline?',
      'How would you add end-to-end encryption?',
      'How do you show “online” status without overloading servers?',
    ],
  },
  {
    id: 'video',
    title: 'Design a video streaming service (like Netflix)',
    level: 'Advanced',
    brief: 'Upload, transcode and stream video to 200M subscribers on any device with adaptive bitrate and minimal buffering.',
    hints: ['Transcoding pipeline with queues', 'Adaptive bitrate (HLS/DASH) segments on a CDN', 'Multi-region availability'],
    study: [
      ['m8', 'video-streaming'],
      ['m6', 'message-queues'],
      ['m7', 'multi-region-failover'],
    ],
    followUps: [
      'How do you pre-load a new hit series to CDNs before release night?',
      'How do you resume playback on another device at the same second?',
      'What happens if a transcoding worker dies halfway?',
      'How do you build recommendations?',
    ],
  },
  {
    id: 'ride',
    title: 'Design a ride-hailing service (like Uber)',
    level: 'Advanced',
    brief: 'Match riders with nearby drivers in seconds. Drivers send location every 4 seconds. Handle city-wide surges.',
    hints: ['Geospatial index (geohash / H3)', 'High write rate of location updates', 'Matching service consistency'],
    study: [
      ['m8', 'ride-matching'],
      ['m4', 'sql-vs-nosql'],
      ['m7', 'token-bucket'],
    ],
    followUps: [
      'How do you stop two riders being matched to the same driver?',
      'How would you calculate surge pricing?',
      'How do you store trip history for billing?',
      'What if the matching service in one city goes down?',
    ],
  },
  {
    id: 'rate-limiter',
    title: 'Design a distributed rate limiter',
    level: 'Beginner',
    brief: 'Limit each API key to 1,000 requests per minute across 50 API servers, with less than 5 ms overhead.',
    hints: ['Token bucket vs. sliding window', 'Central Redis vs. local counters', 'What to do when Redis is down'],
    study: [
      ['m7', 'token-bucket'],
      ['m5', 'redis-cluster'],
      ['m2', 'api-gateway'],
    ],
    followUps: [
      'Fail open or fail closed when Redis is unreachable?',
      'How do you tell the client when to retry?',
      'How do you give paid users higher limits?',
      'How do you avoid race conditions between servers?',
    ],
  },
  {
    id: 'twitter',
    title: 'Design Twitter / X (timeline and posting)',
    level: 'Intermediate',
    brief: '300M daily users, 500M posts a day, home timeline loads in under 200 ms, trending topics update every minute.',
    hints: ['Hybrid fan-out: push for most users, pull for celebrities', 'Timeline cache per user in Redis', 'Stream processing for trends'],
    study: [
      ['m6', 'pub-sub'],
      ['m5', 'redis-cluster'],
      ['m6', 'kafka'],
    ],
    followUps: [
      'How do you compute trending hashtags per country?',
      'How do you handle a post that goes viral in seconds?',
      'How do you search all posts by keyword?',
      'How do you store likes counts that change thousands of times a second?',
    ],
  },
  {
    id: 'notifications',
    title: 'Design a notification system (push, SMS, email)',
    level: 'Beginner',
    brief: 'Send 10M notifications a day across push, SMS and email. Respect user preferences and never send the same one twice.',
    hints: ['A queue per channel with workers', 'Idempotency keys to avoid duplicates', 'Retries with backoff and a dead letter queue'],
    study: [
      ['m6', 'message-queues'],
      ['m6', 'dead-letter-queues'],
      ['m7', 'circuit-breakers'],
    ],
    followUps: [
      'The SMS provider is down. What happens to queued messages?',
      'How do you schedule a notification for 9 AM in each user’s time zone?',
      'How do you track delivered and opened rates?',
      'How do you rate-limit marketing messages per user?',
    ],
  },
  {
    id: 'drive',
    title: 'Design a file storage service (like Google Drive)',
    level: 'Intermediate',
    brief: 'Users upload files up to 10 GB, sync them across devices, share links and see version history.',
    hints: ['Split files into chunks; upload only changed chunks', 'Metadata in SQL, chunks in object storage', 'Notify other devices of changes'],
    study: [
      ['m4', 'object-vs-block-storage'],
      ['m4', 'sql-vs-nosql'],
      ['m6', 'pub-sub'],
    ],
    followUps: [
      'Two devices edit the same file offline. How do you resolve the conflict?',
      'How do you resume a failed 10 GB upload?',
      'How do you avoid storing the same file twice (deduplication)?',
      'How do shared links expire?',
    ],
  },
  {
    id: 'payments',
    title: 'Design a payment system',
    level: 'Advanced',
    brief: 'Process card payments for an online store. No double charges, no lost money, full audit trail, 99.99% availability.',
    hints: ['Idempotency key on every payment request', 'Ledger with double-entry records (ACID)', 'Async reconciliation with the payment provider'],
    study: [
      ['m4', 'sql-vs-nosql'],
      ['m6', 'message-queues'],
      ['m10', 'zero-trust-iam'],
    ],
    followUps: [
      'The provider times out. Did the charge happen or not?',
      'How do you issue refunds safely?',
      'How do you keep card numbers out of your systems (PCI)?',
      'How do you reconcile your records with the bank at the end of the day?',
    ],
  },
  {
    id: 'autocomplete',
    title: 'Design search autocomplete (typeahead)',
    level: 'Intermediate',
    brief: 'Show the top 5 suggestions within 50 ms as users type, for 10B searches a day, updated daily from search logs.',
    hints: ['Trie or prefix index of popular queries', 'Cache top results per prefix at the edge', 'Batch-rebuild the index from logs'],
    study: [
      ['m5', 'cache-aside'],
      ['m2', 'cdn'],
      ['m6', 'kafka'],
    ],
    followUps: [
      'How do you filter offensive suggestions?',
      'How do you personalise suggestions per user?',
      'How do you reduce requests while the user is still typing?',
      'How do you add a breaking news term within minutes?',
    ],
  },
  {
    id: 'crawler',
    title: 'Design a web crawler',
    level: 'Advanced',
    brief: 'Crawl 1B pages a month, respect robots.txt and per-site politeness, avoid duplicates and store pages for search indexing.',
    hints: ['URL frontier queue with per-host queues', 'Bloom filter / hash set for seen URLs', 'Workers that fetch, parse and store in object storage'],
    study: [
      ['m6', 'message-queues'],
      ['m4', 'object-vs-block-storage'],
      ['m4', 'sharding-consistent-hashing'],
    ],
    followUps: [
      'How do you detect near-duplicate pages?',
      'How do you decide how often to re-crawl a page?',
      'How do you avoid crawler traps (infinite calendars)?',
      'How do you split the work across 1,000 machines?',
    ],
  },
  {
    id: 'tickets',
    title: 'Design a ticket booking system (like Ticketmaster)',
    level: 'Advanced',
    brief: 'Sell 50,000 concert seats that go on sale at 10:00 with 2M fans waiting. No seat may be sold twice.',
    hints: ['Virtual waiting room to smooth the spike', 'Temporary seat holds with expiry', 'Strong consistency for the final booking'],
    study: [
      ['m7', 'token-bucket'],
      ['m4', 'cap-theorem'],
      ['m5', 'redis-cluster'],
    ],
    followUps: [
      'How long should a seat hold last, and how does it expire?',
      'How do you stop bots buying all the tickets?',
      'What happens if payment fails after the seat is held?',
      'How do you show live seat availability to 2M people?',
    ],
  },
  {
    id: 'leaderboard',
    title: 'Design a real-time gaming leaderboard',
    level: 'Beginner',
    brief: 'A mobile game with 20M players. Show the global top 100 and each player’s own rank, updated in real time.',
    hints: ['Redis sorted sets (ZADD / ZREVRANK)', 'Shard by game or region for scale', 'Persist scores to a database'],
    study: [
      ['m5', 'redis-cluster'],
      ['m4', 'sql-vs-nosql'],
      ['m5', 'write-through-behind'],
    ],
    followUps: [
      'How do you show weekly and all-time boards?',
      'How do you rank 20M players if one sorted set is too big?',
      'How do you stop cheating scores?',
      'What happens if the Redis node fails?',
    ],
  },
  {
    id: 'news-feed-ecommerce',
    title: 'Design an e-commerce checkout (like Amazon)',
    level: 'Intermediate',
    brief: 'Cart, inventory, checkout and order tracking for 50M users with flash sales of 100× normal traffic.',
    hints: ['Separate services: cart, inventory, orders, payments', 'Reserve stock, then confirm after payment', 'Queues to absorb flash-sale spikes'],
    study: [
      ['m2', 'api-gateway'],
      ['m6', 'message-queues'],
      ['m3', 'auto-scaling-groups'],
    ],
    followUps: [
      'How do you avoid overselling the last item?',
      'How do you keep the cart when a user logs in on another device?',
      'How do you send order status updates?',
      'Which parts can be eventually consistent?',
    ],
  },
  {
    id: 'metrics',
    title: 'Design a metrics and monitoring system',
    level: 'Advanced',
    brief: 'Collect 10M metrics per second from 100,000 servers, keep 1 year of data, show dashboards and fire alerts within 1 minute.',
    hints: ['Agents push to a Kafka ingest layer', 'Time-series storage with downsampling', 'Separate alert evaluation from dashboards'],
    study: [
      ['m9', 'observability'],
      ['m6', 'kafka'],
      ['m4', 'sharding-consistent-hashing'],
    ],
    followUps: [
      'How do you keep a year of data affordable?',
      'How do you avoid alert storms when a whole region fails?',
      'What if the monitoring system itself goes down?',
      'How do you handle high-cardinality labels?',
    ],
  },
  {
    id: 'docs',
    title: 'Design collaborative editing (like Google Docs)',
    level: 'Advanced',
    brief: 'Many people edit the same document at once and see each other’s cursors and changes within 100 ms.',
    hints: ['WebSockets to a document session server', 'Operational transform or CRDTs to merge edits', 'Snapshots plus an operation log'],
    study: [
      ['m8', 'real-time-chat'],
      ['m4', 'cap-theorem'],
      ['m5', 'redis-cluster'],
    ],
    followUps: [
      'Two users delete the same word at once. What happens?',
      'How do you support offline edits?',
      'How do you keep full version history without huge storage?',
      'How do you route all editors of one doc to the same server?',
    ],
  },
  {
    id: 'sso',
    title: 'Design single sign-on for a company',
    level: 'Intermediate',
    brief: '20 internal apps, 50,000 employees. One login with MFA, instant access removal when someone leaves.',
    hints: ['An identity provider with OIDC / SAML', 'Short-lived tokens plus refresh tokens', 'Central audit logs'],
    study: [
      ['m10', 'oauth-oidc'],
      ['m10', 'zero-trust-iam'],
      ['m9', 'observability'],
    ],
    followUps: [
      'How do you log a fired employee out of every app right away?',
      'Where do you store tokens in the browser?',
      'What if the identity provider goes down?',
      'How do you grant temporary admin access?',
    ],
  },
];
