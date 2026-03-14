# CourierPro Workspace

## Overview

CourierPro is a professional courier and logistics web application built as a pnpm monorepo using TypeScript. It includes a customer portal, admin dashboard, delivery agent portal, and public tracking page.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Auth**: Replit Auth (OpenID Connect)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui
- **State**: TanStack Query (React Query)
- **Routing**: wouter
- **Charts**: recharts

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080)
│   └── courier-app/        # React + Vite frontend (port via $PORT)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── replit-auth-web/    # Replit Auth React hook (useAuth)
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Application Pages

### Public
- `/` — Homepage with tracking search hero
- `/track` — Public shipment tracking by tracking number

### Customer (requires login)
- `/book` — Book a new shipment (3-step wizard)
- `/dashboard` — View my shipments list
- `/shipment/:id` — Shipment detail with event timeline, images, cancel
- `/profile` — Profile settings and saved addresses
- `/notifications` — Notification inbox

### Admin (role: admin)
- `/admin` — Dashboard with KPI stats
- `/admin/shipments` — Manage all shipments
- `/admin/users` — User management and role assignment
- `/admin/pricing` — Configure base pricing and multipliers
- `/admin/zones` — Delivery zone CRUD
- `/admin/analytics` — Reports with charts

### Agent (role: agent)
- `/agent` — Assigned deliveries, status updates, proof upload

## Auth

Uses Replit Auth (OIDC). Frontend: `import { useAuth } from "@workspace/replit-auth-web"`. Backend: session via Express sessions + `authMiddleware`. User profiles are stored in `userProfilesTable` linked to Replit's `usersTable` via `replitId`.

## Database Schema (lib/db/src/schema/)

- `users` — Replit auth users (varchar ID)
- `userProfiles` — Extended profile with role (customer/staff/agent/admin)
- `shipments` — Core shipment records with pricing, addresses, status
- `shipmentEvents` — Tracking event history
- `deliveryZones` — Geographic pricing zones (5 seeded)
- `pricingConfig` — Base pricing config (seeded)
- `savedAddresses` — Customer saved addresses
- `notifications` — User notifications

## API

OpenAPI spec at `lib/api-spec/openapi.yaml`. Run codegen:
```
pnpm --filter @workspace/api-spec run codegen
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` with `composite: true`. Always typecheck from root:
```
pnpm run typecheck
```

## Key Scripts

- `pnpm --filter @workspace/api-server run dev` — Start API server
- `pnpm --filter @workspace/courier-app run dev` — Start frontend
- `pnpm --filter @workspace/db run push` — Push DB schema
- `pnpm --filter @workspace/scripts run seed` — Seed pricing and zones
- `pnpm --filter @workspace/api-spec run codegen` — Regenerate API client
