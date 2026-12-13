import type { Vec3 } from '../../types';
import { useSystemStore } from '../../store/useSystemStore';
import { C } from '../../three/palette';
import { ServerNode } from '../../components/three/ServerNode';
import { NetworkLink } from '../../components/three/NetworkLink';
import { PacketFlow } from '../../components/three/PacketFlow';

const Y = 0.65;
const EMPLOYEE: Vec3 = [-15, Y, -4];
const ATTACKER: Vec3 = [-15, Y, 5];
const EDGE: Vec3 = [-6, Y, 0];
const POLICY: Vec3 = [-6, Y, -9];
const HR: Vec3 = [4, Y, -6];
const BILLING: Vec3 = [4, Y, 0];
const ADMIN: Vec3 = [4, Y, 6];
const DB: Vec3 = [13, Y, 0];

/** Perimeter VPN (trust the network) vs. zero trust (verify every request, least privilege, mTLS). */
export function ZeroTrustScene() {
  const breached = useSystemStore((s) => s.failure);
  const zt = useSystemStore((s) => s.variant) !== 'perimeter';
  const lateral = breached && !zt;

  return (
    <group>
      <ServerNode id="zt-emp" kind="client" position={EMPLOYEE} label="Employee laptop" sublabel="managed · MFA · healthy" color={C.client} description="A real employee on a company-managed device with up-to-date OS and disk encryption." />
      <ServerNode
        id="zt-att"
        kind="client"
        position={ATTACKER}
        label={breached ? 'Compromised laptop' : 'Contractor laptop'}
        sublabel={breached ? 'stolen session · malware' : 'needs billing only'}
        status={breached ? 'failed' : 'healthy'}
        color={C.client}
        description="A device that was phished or infected. With a flat VPN network it can reach everything; with zero trust it is stopped at the first policy check."
      />
      <ServerNode
        id="zt-edge"
        kind={zt ? 'firewall' : 'vpn'}
        position={EDGE}
        scale={1.2}
        label={zt ? 'Identity-aware proxy' : 'VPN concentrator'}
        sublabel={zt ? 'verify every request' : 'inside = trusted'}
        color={zt ? C.gateway : C.vpn}
        description={zt ? 'Every request is checked: who is the user (SSO + MFA), is the device healthy, is this app allowed for this role, and does the context (location, time, risk) look normal?' : 'Classic castle-and-moat: once you are on the VPN you are on the internal network and can reach any service it can route to.'}
      />
      <ServerNode
        id="zt-policy"
        kind="hub"
        position={POLICY}
        scale={0.9}
        label="Policy engine + IdP"
        sublabel={zt ? 'identity · device · context' : 'only checked at login'}
        status={zt ? 'healthy' : 'idle'}
        color={C.replicate}
        description="Central decision point (e.g. Google BeyondCorp, Cloudflare Access, Zscaler, Entra Conditional Access). Policies use least privilege: each role reaches only the apps it needs."
      />
      <ServerNode id="zt-hr" kind="server" position={HR} label="HR app" sublabel={lateral ? 'data exfiltrated!' : 'role: hr'} status={lateral ? 'failed' : 'healthy'} color={C.server} description="Sensitive personal data. Only the HR role should ever reach it." />
      <ServerNode id="zt-bill" kind="server" position={BILLING} label="Billing app" sublabel="role: finance, contractor" color={C.server} description="The one app the contractor legitimately needs." />
      <ServerNode id="zt-admin" kind="server" position={ADMIN} label="Admin console" sublabel={lateral ? 'attacker has admin!' : 'role: admin + hardware key'} status={lateral ? 'failed' : 'healthy'} color={C.server} description="High-risk access: zero trust policies can require a hardware security key and a just-in-time approval." />
      <ServerNode id="zt-db" kind="database" position={DB} label="Customer DB" sublabel={zt ? 'mTLS · service identity' : 'any internal IP allowed'} status={lateral ? 'failed' : 'healthy'} color={C.db} description="Service-to-service traffic is also authenticated: each workload has its own identity certificate (mTLS, SPIFFE) and IAM role with only the permissions it needs." />

      <NetworkLink from={EMPLOYEE} to={EDGE} color={C.request} />
      <NetworkLink from={ATTACKER} to={EDGE} color={breached ? C.error : C.request} />
      <NetworkLink from={EDGE} to={POLICY} color={C.replicate} status={zt ? 'active' : 'idle'} dashed />
      {[HR, BILLING, ADMIN].map((p, i) => (
        <NetworkLink key={i} from={EDGE} to={p} color={lateral ? C.error : C.request} status={zt && breached && i !== 1 ? 'down' : 'active'} />
      ))}
      {[HR, BILLING, ADMIN].map((p, i) => (
        <NetworkLink key={`db${i}`} from={p} to={DB} color={C.db} status={zt && i !== 1 ? 'idle' : lateral ? 'degraded' : 'active'} dashed={zt} />
      ))}

      <PacketFlow waypoints={[EMPLOYEE, EDGE, HR, EDGE, EMPLOYEE]} turnAt={2} color={C.request} returnColor={C.response} max={4} />
      <PacketFlow waypoints={[EDGE, POLICY, EDGE]} color={C.replicate} returnColor={C.response} max={3} active={zt} seed={2} size={0.1} />
      <PacketFlow waypoints={[ATTACKER, EDGE, BILLING, EDGE, ATTACKER]} turnAt={2} color={breached ? C.error : C.request} returnColor={zt && breached ? C.error : C.response} max={3} seed={3} />
      {lateral && (
        <>
          <PacketFlow waypoints={[ATTACKER, EDGE, HR]} color={C.error} max={3} seed={4} />
          <PacketFlow waypoints={[ATTACKER, EDGE, ADMIN]} color={C.error} max={3} seed={5} />
          <PacketFlow waypoints={[ADMIN, DB]} color={C.error} max={3} seed={6} />
        </>
      )}
      <PacketFlow waypoints={[BILLING, DB, BILLING]} color={C.request} returnColor={C.response} max={3} seed={7} size={0.1} />
    </group>
  );
}
