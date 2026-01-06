# Seedling - Task List

## Phase 1: MVP

### Monorepo Setup

- [x] Set up pnpm monorepo structure (pnpm-workspace.yaml, turbo.json, root package.json)
- [x] Create shared package with types and validation (packages/shared)

### Backend (apps/api)

- [x] Set up Express API app with TypeScript
- [x] Implement schema parsing service (auto-detect SQL, Prisma, TypeScript, JSON Schema)
- [x] Implement POST /api/schema/parse endpoint
- [x] Integrate Claude API with Vercel AI SDK for generation
- [x] Implement POST /api/generate endpoint with SSE streaming
- [x] Implement POST /api/generate/refine endpoint for chat refinement

### Frontend (apps/web)

- [x] Set up React web app with Vite and TailwindCSS
- [x] Build SchemaInput component with format detection
- [x] Build Landing Page with schema input and format badges
- [x] Build Generation Workspace with split-pane layout
- [x] Build TableConfig component for record count controls
- [x] Build CodeViewer component with syntax highlighting
- [x] Build ChatPanel component for refinements
- [x] Build FormatTabs component (SQL, JSON, TypeScript, CSV)
- [x] Implement copy/download functionality
- [x] Add TanStack Query for API data fetching
- [x] Implement streaming output display with Vercel AI SDK
- [x] Add dark/light mode theme toggle
- [x] Add error states and empty states UI
- [x] Add responsive design for tablet and mobile

### Deployment

- [ ] Configure deployment (Vercel for web, Railway for API)

---

## Phase 2: Enhanced Input

- [ ] Build GitHub Import Modal component
- [ ] Implement POST /api/repo/scan endpoint for GitHub scanning
- [ ] Implement POST /api/repo/fetch endpoint
- [ ] Add GitLab/Bitbucket support for repo scanning
- [ ] Add private repo support (OAuth or PAT)
- [ ] Add file upload support (.sql, .prisma, .ts files)
- [ ] Add schema history (save and reuse previous schemas)

---

## Phase 3: Multi-Client

- [ ] Build VS Code extension (apps/vscode)
- [ ] Add user accounts (save templates, history, preferences)
- [ ] Build CLI tool (`seedling generate --schema ./prisma/schema.prisma`)
- [ ] Add public API access for custom integrations

---

## Phase 4: Advanced

- [ ] Add team workspaces (shared templates and schemas)
- [ ] Add custom field generators (user-defined rules for specific columns)
- [ ] Add database direct connection (infer schema from live database)
- [ ] Add incremental generation (add data to existing seed files)
