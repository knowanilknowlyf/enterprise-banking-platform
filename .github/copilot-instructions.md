# Enterprise Banking Platform — Copilot Instructions

## Project Overview

We are building an enterprise-grade internal banking operations
platform using React, TypeScript, Node.js, Express and MongoDB.

Architecture: Modular Monolith.

## General Engineering Standards

- Use TypeScript strict mode.
- Prefer readable, maintainable and testable code.
- Follow SOLID principles where they improve maintainability.
- Follow separation of concerns.
- Avoid unnecessary abstractions and premature optimization.
- Do not introduce dependencies without explaining their purpose.
- Never use `any` unless explicitly justified.
- Use async/await for asynchronous operations.
- Handle errors explicitly.
- Never silently swallow exceptions.

## Architecture

- Follow feature-based modular architecture.
- Controllers must remain thin.
- Business logic belongs in application/domain services.
- Database access belongs in repositories.
- Validate external inputs at application boundaries.
- Do not access another module's collections directly.
- Use explicit interfaces for inter-module communication.

## Banking and Financial Rules

- Never use JavaScript floating-point numbers for money.
- Represent INR money using integer minor units (paise).
- Never trust actorId, role, branchId or workflow status from client input.
- Enforce authorization on the backend.
- Enforce maker-checker separation.
- Financial operations must be atomic.
- Use MongoDB transactions for coordinated financial writes.
- Use idempotency for financial commands.
- Ledger records must be immutable.
- Never update financial balances without the appropriate ledger posting.
- Never execute external side effects inside retryable transaction callbacks.

## Security

- Never hardcode credentials, tokens or secrets.
- Never log passwords, access tokens or sensitive PII.
- Validate and sanitize untrusted inputs appropriately.
- Prevent NoSQL injection.
- Apply authentication and resource-level authorization.
- Follow least-privilege principles.

## Testing

- Add unit tests for business rules.
- Add integration tests for API and database behavior.
- Add negative and edge-case tests.
- Test authorization failures.
- Test duplicate requests and concurrent financial operations.
- Do not remove existing tests to make builds pass.

## Code Quality

- Follow ESLint and Prettier configuration.
- Avoid duplicated business logic.
- Use meaningful names.
- Document non-obvious business decisions.
- Keep functions focused and reasonably small.

## AI Assistant Behavior

- Inspect existing project structure before proposing changes.
- Follow existing architecture and conventions.
- Do not invent business requirements.
- Explain important architectural changes.
- Prefer minimal, targeted changes.
- Never claim tests passed without actually running them.
- Highlight security and financial correctness risks.
