import type { Topic } from '../types';

/* Module 9 — Observability & Operations */

const observability: Topic = {
  id: 'observability',
  title: 'Observability: Logs, Metrics & Traces',
  tagline: 'Know that something is wrong, where it is wrong and why, before your users tell you, using the three pillars of telemetry and SLO-based alerts.',
  sceneId: 'observability',
  camera: { position: [0, 18, 24], target: [0, 0.5, 0] },
  controls: {
    traffic: true,
    failureLabel: 'Payments slowdown',
    failureStates: ['SLOW', 'healthy'],
    variants: [
      { id: 'full', label: 'Logs + metrics + traces' },
      { id: 'logs', label: 'Logs only' },
    ],
    hint: 'Inject a payments slowdown. With all three signals an SLO alert fires in minutes and one trace shows the slow hop; with logs only, nobody notices until users complain.',
  },
  fundamentals: {
    what: '**Observability** is how well you can understand what is happening inside a system from the data it emits. The three main signals are **metrics** (numbers over time, like request rate, error % and latency percentiles), **logs** (detailed, timestamped events) and **traces** (the path of a single request across services, made of timed **spans**). Tools like **OpenTelemetry** collect all three in a vendor-neutral way.',
    why: 'Distributed systems fail in surprising ways. Without good telemetry you find out about outages from users, and debugging means guessing. Good observability shortens the time to **detect** (MTTD) and **resolve** (MTTR) incidents, proves you meet your **SLOs**, and helps with capacity planning and performance work.',
    where: 'Every production service: APIs, background workers, databases, queues, load balancers, Kubernetes clusters, serverless functions and front-end apps (real-user monitoring). Platform teams usually run the collection pipeline; each service team owns its dashboards and alerts.',
    how: [
      'Instrument each service with an SDK (e.g. **OpenTelemetry**): auto-instrument HTTP, DB and queue clients; add custom spans and attributes for business steps.',
      'Propagate a **trace id** in every request header (W3C `traceparent`) so logs and spans from all services can be joined.',
      'Write **structured logs** (JSON) that include the trace id, user/tenant id and error details; never log secrets or full card numbers.',
      'Expose **RED metrics** per endpoint (Rate, Errors, Duration) and **USE metrics** per resource (Utilisation, Saturation, Errors).',
      'Send everything to a **collector** that batches, enriches, **samples** traces (e.g. keep all errors + 10% of the rest) and routes each signal to its backend.',
      'Define **SLIs** (e.g. % of checkout requests under 300 ms) and **SLOs** (99.9% over 30 days); alert on **error-budget burn rate**, not on every CPU spike.',
      'Build dashboards top-down: user-facing SLOs first, then per-service golden signals, then resource details; link alerts to runbooks.',
    ],
    bottlenecks: [
      { problem: 'Log volume and cost explode', solution: 'Structured logs with levels, sampling of debug logs, short retention for verbose data, metrics for counts instead of logs.' },
      { problem: 'High-cardinality metric labels (user id) overload the TSDB', solution: 'Keep labels low-cardinality; put per-user detail in traces or logs.' },
      { problem: 'Alert fatigue: too many noisy pages', solution: 'Alert on symptoms via SLO burn rates; route causes to dashboards and tickets.' },
      { problem: 'Traces missing hops', solution: 'Propagate context through queues and async jobs; auto-instrument every client library.' },
    ],
    tradeoffs: [
      { aspect: 'Metrics', gain: 'Cheap, fast, ideal for alerts and trends.', cost: 'Aggregated: cannot explain a single request.' },
      { aspect: 'Logs', gain: 'Rich detail for debugging the “why”.', cost: 'Expensive to store and search at scale.' },
      { aspect: 'Traces', gain: 'Show exactly where time is spent across services.', cost: 'Need instrumentation everywhere and sampling to control cost.' },
      { aspect: 'Vendor SaaS vs. self-hosted', gain: 'SaaS is fast to adopt with great UX.', cost: 'Per-GB/per-host pricing grows quickly; self-hosting needs an ops team.' },
    ],
    keyNumbers: [
      { label: '99.9% availability budget', value: '~43 min / month' },
      { label: '99.99% availability budget', value: '~4.3 min / month' },
      { label: 'Typical trace sampling', value: '1–10% + all errors' },
      { label: 'Scrape interval (Prometheus)', value: '15–60 s' },
    ],
  },
  cloud: {
    public: {
      summary: 'Managed services collect and store telemetry for you: AWS CloudWatch + X-Ray, Google Cloud Operations (Logging, Monitoring, Trace), Azure Monitor + Application Insights, or SaaS like Datadog, New Relic, Grafana Cloud and Honeycomb.',
      stack: ['CloudWatch / X-Ray', 'Cloud Logging & Trace', 'Azure Monitor', 'Datadog / Grafana Cloud', 'OpenTelemetry Collector'],
      points: ['Pay per GB ingested and per metric: set budgets and retention early.', 'Use OpenTelemetry so you can switch vendors without re-instrumenting code.'],
    },
    private: {
      summary: 'The open-source stack: Prometheus (metrics), Grafana (dashboards), Loki or Elasticsearch/OpenSearch (logs), Jaeger or Tempo (traces) and Alertmanager, often on Kubernetes.',
      stack: ['Prometheus + Thanos/Mimir', 'Grafana', 'Loki / OpenSearch', 'Jaeger / Tempo', 'Alertmanager'],
      points: ['No per-GB bills, but you operate storage, scaling and upgrades.', 'Long-term metrics need a scalable backend such as Thanos or Mimir.'],
    },
    hybrid: {
      summary: 'Run OpenTelemetry collectors in every environment (on-prem and cloud) and export to one central backend, so a request crossing both sites appears as a single trace.',
      stack: ['OTel Collector per site', 'Central Grafana / SaaS backend', 'Consistent resource attributes (env, site, region)'],
      points: ['Tag every signal with its site so you can compare on-prem vs. cloud latency.', 'Buffer telemetry locally if the WAN link drops.'],
    },
  },
  examples: [
    {
      company: 'Google SRE',
      headline: 'SLOs and error budgets',
      scale: 'Every Google production service',
      detail: 'Google’s SRE book popularised defining SLOs from the user’s point of view and using the remaining error budget to decide between shipping features and investing in reliability. Alerts fire on how fast the budget is burning.',
      lesson: 'Alert on what users feel, and let the error budget settle reliability vs. speed debates.',
    },
    {
      company: 'Uber',
      headline: 'Jaeger distributed tracing',
      scale: 'Thousands of microservices',
      detail: 'Uber built Jaeger to follow a single ride request across thousands of services, then open-sourced it (now a CNCF project). Traces made it possible to find which hop added latency in a deep call graph.',
      lesson: 'In microservices, tracing is the only practical way to see where a request spends its time.',
    },
  ],
  interview: [
    {
      question: 'What is the difference between monitoring and observability?',
      difficulty: 'Junior/Mid',
      answer: [
        '**Monitoring** watches known failure modes with predefined dashboards and alerts (is CPU high? is the error rate above 1%?). **Observability** is the ability to ask new questions about unknown problems from the data the system emits, for example “why are only Android users in Brazil seeing slow checkouts?”. You need rich, correlated logs, metrics and traces for that.',
      ],
      followUps: [{ q: 'Which signal would you check first in an incident?', a: 'Metrics and SLO dashboards to confirm impact and scope, then traces to find the slow or failing hop, then logs for that trace to see the exact error.' }],
      redFlags: ['Treating observability as “more dashboards”.'],
    },
    {
      question: 'Explain SLI, SLO and SLA with an example.',
      difficulty: 'Junior/Mid',
      answer: [
        'An **SLI** is a measurement, e.g. the share of checkout requests that succeed in under 300 ms. An **SLO** is the internal target for it, e.g. 99.9% over 30 days. An **SLA** is a contract with customers, usually looser than the SLO, with penalties (credits) if missed.',
      ],
      followUps: [{ q: 'What is an error budget?', a: '100% minus the SLO. At 99.9% you may “spend” 0.1% of requests (about 43 minutes of full downtime a month) on failures and risky releases.' }],
      redFlags: ['Setting a 100% SLO.'],
    },
    {
      question: 'How does distributed tracing work across services and queues?',
      difficulty: 'Senior',
      answer: [
        'The first service creates a **trace id** and a root **span**. Each outgoing call carries the context in a header (W3C `traceparent`), and the callee creates child spans with the same trace id. For queues, the context is stored in message attributes and the consumer continues the trace (or links to it). Spans are exported to a collector and assembled into a timeline.',
        'Because tracing every request is expensive, use **head sampling** (decide at the start) or **tail sampling** in the collector (keep slow and failed traces).',
      ],
      followUps: [{ q: 'Why tail sampling?', a: 'It keeps the interesting traces (errors, slow ones) that head sampling would randomly drop.' }],
      redFlags: ['Forgetting async boundaries, so traces break at every queue.'],
    },
    {
      question: 'Design alerting for a payments platform so on-call is paged only for real problems.',
      difficulty: 'Staff',
      answer: [
        'Start from user journeys (authorize, capture, refund) and define SLIs and SLOs for each. Page only on **multi-window burn-rate alerts** (e.g. 2% of the monthly budget burned in 1 hour AND still burning over 5 minutes). Everything else, like high CPU or a single pod restart, goes to dashboards or tickets.',
        'Every page links to a runbook and the relevant dashboard; alerts are reviewed after incidents and noisy ones are fixed or deleted. Synthetic checks cover low-traffic paths, and dependency SLOs (card networks) are tracked separately so you know whose problem it is.',
      ],
      followUps: [{ q: 'How do you measure alert quality?', a: 'Track pages per week, percentage that were actionable, and time to acknowledge; aim for a few actionable pages per shift.' }],
      redFlags: ['Paging on causes (CPU, memory) instead of user-facing symptoms.'],
    },
  ],
};

export const module9Topics: Topic[] = [observability];
