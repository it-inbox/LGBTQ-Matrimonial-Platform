# EverPride — Onboarding & Matchmaking Guide

> **Summary:** Concise reference explaining how the **10-step Onboarding flow** (Web & Mobile) collects identity, preference, and lifestyle data, how **Matchmaking (`MatchesService.getFeed`)** filters and ranks candidates, and how both systems connect.

---

## 1. Onboarding Logic (Web & Mobile Parity)

Onboarding is a **10-step wizard** (`apps/web/src/pages/onboarding/OnboardingWizard.tsx` and `apps/mobile/src/screens/OnboardingScreen.tsx`) backed by shared Zod schemas and constants in `packages/shared`.

### Step-by-Step Flow

| Step | Title | Key Fields & Rules |
| :--- | :--- | :--- |
| **1** | **I am...** | • **Name** (`displayName`, alias supported)<br>• **Gender** (`Man`, `Woman`, `Non-Binary`, `Genderqueer`, `Agender`, `Other`)<br>• **Do you identify as Transgender?** (`Yes`, `No`, `Prefer not to say`)<br>• **Sexual Orientation**: All options shown; incompatible ones are **disabled** (`Man` cannot pick `Lesbian`; `Woman` cannot pick `Gay`)<br>• **Pronouns** & **Outness Status** (`Open to everyone`, `Open to close friends & family`, `Not open yet`) |
| **2** | **I'm looking for...** | • **Preferred Gender(s)**: **Select All** checkbox (checked by default for all allowed genders; auto-unchecks if any is unselected). `Gay` disables `Woman`; `Lesbian` disables `Man`<br>• **Age Range**: `minAge` – `maxAge` (18–60)<br>• *Web Shortcut:* Skipped automatically if the user already submitted preferences on `LandingPage.tsx` (`?orientation=gay` / `?orientation=lesbian`) |
| **3** | **About Me** | • **Date of Birth** (18+ enforced, formatted `MMM DD, YYYY`) & **Height**<br>• **Current Residence**: Country, State, City<br>• **Origin & Citizenship**: **Same as Country of Residence** checkbox (ON by default, syncing Nationality & Country of Origin)<br>• **Ethnicity**, **Religion**, **Languages** |
| **4** | **Marital Status** | `Never Married`, `Divorced`, `Widowed`, `Awaiting Divorce`, `Annulled` |
| **5** | **Education Details** | Multi-entry `ProfileEducation` using US qualification & degree taxonomy |
| **6** | **Career** | Sector, Job Title, and **Salary Range** (USD brackets) |
| **7** | **Picture Privacy** | `Mutual Matches Only` (default), `Require My Approval`, or `Visible to All Members` |
| **8** | **Your Pictures** | Up to 6 photos; **JPG, PNG, WebP (Max 10 MB per photo)** validated client-side |
| **9** | **Bio** | Free-text personal bio |
| **10** | **Lifestyle** | Expanded **Dietary Preferences**, Drinking, Smoking, Pets, Children, and **Hobbies** (with custom hobby input) |

---

## 2. Matchmaking Logic (`MatchesService.getFeed`)

`apps/api/src/modules/matches/matches.service.ts` runs a **multi-stage filter + compatibility ranking pipeline** on PostgreSQL:

1. **Safety & Exclusions:**
   - Excludes the viewer, mutually blocked users (`BlockedUser`), already-interacted profiles (`MatchInterest`), inactive/deleted accounts, and **Ghost Mode** profiles (`ghostModeEnabled: false`).
2. **Reciprocal Gender Filtering:**
   - Candidate's `gender` must be in the viewer's `preferredGenders`.
   - **Reciprocal check:** Candidate's `partnerPreference.preferredGenders` must be empty **or** include the viewer's `gender`.
3. **Reciprocal & Smart Orientation Compatibility:**
   - If `preferredOrientations` is set, filters `candidate.orientation IN preferredOrientations`.
   - Otherwise:
     - **Reciprocal exclusion:** `WOMAN` viewers exclude `GAY` candidates; `MAN` viewers exclude `LESBIAN` candidates.
     - `GAY` viewers see `GAY`, `BISEXUAL`, `PANSEXUAL`, `QUEER`, `ASEXUAL`.
     - `LESBIAN` viewers see `LESBIAN`, `BISEXUAL`, `PANSEXUAL`, `QUEER`, `ASEXUAL`.
     - `ASEXUAL` members are visible to and from **all** orientations.
4. **Age & Search Filters:**
   - Filters `dateOfBirth` against `viewer.minAge..maxAge`, plus optional `nationalities`, `religions`, `maritalStatuses`, text search, and quick filters (`online`, `verified`).
5. **LGBTQ+ Compatibility Ranking:**
   - Candidates are scored and sorted descending (with `updatedAt` recency as tie-breaker):
     - **Location Proximity:** Same country (`+10`), same state (`+10`), same city (`+20`)
     - **Outness Status Alignment:** Matching `outnessStatus` (`+25`)
     - **Shared Languages:** `+5` each (up to `+15`)
     - **Shared Hobbies:** `+4` each (up to `+16`)
6. **Atomic Mutual Matching:**
   - Sending an interest (`sendInterest`) checks if the target already sent a `PENDING` interest back. If so, both transition to `ACCEPTED` inside a Prisma `$transaction`, a `Conversation` is auto-created, and Socket.IO emits `new_match`.

---

## 3. How Onboarding & Matchmaking Work Together

```text
┌──────────────────────────────────────────────────────────┐
│  1. ONBOARDING (Web & Mobile)                            │
│  • Step 1 (I am...): Gender, Transgender, Orientation,   │
│    Outness Status                                        │
│  • Step 2 (I'm looking for...): Preferred Gender(s), Age │
│  • Step 3–10 (About Me & Lifestyle): Location,           │
│    Languages, Hobbies                                    │
└────────────────────────────┬─────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────┐
│  2. POSTGRESQL (Profile & PartnerPreference)             │
└────────────────────────────┬─────────────────────────────┘
                             │
         ┌───────────────────┴───────────────────┐
         │                                       │
         ▼                                       ▼
┌─────────────────────────────┐   ┌─────────────────────────────┐
│  Filter (Hard Rules)        │   │  Rank (Compatibility Score) │
│  • Reciprocal Gender        │   │  • Location (+10/+20/+40)   │
│  • Reciprocal Orientation   │   │  • Outness Alignment (+25)  │
│  • Age Range & Blocks       │   │  • Languages & Hobbies      │
└──────────────┬──────────────┘   └──────────────┬──────────────┘
               └─────────────────┬───────────────┘
                                 │
                                 ▼
┌──────────────────────────────────────────────────────────┐
│  3. DISCOVER FEED & PROFILE CARDS                        │
│  • Sorted by Compatibility Score (updatedAt tie-breaker) │
│  • formatGenderDisplay ("Trans Man" / "Trans Woman")     │
│  • Server-side Photo Sanitization                        │
└──────────────────────────────────────────────────────────┘
```

- **Step 1 (`Gender` + `Orientation`)** controls which options are enabled in **Step 2 (`Preferred Gender(s)`)** and drives **reciprocal gender + orientation filtering** in `getFeed`.
- **Step 1 (`Transgender Identity`)** updates how gender is displayed on profile cards (`formatGenderDisplay` shows `Trans Man` / `Trans Woman` when `transgenderIdentity === "Yes"`).
- **Step 1 (`Outness Status`)** and **Step 3/10 (`Location`, `Languages`, `Hobbies`)** directly power the **Compatibility Ranking** score so the most aligned local matches appear first.
