# EverPride Matrimonial Platform — Project Briefing

> **Purpose:** Internal technical and product briefing designed to walk a new Senior Project Manager through **how the platform works**, **why we made each architectural decision**, and **what remains before production launch**.
> **Note on Existing Docs:** Existing docs (`docs/ARCHITECTURE.md` and `docs/CONTEXT_HANDOFF.md`) have drifted from the current codebase (they omit `apps/mobile`, `apps/admin`, monetization tables, and reflect removed fields like Annual Income or Phone Reveals). Consider this briefing the current source of truth until those docs are cleaned up in a follow-up pass.

---

## Part 1: Meeting Talking Points (Executive Cheatsheet)

### 1. Elevator Pitch
**EverPride** is a safety-first, privacy-focused LGBTQ+ matrimonial and serious-relationship platform spanning **Web**, **iOS/Android (Expo)**, and an isolated **Admin Operations Portal**, backed by a single **NestJS + Socket.IO API** and **PostgreSQL (Prisma)** database.

Unlike casual swipe apps, the platform is built around serious relationship intent, nuanced LGBTQ+ identity & "outness" preferences, strict member privacy (no public phone numbers, server-stripped unapproved photos, Ghost Mode), and tiered memberships.

### 2. Platform at a Glance

| Layer | Technology / Package | Responsibility |
| :--- | :--- | :--- |
| **Monorepo** | `pnpm@9.15.0` + Turborepo | Coordinated builds, tests, typechecks, and Prisma generation |
| **Web App** | `apps/web` (React + Vite + Tailwind + Zustand + TanStack Query) | Member-facing desktop/responsive web experience (`localhost:3000`) |
| **Mobile App** | `apps/mobile` (React Native + Expo + NativeWind v4 + `expo-image`) | iOS/Android & Expo Web app (`localhost:8081`) |
| **Admin Portal** | `apps/admin` (React + Vite dark SPA) | Internal moderation, verification, membership overrides, and dummy-data purge (`localhost:3001`) |
| **Backend API** | `apps/api` (NestJS 11 + Socket.IO + Swagger at `/api/docs`) | REST `/api/v1` API, real-time `/chat` WebSocket gateway, and business logic (`localhost:4001`) |
| **Shared Core** | `packages/shared`, `packages/database`, `packages/auth` | Shared Zod schemas/enums, Prisma schema/client, JWT & bcrypt utilities |
| **CI Pipeline** | `.github/workflows/ci.yml` | Runs `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm build` on Node 20 |

### 3. Live vs. Simulated / Incomplete (Honest Status Snapshot)

| Capability | Current Codebase Reality |
| :--- | :--- |
| **Phone OTP Login & JWT Session Rotation** | **Live DB logic + Conditional SMS:** HMAC-SHA256 OTP hashes, 30s cooldown, 5-attempt lockout, 15m access / 7d rotated refresh tokens run end-to-end. Sends via Twilio Programmable Messaging if `TWILIO_*` env vars exist; otherwise logs OTP in a dev console box. |
| **Profiles, Onboarding & Privacy Controls** | **Live:** Multi-entry education, partner preferences, Ghost Mode, outness preferences, photo visibility controls, and server-side photo stripping all work end-to-end. |
| **Discovery, Matching & Blocking** | **Live:** Feed filtering, daily interest quotas, atomic reciprocal auto-matching, auto-created conversations, and bi-directional blocking run against PostgreSQL. |
| **Real-Time Chat & Direct Chat Gate** | **Live:** Socket.IO `/chat` rooms (`user:{id}`, `conversation:{id}`), online presence, typing/message persistence, and `PRO_MAX+` direct chat gating for non-matched users. |
| **Admin Dashboard, Audit Logs & Dummy Purge** | **Live:** Separate `Admin` auth, `ADMIN`/`MODERATOR` RBAC, audit logging, membership overrides, and one-click dummy user purge. |
| **Payments & Tier Upgrades** | **Simulated:** `Membership` & `PaymentTransaction` DB records persist cleanly, but `createCheckoutSession` currently returns `isSimulated: true` (Razorpay/Stripe SDK lines are commented placeholders). |
| **Media Upload, Blurring & Watermarking** | **Prototype Storage:** Images are sent as base64 Data URLs (up to `25mb` JSON limit) directly into PostgreSQL rather than S3/R2; no server-generated blurred copies or actual server-side image watermarking exist yet. |
| **Super Interests & Spotlights** | **Partial:** Quotas (`superInterestsRemaining`, `spotlightsRemaining`) are stored on `Membership` and shown in UI, but there are no backend endpoints/logic yet to spend them. |
| **Calls Tab & Push Notifications** | **Placeholder / Missing:** Messenger "Calls" tab renders `"No Call History"` with no voice/WebRTC backend; no FCM/APNs/Expo push notifications or email service integrated. |

### 4. Top 5 Architectural Wins to Highlight
1. **Zero Schema/Enum Drift:** Zod validation, LGBTQ+ enums, country calling codes, and photo-privacy constants live once in `packages/shared` and power Web, Mobile, and API together.
2. **Backend-Enforced Privacy (Not Just CSS):** Unapproved `originalUrl` fields and partner `phoneNumber` fields are stripped on the server before JSON serialization; Ghost Mode is filtered in SQL/Prisma.
3. **Zero Password Breach Surface:** Passwordless phone OTP authentication avoids stored user passwords altogether while rate-limiting IPs and timing-safe verifying OTP HMACs.
4. **Decoupled Payment Persistence:** Even before Razorpay/Stripe onboarding finishes, tier upgrades, expiry dates, transaction records, and daily quota resets execute against real PostgreSQL tables.
5. **Isolated Admin Plane:** Moderators authenticate against a separate `Admin` table (`AdminRefreshToken`) in a separate app (`apps/admin`) with every sensitive action logged in `AdminAuditLog`.

### 5. Top 5 Launch Blockers to Align On With the PM
1. **Live Payment Gateway & Webhooks** (Razorpay / Stripe integration + signature verification).
2. **Production Global SMS Strategy** (Activating live Twilio + country compliance such as India DLT / US A2P 10DLC, or switching `SmsService` to **Twilio Verify** for send-only global OTPs).
3. **Cloud Object Storage + True Server-Side Image Blur/Watermarking** (Move base64 images out of PostgreSQL into S3/R2 and stop leaking raw bytes / false FAQ claims).
4. **Security & Multi-Node Scaling Hardening** (Restrict `main.ts` CORS allowlist from `callback(null, true)`, and replace in-memory rate-limit/Socket presence maps with Redis before horizontal scaling).
5. **Product/Copy Cleanup & Unfinished Quotas** (Remove leftover `"Phone Reveals"` / `"Unlock Phone Numbers"` copy & schema fields, and implement or hide `Super Interests` / `Spotlights` & `Calls`).

---

## Part 2: How It Works (System Architecture & End-to-End Flows)

### 2.1 Monorepo Topology

```mermaid
flowchart LR
    Web["Web App (apps/web)"]
    Mobile["Mobile App (apps/mobile)"]
    AdminUI["Admin SPA (apps/admin)"]
    API["NestJS API + Socket.IO (apps/api)"]
    Shared["Shared Contracts (packages/shared)"]
    AuthPkg["Auth Helpers (packages/auth)"]
    DBPkg["Prisma Client & Schema (packages/database)"]
    PG["PostgreSQL / Neon"]
    Twilio["Twilio API or Dev Console"]

    Web -->|"REST /api/v1 + WS /chat"| API
    Mobile -->|"REST /api/v1 + WS /chat"| API
    AdminUI -->|"Admin REST /api/v1/admin"| API
    API --> DBPkg
    DBPkg --> PG
    API --> Twilio
    Shared -.->|"Zod schemas, enums, helpers"| Web
    Shared -.->|"Zod schemas, enums, helpers"| Mobile
    Shared -.->|"Zod schemas, enums, helpers"| API
    AuthPkg -.->|"JWT + bcrypt helpers"| API
```

- **Workspace Packages:**
  - `apps/api`: NestJS 11 (`AppModule` imports `PrismaModule`, `AuthModule`, `ProfilesModule`, `MatchesModule`, `ChatModule`, `PaymentsModule`, `AdminModule`). Sets global prefix `api/v1`, global `AllExceptionsFilter`, JSON/URL-encoded body parser limit of `25mb`, and Swagger UI at `/api/docs`.
  - `apps/web`: React + Vite web client with pages for Landing, Onboarding, Discovery Feed, Member Profile Detail, Matches, Interests Activity, Photo Requests (`UnblurActivityPage.tsx`), Real-Time Messenger, Membership Upgrade, Settings (Edit Profile, Partner Preferences, Privacy), Success Stories, and Help/Support.
  - `apps/mobile`: Expo / React Native mobile app mirroring web journeys across dedicated screens (`AuthScreen`, `OnboardingScreen`, `DiscoverScreen`, `ProfileDetailScreen`, `MatchesScreen`, `InterestsScreen`, `UnblurScreen`, `MessagesScreen`, `UpgradeMembershipScreen`, `EditProfileScreen`, `PartnerPreferencesScreen`, `PrivacySafeguardsScreen`, `SuccessStoriesScreen`).
  - `apps/admin`: Dedicated React + Vite dark-themed admin console (`AdminLoginPage`, `DashboardPage`, `UsersPage`, `MembershipsPage`, `DummyDataPage`).
  - `packages/shared`: Single source of truth exporting enums (`enums.ts`), country codes (`constants/countries.ts`), dropdown/profile constants (`constants/profileOptions.ts`), Zod schemas (`auth`, `profile`, `match`, `chat`, `payment`), theme tokens (`styles/theme.ts`), and activity formatting helpers (`utils/activity.ts`).
  - `packages/database`: Prisma schema (`prisma/schema.prisma`), generated Prisma client, seed scripts (`db:seed`, `db:seed:dummy`, `db:purge:dummy`).
  - `packages/auth`: Reusable `PasswordService` (`bcrypt` with 12 salt rounds, used for admin passwords) and `TokenService` (JWT signing/verification defaults: `15m` access, `7d` refresh).

---

### 2.2 Database Domain Model (`packages/database/prisma/schema.prisma`)
The relational schema consists of **17 models** grouped across four operational domains:

1. **Member Identity & Sessions:** `User`, `RefreshToken`, `PhoneVerification`
2. **Matrimonial Profile & Privacy:** `Profile`, `ProfileEducation`, `ProfilePhoto`, `PhotoAccessRequest`, `PartnerPreference`
3. **Matching, Messaging & Safety:** `MatchInterest`, `Conversation`, `Message`, `BlockedUser`
4. **Monetization & Admin Operations:** `Membership`, `PaymentTransaction`, `Admin`, `AdminAuditLog`, `AdminRefreshToken`

---

### 2.3 Authentication & Passwordless OTP Flow

```mermaid
sequenceDiagram
    participant Client as "Web / Mobile Client"
    participant Guard as "IpRateLimiterGuard"
    participant Auth as "AuthService"
    participant SMS as "SmsService"
    participant DB as "PostgreSQL (Prisma)"

    Client->>Guard: "POST /api/v1/auth/send-otp"
    Guard-->>Client: "429 if > 5 req / 10 min per IP"
    Guard->>Auth: "Forward request"
    Auth->>DB: "Check recent PhoneVerification (< 30s cooldown)"
    Auth->>Auth: "Generate 6-digit OTP + HMAC-SHA256 hash"
    Auth->>DB: "Save PhoneVerification (5-min expiry)"
    Auth->>SMS: "Dispatch OTP"
    alt "TWILIO_* env vars configured"
        SMS->>SMS: "POST Twilio Messages.json API"
    else "Local Dev / Missing Twilio env"
        SMS->>SMS: "Print formatted OTP box to API console"
    end
    Client->>Auth: "POST /api/v1/auth/login or /register (with OTP)"
    Auth->>DB: "Load latest unconsumed PhoneVerification"
    Auth->>Auth: "Verify attempts < 5 & crypto.timingSafeEqual(HMAC)"
    Auth->>DB: "Create/load User + store RefreshToken (7d)"
    Auth-->>Client: "15m Access JWT + 7d Refresh JWT"
```

- **Fail-Fast Secret Guard (`apps/api/src/config/jwt.config.ts`):** When `NODE_ENV === "production"`, startup immediately throws if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` is missing, left as placeholder defaults, or shorter than 32 characters. `otpHmacSecret` uses `OTP_HMAC_SECRET` (falling back to `JWT_ACCESS_SECRET`).
- **Session Lifecycle:** Short-lived 15-minute access tokens + 7-day refresh tokens persisted and rotated in `RefreshToken`.

---

### 2.4 Profile, Identity & Server-Side Privacy Engine
- **LGBTQ+ Inclusive Profile Schema:** Supports `Gender`, `Orientation`, `OutnessStatus`, multi-entry academic records (`ProfileEducation`), partner preferences (`PartnerPreference`), and lifestyle/family details. Note: `Annual Income` was intentionally removed from profile screens and flows.
- **Ghost Mode:** Controlled via `ghostModeEnabled` on `Profile`. When enabled, `MatchesService.getFeed` filters `ghostModeEnabled: false` directly in the database query so ghosted profiles never appear in discovery feeds.
- **Photo Visibility & `sanitizePhotos`:**
  - Members configure photo visibility via `PhotoVisibility` (`PUBLIC`, `MATCHED_ONLY`, `ON_REQUEST`, or blurred/hidden states).
  - Across `ProfilesService`, `MatchesService`, and `ChatService`, the backend checks relationship state (`MATCHED` or approved `PhotoAccessRequest`) before returning images. If unauthorized, the API **strips `originalUrl` (`null`)** and returns `blurredUrl` / masked state so raw private photos are never sent to unauthorized clients.
- **Contact Privacy:** Partner `phoneNumber` is stripped from accepted match payloads (`MatchesService.getAcceptedMatches`), and UI phone-reveal / call buttons have been removed from profile and match cards.

---

### 2.5 Discovery, Matching & Real-Time Chat
1. **Discovery Feed (`MatchesService.getFeed`):**
   - Excludes the viewer, users who blocked or were blocked by the viewer (`BlockedUser`), users already interacted with (`MatchInterest`), inactive/deleted users, and Ghost Mode profiles.
   - Applies orientation/gender compatibility, partner preferences (arrays for nationality, religion, marital status, age-derived DOB ranges), text search, and quick filters.
2. **Sending Interest & Atomic Auto-Match (`MatchesService.sendInterest`):**
   - Verifies daily interest quota on the user's `Membership` (resetting counters automatically when the date rolls over) and increments `dailyInterestsUsed`.
   - Checks inside a Prisma `$transaction` whether the target user already sent a `PENDING` interest back. If so, both records transition to `ACCEPTED`, a `Conversation` record is automatically created (or retrieved), and the `ChatGateway` emits a `new_match` Socket.IO event to both users' `user:${userId}` rooms.
3. **Real-Time Messaging (`ChatGateway` & `ChatService`):**
   - WebSocket gateway runs under the `/chat` namespace using JWT handshake authentication.
   - Tracks online users in `onlineUsersMap` and broadcasts `presence_update` events.
   - `ChatService.getOrCreateConversation` enforces mutual block checks (`BlockedUser`) and checks `canInitiateDirectChat`: if users are not mutually `ACCEPTED`, initiating a direct chat requires a qualifying tier (`PRO_MAX` or higher; otherwise throws `DIRECT_CHAT_REQUIRES_PRO_MAX`).

---

### 2.6 Monetization & Admin Operations
- **5 Membership Tiers (`MembershipTier` enum):** `FREE`, `PRO`, `PRO_MAX`, `PRO_SUPREME`, `PREMIER_LITE`.
- **Checkout & Persistence (`PaymentsService`):**
  - `createCheckoutSession` checks for Razorpay/Stripe env configuration (currently commented SDK placeholders) and returns a simulator session (`isSimulated: true`).
  - `completeSimulatedPayment` executes a transaction creating/updating `Membership` (tier, validity dates, quotas, `MembershipStatus`) and recording a `PaymentTransaction` (`PaymentProvider`, `PaymentStatus`).
- **Admin Console (`apps/admin` & `AdminModule`):**
  - Separate `Admin` records (`ADMIN` / `MODERATOR` roles checked via `RolesGuard` + `@Roles()`).
  - Supports platform KPIs (`DashboardPage`), member search/verification/banning with immutable `AdminAuditLog` records (`UsersPage`), manual membership overrides (`MembershipsPage`), and `/admin/dummy/purge` cleanup (`DummyDataPage`).

---

### 2.7 Web, Mobile & Target AWS Deployment
- **Frontend State Pattern:** Both `apps/web` and `apps/mobile` separate client auth/chat session state in **Zustand** (`auth.store.ts`, `chat.store.ts`) from server state caching/invalidation in **TanStack Query**.
- **Mobile Specifics (`apps/mobile`):**
  - Registers `cssInterop(Image, { className: "style" })` in `apps/mobile/App.tsx` so `expo-image` works seamlessly with NativeWind v4 utility classes.
  - Dynamically resolves the developer machine's LAN IP via `Constants.expoConfig?.hostUri` (with Android emulator `10.0.2.2` and `EXPO_PUBLIC_API_URL` overrides) in `apps/mobile/src/lib/api.ts`, enabling plug-and-play testing on physical devices via Expo Go without editing source code per developer laptop.
- **Target AWS Architecture (`docs/AWS_DEPLOYMENT_AND_TWILIO_GUIDE.md`):** Planned cloud deployment routes traffic through **Route 53 + ACM** to **CloudFront + S3** (Web & Admin SPAs) and an **ALB + ECS Fargate** cluster (NestJS + Socket.IO API) backed by **RDS PostgreSQL 16**.

---

## Part 3: Why We Built It This Way (Architectural Decisions & Trade-Offs)

| Decision | Why We Chose It | Trade-Off Accepted |
| :--- | :--- | :--- |
| **`pnpm` + Turborepo Monorepo with `packages/shared`** | Ensures Zod schemas, LGBTQ+ identity options, calling codes, and constants never diverge across Web, Mobile, and API. Also defines `globalPassThroughEnv` (`NODE_USE_SYSTEM_CA`, `NODE_EXTRA_CA_CERTS`) in `turbo.json` so builds work behind corporate TLS proxies without editing scripts. | Slightly steeper local onboarding (requires workspace build order via `turbo run build` and `pnpm db:generate`). |
| **NestJS Modular Monolith + Prisma (over Microservices)** | Delivers strict module isolation (`auth`, `profiles`, `matches`, `chat`, `payments`, `admin`), reusable guards/pipes (`AuthGuard`, `RolesGuard`, `IpRateLimiterGuard`, `ZodValidationPipe`), and ACID `$transaction` guarantees for matching and payments at early stage without distributed-system complexity. | Backend scales vertically or as one unified container until stateful in-memory maps are externalized to Redis. |
| **Passwordless Phone OTP Only (No Passwords for Members)** | Reduces onboarding drop-off, aligns with high-trust matrimonial identity verification, eliminates credential stuffing/password resets for users, and runs zero-cost offline via the `SmsService` dev console fallback. | Production requires paid SMS delivery per OTP and country-by-country carrier/regulatory compliance (e.g., DLT in India, A2P 10DLC in the US). |
| **Backend-Enforced Privacy (`sanitizePhotos`, DB Ghost Mode, No Phone Numbers)** | Client-side CSS blurs or UI hiding can be trivially bypassed via browser DevTools / network inspection. Stripping `originalUrl` and `phoneNumber` before response serialization ensures privacy holds at the API contract level. | Requires careful photo-state sync across Profile, Matches, and Chat payloads (and server-side blurred image generation before launch). |
| **Simulator-First Payment Architecture** | Allowed end-to-end engineering and QA of all 5 membership tiers, quota resets, transaction history, direct-chat gating, and admin overrides without blocking on merchant KYC / Razorpay / Stripe account approval. | Cannot collect real revenue until live checkout SDKs and webhooks replace the simulator return path. |
| **Isolated Admin SPA & Separate `Admin` Table** | Prevents privilege-escalation bugs between regular member JWTs and moderation actions; keeps `AdminAuditLog` decoupled from user accounts. | Requires maintaining a third frontend deployment target (`apps/admin`). |

---

## Part 4: What's Remaining (Prioritized Production Roadmap)

### P0 — Production Launch Blockers

1. **Integrate Live Payment Gateway & Webhooks**
   - **Current state:** `PaymentsService.createCheckoutSession` (`apps/api/src/modules/payments/payments.service.ts`) inspects env vars with commented Razorpay/Stripe placeholders and always returns `isSimulated: true`.
   - **Work needed:** Implement real Razorpay and/or Stripe checkout sessions, build verified webhook handlers (`rawBody: true` is already enabled in `apps/api/src/main.ts`), enforce idempotency on `PaymentTransaction`, and disable/gate `completeSimulatedPayment` in production.

2. **Activate Global SMS Delivery & Compliance**
   - **Current state:** `SmsService` (`apps/api/src/modules/auth/sms.service.ts`) sends via Twilio Programmable Messaging (`Messages.json`) when `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER` are set, falling back to console logging otherwise.
   - **Work needed:** For reliable worldwide send-only OTP delivery without renting local phone numbers per country or hitting carrier spam filters, decide between provisioning compliant Programmable Messaging sender IDs/DLT templates vs. migrating `SmsService` + `AuthService` to **Twilio Verify API** (plus Twilio geo-permissions & budget alerts).

3. **Move Photos to Cloud Object Storage + True Server-Side Blurring & Watermarking**
   - **Current state:** Clients upload base64 Data URLs into PostgreSQL (`ProfilePhoto.originalUrl`, backed by a `25mb` JSON limit in `main.ts`). Additionally, `apps/web/src/pages/help/HelpSupportPage.tsx` currently states in the FAQ that photos use *"encrypted server-side watermarking ('EverPride Verified')"*, which does not exist in code yet, and `blurredUrl` is not generated server-side during upload.
   - **Work needed:** Add S3 / Cloudflare R2 pre-signed uploads, generate real blurred preview derivatives server-side (`blurredUrl`) + actual watermarking, return `25mb` body limit back down to safe levels (e.g., `1-2mb`), and store CDN/signed URLs instead of base64 blobs in PostgreSQL.

4. **Lock Down CORS & Security Defaults (`apps/api/src/main.ts`)**
   - **Current state:** `app.enableCors` currently uses `callback(null, true)`, allowing every origin regardless of environment.
   - **Work needed:** Restrict `origin` in production to an explicit `CORS_ORIGIN` allowlist (Web URL + Admin URL), while permitting mobile native clients with no `Origin` header only as intended.

---

### P1 — Core Feature Gaps & Multi-Node Scaling

5. **Clean Up Legacy "Phone Reveal" Copy & Wire Remaining Quotas**
   - **Current state:** Phone numbers are intentionally hidden across matches and `HelpSupportPage.tsx` promises *"never shared, revealed, or visible to any member"*. However, legacy UI copy and schema fields remain:
     - `apps/web/src/pages/membership/UpgradeMembershipPage.tsx` (`"Phone Reveals"`)
     - `apps/web/src/components/layout/ActivitySidebar.tsx` (`"Unlock Phone Numbers"`)
     - `apps/mobile/src/screens/UpgradeMembershipScreen.tsx` (`"Unlock 10 Contact Phone Numbers"`, `"Unlock 35 Contact Phone Numbers"`, `"Unlimited Contact Phone Numbers"`)
     - Database/API fields `phoneRevealsRemaining` and `canViewPhoneNumbers` (`schema.prisma`, `payments.service.ts`, `admin.service.ts`, auth stores).
   - Meanwhile, `superInterestsRemaining` and `spotlightsRemaining` are stored and displayed in tiers, **but have no spend/boost API endpoints or discovery ranking behavior yet**.
   - **Work needed:** Decide whether to remove `Phone Reveals` completely from UI + DB schema, and either implement Super Interest & Profile Spotlight actions or remove those claims from pricing tables before launch.

6. **Externalize In-Memory State to Redis (Required for Multi-Instance ECS Scaling)**
   - **Current state:** `IpRateLimiterGuard` uses an in-memory `Map<string, IpRecord>` (`5 req / 10 min`), and `ChatGateway` / `ChatService` store presence in an in-memory `onlineUsersMap` with single-node Socket.IO rooms.
   - **Work needed:** Add Redis (`@socket.io/redis-adapter` + Redis-backed rate limiting) before running >1 API container instance in ECS Fargate.

7. **Resolve Messenger "Calls" Tab & Add Push / Transactional Notifications**
   - **Current state:** Both Web (`apps/web/src/pages/chat/MessengerPage.tsx`) and Mobile (`apps/mobile/src/screens/MessagesScreen.tsx`) render a `"Calls"` tab showing an empty `"No Call History"` state with no calling backend; there is no push notification integration (FCM/APNs/Expo Push) for offline messages, new matches, or photo requests.
   - **Work needed:** Either hide the `"Calls"` tab for MVP (recommended if keeping privacy/safety posture tight) or scope WebRTC/voice calling; integrate Expo Push Notifications / FCM / APNs for re-engagement.

---

### P2 — Quality, Mobile Release & Documentation Hygiene

8. **Mobile Store Release Setup (`apps/mobile`)**
   - `apps/mobile/eas.json` does not exist yet. Production iOS/Android builds require EAS Build/Submit configuration, store privacy disclosures (especially around LGBTQ+ safety & in-app purchase compliance for digital memberships on Apple App Store / Google Play), and production `EXPO_PUBLIC_API_URL`.

9. **Real-Database E2E Tests**
   - `apps/api/test/auth.e2e-spec.ts` currently overrides `PrismaService` with `vi.fn()` mocks. Adding integration/E2E tests against an ephemeral PostgreSQL instance will catch migration, constraint, and transaction regressions.

10. **Documentation Cleanup (Planned Follow-Up)**
    - Reconcile or archive stale `docs/ARCHITECTURE.md` and `docs/CONTEXT_HANDOFF.md` so all repository docs match `apps/mobile`, `apps/admin`, `Membership`, and current privacy rules.

---

## Suggested Talk Track for Your PM Meeting (15-Minute Flow)
1. **Minutes 0–3 (Product & Vision):** Use *Part 1* to explain who EverPride serves (serious LGBTQ+ matrimonial intent, safety & privacy first) and confirm live vs. simulated components upfront so expectations are transparent.
2. **Minutes 3–8 (How It Works & Why):** Walk through the *Monorepo Diagram*, *OTP Auth Sequence*, and *Privacy/Matching mechanics* (especially why privacy is enforced on the server, why passwords were omitted, and why payments were built simulator-first).
3. **Minutes 8–15 (Launch Roadmap & Decisions Needed from PM):** Use *Part 4 (P0 & P1)* to turn gaps into concrete PM decisions:
   - Which payment gateway first (Razorpay vs. Stripe + Apple/Google IAP rules on Mobile)?
   - Twilio Verify migration + country SMS compliance budget?
   - Remove `"Calls"` tab & legacy `"Phone Reveals"` UI copy, and confirm MVP scope for `Super Interests` / `Spotlights`?
   - Prioritize S3/R2 image storage + server-side blur/watermarking ahead of beta?
