# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Project: MedReminder

A full-stack medication reminder web app with:
- User login/registration (session-based auth with scrypt password hashing)
- Medication management (add, edit, delete with color labels)
- Reminder scheduling (per-day, per-time with sound alerts via Web Audio API)
- Health tracking (vitals logging: blood pressure, sugar, weight, etc.)
- Health report upload (base64 JSON, stored in DB)
- Caregiver access (share your data with another registered user)
- Dashboard with adherence tracking (bar chart + today's schedule)

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui, Wouter (routing), TanStack Query
- **Charts**: Recharts
- **Auth**: express-session + scrypt

## Artifacts

- `artifacts/api-server` — Express REST API (port via `PORT` env, default 8080)
- `artifacts/med-reminder` — React web frontend (Vite)
- `artifacts/mockup-sandbox` — Canvas/design preview server

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## DB Schema (lib/db/src/schema/)

- `users` — id, name, email, password (scrypt hash), role (patient|caregiver)
- `medications` — id, userId, name, dosage, unit, instructions, color, isActive
- `reminders` — id, medicationId, time (HH:MM), days (text[]), isActive, soundEnabled
- `medication_logs` — id, medicationId, reminderId, status, takenAt
- `health_records` — id, userId, type, value, unit, notes, recordedAt
- `reports` — id, userId, title, reportType, fileName, fileSize, mimeType, fileData (base64)
- `caregivers` — id, patientId, caregiverId

## Important Notes

- `lib/api-client-react/src/custom-fetch.ts` sets `credentials: 'include'` for all fetch calls (session cookies)
- File uploads use base64 JSON encoding (not multipart) to avoid Orval type issues
- Orval codegen fix: patched codegen script in `lib/api-spec/package.json` to handle conflicting exports

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
