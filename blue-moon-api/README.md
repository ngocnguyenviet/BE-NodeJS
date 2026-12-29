# Blue Moon API: Project Guide

Read the [current project status](docs/CURRENT_STATE.md) before resuming
work. This guide explains the structure and workflows. The status document
records the work currently in progress.

## What the Project Does Today

Blue Moon is a backend built incrementally with TypeScript, PostgreSQL, and
Prisma 7.10.1. It currently supports apartments, roles, basic account
details, ownership assignment history, apartment queries by current owner,
and an ownership transfer service that runs in a transaction.

The **Express server** provides `GET /health` and returns a JSON 404 for
unregistered paths. Ownership transfers still run from a script. HTTP
endpoints for transfers and database-backed login are pending.
`package.json` has no `npm start` script. The npm-generated field
`main: index.js` does not point to the entry point in use.

The earlier exercise on Express, sessions, and roles is in the separate
[Mini Shop authentication lab](../JavaScript/mini-shop-api/practice/auth-lab/).
Use it as a reference. The two projects have separate codebases and data.

## File Map

```text
blue-moon-api/
├── prisma/
│   ├── schema.prisma             # Models, relations and constraints
│   └── migrations/               # SQL history for database structure
├── prisma7.config.ts             # Prisma CLI configuration
├── src/
│   ├── app.ts                    # Express app, routers and 404 fallback
│   ├── server.ts                 # HTTP entry point on 127.0.0.1:3000
│   ├── controllers/health.controller.ts # Health response
│   ├── routes/health.routes.ts   # GET /health registration
│   ├── middleware/error.middleware.ts # Domain errors to HTTP JSON responses
│   ├── db/prisma.ts              # Shared database client
│   ├── db-check.ts               # Read-only connection check
│   ├── errors/ownership.error.ts # Business error class and codes
│   ├── security/password.ts      # Argon2id hash and verification helpers
│   ├── services/
│   │   └── ownership.service.ts  # Transfer rules and transaction
│   ├── scripts/                  # Manually executed entry points
│   └── generated/prisma/         # Generated code; read schema instead
├── dist/                        # Compiled output; edit src instead
└── docs/CURRENT_STATE.md         # Current task and next action
```

`node_modules` contains dependencies. Prisma generates `src/generated`, and
the TypeScript build generates `dist`. To understand the business logic,
start with `src/scripts`, `src/services`, and `prisma/schema.prisma`.

## Current HTTP Flow

`server.ts` starts the listener. `app.ts` installs `healthRouter`, so
`GET /health` calls `getHealth` and returns status 200 with
`{ "status": "ok", "service": "blue-moon-api" }`. The final fallback
middleware returns a JSON 404 with the code `ROUTE_NOT_FOUND` if there is
no matching route. The health endpoint does not query the database.

When a handler throws, Express passes the error to `errorHandler`, which
is registered after the 404 fallback. The middleware maps `OwnershipError`
codes to HTTP status codes and returns JSON in the form
`{ error: { code, message } }`. Unexpected errors are logged on the server
and return status 500 with a generic message. If the response has already
started, the middleware calls `next(error)`. The two `/_debug/...` routes
from the exercise have been removed.

## Data Model

```mermaid
flowchart LR
    R[Role] -->|1:N| U[UserAccount]
    U -->|owner| O[OwnershipAssignment]
    U -->|created by| O
    A[Apartment] -->|1:N| O
```

- `Apartment` represents an apartment, such as `A101`. The UUID is separate from the displayed unit number.
- `Role` represents a permission group such as `ADMIN` or `HOMEOWNER`.
- `UserAccount` has one role, a nullable `passwordHash`, and an `ACTIVE` or `LOCKED` status. A script sets passwords for demo accounts, and login is still in development. When implementing login, reject accounts whose hash is null.
- `OwnershipAssignment` records one assignment of an apartment to an owner, including its start time, end time, and the administrator who made it.

`src/security/password.ts` uses the `argon2` library to create encoded
Argon2id hashes and verify passwords. `src/scripts/password-check.ts` tests
this independently of the database. The encoded hash contains the
algorithm, settings, and salt, and is stored in `passwordHash`.
`src/scripts/demo-password-setup.ts` reads three DEMO_*_PASSWORD environment
variables and sets hashes only for the three demo accounts whose
passwordHash is null. Rerunning the script skips accounts that already have
a hash. The script leaves existing passwords, roles, and account statuses
intact.

An owner can manage several apartments. An apartment can have several
historical assignments and at most one open assignment. A partial unique
index enforces the open-assignment rule. Checks for historical periods and
recipient roles are separate.

## Trace an Ownership Transfer

Open the [ownership transfer script](src/scripts/ownership-transfer.ts) and
follow the call into the [service](src/services/ownership.service.ts).

```mermaid
flowchart TD
    S[ownership-transfer.ts] --> P[Read apartment, recipient and admin IDs]
    P --> E[Read expected assignment ID]
    E --> F[transferOwnership input]
    F --> T[Prisma transaction: tx]
    T --> V[Validate roles and expected assignment]
    V --> C[Close old assignment]
    C --> N[Create new assignment at the same boundary]
    N --> K[Commit and return result]
    T -->|error escapes callback| B[Rollback and reject]
```

1. The script looks up `A101`, `homeowner_b`, and `admin_a` using three independent queries in `Promise.all`.
2. It finds the ID of the open assignment and passes it as `expectedAssignmentId`.
3. The service validates the reason for the transfer. Inside the transaction it checks the apartment, the administrator and recipient roles, the expected assignment, the new owner, and the timestamp.
4. `updateMany` closes the exact previous assignment and requires `count === 1`.
5. `create` creates the new assignment. Both records share the same `changedAt` boundary.
6. A successful callback commits the transaction. An error that escapes the callback rolls it back. The script receives the result or error and closes the connection in `finally`.

The caller supplies the `expectedAssignmentId` it previously read. The
service verifies it again. The script takes `actorId` from the demo account.
An HTTP implementation must obtain it from the authenticated identity.

The shared connection is created in [src/db/prisma.ts](src/db/prisma.ts).
It reads the environment settings and creates a `PrismaPg` adapter for
`PrismaClient`. Queries inside a transaction use `tx`.

## Read Apartments by Current Owner

[ownership-read.ts](src/scripts/ownership-read.ts) currently selects
`homeowner_a`:

```text
username → account ID → apartments with a matching current assignment → output
```

The `some` condition needs one ownership assignment that satisfies all three
requirements: matching `ownerId`, `effectiveFrom <= now`, and
`effectiveUntil === null`. Once the old assignment closes, this query no
longer returns the apartment for the former owner, while the historical
record remains available.

## Resume Development

Run these commands from `blue-moon-api`.

```bash
npx tsc --noEmit
```

This checks TypeScript types without running the business logic or querying
the database. To start the HTTP server:

```bash
npx tsc
node dist/server.js
```

Use Postman to send GET requests to `http://127.0.0.1:3000/health` and
`http://127.0.0.1:3000/abc` to check the 200 and 404 responses. Stop the
server with Ctrl+C. Build before running the read-only scripts:

```bash
npx tsc
node dist/db-check.js
node dist/scripts/ownership-read.js
```

Both scripts read the database without modifying it. PostgreSQL must be
running and the local `.env` must contain valid connection settings. The
development database is `blue-moon-dev`, and the separate shadow database
is `blue-moon-shadow`. Keep credentials out of the documentation.

On a fresh clone without a generated client, run `npx prisma generate`
before building. This generates code. Migrations and seeding are separate
steps. The installed CLI does not support `--allow-no-models`.

## Commands That Affect Data

| Command | Effect |
| --- | --- |
| `node dist/scripts/account-read.js` / `apartment-read.js` / `ownership-read.js` | Reads existing data. |
| `node dist/scripts/account-seed.js` / `apartment-seed.js` | May write sample data. |
| `node dist/scripts/ownership-seed.js` | May create the initial ownership assignment. Returns an error if the apartment already belongs to another owner. |
| `node dist/scripts/ownership-transfer.js` | May commit the transfer of `A101` to `homeowner_b`. |
| `node dist/scripts/demo-password-setup.js` | Sets hashes for demo accounts that have a null hash and preserves existing hashes. |
| `npx prisma migrate dev` | Changes the database structure according to the migrations. |

Use the type check and read scripts when getting reacquainted with the
project. A seed script can add records and does not restore the database
to its previous state.

## Read the Code in 15 Minutes

1. Read `docs/CURRENT_STATE.md` to understand the current status and identify the single next action.
2. Look at the four models in the schema and describe each in one sentence.
3. Follow one call from `ownership-transfer.ts` into `transferOwnership` and note the inputs, the guards, the two writes, and the result.
4. Close the source and describe the workflow from memory. Reopen the code for any step you cannot explain.
5. Run `npx tsc --noEmit` and make one small change where you left off.

Update the project status at the end of each session. Update this guide
when the behavior or structure changes. Record project changes and next
steps instead of copying the full conversation into the guide.
