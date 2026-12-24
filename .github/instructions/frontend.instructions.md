***

applyTo: "apps/web/**/\*.tsx,apps/web/**/*.ts"
---

# Frontend Development Rules

## Technology

- React
- TypeScript
- Redux Toolkit
- TanStack Query
- React Router

## Architecture

- Use feature-based folder organization.
- Prefer functional components.
- Keep components focused and reusable.
- Extract reusable behavior into custom hooks.
- Separate API services from UI components.

## State Management

- Use TanStack Query for server state.
- Use Redux Toolkit for shared client state.
- Use local state for component-specific state.
- Use React Context for stable cross-cutting dependencies.
- Do not duplicate server state unnecessarily in Redux.

## Forms

- Validate form input.
- Display field-level errors.
- Disable submission while a request is pending.
- Prevent accidental duplicate submissions.
- Never treat frontend validation as security enforcement.

## Banking UI

- Format money using currency-aware formatting.
- Do not calculate authoritative account balances in the frontend.
- Clearly distinguish pending, approved, rejected and completed transfers.
- Never show a transfer as completed before backend confirmation.

## Performance

- Avoid unnecessary re-renders.
- Use memoization only when justified.
- Use lazy loading for appropriate routes.
- Clean up subscriptions and event listeners.

## Testing

- Use React Testing Library.
- Test user-visible behavior.
- Cover loading, success, error and permission states.
- Avoid testing implementation details.
