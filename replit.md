# Dealer Pro - Rotation Management System

## Overview

Dealer Pro is a casino dealer rotation and attendance management system built for Korean gaming establishments. The application provides:

- **Admin Dashboard**: Visual rotation board for scheduling dealers across tables by time slots, dealer management, and SOS alert monitoring
- **Dealer Dashboard**: Personal schedule view, check-in/check-out functionality, and emergency SOS button
- **Work Logging**: Time tracking with hourly rate calculations for payroll

The system uses a modern full-stack TypeScript architecture with React frontend and Express backend, connected to PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, bundled via Vite
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: 
  - Zustand with persist middleware for auth state
  - TanStack Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens for premium dark/blue palette
- **Fonts**: Noto Sans KR (Korean body text) + Outfit (display headings)

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript compiled with tsx for development
- **API Pattern**: REST endpoints defined in `shared/routes.ts` with Zod schemas for validation
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Build**: esbuild for production server bundle, Vite for client

### Data Storage
- **Database**: PostgreSQL (connection via `DATABASE_URL` environment variable)
- **Schema Location**: `shared/schema.ts` using Drizzle table definitions
- **Migrations**: Generated to `./migrations` folder via `drizzle-kit push`

### Key Data Models
1. **Users**: Dealers and admins with role-based access, hourly rates
2. **Schedules**: Daily rotation grids stored as JSONB (date → time slots → dealer assignments)
3. **WorkLogs**: Check-in/check-out timestamps with calculated hours and pay
4. **Alerts**: SOS notifications from dealers with pending/resolved status

### Authentication
- Simple username-based login for MVP (no password verification in current implementation)
- Client-side auth state persisted via Zustand to localStorage
- Role-based routing: admins access `/admin/*`, dealers access `/dashboard`

### API Structure
Routes are defined declaratively in `shared/routes.ts` with:
- Path patterns with typed parameters
- Zod input/output schemas
- HTTP method specifications

Server implements these in `server/routes.ts` using the storage interface.

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, requires `DATABASE_URL` environment variable
- **connect-pg-simple**: Session storage (available but session auth not fully implemented)

### UI Libraries
- **Radix UI**: Full primitive component suite (dialogs, menus, forms, etc.)
- **Recharts**: Data visualization for work hours charts
- **date-fns**: Date formatting with Korean locale support
- **Embla Carousel**: Carousel components
- **Vaul**: Drawer component
- **cmdk**: Command palette component

### Development Tools
- **Vite**: Development server with HMR
- **Drizzle Kit**: Database migrations and schema management
- **esbuild**: Production build bundling

### Replit-Specific
- `@replit/vite-plugin-runtime-error-modal`: Error overlay in development
- `@replit/vite-plugin-cartographer`: Development tooling
- `@replit/vite-plugin-dev-banner`: Development environment indicator