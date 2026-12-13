import type { Topic } from '../types';

/* Module 10 — Security & Identity */

const oauth: Topic = {
  id: 'oauth-oidc',
  title: 'Authentication: OAuth 2.0 & OpenID Connect',
  tagline: 'Let users sign in once with a trusted identity provider, and let your APIs check short-lived tokens instead of passwords on every request.',
  sceneId: 'oauth-oidc',
  camera: { position: [0, 17, 22], target: [1, 0.5, -2] },
  controls: {
    traffic: true,
    failureLabel: 'Access token expired',
    failureStates: ['EXPIRED', 'valid'],
    variants: [
      { id: 'pkce', label: 'Auth code + PKCE' },
      { id: 'implicit', label: 'Implicit (legacy)' },
    ],
    hint: 'Watch the sign-in at the identity provider, then API calls with a Bearer token. Expire the token to see the refresh flow, and compare PKCE with the deprecated implicit flow.',
  },
  fundamentals: {
    what: '**Authentication** proves who someone is; **authorization** decides what they may do. **OAuth 2.0** is a standard for giving an app limited access to an API on a user’s behalf using **access tokens** instead of passwords. **OpenID Connect (OIDC)** adds an **ID token** on top, so the app also learns who the user is. Tokens are usually **JWTs**: signed JSON with claims like `sub` (user id), `aud`, `exp` and `scope`.',
    why: 'Handling passwords yourself is risky and hard (hashing, MFA, resets, breaches). Delegating sign-in to an identity provider gives you single sign-on, MFA and passkeys for free, and short-lived signed tokens let every API verify callers quickly without a central session lookup.',
    where: '“Sign in with Google/Microsoft/GitHub”, enterprise SSO into SaaS apps, mobile and single-page apps calling APIs, service-to-service calls (client credentials) and API gateways that validate tokens at the edge.',
    how: [
      'The app redirects the user to the identity provider (IdP) with `client_id`, `redirect_uri`, `scope` and a **PKCE** `code_challenge`.',
      'The user authenticates at the IdP (password + MFA, or a passkey) and consents to the scopes.',
      'The IdP redirects back with a short-lived, one-time **authorization code**.',
      'The app exchanges the code plus the PKCE `code_verifier` at the token endpoint for an **ID token**, an **access token** (~5–60 min) and a **refresh token**.',
      'The app calls APIs with `Authorization: Bearer <access token>`.',
      'Each API validates the JWT locally: signature (with cached **JWKS** public keys), issuer, audience, expiry and scopes, then applies its own authorization rules.',
      'When the access token expires, the app uses the refresh token (rotated on each use) to get a new one without bothering the user.',
    ],
    bottlenecks: [
      { problem: 'Stolen tokens can be replayed', solution: 'Short lifetimes, refresh-token rotation, HTTPS only, sender-constrained tokens (DPoP / mTLS).' },
      { problem: 'Logout does not revoke JWTs already issued', solution: 'Keep access tokens short; revoke refresh tokens; use a denylist for high-risk cases.' },
      { problem: 'Calling the IdP on every API request adds latency', solution: 'Validate JWTs locally with cached public keys.' },
      { problem: 'Tokens stored in localStorage can be stolen by XSS', solution: 'Use a backend-for-frontend with HttpOnly, Secure, SameSite cookies.' },
    ],
    tradeoffs: [
      { aspect: 'JWT (self-contained)', gain: 'Fast, stateless validation anywhere.', cost: 'Hard to revoke before expiry; tokens get large.' },
      { aspect: 'Opaque token + introspection', gain: 'Instant revocation, small tokens.', cost: 'Every API call needs a lookup.' },
      { aspect: 'Managed IdP', gain: 'MFA, SSO, passkeys and compliance out of the box.', cost: 'Per-user pricing and vendor dependency.' },
      { aspect: 'Long token lifetime', gain: 'Fewer refreshes.', cost: 'Bigger window if a token leaks.' },
    ],
    keyNumbers: [
      { label: 'Access token lifetime', value: '5–60 min' },
      { label: 'Authorization code lifetime', value: '≤ 60 s, single use' },
      { label: 'Local JWT validation', value: '< 1 ms' },
      { label: 'Refresh token lifetime', value: 'hours – 90 days (rotated)' },
    ],
  },
  cloud: {
    public: {
      summary: 'Managed identity providers handle sign-in, MFA and token issuing: Amazon Cognito, Google Identity Platform / Firebase Auth, Microsoft Entra ID (B2C/External ID), plus Auth0/Okta. API gateways can validate JWTs before requests reach your code.',
      stack: ['Amazon Cognito', 'Entra ID', 'Firebase Auth', 'Auth0 / Okta', 'API Gateway JWT authorizers'],
      points: ['Validate tokens at the gateway and again in services for defence in depth.', 'Use the provider’s SDKs; do not hand-roll crypto.'],
    },
    private: {
      summary: 'Self-hosted IdPs like Keycloak, Ory or Authentik issue OIDC tokens on-prem, often federated to the company directory (Active Directory / LDAP).',
      stack: ['Keycloak', 'Ory Hydra / Kratos', 'Active Directory + ADFS', 'Envoy JWT filter'],
      points: ['You own uptime of login: run the IdP highly available.', 'Rotate signing keys and monitor for unusual token activity.'],
    },
    hybrid: {
      summary: 'Federate identities: the corporate directory stays on-prem, while a cloud IdP trusts it via SAML or OIDC, giving one login for on-prem and cloud apps.',
      stack: ['Entra Connect / AD sync', 'SAML / OIDC federation', 'SCIM user provisioning'],
      points: ['Use SCIM so leavers lose access everywhere at once.', 'Keep a break-glass account if federation fails.'],
    },
  },
  examples: [
    {
      company: 'Google & GitHub',
      headline: '“Sign in with …” at internet scale',
      scale: 'Billions of OAuth/OIDC sign-ins',
      detail: 'Third-party apps never see your Google or GitHub password. They redirect you to the provider, you approve scopes (e.g. read your email address or repositories), and the app receives tokens limited to those scopes, which you can revoke any time.',
      lesson: 'Scopes and consent give users control and limit damage if an app is compromised.',
    },
    {
      company: 'OAuth 2.1',
      headline: 'Retiring the implicit flow',
      scale: 'Industry best practice',
      detail: 'Security reviews showed that returning tokens in the URL (implicit flow) leaks them through browser history and referrers. The OAuth 2.1 draft and the OAuth Security BCP require authorization code + PKCE for all clients, including single-page and mobile apps.',
      lesson: 'Always use authorization code + PKCE; never put tokens in URLs.',
    },
  ],
  interview: [
    {
      question: 'What is the difference between authentication and authorization, and between OAuth 2.0 and OpenID Connect?',
      difficulty: 'Junior/Mid',
      answer: [
        'Authentication answers “who are you?”, authorization answers “what are you allowed to do?”. **OAuth 2.0** is an authorization framework: it gives an app an access token to call an API on the user’s behalf. **OpenID Connect** is an identity layer on top of OAuth that adds an ID token and a userinfo endpoint so the app knows who signed in.',
      ],
      followUps: [{ q: 'Should an API accept an ID token?', a: 'No. ID tokens are for the client app; APIs should accept access tokens issued for their audience.' }],
      redFlags: ['Saying OAuth is an authentication protocol by itself.'],
    },
    {
      question: 'Why is PKCE needed, and what attack does it stop?',
      difficulty: 'Senior',
      answer: [
        'Public clients (SPAs, mobile apps) cannot keep a client secret. Without PKCE, a malicious app or script that intercepts the authorization code could exchange it for tokens. With **PKCE**, the client sends a hash of a random secret (`code_challenge`) when starting the flow and must present the original (`code_verifier`) when redeeming the code, so a stolen code is useless.',
      ],
      followUps: [{ q: 'Should confidential (server-side) clients use PKCE too?', a: 'Yes, current best practice recommends it for all clients.' }],
      redFlags: ['Embedding a client secret in a mobile app.'],
    },
    {
      question: 'JWT access tokens are stateless. How do you handle logout and revocation?',
      difficulty: 'Senior',
      answer: [
        'Keep access tokens short-lived (5–15 minutes) so revocation is mostly handled by expiry, and revoke the **refresh token** at logout so no new access tokens are issued. For high-risk events (stolen account) push a token-id denylist to gateways, or use opaque tokens with introspection for sensitive APIs.',
      ],
      followUps: [{ q: 'What is refresh-token rotation?', a: 'Every refresh returns a new refresh token and invalidates the old one; reuse of an old token signals theft and revokes the whole session.' }],
      redFlags: ['24-hour access tokens with no revocation plan.'],
    },
    {
      question: 'Design authentication for a company with a web app, mobile apps, a public API and 40 internal microservices.',
      difficulty: 'Staff',
      answer: [
        'Use one OIDC identity provider (managed or Keycloak) with MFA and passkeys. Web uses a **backend-for-frontend** that does code + PKCE and keeps tokens server-side behind HttpOnly cookies; mobile uses code + PKCE with the system browser. Partners use the client-credentials flow with scoped, per-partner clients and rate limits.',
        'The API gateway validates tokens and strips untrusted headers; services re-validate or receive a signed internal token with user id and scopes. Service-to-service calls use workload identity (mTLS / SPIFFE) plus fine-grained authorization (OPA or a policy service). Keys rotate automatically and all auth events feed a SIEM.',
      ],
      followUps: [{ q: 'Where do you enforce authorization?', a: 'Coarse checks at the gateway, fine-grained (resource-level) checks inside each service close to the data.' }],
      redFlags: ['Trusting a user-id header from inside the network without verification.'],
    },
  ],
};

const zeroTrust: Topic = {
  id: 'zero-trust-iam',
  title: 'Zero Trust & Least-Privilege IAM',
  tagline: 'Stop trusting the network. Verify every request by identity, device and context, and give every person and service only the access it needs.',
  sceneId: 'zero-trust',
  camera: { position: [-1, 18, 23], target: [-1, 0.5, -1] },
  controls: {
    traffic: true,
    failureLabel: 'Compromised laptop',
    failureStates: ['BREACHED', 'clean'],
    variants: [
      { id: 'zt', label: 'Zero trust' },
      { id: 'perimeter', label: 'Perimeter VPN' },
    ],
    hint: 'Compromise the contractor’s laptop. On a flat VPN the attacker moves sideways to HR, admin and the database; with zero trust the identity-aware proxy blocks it.',
  },
  fundamentals: {
    what: '**Zero trust** is a security model where no request is trusted just because it comes from inside the network. Every access is **verified explicitly** (user identity, device health, app, context), uses **least privilege**, and assumes a breach could already have happened. **IAM** (Identity and Access Management) is how you define those identities, roles and permissions for people and for services.',
    why: 'The old “castle and moat” model trusts anyone on the VPN or office network, so one phished laptop or stolen password lets attackers move laterally to every system. With cloud, SaaS and remote work there is no single perimeter anymore. Zero trust shrinks the blast radius of any single compromise.',
    where: 'Employee access to internal apps (replacing VPNs), admin access to production, service-to-service communication in microservices, cloud IAM roles for workloads, and partner/contractor access.',
    how: [
      'Give every user a strong identity in one IdP with **MFA** (ideally phishing-resistant: passkeys or hardware keys).',
      'Check **device posture** (managed, patched, encrypted) before granting access.',
      'Put apps behind an **identity-aware proxy** that evaluates policy on every request, instead of exposing them on a flat network.',
      'Write **least-privilege** policies per role and per app; grant elevated access **just in time** and time-limited.',
      'Give every workload its own identity (cloud IAM role, SPIFFE ID) and use **mTLS** between services.',
      'Segment networks (micro-segmentation) so a compromised host can only reach what it needs.',
      'Log every access decision centrally and continuously re-evaluate risk (impossible travel, unusual data volume).',
    ],
    bottlenecks: [
      { problem: 'Over-permissive roles (“*:*”) accumulate over time', solution: 'Access reviews, IAM access analyzers and automatically removing unused permissions.' },
      { problem: 'Policy checks add latency', solution: 'Evaluate at the edge proxy with cached decisions and short-lived credentials.' },
      { problem: 'Legacy apps cannot do modern auth', solution: 'Front them with an identity-aware proxy that handles SSO.' },
      { problem: 'Long-lived static keys leak', solution: 'Workload identity and short-lived, automatically rotated credentials.' },
    ],
    tradeoffs: [
      { aspect: 'Security', gain: 'Small blast radius, strong audit trail.', cost: 'More components (IdP, proxy, policy engine) to run.' },
      { aspect: 'User experience', gain: 'No VPN; access apps from anywhere.', cost: 'Device checks and MFA prompts can frustrate users if tuned badly.' },
      { aspect: 'Least privilege', gain: 'Attackers get very little from one account.', cost: 'Needs ongoing access reviews and quick ways to request access.' },
      { aspect: 'Migration', gain: 'Can be adopted app by app.', cost: 'Years-long journey for large organisations.' },
    ],
    keyNumbers: [
      { label: 'Breaches involving stolen credentials', value: 'a leading cause in industry reports' },
      { label: 'Short-lived credential lifetime', value: '15 min – 12 h' },
      { label: 'Access review cadence', value: 'quarterly (typical)' },
      { label: 'mTLS handshake overhead', value: 'ms, amortised by keep-alive' },
    ],
  },
  cloud: {
    public: {
      summary: 'Cloud IAM (AWS IAM, GCP IAM, Azure RBAC) controls who can do what to which resource. Zero-trust access products (Google BeyondCorp Enterprise / IAP, AWS Verified Access, Cloudflare Access, Zscaler, Entra Conditional Access) replace VPNs.',
      stack: ['AWS IAM + IAM Identity Center', 'GCP IAP', 'AWS Verified Access', 'Entra Conditional Access', 'Cloudflare Access'],
      points: ['Use roles and short-lived credentials, never long-lived access keys in code.', 'Turn on IAM Access Analyzer / recommender to remove unused permissions.'],
    },
    private: {
      summary: 'On-prem: identity-aware proxies (Pomerium, Teleport, oauth2-proxy), a service mesh for mTLS (Istio, Linkerd), SPIFFE/SPIRE for workload identity and OPA for policy.',
      stack: ['Teleport / Pomerium', 'Istio / Linkerd mTLS', 'SPIFFE / SPIRE', 'Open Policy Agent', 'HashiCorp Vault'],
      points: ['Replace flat VLAN trust with per-service policies.', 'Issue dynamic secrets from Vault instead of shared passwords.'],
    },
    hybrid: {
      summary: 'One identity provider and policy model across cloud and data centre; the identity-aware proxy fronts apps in both places, and workload identity federation lets on-prem services assume cloud roles without static keys.',
      stack: ['Workload identity federation', 'Single IdP + SCIM', 'Consistent mesh across sites'],
      points: ['Avoid separate “trusted” network links that bypass policy.', 'Centralise audit logs from both environments.'],
    },
  },
  examples: [
    {
      company: 'Google',
      headline: 'BeyondCorp: no more corporate VPN',
      scale: 'Over 100,000 employees',
      detail: 'After the 2009 Operation Aurora attacks, Google moved every internal app behind an access proxy that checks user identity and device state on each request. Employees work the same way from the office, home or a café, with no privileged network.',
      lesson: 'Trust identities and devices, not network location.',
    },
    {
      company: 'Capital One (2019)',
      headline: 'An over-permissive role',
      scale: '~100 million customer records',
      detail: 'An attacker abused a misconfigured web application firewall to obtain temporary credentials of its cloud IAM role. That role could list and read far more storage buckets than it needed, which turned one bug into a massive data breach.',
      lesson: 'Least privilege on workload roles limits what any single bug can expose.',
    },
  ],
  interview: [
    {
      question: 'What does “zero trust” mean in practice?',
      difficulty: 'Junior/Mid',
      answer: [
        'No implicit trust from network location. Every request is authenticated and authorized using identity, device health and context; access is least-privilege and time-limited; traffic is encrypted end to end; and everything is logged so you can detect misuse. It is a strategy built from several tools, not one product.',
      ],
      followUps: [{ q: 'Does zero trust mean no firewalls?', a: 'No. Network controls remain as defence in depth, but they are no longer the main trust decision.' }],
      redFlags: ['“We bought a zero trust product so we are done.”'],
    },
    {
      question: 'How would you apply least privilege to cloud IAM for a team of 50 engineers?',
      difficulty: 'Senior',
      answer: [
        'Use SSO into the cloud with groups mapped to roles (read-only by default, deploy via CI/CD, break-glass admin with approval). Workloads get their own roles with only the actions and resources they use. Grant production write access just in time with expiry, review permissions quarterly, and use access-analyzer tools to remove unused permissions. Deny dangerous actions with organisation-wide guardrails (SCPs / org policies).',
      ],
      followUps: [{ q: 'How do humans deploy then?', a: 'Through the pipeline: engineers merge code, CI/CD with its own scoped role deploys it.' }],
      redFlags: ['Everyone has AdministratorAccess “for speed”.'],
    },
    {
      question: 'Why use mTLS between internal services if the network is private?',
      difficulty: 'Senior',
      answer: [
        'A private network is not a trusted one: a compromised pod or VM could sniff traffic or call any service. **mTLS** encrypts traffic and lets both sides prove their identity with certificates, so services can authorize callers by workload identity (e.g. only the checkout service may call payments). A service mesh automates issuing and rotating the certificates.',
      ],
      followUps: [{ q: 'What does mTLS not solve?', a: 'User-level authorization; you still need to check the end user’s token and permissions.' }],
      redFlags: ['Relying on IP allow-lists inside Kubernetes.'],
    },
    {
      question: 'Plan a migration from a VPN-based network to zero trust for a 5,000-person company.',
      difficulty: 'Staff',
      answer: [
        'Phase 1: consolidate identity in one IdP with phishing-resistant MFA and SCIM provisioning; inventory apps and devices. Phase 2: put web apps behind an identity-aware proxy with device posture checks, starting with low-risk apps and moving users off the VPN app by app. Phase 3: SSH/RDP and admin access through a zero-trust access broker with just-in-time approval and session recording.',
        'Phase 4: workload identity and mTLS for service-to-service traffic, micro-segmentation, and least-privilege IAM clean-up. Throughout: central logging, risk-based policies and success metrics such as VPN users remaining, standing admin accounts and mean time to revoke access.',
      ],
      followUps: [{ q: 'What about legacy apps that only speak LDAP or Kerberos?', a: 'Front them with a proxy or gateway that bridges to modern SSO, and isolate them in tight network segments until they can be replaced.' }],
      redFlags: ['A big-bang cut-over of the whole company in one weekend.'],
    },
  ],
};

export const module10Topics: Topic[] = [oauth, zeroTrust];
