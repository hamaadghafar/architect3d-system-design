/** Plain-English, two-sentence definitions used by <GlossaryTerm>. Keys are lower-case. */
export const GLOSSARY: Record<string, { term: string; text: string }> = {
  idempotency: {
    term: 'Idempotency',
    text: 'An operation is idempotent if doing it twice has the same effect as doing it once. It makes retries safe — a retried “charge card” request with the same idempotency key won’t charge twice.',
  },
  bgp: {
    term: 'BGP',
    text: 'Border Gateway Protocol is how networks on the Internet tell each other which IP addresses they can reach. Cloud links (VPN, Direct Connect) and anycast use it to fail over by withdrawing or preferring routes.',
  },
  'consistent hashing': {
    term: 'Consistent Hashing',
    text: 'A way to map keys to servers on a ring so that adding or removing one server only moves a small slice of keys. It is how caches and sharded databases grow without reshuffling everything.',
  },
  quorum: {
    term: 'Quorum',
    text: 'The minimum number of replicas that must agree for a read or write to count (e.g. 2 of 3). With write quorum + read quorum > replicas, every read overlaps the latest write.',
  },
  'tls termination': {
    term: 'TLS Termination',
    text: 'The point where encrypted HTTPS traffic is decrypted, usually at the load balancer or CDN. It offloads crypto work from app servers and lets the proxy inspect and route requests.',
  },
  hypervisor: {
    term: 'Hypervisor',
    text: 'Software (VMware ESXi, KVM) that splits one physical server into many isolated virtual machines. Each VM gets its own slice of CPU, RAM and disk and runs its own operating system.',
  },
  spof: {
    term: 'SPOF',
    text: 'A Single Point Of Failure is any component whose failure takes the whole system down. You remove SPOFs with redundancy: two or more instances, in more than one failure domain.',
  },
  qps: {
    term: 'QPS',
    text: 'Queries (requests) Per Second — the standard unit of load. Average QPS = daily requests ÷ 86,400; size for peak QPS, typically 2–3× the average.',
  },
  'availability zone': {
    term: 'Availability Zone',
    text: 'One or more physically separate data centres within a cloud region, with independent power and networking. Spreading instances across two AZs survives the loss of a whole building.',
  },
  'read replica': {
    term: 'Read Replica',
    text: 'An asynchronous copy of a database that serves read queries. It offloads the primary but may lag behind it by milliseconds to seconds.',
  },
  sharding: {
    term: 'Sharding',
    text: 'Splitting one large dataset across many databases by a key (user id, region). Each shard holds a slice, so writes and storage scale horizontally.',
  },
  waf: {
    term: 'WAF',
    text: 'A Web Application Firewall inspects HTTP requests and blocks attacks such as SQL injection, XSS and abusive bots. It sits at the CDN or load balancer, in front of your code.',
  },
  'cache stampede': {
    term: 'Cache Stampede',
    text: 'When a popular cache entry expires, thousands of requests miss at once and hammer the database together. Locks, request coalescing or early refresh prevent it.',
  },
  'back pressure': {
    term: 'Back Pressure',
    text: 'A signal from an overloaded component telling callers to slow down. Queues, 429 responses and bounded buffers are forms of back pressure that stop overload from cascading.',
  },
  'n+1': {
    term: 'N+1',
    text: 'Having enough capacity for the load (N) plus one spare unit. If any single host fails, the rest can still carry all the work.',
  },
  latency: {
    term: 'Latency',
    text: 'How long one request takes from start to finish, usually measured at p50/p95/p99. Throughput is how many requests you handle per second — they are related but different.',
  },
};
