# Enterprise Digital Banking Platform

## Engineering Handbook & Project Recollection Guide

> **Purpose:** This document is the project memory and technical
> reference for the Enterprise Digital Banking Platform. It records the
> architecture, decisions, infrastructure, development tooling,
> modelling discussions, code patterns, implementation progress, issues
> encountered, and next steps so development can resume without
> reconstructing decisions from chat history.
>
> **Status convention** - **Implemented / verified** --- the user
> confirmed it works or the relevant output was observed. -
> **Implemented, verification pending** --- code or configuration was
> provided/added, but no successful test result has yet been recorded. -
> **Designed / decided** --- an architecture or business decision was
> agreed, but implementation may still be pending. - **Planned** ---
> future work; do not treat it as already present in the repository.

**Repository:** `C:\Apps\enterprise-banking-platform`\
**Last documented project state:** 20 December 2026\
**Current development branch last reported:** `feat/env-config`\
**Current backend runtime:** Node.js 24, TypeScript, Express 5, Mongoose
9, MongoDB 8 replica set, Redis 7.4, Docker Compose.

---

# Contents

1.  Project goal and delivery approach
2.  Business scope and banking workflows
3.  Repository and monorepo setup
4.  TypeScript and code-quality foundation
5.  Git workflow, Husky, lint-staged and commitlint
6.  GitHub environments and CI/CD status
7.  Local infrastructure with Docker Compose
8.  MongoDB replica-set topology and networking
9.  Environment configuration and secret handling
10. API bootstrap and MongoDB lifecycle
11. Architecture and module boundaries
12. Data modelling: conceptual, logical and physical
13. Banking data model and collection responsibilities
14. MongoDB modelling, consistency and concurrency
15. Security, KYC and identity data
16. Customer vertical slice: current implementation
17. Validation boundaries: DTO, domain, application and persistence
18. Testing strategy and scenarios
19. Issues encountered and lessons learned
20. Current status, known gaps and next steps
21. Quick command reference
22. Architecture decision register

---

# 1. Project goal and delivery approach

The project is an **Enterprise Digital Banking Platform**, initially
focused on internal staff operations rather than a public
customer-facing banking application.

The purpose is not merely to build CRUD endpoints. The project is
intended to demonstrate production-oriented engineering across:

- Repository and workspace design.
- Developer tooling and code quality.
- CI/CD and deployment foundations.
- Infrastructure and local development.
- Domain-driven business modelling.
- MongoDB schema design and transactional consistency.
- API architecture and validation boundaries.
- Authentication, authorization and auditability.
- Frontend architecture.
- Automated testing and operational reliability.

## 1.1 Delivery sequence

The agreed broad sequence is:

1.  Repository and developer-tooling foundation.
2.  Infrastructure and local development environment.
3.  CI/CD foundation.
4.  Requirements and business workflows.
5.  Conceptual data modelling.
6.  Logical data modelling.
7.  Physical MongoDB modelling.
8.  Database connection and persistence implementation.
9.  Backend vertical slices.
10. React frontend.
11. Unit, integration and end-to-end testing.
12. Deployment, monitoring and operational hardening.

The implementation approach is incremental: establish a working
foundation, then implement a vertical slice end-to-end. Avoid building a
large amount of disconnected infrastructure before validating it.

## 1.2 Engineering approach

The implementation should follow these principles:

- Prefer explicit module boundaries over one large application layer.
- Keep domain rules independent of Express and Mongoose.
- Keep request validation separate from business validation.
- Make financial operations safe under retries and concurrency.
- Treat audit history and ledger entries as append-only records.
- Design sensitive-data handling before storing real identity data.
- Do not claim production readiness merely because a local happy path
  works.
- Preserve existing repository changes; inspect before overwriting
  configuration.

---

# 2. Business scope and banking workflows

## 2.1 Initial release

Release 1 is an internal staff application. The initial role set is:

---

Role Main responsibility

---

Teller Initiates customer and transfer
workflows

Operations Officer Reviews and approves eligible
operations

Branch Manager Handles escalations and final
dispute decisions

System Administrator Manages technical/system
administration

Risk & Compliance Officer Reviews risk/compliance holds and
clears them explicitly
-----------------------------------------------------------------------

A possible future role is a Centralized Senior Operations Officer. It is
not required for the initial release.

**Separation of duties:** the person who initiates a transfer must not
approve that same transfer. This is a hard workflow rule, not merely a
UI restriction.

## 2.2 Transfer workflow decisions

The agreed initial transfer behaviour:

- Support internal and inter-branch transfers in the initial scope.
- A configurable policy threshold determines whether a transfer can be
  automatically approved.
- Transfers at or below the configured threshold may be auto-approved.
- Transfers above the threshold require approval.
- Overdrafts are not allowed.
- Initiating a transfer does **not** reserve or debit the balance.
- The balance is rechecked when approval/execution takes place.
- If funds are insufficient at execution, the transfer is
  automatically rejected and the Teller is notified.
- The initiator cannot approve their own transfer.
- Operations Officers approve eligible transfers.
- Disputes are escalated to the Branch Manager for final decision.
- Dispute routing can depend on category and amount.
- Risk & Compliance holds remain in place until explicit clearance.
- A dependency failure in a risk check should be retried/handled as an
  operational failure, not silently treated as a clear result.

The initial workflow does not assume that an approval guarantees the
funds will still be available at posting time. The execution path must
recheck the balance.

## 2.3 Separate workflow statuses

A transfer has multiple independent dimensions:

- `approvalStatus`
- `executionStatus`
- `riskStatus`

Do not compress all of these into one generic `status`. A transfer can
be approved but awaiting execution, or blocked by risk even if an
approval decision exists.

A summary status may be stored on the transfer for convenient querying,
but the authoritative approval/risk history belongs in its own records.

## 2.4 Policy versioning

Transfer rules are configurable and versioned.

The transfer must retain the policy identity/version that governed the
decision. This prevents a later policy change from rewriting the
explanation for an older transfer.

A policy version should be treated as immutable once used. New rules
create a new version rather than modifying historical policy meaning.

---

# 3. Repository and monorepo setup

## 3.1 Repository location

```text
C:\Apps\enterprise-banking-platform
```

The repository uses **npm workspaces**.

The root workspace configuration includes:

```json
{
  "private": true,
  "workspaces": ["apps/*", "packages/*"]
}
```

This allows the frontend, backend and shared packages to live in one
repository while retaining separate package manifests and build
boundaries.

## 3.2 Workspace layout

The established high-level layout:

```text
enterprise-banking-platform/
├── .github/
│   └── instructions/
├── .husky/
├── .vscode/
├── apps/
│   ├── api/
│   └── web/
├── packages/
│   ├── contracts/
│   ├── shared-types/
│   └── validation/
├── docker-compose.yml
├── package.json
├── package-lock.json
├── tsconfig.base.json
├── .env
├── .env.example
└── ...
```

### Responsibilities

---

Path Responsibility

---

`apps/api` Backend HTTP API

`apps/web` React frontend

`packages/contracts` Shared API/request-response
contracts

`packages/shared-types` Shared TypeScript types

`packages/validation` Shared validation schemas/rules
where appropriate

`.github/instructions` Repository-specific coding
instructions

`.husky` Git hooks

`.vscode` Editor/workspace settings

`docker-compose.yml` Local infrastructure and API
container orchestration
-----------------------------------------------------------------------

The shared packages existed as workspace packages/manifests. Their
complete implementation should be verified before assuming all shared
types or schemas have already been moved there.

## 3.3 Package ownership

Dependencies should be declared by the workspace that imports them. For
example, the API should declare its own runtime dependencies rather than
relying accidentally on a root-level dependency being hoisted.

The root package should primarily own repository-wide developer tooling.
Workspace packages own their application/runtime dependencies.

Known dependencies at the documented checkpoint:

- API: Express 5, Mongoose 9, dotenv, TypeScript runner `tsx`.
- Validation: Zod 4.
- Web: React 19 and Vite 8.
- Root tooling: TypeScript 6, ESLint 10, `typescript-eslint`,
  Prettier, Husky, lint-staged and commitlint packages.

Versions are a snapshot from the development environment and may change
as the lockfile evolves.

---

# 4. TypeScript and code-quality foundation

## 4.1 Shared TypeScript configuration

The API uses strict TypeScript and Node's ESM/NodeNext resolution.

The API `tsconfig.json` extends the root `tsconfig.base.json`. Important
settings include:

- `strict`
- `forceConsistentCasingInFileNames`
- `skipLibCheck`
- `esModuleInterop`
- `allowSyntheticDefaultImports`
- `resolveJsonModule`
- `noImplicitOverride`
- `noFallthroughCasesInSwitch`
- `noUncheckedIndexedAccess`
- `exactOptionalPropertyTypes`

The API uses NodeNext module semantics and `.js` import specifiers in
TypeScript source where appropriate, for example:

```typescript
import { env } from './config/env.js';
```

This is intentional for the emitted ESM-compatible JavaScript.

## 4.2 API TypeScript configuration

The API package has scripts equivalent to:

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "start": "node dist/server.js"
  }
}
```

The API TypeScript configuration uses:

- ES2022 target.
- `NodeNext` module and resolution.
- `src` as `rootDir`.
- `dist` as `outDir`.
- Strict checking.
- Source maps and declarations.
- Incremental/composite build settings.
- `noEmitOnError`.
- Test files excluded from the production compilation as configured.

## 4.3 Code-quality rules

The agreed linting preferences include:

- `@typescript-eslint/no-explicit-any`: error.
- `no-unused-vars`: error, with underscore-prefixed intentionally
  unused arguments ignored.
- `no-console`: warning.
- ESLint flat configuration using `typescript-eslint`.
- Prettier for consistent formatting.
- Keep files around 300 lines or fewer where practical.
- Keep functions around 80 lines or fewer where practical.

These are maintainability targets, not a reason to split code into
meaningless fragments. A cohesive function should remain cohesive.

## 4.4 Root scripts

Repository-level scripts include the following categories:

```text
format
format:check
lint
lint:fix
prepare
```

Workspace scripts are used for app-specific
development/build/typechecking. Root build orchestration should only
include tasks that are correctly configured for all included workspaces.

The web workspace has its own development, build, typecheck and preview
scripts. The API later gained its own `dev`, `build`, `typecheck` and
`start` scripts.

---

# 5. Git workflow, Husky, lint-staged and commitlint

## 5.1 Why these tools exist

Tool Purpose

---

Git Source control and change history
Husky Runs Git hooks
lint-staged Runs checks on staged files
ESLint Finds code-quality and TypeScript issues
Prettier Enforces consistent formatting
commitlint Validates commit message conventions

The goal is to catch common issues before code enters shared history or
CI.

## 5.2 lint-staged behaviour

The configured approach runs ESLint/Prettier on relevant code files and
Prettier on configuration/documentation formats such as JSON, Markdown,
YAML and CSS.

The exact glob patterns should be checked in the current root
`package.json` before changing them.

## 5.3 Husky hooks

Husky is installed through the root `prepare` script.

The intended hooks include:

- A pre-commit hook that runs lint-staged.
- A commit-message hook that runs commitlint.

A hook should call the repository's installed package script/CLI and
should not contain duplicated lint logic.

## 5.4 Commit messages

Commitlint is included to keep commit messages consistent. The exact
convention/configuration should be verified from the current commitlint
config before documenting a specific mandatory format.

## 5.5 Issues encountered

- A commitlint ESM configuration issue occurred:
  `module is not defined`. This was an ESM/CommonJS configuration
  mismatch. The fix is to make the configuration module format
  consistent with the repository's package type (for example, use an
  ESM export in an ESM config file or an explicitly CommonJS config
  extension).
- Avoid blindly copying CommonJS `module.exports` into a configuration
  file interpreted as ESM.

## 5.6 Safe Git practices

Before broad changes:

```powershell
git status --short --branch
```

Review existing changes and preserve them. Do not reset, clean,
force-checkout or overwrite user modifications as a shortcut.

A previously observed status included modified GitHub instruction files,
root package manifests/lockfile and untracked app/package folders. That
was a historical checkpoint, not a guarantee of today's status.

---

# 6. GitHub environments and CI/CD status

## 6.1 GitHub environments

Three GitHub environments were created for the project. Their exact
names and protection rules should be inspected in the repository
settings before being restated as a definitive list.

Environments are useful for separating deployment configuration and
secrets by stage. They do not, by themselves, create a CI/CD pipeline.

## 6.2 CI pipeline goals

The intended CI checks should include:

1.  Install dependencies from the lockfile (`npm ci`).
2.  Typecheck API and web workspaces.
3.  Run ESLint.
4.  Check Prettier formatting.
5.  Run unit tests.
6.  Build production artifacts.
7.  Run integration tests against appropriate service dependencies when
    those tests exist.

A CI job should fail if any required check fails.

## 6.3 CI/CD implementation status

A GitHub Actions issue was encountered where GitHub reported that no
workflow was found. This means a workflow file was not present at the
expected path/branch or was not recognized. A valid workflow normally
lives under:

```text
.github/workflows/
```

Do not describe CI as complete merely because GitHub environments exist.
The current workflow files and latest Actions run need to be inspected
to establish the actual status.

## 6.4 Deployment pipeline still to complete

A production pipeline should eventually include:

- Build and test.
- Artifact/image creation.
- Image tagging with immutable commit/build identifiers.
- Vulnerability/dependency scanning.
- Environment-specific deployment approval.
- Database migration/index deployment coordination.
- Health/readiness verification.
- Rollback strategy.
- Secret injection from an appropriate secret manager.

---

# 7. Local infrastructure with Docker Compose

## 7.1 Services

The local Docker Compose setup contains:

---

Service Image Purpose

---

`mongodb-primary` `mongo:8.0` Replica-set primary
candidate

`mongodb-secondary-1` `mongo:8.0` Secondary member

`mongodb-secondary-2` `mongo:8.0` Secondary member

`redis` `redis:7.4-alpine` Cache/queue
infrastructure

`api` Built from Backend development
`apps/api/Dockerfile.dev` runtime
---------------------------------------------------------------------------

MongoDB members use:

```text
mongod --replSet rs0 --bind_ip_all
```

The three MongoDB services share a Docker bridge network called
`banking-network`.

## 7.2 Host port mappings

The database containers expose loopback-only host ports:

Service Host port Container port

---

Mongo primary 27018 27017
Mongo secondary 1 27019 27017
Mongo secondary 2 27020 27017
Redis 6379 6379
API 4000 4000

Binding to `127.0.0.1` keeps these development ports local to the
machine rather than exposing them on every network interface.

## 7.3 Persistent volumes

Each MongoDB node has its own persistent volume:

- `mongodb_primary_data`
- `mongodb_secondary_1_data`
- `mongodb_secondary_2_data`

Redis has `redis_data`.

The API development container uses a separate `api_node_modules` volume
so the container's installed dependencies do not get obscured by the
source bind mount.

**Never run `docker compose down -v` casually.** The `-v` flag removes
named volumes and can destroy local database data.

## 7.4 Health checks

MongoDB uses a `mongosh` ping health check. Redis uses:

```text
redis-cli ping
```

The API service uses `depends_on` with `condition: service_healthy` for
its database and Redis dependencies.

Health checks indicate that the service responds to a basic check. They
do not prove every application-level workflow is healthy.

## 7.5 Redis persistence

Redis is configured with append-only persistence:

```text
appendonly yes
appendfsync everysec
```

Redis is intended for queue/retry coordination and cache-like workloads.
MongoDB remains the durable source of truth for banking records.

---

# 8. MongoDB replica-set topology and networking

## 8.1 Replica-set configuration

The local replica set is named:

```text
rs0
```

Members:

```text
mongodb-primary:27017
mongodb-secondary-1:27017
mongodb-secondary-2:27017
```

The verified status at the recorded checkpoint showed:

- One PRIMARY.
- Two SECONDARY members.
- All three members healthy.
- Three voting members.
- Majority write count of two.
- Replication optimes aligned at the time of inspection.

The replica-set configuration used priorities of 2 for the primary
candidate and 1 for each secondary candidate.

## 8.2 Why the API runs inside Docker

This was an important networking discovery.

A MongoDB replica set advertises its member addresses to clients. The
advertised addresses are Docker service hostnames:

```text
mongodb-primary:27017
mongodb-secondary-1:27017
mongodb-secondary-2:27017
```

A Windows-hosted API may connect to a mapped localhost seed port
initially, then receive the advertised Docker-only hostnames and fail to
resolve/reach them.

Running the API on the same `banking-network` allows it to resolve and
connect to all replica-set members using their advertised addresses.

**Do not use `directConnection=true` as a shortcut for the
transaction-enabled API.** It can prevent normal replica-set discovery
and is not the right fix for this topology.

## 8.3 Internal container connection strings

API container MongoDB URI:

```text
mongodb://mongodb-primary:27017,mongodb-secondary-1:27017,mongodb-secondary-2:27017/enterprise_banking?replicaSet=rs0
```

API container Redis URL:

```text
redis://redis:6379
```

The host port mappings are for host-side tools. Container-to-container
communication uses service names and container ports.

## 8.4 Local security boundary

The current local Compose setup is for isolated development. MongoDB
authentication/TLS have not been established as production controls in
this local setup.

Production requires authentication, TLS, managed secrets, least
privilege, network restrictions, backups and recovery testing.

---

# 9. Environment configuration and secret handling

## 9.1 Environment variables

The API uses these settings:

```dotenv
NODE_ENV=development
API_PORT=4000
LOG_LEVEL=debug

MONGODB_URI=mongodb://...
REDIS_URL=redis://...
```

The root `.env` is local configuration. `.env.example` is the safe
template to commit.

A separate `.env.docker` was introduced for the API container because
its database and Redis addresses differ from host-side addresses.
`.env.docker.example` documents the required shape without secrets.

## 9.2 Corrected MongoDB URI typo

An earlier `.env` value accidentally contained a duplicated prefix:

```text
MONGODB_URI=MONGODB_URI=mongodb://...
```

It was corrected to a single assignment:

```text
MONGODB_URI=mongodb://...
```

The API port was standardized as `API_PORT=4000`, and the server reads
that same variable.

## 9.3 Fail-fast validation with Zod

The environment configuration lives in:

```text
apps/api/src/config/env.ts
```

Its responsibilities:

1.  Resolve the repository root.
2.  Load the root `.env` for local execution.
3.  Define a Zod environment schema.
4.  Parse and validate `process.env`.
5.  Stop startup if required settings are invalid.
6.  Export a frozen, typed environment object.

The configuration uses Zod 4 and `dotenv`.

The validated settings include:

- `NODE_ENV`: development, test or production.
- `API_PORT`: integer from 1 to 65535.
- `LOG_LEVEL`: debug, info, warn or error.
- `MONGODB_URI`: required non-empty string.
- `REDIS_URL`: valid URL.

The API uses `env.API_PORT`, not an unrelated `PORT` variable.

## 9.4 Dotenv inside Docker

The API container receives environment variables from Compose
`env_file`.

The startup log showed:

```text
◇ injected env (0) from ../../.env
```

This means dotenv found no additional variables to inject. Compose had
already provided them. By default, dotenv does not overwrite environment
variables that already exist in `process.env`.

This is expected for the container setup.

## 9.5 Secret handling

- Do not commit `.env`, `.env.docker`, private keys or credentials.
- Commit only example templates.
- Production secrets should come from a managed secret store.
- Do not log connection strings or secret values.
- KMS/HSM-managed keys are required for sensitive-data encryption in a
  production design.

---

# 10. API bootstrap and MongoDB lifecycle

## 10.1 Current API stack

The current API implementation is Express 5 with TypeScript. NestJS
appeared in the broader learning/roadmap discussion, but the actual
current API files and runtime are Express-based. Do not assume a NestJS
migration has happened.

The API has:

```text
apps/api/src/
├── app.ts
├── server.ts
├── config/
│   └── env.ts
└── database/
    └── mongodb.ts
```

A temporary TypeScript test file `tc.ts` was also present in an earlier
repository snapshot. Remove it only after confirming it is no longer
needed.

## 10.2 Express application

`app.ts` constructs the Express application, installs JSON parsing and
exposes:

```text
GET /api/v1/health
```

The endpoint returns a success flag, message and timestamp.

At the current checkpoint it is a basic liveness endpoint, not a full
readiness check that verifies MongoDB and Redis.

## 10.3 Server startup order

The server bootstrap:

1.  Imports validated environment configuration.
2.  Connects to MongoDB.
3.  Starts listening on `API_PORT` only after the database connection
    succeeds.
4.  Handles `SIGINT` and `SIGTERM`.
5.  Stops accepting new HTTP connections.
6.  Disconnects MongoDB.
7.  Sets a non-zero process exit code if startup/shutdown fails.

This prevents the API from accepting normal requests before its required
database is connected.

## 10.4 Mongoose connection options

The current connection configuration includes:

```typescript
await mongoose.connect(env.MONGODB_URI, {
  serverSelectionTimeoutMS: 10_000,
  connectTimeoutMS: 10_000,
  maxPoolSize: 10,
  minPoolSize: 0,
  autoIndex: env.NODE_ENV !== 'production',
});
```

Meaning:

---

Option Meaning

---

`serverSelectionTimeoutMS` Maximum time to select a suitable
server

`connectTimeoutMS` Timeout for an individual
connection attempt

`maxPoolSize` Maximum connections in the pool

`minPoolSize` Minimum connections kept in the
pool

`autoIndex` Automatically create declared
schema indexes outside production
-----------------------------------------------------------------------

Do not add obsolete connection options such as `useNewUrlParser` or
`useUnifiedTopology` to current Mongoose versions.

## 10.5 Connection lifecycle events

The current `mongodb.ts` tracks:

- `connected`
- `error`
- `disconnected`
- `reconnected`

An `isDisconnecting` flag distinguishes an intentional shutdown from an
unexpected disconnection, so the expected shutdown is not reported as an
outage.

Important nuance: a `disconnected` event does not necessarily mean
permanent database failure. Mongoose may recover after the replica set
becomes available again. Logging reconnection is useful, but an actual
controlled recovery test is still required.

## 10.6 Graceful shutdown

On `SIGINT` or `SIGTERM`:

- Guard against duplicate shutdown calls.
- Close the HTTP server.
- Disconnect Mongoose.
- Log completion or errors.

Future hardening should consider a shutdown timeout, in-flight request
handling, readiness state, Redis shutdown and worker shutdown once
queues are introduced.

---

# 11. Architecture and module boundaries

The project is using a layered/ports-and-adapters direction: business
logic should not depend directly on Express or Mongoose.

## 11.1 Responsibility boundaries

---

Layer Responsibility

---

Presentation HTTP routes, controllers,
request/response mapping

DTO/validation Validate external input shape and
format

Application Use-case orchestration, repository
calls, external dependencies

Domain Business concepts, invariants and
domain behaviour

Infrastructure MongoDB, Redis, external adapters
and persistence
-----------------------------------------------------------------------

## 11.2 Dependency direction

The application service should depend on a repository
interface/contract, not import a Mongoose model.

The infrastructure repository implements that contract.

This allows a repository implementation to change without rewriting the
use case.

## 11.3 Module structure

The Customer module is being developed with this structure:

```text
apps/api/src/modules/customers/
├── domain/
│   ├── customer.ts
│   └── customer.types.ts
├── dto/
│   └── create-customer.dto.ts
├── application/
│   ├── customer.repository.ts
│   ├── customer.errors.ts
│   └── customer.service.ts
├── infrastructure/
│   ├── customer.schema.ts
│   └── customer.repository.ts
├── presentation/
│   ├── customer.controller.ts
│   └── customer.routes.ts
└── index.ts
```

The presentation layer and module composition still need to be
implemented.

---

# 12. Data modelling: conceptual, logical and physical

The data modelling process was deliberately split into three stages.

## 12.1 Conceptual modelling

Conceptual modelling answers:

- What business entities exist?
- What does each entity mean?
- How do entities relate?
- What are the business rules?

It should not begin with MongoDB field types or Mongoose syntax.

Core business concepts include:

- Customer
- Account
- Employee
- Branch
- Transfer
- Approval
- Ledger entry
- Risk assessment
- Identity document
- Identity verification
- Dispute
- Audit event
- Transfer policy
- Notification

## 12.2 Logical modelling

Logical modelling defines:

- Attributes.
- Identifiers.
- Relationships.
- Cardinality.
- Optionality.
- Constraints.
- Normalization and ownership.

Examples:

- A Customer can have multiple Accounts.
- An Account references a Customer or account-holder relationship.
- A joint account may have multiple holders, so the model should not
  permanently assume one account maps to exactly one customer.
- A Transfer references source and destination Accounts.
- A Transfer can have multiple Approval records over its lifecycle.
- A Transfer can have multiple Risk Assessment records.
- A Transfer can produce multiple Ledger Entries.
- An Audit Event is associated with the relevant actor and business
  resource.

## 12.3 Physical modelling

Physical modelling decides how the logical model maps into MongoDB:

- Collections.
- BSON types.
- Embedded documents versus references.
- Indexes.
- Unique constraints.
- Validation.
- Transactions.
- Read/write patterns.
- Retention and archival.
- Encryption and access control.

A relationship in the logical model does not automatically mean a
MongoDB reference. The decision depends on lifecycle, access pattern,
cardinality, size and consistency requirements.

## 12.4 Embedding versus referencing

Embed when:

- The child data is bounded.
- It belongs to the parent.
- It is generally read with the parent.
- It does not need an independent lifecycle.
- It does not create unbounded document growth.

Reference when:

- The related entity has an independent lifecycle.
- It is shared by multiple records.
- It can grow without a practical bound.
- It requires independent access control or retention.
- It is queried independently.
- It represents an important transactional or historical record.

Examples:

---

Data Direction Reason

---

Customer address Usually embedded in Current address is
Customer bounded profile data

Customer identity Separate collection Independent lifecycle,
documents verification and access

Customer accounts Separate collection Account has its own
lifecycle and controls

Transfer approvals Separate collection Multiple
decisions/attempts and
independent audit

Ledger entries Separate collection Append-only financial
history

Risk assessments Separate collection Independent assessment
history

Audit events Separate collection Append-only
cross-domain event
history

Transfer policy Separate collection Versioned, immutable
versions policy records
-----------------------------------------------------------------------

## 12.5 Snapshot versus current reference

A snapshot preserves a value as it was at a particular business event. A
reference points to the current entity.

Do not snapshot every field merely because it could change.

Snapshot values when historical/regulatory meaning depends on the value
at the time of the event. For example, a transfer may need the relevant
account-holder or beneficiary display details as they were when the
transfer was initiated/posted, depending on the statement and audit
requirements.

A current customer address is not a substitute for an address snapshot
that is required to explain an old decision.

Conversely, copying every branch, name and address field into every
collection creates duplication and update complexity without necessarily
adding historical value.

Distinguish snapshots from caches: - A snapshot is intentionally
preserved historical data. - A cache is a replaceable performance copy.

---

# 13. Banking data model and collection responsibilities

The planned collection set includes:

---

Collection Responsibility

---

`customers` Customer profile and lifecycle
status

`accounts` Account identifiers, ownership
links, account status and balance
projection

`transfers` Transfer request and workflow
summary

`ledgerEntries` Immutable debit/credit financial
entries

`approvals` Approval decisions and attempts

`auditEvents` Append-only record of sensitive and
business actions

`identityDocuments` Identity document metadata and
secure object-storage reference

`identityVerifications` Verification decisions and history

`addressVerifications` Address verification history

`riskAssessments` Risk decisions, evidence references
and outcomes

`policies` Versioned transfer and workflow
policies

`employees` Staff identity and
employment-related records

`branches` Branch identity and organizational
data
-----------------------------------------------------------------------

This is a target domain model. Not all these collections have been
implemented.

## 13.1 Customer and Account

Customer and Account are separate entities.

- Customer represents a person/entity in the bank's customer domain.
- Account represents a banking account with its own lifecycle, status
  and balance.
- Account refers to customer ownership/holder relationships.
- Joint ownership must be supported by a relationship model rather
  than assuming one account can have only one holder.

## 13.2 Transfer and Approval

Transfer stores the transfer request and summary workflow state.

Approval records preserve individual approval decisions, actors,
timestamps, reasons and stages.

A transfer can have multiple approval events/attempts. Keeping the
history separate prevents a later decision from overwriting the previous
one.

The transfer may contain summary fields such as `approvalStatus`, but
the approval history remains authoritative.

## 13.3 Transfer and Risk

Risk assessment history is separate from the transfer. The transfer can
carry a current `riskStatus` summary, while individual assessments and
outcomes remain independently auditable.

A risk hold must not be cleared just because a risk dependency times out
or fails.

## 13.4 Ledger and balance

The ledger is the financial history. The account balance is a current
projection used for efficient reads.

A successful transfer normally produces: - A debit ledger entry for the
source account. - A credit ledger entry for the destination account.

A reversal should use compensating ledger entries. Do not edit or delete
the original posted financial entries to make history appear as if the
event never occurred.

Statements should be derived from ledger history, with suitable
pagination and indexing.

## 13.5 Audit events

Audit records are append-only.

If an earlier record is wrong, record a corrective event rather than
editing history.

Application-level append-only conventions are not enough on their own.
Production design also needs restrictive database permissions,
tamper-evidence/monitoring, backups and controlled retention.

---

# 14. MongoDB modelling, consistency and concurrency

## 14.1 Money representation

Do not store money as JavaScript floating-point values.

Use integer minor units and an explicit currency code.

For INR: - ₹5,000.00 = `500000` paise. - Store currency such as `INR`.

Be mindful that currencies do not all have the same minor-unit scale.
The representation must be currency-aware.

## 14.2 Atomic posting

The agreed transfer posting approach:

1.  Start a MongoDB transaction.
2.  Recheck source account balance.
3.  Perform a conditional balance update so the account cannot go below
    the permitted balance.
4.  Update the destination account.
5.  Insert corresponding ledger entries.
6.  Update transfer execution state.
7.  Commit only if all operations succeed.
8.  Abort on failure.

The account update and ledger writes must not partially succeed.

## 14.3 Conditional balance update

A read-then-write sequence without a condition is vulnerable to
concurrent transfers.

Use an atomic condition in the database update, conceptually:

```text
update account
where accountId = sourceAccountId
  and availableBalanceMinor >= transferAmountMinor
```

If no document matches, the balance is insufficient or the account is no
longer eligible. The service must interpret the result correctly.

## 14.4 Transactions

The local three-member replica set is intentionally used so the
application can exercise MongoDB transaction behaviour.

Transactions require replica-set/sharded-cluster support; a standalone
MongoDB server is not sufficient for this design.

The API must use normal replica-set discovery, not a forced direct
connection.

## 14.5 Idempotency

Transfer initiation and execution must tolerate retries.

An idempotency key should identify a logical request. A repeated request
with the same key must not create duplicate transfers or duplicate
financial postings.

The design needs: - A unique constraint for the idempotency scope. - A
defined key retention period. - A stored result/state for repeat
requests. - Conflict handling if the same key is reused with a different
payload. - Transactional coordination between idempotency record and
business operation.

## 14.6 Redis and BullMQ

MongoDB is the durable source of truth.

Redis/BullMQ is intended for asynchronous work such as: - Retrying
transient dependency failures. - Background notifications. -
Risk/compliance orchestration where asynchronous processing is
appropriate. - Other non-immediate workflow tasks.

A queue job is not proof that a financial operation has committed.
Workers must be idempotent, and MongoDB must retain the authoritative
business state.

## 14.7 Indexing strategy

Create indexes for actual query and uniqueness requirements.

Examples: - Unique customer identifiers. - Unique customer numbers. -
Transfer lookup by account and time. - Approval queues by
status/assignee/branch. - Ledger statement queries by account and
posting time. - Idempotency keys. - Audit queries by resource, actor and
timestamp.

Do not index every field. Indexes consume storage and increase write
cost.

Unique indexes are database-enforced guarantees. A preliminary
application `find` check cannot prevent two simultaneous requests from
creating duplicates.

In development, Mongoose `autoIndex` is enabled. In production, index
creation should be managed through controlled migration/release
processes. Existing duplicates can cause a unique-index build to fail,
so inspect/clean data before enforcing new unique constraints.

---

# 15. Security, KYC and identity data

Security is a design requirement, not a later add-on.

## 15.1 Sensitive identity data

PAN and Aadhaar are sensitive identity information. Do not store
plaintext identity numbers in ordinary customer profile documents or
return them to the frontend.

The design direction includes:

- Field-level encryption for identity numbers.
- Envelope encryption with KMS/HSM-managed keys.
- Separate encryption and lookup-fingerprint keys.
- Key versioning and rotation.
- Masked values for authorized display.
- Keyed HMAC-SHA-256 fingerprints for exact-match lookup.
- No plaintext identity numbers or fingerprints in logs.
- Least-privilege access and purpose-of-use checks.
- Immutable audit events for access/decryption.

A plain SHA-256 hash is not sufficient for predictable identity numbers
because an attacker may guess candidate values and hash them. A keyed
HMAC makes offline guessing materially harder without the key.

Fingerprints are still sensitive pseudonymous data and must be
protected.

## 15.2 Key rotation

Encryption-key rotation and HMAC-key rotation are separate processes.

For HMAC rotation: - Existing v1 and new v2 fingerprints differ. - A
controlled overlap/dual-key lookup period may be required. -
Recalculation must happen in a tightly controlled migration service
using the encrypted source value. - Never log plaintext values. -
Enforce uniqueness across all active key versions during migration.

A separate identity lookup-key collection may be appropriate to enforce
uniqueness independently of historical document versions.

## 15.3 Document storage

Store actual identity document images/PDFs in private object storage,
not as large binary payloads inside ordinary customer documents.

MongoDB should store metadata and a storage reference.

The workflow should include: - Upload authorization. - Quarantine. -
Malware scanning. - Verification status. - Secure object storage. -
Short-lived, scoped signed URLs issued only after backend
authorization. - Access auditing. - Retention and deletion policy.

Document upload, malware scanning, identity verification and document
lifecycle status are distinct stages.

## 15.4 Authorization

Role checks alone may not be sufficient. Access decisions should also
consider:

- Branch/customer scope.
- Purpose of use.
- Least privilege.
- Separation of duties.
- Sensitive-field access rights.
- Whether the actor is permitted to decrypt/view the data.

System Administrator access to infrastructure does not automatically
imply permission to decrypt customer identity data.

## 15.5 India-specific legal requirements

Before implementing actual PAN/Aadhaar collection or retention, verify
current applicable requirements against authoritative legal/regulatory
sources, including DPDP, RBI and UIDAI requirements.

Do not assume that storing a full Aadhaar number is permitted simply
because the application can technically encrypt it.

---

# 16. Customer vertical slice: current implementation

The first backend business module being implemented is Customer.

## 16.1 Customer data shape

The current domain type includes:

```typescript
export type CustomerStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'CLOSED';

export interface CustomerAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface CustomerProfile {
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth: string;
  email?: string;
  phone: string;
  address: CustomerAddress;
}

export interface Customer {
  customerId: string;
  customerNumber: string;
  profile: CustomerProfile;
  status: CustomerStatus;
  createdAt: Date;
  updatedAt: Date;
}
```

The Customer document intentionally excludes: - PAN/Aadhaar values. -
Identity document bytes. - KYC verification history. - Risk assessment
history. - Account balances and account data.

Those belong to separate models/workflows.

## 16.2 Domain validation

`domain/customer.ts` currently contains a `validateCustomerProfile`
function.

Its initial checks include: - First name is not blank. - Last name is
not blank. - Date of birth parses as a valid date. - Date of birth is
not in the future. - Phone is not blank.

This is a starting domain invariant set. Generic `Error` should
eventually be replaced by domain-specific error types.

No universal minimum age of 18 has been hardcoded. Minor
customers/guardianship may need to be supported; eligibility should be
based on the relevant banking product and policy.

## 16.3 DTO validation

`dto/create-customer.dto.ts` uses Zod.

The schema validates: - Names and length limits. - ISO date-only
input. - Optional email format. - Phone length. - Address structure and
field limits. - Two-character country code. - Unexpected fields rejected
using `.strict()`.

The DTO does not allow the caller to set `customerId`, `customerNumber`,
`status`, `createdAt` or `updatedAt`.

The phone rule is currently basic. A production international
phone-number validator is still required.

## 16.4 Mongoose schema

The current schema design: - Embeds address and profile as
subdocuments. - Sets `_id: false` on those bounded embedded
subdocuments. - Uses timestamps. - Uses collection name `customers`. -
Uses `strict: 'throw'`. - Uses `optimisticConcurrency: true`. - Uses
enum values for Customer status. - Uses immutable `customerId` and
`customerNumber` fields. - Declares unique indexes for `customerId` and
`customerNumber`.

Example index declaration:

```typescript
customerSchema.index({ customerId: 1 }, { unique: true, name: 'uq_customer_id' });

customerSchema.index({ customerNumber: 1 }, { unique: true, name: 'uq_customer_number' });
```

**Important index distinction:** MongoDB automatically creates the
unique `_id` index. It does not automatically create a unique index for
a custom `customerId` property. The schema declarations tell
Mongoose/MongoDB that those application fields also require unique
indexes.

`schema.index()` declares the index. `autoIndex` controls whether
Mongoose creates declared indexes automatically. MongoDB enforces the
index.

## 16.5 Identifier design

Three identifiers have distinct roles:

Identifier Purpose

---

MongoDB `_id` Internal persistence identifier
`customerId` Application-level UUID
`customerNumber` Bank-facing customer reference

The decision is to retain both `_id` and `customerId` for now. This adds
a unique index but keeps the application identifier independent of
MongoDB's ObjectId format.

## 16.6 Repository contract

`application/customer.repository.ts` defines the repository abstraction.

The creation input is:

```typescript
export type CreateCustomerRecord = Pick<Customer, 'customerId' | 'customerNumber' | 'profile'>;
```

`Pick<T, K>` is a TypeScript utility type. It creates a type containing
only the selected keys from an existing type.

Here it means:

```typescript
type CreateCustomerRecord = {
  customerId: string;
  customerNumber: string;
  profile: CustomerProfile;
};
```

It intentionally excludes status and timestamps because they are
system-controlled/defaulted.

The interface exposes: - `create` - `findById` - `findByNumber`

The application service depends on this interface, not the Mongoose
model.

## 16.7 Duplicate customer error

The application layer defines `DuplicateCustomerError`.

The infrastructure repository translates MongoDB duplicate-key error
code `11000` into this application-level error.

A unique index is essential because a check-then-insert sequence can
race:

1.  Request A checks that a number is unused.
2.  Request B checks the same number before A inserts.
3.  Both attempt insertion.
4.  The unique index allows only one to succeed.

The current implementation translates duplicate-key errors generically.
Later, inspect `keyPattern`/`keyValue` so the API can distinguish which
identifier conflicted.

## 16.8 Repository mapping

The Mongo repository maps Mongoose documents into plain Customer domain
objects rather than leaking Mongoose documents into application code.

The current mapper converts stored date-of-birth values back to a
date-only string.

This mapping should be type-hardened and tested. Avoid solving
TypeScript errors by spreading `any` through the repository.

## 16.9 Application service

`application/customer.service.ts` currently: - Receives a
`CustomerRepository` through constructor injection. - Validates the
customer profile using the domain validator. - Generates a UUID using
Node's `randomUUID()`. - Generates a temporary customer number. - Builds
a `CreateCustomerRecord`. - Delegates persistence to the repository. -
Exposes lookup methods by application ID and customer number.

The temporary customer-number generator uses a timestamp plus a random
UUID fragment. This is acceptable only as a development placeholder. It
is **not** the final bank-grade sequencing/allocation strategy.

A concurrency-safe number generator with uniqueness protection is
required before production.

## 16.10 Current Customer implementation status

Component Status

---

Domain types Code provided
Domain validation Initial implementation provided
Create DTO with Zod Code provided
Mongoose schema Code provided
Unique indexes declared Code provided
Repository interface Code provided
Duplicate error type Code provided
Mongo repository Code provided
Customer application service Code provided
Controller Not implemented
Routes Not implemented
Validation middleware Not implemented
Module composition/wiring Not implemented
Unit/integration tests Not implemented
End-to-end customer creation Not verified

The Customer code was provided incrementally in the conversation. Run
the API typecheck against the actual repository before assuming all
snippets compile together.

---

# 17. Validation boundaries: DTO, domain, application and persistence

This distinction is a foundational project decision.

## 17.1 DTO/request validation

Purpose: ensure the incoming request has the expected shape and
transport-level format.

Examples: - Required fields. - String/number/date types. - String
length. - Email format. - Unknown fields. - Basic syntactic constraints.

Zod is being used for request/environment validation.

DTO validation does not establish that the requested business action is
allowed.

## 17.2 Domain validation

Purpose: protect business invariants.

Examples: - Customer profile invariants. - A transfer cannot have a
negative amount. - A transfer initiator cannot approve their own
transfer. - A closed account cannot be used for a new transfer. - A
transfer cannot execute while risk is on hold.

Domain rules should not depend on Express request objects or Mongoose
documents.

## 17.3 Application service checks

Purpose: orchestrate business operations that require repositories,
external services or multiple aggregates.

Examples: - Check whether a customer already exists. - Check whether an
account exists and is eligible. - Retrieve the transfer policy
version. - Coordinate risk checks. - Enforce workflow sequencing. - Call
the repository to persist the result.

## 17.4 Persistence constraints

Purpose: protect stored data and concurrency invariants.

Examples: - Unique indexes. - Required schema fields. - MongoDB
validation where appropriate. - Conditional atomic updates. -
Transactions.

These checks complement application/domain rules. They are not a reason
to move all business logic into Mongoose schema validators.

## 17.5 Avoid accidental duplication

A field can be checked at more than one boundary for different reasons.
For example, a DTO checks that `amount` is a positive integer, while the
domain ensures the amount is valid for the currency/product and transfer
rules.

That is intentional defence in depth, not redundant duplication.

---

# 18. Testing strategy and scenarios

Testing is part of the architecture, not a final cleanup phase.

## 18.1 Planned testing layers

---

Test type What it verifies Planned tools

---

Unit Domain functions and Jest was discussed
application services

Repository integration Mongoose behaviour and Jest + test database
MongoDB constraints

API integration Routes, middleware, Jest/Supertest
controllers and direction
persistence

End-to-end Real user workflows in Playwright and Cypress
browser were discussed

CI checks Typecheck, lint, GitHub Actions
formatting, tests,  
build
-----------------------------------------------------------------------

The exact test framework packages/configuration should be inspected
before saying they are installed. Playwright/Cypress were considered as
a focused learning/implementation task; their complete project setup is
not confirmed in this handbook.

## 18.2 Important banking test scenarios

### Transfer amount and balance

Previously identified boundary cases include: - Sufficient balance. -
Insufficient balance. - Zero amount. - Exact policy threshold (for
example, exactly 10,000). - Negative amount. - Above threshold. -
Concurrent transfers competing for the same balance.

### Approval workflow

- Initiator attempts to approve their own transfer.
- Authorized Operations Officer approves.
- Unauthorized employee attempts approval.
- Transfer rejected.
- Dispute escalated to Branch Manager.
- Risk hold prevents execution.
- Risk clearance permits the next valid stage.
- Policy version remains attached to the transfer.

### Financial consistency

- Successful transfer creates both debit and credit ledger entries.
- Transaction failure does not leave only one side posted.
- Repeated idempotency key does not create duplicate posting.
- Concurrent posting does not overdraw the source account.
- Reversal creates compensating entries rather than editing original
  ledger entries.

### Customer module

- Valid customer creation.
- Missing required fields.
- Invalid date.
- Future date of birth.
- Unexpected fields such as client-supplied `status`.
- Duplicate customer ID.
- Duplicate customer number.
- Lookup for existing/non-existing customer.
- Concurrent creation with the same unique identifier.

## 18.3 Testing rule

Do not test only happy paths. Financial workflows need boundary,
failure, retry, authorization and concurrency tests.

---

# 19. Issues encountered and lessons learned

## 19.1 Docker Desktop not running

Docker commands initially failed because the Docker daemon was
unavailable. Starting Docker Desktop resolved the issue.

Lesson: distinguish a Docker CLI/configuration error from a stopped
daemon.

## 19.2 MongoDB port conflict

Port `27017` was already occupied in the local environment. The Compose
setup therefore uses host ports `27018`, `27019` and `27020`, each
mapped to container port `27017`.

## 19.3 Replica-set advertised hostnames

A Windows-hosted API could not reliably use the replica set's advertised
Docker hostnames. The API was moved into the same Docker network as
MongoDB and Redis.

Lesson: a replica-set connection string is not merely a list of seed
ports; the driver follows the member addresses advertised by MongoDB.

## 19.4 MongoDB URI typo

A duplicated `MONGODB_URI=` prefix was corrected.

Lesson: validate environment configuration at startup and fail fast.

## 19.5 API port mismatch

The application standardized on `API_PORT=4000`; the server was changed
to use the same validated environment property.

Lesson: use one canonical environment variable name rather than
maintaining inconsistent `PORT`/`API_PORT` assumptions.

## 19.6 Commitlint module-format error

A CommonJS `module` export was used in a context interpreted as ESM,
causing `module is not defined`.

Lesson: match configuration syntax to the package/module type.

## 19.7 GitHub Actions workflow not found

GitHub reported no workflow found. The workflow file location/branch
recognition needed correction. Environment creation alone does not
create a runnable workflow.

## 19.8 No Dockerfile initially

A recursive search found no Dockerfile. A Node 24 development Dockerfile
was then introduced for the API, with a root workspace build context and
`tsx watch`.

## 19.9 Noisy MongoDB disconnect logs

The initial Mongoose listener logged every `disconnected` event as
"MongoDB connection lost," including intentional shutdown.

An `isDisconnecting` flag and lifecycle listeners were added to
distinguish expected shutdown from unexpected disconnection.

The log improvement does not by itself prove automatic reconnection. A
controlled fail/recovery test remains necessary.

---

# 20. Current status, known gaps and next steps

## 20.1 Confirmed foundation

At the latest recorded checkpoint:

- Monorepo with npm workspaces exists.
- API and web workspaces exist.
- Shared package workspaces exist.
- Strict TypeScript configuration exists.
- ESLint, Prettier, Husky, lint-staged and commitlint tooling were
  configured.
- Docker Compose MongoDB and Redis services were running and healthy.
- MongoDB `rs0` replica set was initialized and verified healthy.
- API Docker runtime was started.
- API connected to MongoDB successfully.
- API health endpoint returned success on port 4000.
- Environment configuration uses Zod and dotenv.
- Mongoose connection lifecycle and graceful shutdown were
  implemented.
- Customer module implementation has begun.

## 20.2 Verify before claiming completion

The following need a fresh check in the repository:

- Current `git status`.
- Current `.github/workflows` contents and latest Actions run.
- Exact GitHub environment names/protection rules.
- Current Husky hook files and commitlint configuration.
- Whether test framework dependencies/configuration are installed.
- Whether the latest Customer snippets compile together.
- Whether Customer indexes exist in the local database.
- Whether the API container remains stable over time.
- Whether Mongoose recovers after a controlled MongoDB interruption.

## 20.3 Immediate next steps

Recommended implementation sequence:

1.  Run API typecheck against the Customer module.
2.  Fix any strict TypeScript issues without using `any`.
3.  Review Customer schema/indexes and create them in development.
4.  Implement a type-safe Customer repository mapper.
5.  Improve duplicate-key translation to identify the violated index.
6.  Replace temporary customer-number generation with a concurrency-safe
    design.
7.  Implement a reusable Zod validation middleware.
8.  Implement Customer controller and routes.
9.  Wire the module through a composition/root module.
10. Add centralized error handling and safe API response DTOs.
11. Add Customer unit and repository integration tests.
12. Verify customer creation through HTTP.
13. Add readiness endpoint that checks database dependency state.
14. Continue with Account modelling/implementation.
15. Implement transfer, approval, risk and ledger workflows with
    transaction/idempotency tests.

## 20.4 Do not move to production assumptions yet

Still required before production: - MongoDB authentication and TLS. -
Managed secret storage and key management. - Authorization and
role/branch scoping. - Secure KYC document storage and scanning. - Audit
tamper-evidence and retention. - Controlled index/database migrations. -
CI workflow validation. - Automated test suite. - Deployment and
rollback process. - Monitoring, tracing, alerting and backup/restore
tests. - Current legal/regulatory review for identity-data handling.

---

# 21. Quick command reference

Run commands from:

```powershell
cd C:\Apps\enterprise-banking-platform
```

## Git

```powershell
git status --short --branch
git branch --show-current
git diff
```

## Docker

```powershell
docker compose ps
docker compose up -d
docker compose up -d --build api
docker compose logs -f api
docker compose logs --timestamps --since 15m api
docker compose down
```

Avoid `docker compose down -v` unless intentionally deleting local
database volumes.

## MongoDB replica set

```powershell
docker exec banking-mongodb-primary mongosh --quiet --eval "rs.status()"
```

Compact member health:

```powershell
docker exec banking-mongodb-primary mongosh --quiet --eval "rs.status().members.map(m => ({name:m.name,state:m.stateStr,health:m.health}))"
```

Replica-set configuration:

```powershell
docker exec banking-mongodb-primary mongosh --quiet --eval "rs.conf()"
```

## API

```powershell
Invoke-RestMethod http://localhost:4000/api/v1/health
```

## TypeScript

```powershell
npm run typecheck --workspace=@banking/api
npm run build --workspace=@banking/api
```

## Repository quality

```powershell
npm run lint
npm run format:check
```

Use the actual current root scripts if names have changed.

## Dependencies

```powershell
npm ls mongoose dotenv --workspace=@banking/api
npm ls zod --workspace=@banking/api
```

---

# 22. Architecture decision register

This section is a compact record of important decisions and their
rationale.

---

Decision Current direction Rationale

---

Repository npm workspaces monorepo Shared tooling and
contracts with app
boundaries

API runtime Express 5 currently Matches actual
implemented backend;
NestJS is not yet
adopted

TypeScript Strict NodeNext Safer typing and
ESM-compatible runtime

Database MongoDB 8 replica set Supports transactional
financial posting

Cache/queue Redis 7.4; BullMQ Retry and asynchronous
planned workflows

API runtime location Docker on shared network Resolves replica-set
advertised hostnames

Environment validation Zod + dotenv Fail-fast typed
configuration

Customer ID UUID separate from Mongo Database-independent
`_id` application identifier

Customer number Separate bank-facing Business-facing
identifier reference

Customer address Embedded in Customer Bounded profile data
initially

Accounts Separate collection Independent lifecycle
and ownership
relationships

Approvals Separate records Preserve multiple
approval decisions

Risk assessments Separate records Preserve independent
assessment history

Ledger Append-only entries Financial auditability

Balance Account projection Efficient current
balance reads

Money Integer minor units + Avoid floating-point
currency errors

Posting MongoDB transaction Atomic account/ledger
changes

Concurrency Conditional balance Prevent overdrafts
update under concurrent
requests

Retry safety Idempotency key Avoid duplicate
business/financial
effects

Policy Versioned and immutable Preserve historical
after use decision context

KYC Separate Independent lifecycle
documents/verification and tighter access
records controls

Identity lookup Keyed HMAC fingerprint Exact matching without
plain hash exposure

Sensitive values Field-level encryption Confidentiality and key
and KMS/HSM lifecycle management

Validation DTO, domain, application Each layer protects a
and persistence different invariant
boundaries

Indexing Unique/query-driven Correctness and query
indexes performance without
unnecessary write cost
------------------------------------------------------------------------

---

# Closing note

This handbook is a **project record**, not a claim that every planned
capability is already implemented. The most important distinction is
between decisions, code that has been introduced, and behaviour that has
actually been tested.

When resuming work, start with the latest repository state and the
immediate next step in Section 20. Do not restart the project from
scratch or re-open settled design decisions without a concrete reason.
