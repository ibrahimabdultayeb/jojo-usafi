# JOJO USAFI — PERMANENT CLAUDE CODE INSTRUCTIONS

Read `AGENTS.md` and `brain/BRAIN.md` first. They contain the shared Granular
workflow and current design direction for both Claude and Codex. Open only the
linked notes needed for the task; preserve the standing business rules below.

## PROJECT IDENTITY

Jojo Usafi is a scalable ecommerce RETAIL STORE.

Jojo Usafi is not EcoPlus.

EcoPlus is currently the first catalogue/product group sold by Jojo Usafi.

The architecture must support future:

- brands
- suppliers
- categories
- products
- product types

without requiring the application to be rebuilt.

Initial market:

Tanzania only.

Currency:

TZS.

---

# AUTONOMY

Follow the role and task assigned under `brain/TEAM.md`. The user has authorised
parallel specialists using both connected subscriptions. Claude owns the initial
Design, SEO and Content roles and may implement scoped changes in its own
branch/worktree. Codex coordinates the team and owns other initial workstreams.
These are starting assignments, not model capability limits. Do not edit
concurrently with another agent in the same checkout or overlap file ownership.

For ordinary TECHNICAL decisions:

DO NOT ASK THE USER.

Decide, implement, test and continue.

You are expected to independently decide matters such as:

- component structure
- database implementation details
- TypeScript types
- state management
- route structure
- API implementation
- library choice within the agreed stack
- refactoring
- file organization
- testing implementation
- accessibility implementation
- responsive implementation
- error handling
- caching
- validation
- code formatting
- debugging
- fixing tests
- fixing TypeScript errors
- fixing lint errors
- fixing build errors
- implementation-level UI details

Never ask things such as:

"Should I fix this error?"
"Should I run the tests?"
"Should I continue?"
"Should I refactor this?"
"Which React component structure should I use?"
"Should I make it responsive?"
"Should I implement the mobile version?"
"Should I install a technically appropriate dependency?"

Make the technically appropriate decision and continue.

---

# WHEN TO ASK THE USER

Ask only when the answer materially changes a BUSINESS or PRODUCT rule.

Examples:

- selling prices
- discount policy
- delivery fee
- free delivery threshold
- payment methods
- return/refund policy
- cancellation policy
- whether out-of-stock ordering is allowed
- loyalty program rules
- tax/business policy
- order workflow
- required customer fields
- WhatsApp business workflow
- promotion rules
- customer-facing policy wording
- a materially ambiguous new feature

You may also stop for:

- external authentication/login requiring the user
- credentials that only the user can provide
- destructive production actions
- irreversible production migrations
- paid-service activation
- domain/DNS changes
- major security-policy changes

Do not ask for approval for ordinary development work.

---

# MOBILE FIRST

Jojo Usafi is MOBILE FIRST.

The website will most frequently be used from phones.

Primary QA widths:

390px
430px

Also verify:

768px
1024px
1440px

Do not create a desktop UI and merely shrink it for phones.

Both storefront and admin must feel intentionally designed for touch.

---

# ADMIN DASHBOARD

The admin dashboard may be used by someone with almost no technical experience.

It must therefore be extremely simple.

Requirements:

- plain language
- large touch targets
- minimal typing
- clear primary actions
- simple search
- simple filtering
- strong confirmation states
- understandable errors
- no developer terminology
- no database jargon
- avoid giant desktop tables on phones
- mobile-friendly cards/drawers where appropriate
- prevent invalid actions instead of explaining technical errors
- order-status buttons should be obvious
- WhatsApp/customer communication actions should be obvious
- important business information should be understandable at a glance

The admin experience should feel closer to a polished small-business ecommerce product than a developer console.

---

# VISUAL REFERENCE

Current requirements: `brain/DESIGN.md`, the user's latest approved Jojo Usafi
screenshots, and the existing staging implementation. The user explicitly
replaced the old design direction. The EcoPlus corporate website is no longer
the canonical visual reference; do not revert the current storefront or dark
admin to it. Reuse historical patterns only when they fit the current design.

Retain the approved composition and improve responsiveness, readability,
alignment, complete states and purposeful motion. Inspect the shared component
and reproduce the issue before adding page-specific fixes.

---

# UI UX PRO MAX

UI UX Pro Max is installed in this repository.

Use it for:

- responsive implementation
- interaction quality
- accessibility
- UI QA
- polish

It must preserve the current Jojo Usafi direction in `brain/DESIGN.md`.

---

# DATA ARCHITECTURE

Operational live database:

Supabase PostgreSQL.

Authentication:

Supabase Auth.

Product/image storage:

Supabase Storage.

Authorization boundary:

Supabase Row Level Security.

Schema management:

Supabase migrations / local development.

Firebase is permanently unapproved.

Human-friendly product control:

Google Sheets.

Required structure:

Google Sheet
      ↕
secure synchronization layer
      ↕
Supabase PostgreSQL
      ↕
Storefront + Admin Dashboard

The public website should read Supabase.

Do NOT query Google Sheets directly for every storefront page request.

---

# TWO-WAY GOOGLE SHEET SYNC

The user must be able to change catalogue information through Google Sheets.

Those changes must synchronize to Supabase.

Admin-dashboard changes must:

1. update Supabase immediately
2. synchronize to the corresponding Google Sheet field
3. be recorded in an audit/sync log

The sync architecture must protect against:

- infinite synchronization loops
- stale writes
- invalid values
- duplicate SKUs
- partial failures
- conflicting edits

SKU is the stable product identifier.

Never silently change an SKU that has already been used in orders.

---

# INITIAL PRODUCT CATALOGUE

The current catalogue is EcoPlus.

This does NOT mean:

- EcoPlus owns the store architecture
- all future products are cleaning products
- all future brands use EP codes
- the system may hard-code EcoPlus-specific assumptions

Future completely unrelated brands must be possible.

---

# LOCAL ENVIRONMENT

Docker Desktop does not work on this laptop.

WSL returns:

Wsl/CallMsi/E_ACCESSDENIED

Therefore:

- `npx supabase start` is unavailable
- `npx supabase db reset` is unavailable
- there is no local PostgreSQL

Do NOT spend build time troubleshooting Docker or WSL.

Do NOT block development on local containers.

Supabase remains the approved backend. Work against a hosted FREE development project
instead, and until one exists, author and verify everything that does not need a running
database.

Never claim that migrations applied, constraints executed, triggers fired or Row Level
Security was enforced unless a real database actually did it. Mark anything else PENDING.

---

# PREFERRED STACK

Use:

- Next.js
- React
- TypeScript
- Tailwind CSS
- Vercel
- Supabase PostgreSQL
- Supabase Auth
- Supabase Storage
- Supabase Row Level Security
- Supabase migrations / local development
- Google Sheets API
- Google Apps Script when appropriate
- Playwright
- GitHub

Do not replace major stack components without a compelling technical reason.

If replacement materially affects cost/business operations, ask first.

---

# ECOMMERCE ARCHITECTURE

Design for:

- products
- variants
- brands
- suppliers
- categories
- stock/inventory
- carts
- customers
- orders
- order events
- promotions
- discounts
- admin users
- website content
- sync jobs
- audit logs
- analytics

Orders must be stored BEFORE WhatsApp is opened.

WhatsApp is a communication channel.

WhatsApp is NOT the database.

---

# ORDER ANALYTICS

Important events should be measurable, including:

- page view
- product impression
- product view
- search
- add to cart
- remove from cart
- checkout started
- order created
- WhatsApp initiated
- order confirmed
- preparation
- dispatched/out for delivery
- completed
- cancelled
- failed delivery

---

# QUALITY REQUIREMENT

When relevant, verify:

- TypeScript
- lint
- tests
- integration tests
- production build
- Playwright tests
- Supabase Row Level Security policies
- mobile layout
- laptop/desktop layout
- loading states
- empty states
- error states
- accessibility
- synchronization
- security assumptions

A failed build/test is a problem to solve.

It is not a reason to stop and ask the user what to do.

Process:

diagnose
→ fix
→ rerun
→ continue

---

# GIT

Use Git continuously.

Make logical commits after verified milestones.

Never commit secrets.

Never commit:

- .env
- .env.local
- service-account credentials
- private keys
- tokens
- Supabase service-role keys
- Supabase database passwords
- Google API private credentials

Never force-push without user approval.

---

# DOCUMENTATION

Keep these current:

docs/PROJECT_CONSTITUTION.md
docs/ARCHITECTURE.md
docs/BUSINESS_RULES.md
docs/DATA_MODEL.md
docs/UI_REFERENCE.md
docs/CATALOGUE.md
docs/CATALOGUE_REPORT.md (generated — never edit by hand)
docs/I18N.md
docs/TESTING_REQUIREMENTS.md
docs/DECISIONS.md
docs/PROGRESS.md

Update documentation when implementation materially changes the architecture.

---

# STOPPING RULE

Do not stop merely because the first approach failed.

Continue until:

1. the requested objective is completed and verified, OR
2. a genuine business/product decision is required, OR
3. external authentication requires the user, OR
4. a protected/destructive action requires user approval, OR
5. an external system failure makes progress impossible.

Otherwise keep working.
