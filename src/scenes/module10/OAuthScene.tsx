import type { Vec3 } from '../../types';
import { useSystemStore } from '../../store/useSystemStore';
import { C } from '../../three/palette';
import { ServerNode } from '../../components/three/ServerNode';
import { NetworkLink } from '../../components/three/NetworkLink';
import { PacketFlow } from '../../components/three/PacketFlow';

const Y = 0.65;
const USER: Vec3 = [-13, Y, 0];
const APP: Vec3 = [-4, Y, 0];
const IDP: Vec3 = [-4, Y, -8];
const API: Vec3 = [6, Y, 0];
const DB: Vec3 = [14, Y, 0];
const JWKS: Vec3 = [6, Y, -8];

const TOKEN = '#facc15';

/** OAuth 2.0 authorization-code flow with PKCE + OpenID Connect, then API calls with a JWT access token. */
export function OAuthScene() {
  const failure = useSystemStore((s) => s.failure);
  const pkce = useSystemStore((s) => s.variant) !== 'implicit';

  return (
    <group>
      <ServerNode id="oa-user" kind="client" position={USER} label="User + browser" sublabel="clicks “Sign in”" color={C.client} description="The user never gives their password to your app. They sign in on the identity provider’s page and approve the requested scopes." />
      <ServerNode
        id="oa-app"
        kind="server"
        position={APP}
        label="Your app (client)"
        sublabel={pkce ? 'auth code + PKCE' : 'implicit flow (legacy)'}
        status={pkce ? 'healthy' : 'degraded'}
        color={C.server}
        description="Redirects the user to the IdP with a code_challenge (PKCE), receives a one-time authorization code, then exchanges it (with the code_verifier) for an ID token, access token and refresh token."
      />
      <ServerNode id="oa-idp" kind="gateway" position={IDP} scale={1.15} label="Identity provider" sublabel="Auth0 · Cognito · Entra ID · Keycloak" color={C.replicate} description="The authorization server. Authenticates the user (password, MFA, passkeys), asks for consent and issues signed tokens. OpenID Connect adds the ID token that says WHO the user is." />
      <ServerNode
        id="oa-api"
        kind="firewall"
        position={API}
        label="Resource API"
        sublabel={failure ? '401: token expired → refresh' : 'validates JWT · checks scopes'}
        status={failure ? 'degraded' : 'healthy'}
        color={C.gateway}
        description="Checks the access token on every call: signature (using the IdP public keys), issuer, audience, expiry and scopes. No call to the IdP is needed, so validation is fast."
      />
      <ServerNode id="oa-jwks" kind="storage" position={JWKS} scale={0.8} label="JWKS public keys" sublabel="cached by the API" color={TOKEN} description="The IdP publishes its signing keys at a well-known URL. APIs cache them and use them to verify token signatures offline. Keys are rotated regularly." />
      <ServerNode id="oa-db" kind="database" position={DB} label="User data" sublabel="row-level access by user id" color={C.db} description="The API uses the token’s subject (sub) and scopes to decide what the caller may read or change (authorization)." />

      <NetworkLink from={USER} to={APP} color={C.request} width={2.2} />
      <NetworkLink from={APP} to={IDP} color={TOKEN} dashed flow />
      <NetworkLink from={USER} to={IDP} color={C.replicate} arc={2} />
      <NetworkLink from={APP} to={API} color={C.request} status={failure ? 'degraded' : 'active'} />
      <NetworkLink from={API} to={JWKS} color={TOKEN} dashed />
      <NetworkLink from={API} to={DB} color={C.db} status={failure ? 'idle' : 'active'} />

      {/* login: user ↔ IdP, then code → token exchange */}
      <PacketFlow waypoints={[USER, IDP, USER]} arc={2} color={C.request} returnColor={C.response} max={2} speed={0.6} />
      <PacketFlow waypoints={[APP, IDP, APP]} color={TOKEN} returnColor={TOKEN} max={2} speed={0.7} seed={3} />
      {/* API calls with Bearer token */}
      <PacketFlow waypoints={[USER, APP, API, DB, API, APP, USER]} turnAt={3} color={C.request} returnColor={C.response} max={6} active={!failure} seed={5} />
      <PacketFlow key={`fail-${failure}`} waypoints={[APP, API, APP]} color={C.request} returnColor={C.error} max={3} active={failure} seed={6} />
      {failure && <PacketFlow waypoints={[APP, IDP, APP]} color={TOKEN} returnColor={C.response} max={2} speed={1.2} seed={8} />}
    </group>
  );
}
