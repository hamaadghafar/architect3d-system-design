import type { Vec3 } from '../../types';
import { useSystemStore } from '../../store/useSystemStore';
import { C } from '../../three/palette';
import { ServerNode } from '../../components/three/ServerNode';
import { NetworkLink } from '../../components/three/NetworkLink';
import { PacketFlow } from '../../components/three/PacketFlow';

const Y = 0.65;
const USERS: Vec3 = [-15, Y, 0];
const API: Vec3 = [-9, Y, 0];
const ORDERS: Vec3 = [-3, Y, -4];
const PAYMENTS: Vec3 = [-3, Y, 4];
const COLLECTOR: Vec3 = [3, Y, 0];
const LOGS: Vec3 = [9, Y, -6];
const METRICS: Vec3 = [9, Y, 0];
const TRACES: Vec3 = [9, Y, 6];
const DASH: Vec3 = [15, Y, 0];

const SIGNAL = { log: '#94a3b8', metric: '#facc15', trace: '#22c55e' };

/** Three services emit logs, metrics and traces through an OpenTelemetry collector into three backends. */
export function ObservabilityScene() {
  const failure = useSystemStore((s) => s.failure);
  const variant = useSystemStore((s) => s.variant);
  const full = variant !== 'logs';

  return (
    <group>
      <ServerNode id="ob-users" kind="client" position={USERS} label="Users" sublabel="checkout requests" color={C.client} description="Real users. Their experience (latency, errors) is what your SLOs measure." />
      <ServerNode id="ob-api" kind="gateway" position={API} label="API gateway" sublabel="starts the trace" color={C.gateway} description="Creates a trace id for every request and passes it on in the traceparent header (W3C Trace Context), so every downstream log and span can be joined." />
      <ServerNode id="ob-orders" kind="server" position={ORDERS} label="orders-service" sublabel="healthy" color={C.server} description="Instrumented with the OpenTelemetry SDK: structured JSON logs, RED metrics (rate, errors, duration) and spans for each DB call." />
      <ServerNode
        id="ob-pay"
        kind="server"
        position={PAYMENTS}
        label="payments-service"
        sublabel={failure ? 'p99 2.4 s · errors 7%' : 'p99 180 ms'}
        status={failure ? 'degraded' : 'healthy'}
        color={C.server}
        description="When this service slows down, metrics show THAT something is wrong (p99 latency up), traces show WHERE (the span to the card provider is slow) and logs show WHY (timeout errors with the trace id)."
      />
      <ServerNode id="ob-col" kind="hub" position={COLLECTOR} scale={1.2} label="OTel Collector" sublabel="batch · sample · route" color={C.replicate} description="Receives all telemetry, adds metadata (service, region, version), samples traces (e.g. keep 10% + every error) and exports each signal to the right backend." />
      <ServerNode id="ob-logs" kind="storage" position={LOGS} label="Logs" sublabel="Loki / Elasticsearch" color={SIGNAL.log} description="Detailed events: what happened in one request. Great for 'why', expensive at scale, so keep them structured and set retention." />
      <ServerNode
        id="ob-metrics"
        kind="database"
        position={METRICS}
        label="Metrics"
        sublabel={full ? 'Prometheus · cheap aggregates' : 'not collected'}
        status={full ? 'healthy' : 'idle'}
        color={SIGNAL.metric}
        description="Numbers over time (request rate, error %, latency percentiles, CPU). Cheap to store and perfect for dashboards and alerts."
      />
      <ServerNode
        id="ob-traces"
        kind="database"
        position={TRACES}
        label="Traces"
        sublabel={full ? 'Jaeger / Tempo' : 'not collected'}
        status={full ? 'healthy' : 'idle'}
        color={SIGNAL.trace}
        description="A trace is the full journey of one request across services, made of timed spans. It pinpoints which hop is slow."
      />
      <ServerNode
        id="ob-dash"
        kind="server"
        position={DASH}
        label={failure && full ? 'ALERT: SLO burn' : 'Dashboards & alerts'}
        sublabel={failure ? (full ? 'paged on-call in 2 min' : 'nobody noticed yet…') : 'Grafana · on-call'}
        status={failure ? (full ? 'degraded' : 'failed') : 'healthy'}
        color={C.gateway}
        description="Dashboards for humans, alerts for machines. Good alerts fire on user-facing symptoms (SLO burn rate), not on every CPU spike."
      />

      {/* request path */}
      <NetworkLink from={USERS} to={API} color={C.request} width={2.4} />
      <NetworkLink from={API} to={ORDERS} color={C.request} />
      <NetworkLink from={API} to={PAYMENTS} color={C.request} status={failure ? 'degraded' : 'active'} />
      <PacketFlow waypoints={[USERS, API, ORDERS, API, USERS]} color={C.request} returnColor={C.response} turnAt={2} max={6} />
      <PacketFlow waypoints={[USERS, API, PAYMENTS, API, USERS]} color={C.request} returnColor={failure ? C.error : C.response} turnAt={2} max={5} speed={failure ? 0.45 : 1} seed={2} />

      {/* telemetry path */}
      {[API, ORDERS, PAYMENTS].map((p, i) => (
        <NetworkLink key={i} from={p} to={COLLECTOR} color={C.replicate} dashed flow />
      ))}
      {[API, ORDERS, PAYMENTS].map((p, i) => (
        <PacketFlow key={`t${i}`} waypoints={[p, COLLECTOR]} color={i === 2 && failure ? C.error : SIGNAL.log} max={3} size={0.1} seed={i + 4} />
      ))}
      <NetworkLink from={COLLECTOR} to={LOGS} color={SIGNAL.log} />
      <NetworkLink from={COLLECTOR} to={METRICS} color={SIGNAL.metric} status={full ? 'active' : 'idle'} />
      <NetworkLink from={COLLECTOR} to={TRACES} color={SIGNAL.trace} status={full ? 'active' : 'idle'} />
      <PacketFlow waypoints={[COLLECTOR, LOGS]} color={SIGNAL.log} max={4} size={0.11} seed={7} />
      <PacketFlow waypoints={[COLLECTOR, METRICS]} color={SIGNAL.metric} max={4} size={0.11} active={full} seed={8} />
      <PacketFlow waypoints={[COLLECTOR, TRACES]} color={SIGNAL.trace} max={4} size={0.11} active={full} seed={9} />
      {[LOGS, METRICS, TRACES].map((p, i) => (
        <NetworkLink key={`d${i}`} from={p} to={DASH} color={C.gateway} status={i > 0 && !full ? 'idle' : 'active'} />
      ))}
    </group>
  );
}
