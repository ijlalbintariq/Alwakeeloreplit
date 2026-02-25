# Al Wakeelo - AI Legal Assistant

## Overview

Al Wakeelo is an AI-powered Pakistani legal assistant web application. It provides a chat-based interface where authenticated users can consult with an AI legal advisor (powered by Google Gemini), search Pakistani judgments and statutes, draft legal documents and contracts, manage conversation threads, and upload/organize case documents. The application targets Pakistani lawyers and legal professionals, with features like case law citation search, statute lookup, contract template drafting, and a knowledge vault synced from a GitHub repository of legal texts. It includes subscription tiers (free/pro/enterprise) with usage limits, an admin panel for user and content management, and conversation sharing via unique tokens.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Monorepo Structure
The project uses a three-directory monorepo pattern:
- **`client/`** — React single-page application (frontend)
- **`server/`** — Express.js API server (backend)
- **`shared/`** — Shared TypeScript types, schemas, and route definitions used by both client and server

### Frontend Architecture
- **Framework**: React with TypeScript, bundled by Vite
- **Routing**: Wouter (lightweight client-side router, NOT React Router)
- **State Management**: TanStack React Query for server state; no global client state library
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives with Tailwind CSS
- **Styling**: Tailwind CSS with CSS variables for theming (dark-first design, amber/gold accent color). Fonts: "Playfair Display" for headings (serif, italic), "Inter" for body text
- **PWA Support**: Service worker (`sw.js`), manifest.json, and splash screen for installable web app experience
- **Key Pages**: Landing (`/`), Auth (`/auth`), Dashboard (`/dashboard`), Chat/Al Wakeelo Engine (`/al-wakeelo`), Judgment Search (`/judgment-search`), Statute Search (`/statute-search`), Legal Drafting (`/legal-drafting`), Contract Drafting (`/contract-drafting`), Case Documents (`/case-documents`), Bookmarks (`/bookmarks`), History (`/history`), Knowledge Vault (`/knowledge-vault`), Admin Panel (`/admin`), User Panel (`/user-panel`), Admin Setup (`/admin-setup`), Forgot/Reset Password, Shared Conversation (`/shared/:token`)
- **Auth Hook**: `useAuth()` queries `/api/auth/user` — if 401, user is not authenticated. Login/register via `/auth` page with email/password + optional Google OAuth
- **Markdown Rendering**: AI responses rendered via `react-markdown` + `remark-gfm` with the `LegalMarkdown` component. Reference cards parsed from ```references JSON blocks in AI output
- **Audio/Voice**: Replit audio integration utilities exist in `client/replit_integrations/audio/` for potential voice chat features

### Backend Architecture
- **Framework**: Express.js with TypeScript, run via `tsx` in development
- **Build**: Custom build script (`script/build.ts`) using esbuild for server and Vite for client. Production output goes to `dist/`
- **API Pattern**: RESTful JSON API under `/api/*`. Route definitions shared between client and server via `shared/routes.ts` with Zod validation
- **Authentication**: Session-based auth using `express-session` with `connect-pg-simple` for PostgreSQL session storage. Supports email/password (bcryptjs hashing) and Google OAuth. Password reset via email (Resend API). Sessions stored in `sessions` table (mandatory, do not drop)
- **AI Integration (Multi-Provider)**: Three AI providers are used:
  1. **OpenRouter** (`server/openrouter.ts`) — Default for all Standard mode AI calls (chat, search, drafting, summaries). Uses OpenAI-compatible SDK at `openrouter.ai/api/v1`. Default model: `google/gemini-2.0-flash-001`. Requires `OPENROUTER_API_KEY`. Falls back to Google Gemini flash if OpenRouter is unavailable.
  2. **Google Gemini** (`@google/genai` SDK) — Used for Turbo mode (`gemini-3-pro-preview`) for Pro/Enterprise users. Requires `GOOGLE_API_KEY`. Also used as fallback when OpenRouter is unavailable.
  3. **Moonshot AI (Kimi K2.5)** (`server/apex-ai.ts`) — Apex-branded models for Pro/Enterprise users. Requires `MOONSHOT_API_KEY`.
- **Standard Mode**: Routes through OpenRouter (`callStandardAI()` / `callStandardAISimple()` helper functions in `server/routes.ts`). Automatically falls back to Gemini flash if `OPENROUTER_API_KEY` is not set
- **Turbo Mode**: Chat accepts optional `turbo: true` flag. Uses `gemini-3-pro-preview` directly via Google Gemini SDK. Falls back to OpenRouter on quota errors. Frontend shows Standard vs Pro mode toggle
- **Token/Cost Tracking**: Backend estimates token usage and cost per API call, stored in `usage_tracking` table. Tier-based monthly limits enforced
- **Conversation Sharing**: Threads have optional `shareToken` column. POST `/api/threads/:id/share` generates a 32-char hex token. GET `/api/shared/:token` returns public conversation data (no auth required)
- **Reference Cards**: AI responses include a ```references JSON block with structured law/judgment references. Frontend parses via `parseReferences()` in `client/src/components/reference-cards.tsx`
- **GitHub Knowledge Sync**: `server/github-sync.ts` fetches .txt legal documents from the GitHub repo `ijlalbintariq/law` at startup and stores them in the `github_knowledge` table. Used as context for AI responses
- **Apex AI (Kimi K2.5)**: Alternative AI engine via Moonshot API (`server/apex-ai.ts`). Branded models: Apex (Pro tier, instant mode), Apex Pro (Enterprise, thinking mode), Apex Agent (Enterprise, agent mode). Frontend model selector in chat page with emerald green theme. Requires `MOONSHOT_API_KEY`
- **Auto Case Law Extraction**: `server/auto-extract-caselaw.ts` uses NLP regex-based extraction of structured case law entries from synced legal documents and stores them in the `case_law` table. Tracks source document via `sourceDocId`, `sourceType`, `sourceFilename` columns
- **Case Law Source Linking**: Case law entries link back to their source documents (github/admin/statute/user). API endpoints: `GET /api/case-law/lookup?citation=...` and `GET /api/case-law/:id/source`. Frontend: judgment reference popups in chat show "Open Case Law Document" button that opens a full PDF-style document viewer (`client/src/components/document-viewer.tsx`); judgment-view page also has "Open Case Law Document" button. Backfill script (`server/backfill-caselaw-sources.ts`) links existing case law entries to their source GitHub/admin docs by matching citations
- **File Upload**: Multer for file handling. PDF text extraction via `unpdf`, DOCX via `mammoth`
- **Admin Features**: Admin panel with user management, system stats, knowledge document management, cost analytics. First-user admin claim via `/api/admin/setup`
- **Dev Server**: Vite dev server integrated as middleware in development mode (via `server/vite.ts`). In production, static files served from `dist/public`

### Database
- **Database**: PostgreSQL (required, provisioned via Replit)
- **ORM**: Drizzle ORM with `drizzle-zod` for schema-to-validation integration
- **Migrations**: Drizzle Kit with `drizzle-kit push` command for schema sync
- **Schema Location**: `shared/schema.ts` (main schema) and `shared/models/auth.ts` (auth-specific tables)
- **Key Tables**:
  - `users` — User profiles (varchar UUID ID, email, name, profile image, passwordHash, authProvider, subscriptionTier: free/pro/enterprise, isAdmin flag)
  - `sessions` — Session storage for express-session with connect-pg-simple (mandatory, do not drop)
  - `password_reset_tokens` — Token-based password reset flow
  - `threads` — Chat conversation threads (belongs to user, optional shareToken)
  - `messages` — Chat messages within threads (role: user/assistant/system)
  - `documents` — Uploaded legal documents with optional AI summaries
  - `bookmarks` — Saved legal advice/drafts/contracts by users
  - `search_history` — User search queries (judgment/statute/chat/draft/contract types)
  - `statutes` — Pakistani statutes database (PPC, CrPC, CPC sections)
  - `case_law` — Pakistani case law database (citations, courts, summaries, keywords, sourceDocId, sourceType, sourceFilename)
  - `github_knowledge` — Synced legal documents from GitHub repository (auto-populated on startup)
  - `query_cache` — Cached AI query results for performance
  - `usage_tracking` — Per-user API usage tracking with cost estimation
  - `admin_knowledge` — Admin-uploaded knowledge documents
  - `statute_documents` — Statute-related document storage

## External Dependencies

### Required Environment Variables
- `DATABASE_URL` — PostgreSQL connection string (required, provisioned by Replit)
- `GOOGLE_API_KEY` — Google Gemini API key for AI features (required for core functionality)
- `SESSION_SECRET` — Secret for express-session (should be set for production)
- `RESEND_API_KEY` — Resend email API key (optional, for password reset emails)
- `FROM_EMAIL` — Sender email for password reset (optional, defaults to Resend sandbox)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Google OAuth credentials (optional, for Google sign-in)
- `MOONSHOT_API_KEY` — Moonshot API key for Apex AI (Kimi K2.5) models (optional, for Pro/Enterprise users)
- `OPENROUTER_API_KEY` — OpenRouter API key for Standard mode AI calls (recommended, falls back to Gemini flash if not set)

### Third-Party Services
- **OpenRouter** (`server/openrouter.ts`) — Primary AI router for Standard mode. Uses OpenAI-compatible API at `openrouter.ai/api/v1`. Default model: `google/gemini-2.0-flash-001`. Falls back to Google Gemini flash if unavailable
- **Google Gemini AI** (`@google/genai`) — Used for Turbo/Pro mode (`gemini-3-pro-preview`) and as fallback when OpenRouter is unavailable. Also used for auto case law extraction
- **GitHub API** — Public API used to fetch legal documents from `ijlalbintariq/law` repository for knowledge base sync (no auth required)
- **Resend** — Email delivery service for password reset emails (optional)
- **Moonshot AI (Kimi K2.5)** — Alternative AI engine for Apex-branded models via OpenAI-compatible API at `api.moonshot.ai/v1`. Requires `MOONSHOT_API_KEY`
- **Google OAuth** — Optional social login via Passport.js

### Key NPM Packages
- `drizzle-orm` + `drizzle-kit` — Database ORM and migration tooling for PostgreSQL
- `express-session` + `connect-pg-simple` — Session management with PostgreSQL store
- `bcryptjs` — Password hashing
- `passport` + `passport-local` — Authentication strategies
- `multer` — File upload handling
- `unpdf` — PDF text extraction
- `mammoth` — DOCX text extraction
- `react-markdown` + `remark-gfm` — Markdown rendering for AI responses
- `wouter` — Client-side routing (NOT React Router)
- `@tanstack/react-query` — Server state management
- `framer-motion` — UI animations
- `zod` — Runtime validation shared between client and server