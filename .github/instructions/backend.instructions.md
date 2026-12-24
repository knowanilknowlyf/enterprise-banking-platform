***

applyTo: "apps/api/**/*.ts"
---

# Backend Development Rules

## Technology

- Node.js
- TypeScript
- Express
- MongoDB
- Mongoose
- Zod

## Layer Responsibilities

- Routes define HTTP endpoints and middleware.
- Middleware handles authentication, authorization and validation.
- Controllers handle HTTP request and response mapping.
- Application services orchestrate use cases.
- Domain services enforce business invariants.
- Repositories handle database persistence.
- Models define Mongoose schemas.

## Express

- Use centralized error handling.
- Avoid business logic inside controllers.
- Validate request DTOs using Zod.
- Use explicit HTTP status codes.
- Do not expose database documents directly as API responses.

## MongoDB

- Create indexes based on actual query patterns.
- Use lean() for read-only queries where appropriate.
- Use MongoDB transactions for atomic financial workflows.
- Pass sessions through all participating database operations.
- Use conditional atomic updates for balance changes.
- Handle duplicate-key errors and transient transaction errors.
- Never assume a successful database connection guarantees transaction support.

## Security

- Derive actor identity from authenticated context.
- Enforce role and resource-level authorization.
- Do not trust client-provided workflow statuses.
- Avoid mass assignment.
- Never expose stack traces or internal database errors to clients.

## Testing

- Use unit tests for domain logic.
- Use Supertest for API integration tests.
- Test database transaction and idempotency behavior.
- Include concurrent request and failure scenarios.
