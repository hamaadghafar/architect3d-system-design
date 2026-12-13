import type { SceneEntry } from '../../types';
import { rps } from '../../types';
import { C } from '../../three/palette';
import { ObservabilityScene } from './ObservabilityScene';
import { OAuthScene } from '../module10/OAuthScene';
import { ZeroTrustScene } from '../module10/ZeroTrustScene';

/** Modules 9 (Observability) and 10 (Security). */
export const MODULE9_SCENES = {
  observability: {
    Component: ObservabilityScene,
    legend: [
      { color: C.request, label: 'Request' },
      { color: C.response, label: 'Response' },
      { color: '#94a3b8', label: 'Logs' },
      { color: '#facc15', label: 'Metrics' },
      { color: '#22c55e', label: 'Traces' },
      { color: C.error, label: 'Errors' },
    ],
    metrics: (s) => {
      const full = s.variant !== 'logs';
      return [
        { label: 'Traffic', value: rps(s.trafficRate, 50) },
        { label: 'payments p99', value: s.failure ? '2.4 s' : '180 ms', tone: s.failure ? 'bad' : 'good' },
        { label: 'Error rate', value: s.failure ? '7%' : '0.1%', tone: s.failure ? 'bad' : 'good' },
        { label: 'Time to detect', value: !s.failure ? 'n/a' : full ? '~2 min (SLO alert)' : '~40 min (user tweets)', tone: !s.failure ? 'info' : full ? 'good' : 'bad' },
        { label: 'Time to find cause', value: !s.failure ? 'n/a' : full ? 'minutes (one trace)' : 'hours (grep logs)', tone: !s.failure ? 'info' : full ? 'good' : 'bad' },
        { label: 'Signals', value: full ? 'Logs + metrics + traces' : 'Logs only', tone: full ? 'good' : 'warn' },
      ];
    },
    narrate: (s) => {
      const full = s.variant !== 'logs';
      if (!s.failure)
        return full
          ? 'Every service sends logs, metrics and traces to an OpenTelemetry Collector, which routes each signal to its own store. Inject a payments slowdown and watch how fast it is detected and explained.'
          : 'Only logs are collected. Everything looks fine because nobody is reading the logs. Now inject a payments slowdown.';
      return full
        ? 'Metrics show THAT checkout is slow (p99 up, SLO burning) and page on-call within minutes. A trace shows WHERE: the payments → card-provider span takes 2.3 s. The logs for that trace id show WHY: connection-pool timeouts.'
        : 'With logs only, nothing alerts. Users notice first. Engineers then search millions of log lines across services without a shared trace id to connect them.';
    },
  },
  'oauth-oidc': {
    Component: OAuthScene,
    legend: [
      { color: C.request, label: 'Request' },
      { color: C.response, label: 'Response' },
      { color: '#facc15', label: 'Token exchange' },
      { color: C.error, label: '401 Unauthorized' },
    ],
    metrics: (s) => {
      const pkce = s.variant !== 'implicit';
      return [
        { label: 'Flow', value: pkce ? 'Authorization code + PKCE' : 'Implicit (deprecated)', tone: pkce ? 'good' : 'bad' },
        { label: 'Access token lifetime', value: '15 min', tone: 'info' },
        { label: 'Token in browser URL', value: pkce ? 'No (only a one-time code)' : 'Yes: leaks via history/referrer', tone: pkce ? 'good' : 'bad' },
        { label: 'API validation', value: 'Local JWT check (~0.1 ms)', tone: 'good' },
        { label: 'Status', value: s.failure ? 'Token expired → silent refresh' : 'Authorized', tone: s.failure ? 'warn' : 'good' },
      ];
    },
    narrate: (s) => {
      if (s.failure)
        return 'The access token expired, so the API answers 401. The app uses its refresh token to get a new access token from the identity provider without asking the user to log in again, then retries the call.';
      return s.variant === 'implicit'
        ? 'Implicit flow: the token comes back in the browser URL fragment, where it can leak through history, logs or malicious scripts. OAuth 2.1 removes it. Switch back to Authorization code + PKCE.'
        : 'The user signs in at the identity provider, not in your app. Your app gets a one-time code, swaps it (with the PKCE verifier) for tokens, and calls the API with “Authorization: Bearer <JWT>”. The API verifies the signature with cached public keys.';
    },
  },
  'zero-trust': {
    Component: ZeroTrustScene,
    legend: [
      { color: C.request, label: 'Allowed request' },
      { color: C.response, label: 'Response' },
      { color: C.replicate, label: 'Policy check' },
      { color: C.error, label: 'Attack / blocked' },
    ],
    metrics: (s) => {
      const zt = s.variant !== 'perimeter';
      return [
        { label: 'Model', value: zt ? 'Zero trust' : 'Perimeter VPN', tone: zt ? 'good' : 'warn' },
        { label: 'Checked per request', value: zt ? 'User · device · app · context' : 'Only at VPN login', tone: zt ? 'good' : 'warn' },
        { label: 'Contractor can reach', value: zt ? '1 app (billing)' : 'Every internal app', tone: zt ? 'good' : 'bad' },
        { label: 'Breach blast radius', value: !s.failure ? 'n/a' : zt ? 'Blocked at proxy' : 'HR + admin + DB', tone: !s.failure ? 'info' : zt ? 'good' : 'bad' },
        { label: 'Service-to-service', value: zt ? 'mTLS + per-service IAM' : 'Trust any internal IP', tone: zt ? 'good' : 'bad' },
      ];
    },
    narrate: (s) => {
      const zt = s.variant !== 'perimeter';
      if (!s.failure)
        return zt
          ? 'Zero trust: there is no trusted network. Every request goes through an identity-aware proxy that asks the policy engine about the user, their device and the app before letting it through.'
          : 'Perimeter model: once someone is on the VPN, the network trusts them. Now compromise the contractor’s laptop.';
      return zt
        ? 'The compromised laptop fails the device-health check and its session looks risky, so the proxy blocks it. Even with valid credentials it could only ever reach billing (least privilege).'
        : 'Lateral movement! The attacker is “inside”, so they reach the HR app and the admin console, then the customer database. This is how many real breaches spread.';
    },
  },
} satisfies Record<string, SceneEntry>;
