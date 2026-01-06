# Product Requirements Document: Seedling

## Overview

Seedling is an AI-powered seed data generation tool that helps developers create realistic, contextually appropriate test data for their applications. Users provide their database schema and receive properly formatted seed data with maintained referential integrity.

---

## Problem Statement

Developers waste significant time creating test data manually or writing brittle faker scripts. Existing solutions produce generic, unrealistic data that doesn't reflect real-world usage patterns. Schema relationships are often ignored, leading to orphaned records and broken foreign keys.

---

## Target Users

- **Primary:** Full-stack developers building web applications
- **Secondary:** Backend engineers, QA engineers, database administrators
- **Tertiary:** Bootcamp students, developers learning new ORMs/databases

---

## Core Value Propositions

1. **Speed** — Generate hundreds of realistic records in seconds
2. **Context-aware** — Data reflects the business domain (e-commerce vs healthcare vs social)
3. **Referential integrity** — Foreign keys always valid, relationships make sense
4. **Format flexibility** — Output in SQL, JSON, TypeScript, Prisma seed files, etc.
5. **Iterative refinement** — Chat-based adjustments without starting over

---

## Product Components

### 1. Web Application (MVP)

React frontend + Express backend enabling schema input, configuration, and data generation.

### 2. VS Code Extension (Phase 2)

Right-click on schema files to generate seed data directly in the editor.

### 3. CLI Tool (Phase 3)

Command-line interface for CI/CD integration and scripting.

---

## Features

### Phase 1: MVP

| Feature | Priority | Description |
|---------|----------|-------------|
| Schema paste input | P0 | Paste SQL DDL, Prisma, TypeScript, or JSON Schema |
| Auto-detection | P0 | Detect schema format automatically |
| Generation config | P0 | Set record counts, output format, locale |
| Context/scenario | P0 | Natural language description of the domain |
| Streaming output | P0 | Real-time generation via Vercel AI SDK |
| Multiple output formats | P0 | SQL, JSON, TypeScript, CSV |
| Copy/download | P0 | Export generated data |
| Chat refinement | P1 | Iterate on output via conversation |
| Edge case toggle | P1 | Include nulls, boundary values, unicode |
| Deterministic seed | P2 | Reproducible output with seed value |

### Phase 2: Enhanced Input

| Feature | Priority | Description |
|---------|----------|-------------|
| GitHub repo scanning | P0 | Paste repo URL, auto-detect schema files |
| GitLab/Bitbucket support | P1 | Extend repo scanning to other providers |
| Private repo support | P1 | OAuth or PAT for private repositories |
| File upload | P1 | Upload .sql, .prisma, .ts files directly |
| Schema history | P2 | Save and reuse previous schemas |

### Phase 3: Multi-Client

| Feature | Priority | Description |
|---------|----------|-------------|
| VS Code extension | P0 | Generate from schema files in editor |
| User accounts | P1 | Save templates, history, preferences |
| CLI tool | P1 | `seedforge generate --schema ./prisma/schema.prisma` |
| API access | P2 | Public API for custom integrations |

### Phase 4: Advanced

| Feature | Priority | Description |
|---------|----------|-------------|
| Team workspaces | P1 | Shared templates and schemas |
| Custom field generators | P2 | User-defined rules for specific columns |
| Database direct connection | P2 | Infer schema from live database |
| Incremental generation | P2 | Add data to existing seed files |

---

## Technical Architecture

### System Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                           Clients                                │
├─────────────────┬─────────────────┬─────────────────────────────┤
│   React Web     │  VS Code Ext    │   CLI                       │
│   (Vercel)      │                 │                             │
└────────┬────────┴────────┬────────┴──────────────┬──────────────┘
         │                 │                       │
         └─────────────────┼───────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │     Express API        │
              │   (Railway / Render)   │
              ├────────────────────────┤
              │  • POST /api/generate  │
              │  • POST /api/refine    │
              │  • POST /api/schema    │
              │  • POST /api/repo      │
              └───────────┬────────────┘
                          │
            ┌─────────────┼─────────────┐
            │             │             │
            ▼             ▼             ▼
      ┌──────────┐ ┌───────────┐ ┌─────────────┐
      │ Claude   │ │ GitHub    │ │ Database    │
      │ API      │ │ API       │ │ (optional)  │
      └──────────┘ └───────────┘ └─────────────┘
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, TailwindCSS |
| State/Data fetching | TanStack Query |
| Backend | Express.js, TypeScript |
| AI Integration | Vercel AI SDK, Anthropic Claude |
| Repo Scanning | GitHub REST API (MVP), shallow clone (later) |
| Database | None for MVP; Supabase or Turso for accounts |
| Deployment | Vercel (web), Railway (API) |
| Monorepo | pnpm workspaces |

### Project Structure

```
seedling/
├── apps/
│   ├── web/                    # React frontend
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── pages/
│   │   │   └── lib/
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   ├── api/                    # Express backend
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   ├── prompts/
│   │   │   └── utils/
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── vscode/                 # VS Code extension (Phase 2)
│       └── ...
│
├── packages/
│   └── shared/                 # Shared types and utilities
│       ├── src/
│       │   ├── types.ts
│       │   └── validation.ts
│       └── package.json
│
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

---

## Data Models

### Schema Input (Normalized)

```typescript
type Schema = {
  tables: Table[];
  rawInput: string;
  detectedFormat: SchemaFormat;
}

type Table = {
  name: string;
  columns: Column[];
  relationships: Relationship[];
}

type Column = {
  name: string;
  type: ColumnType;
  nullable: boolean;
  unique: boolean;
  primaryKey: boolean;
  default?: string;
}

type ColumnType = 
  | 'string' 
  | 'number' 
  | 'boolean' 
  | 'date' 
  | 'datetime'
  | 'decimal' 
  | 'json' 
  | 'uuid';

type Relationship = {
  type: 'one-to-many' | 'many-to-many' | 'one-to-one';
  fromColumn: string;
  toTable: string;
  toColumn: string;
}

type SchemaFormat = 
  | 'sql' 
  | 'prisma' 
  | 'typescript' 
  | 'json-schema' 
  | 'natural-language';
```

### Generation Configuration

```typescript
type GenerationConfig = {
  counts: Record<string, number>;
  context?: string;
  locale: string;
  includeEdgeCases: boolean;
  outputFormat: OutputFormat;
  seed?: number;
}

type OutputFormat = 
  | 'sql'
  | 'json'
  | 'typescript'
  | 'csv'
  | 'prisma-seed';
```

### Git Repository Input

```typescript
type GitRepoInput = {
  url: string;
  branch?: string;
  path?: string;
  accessToken?: string;
}

type RepoScanResult = {
  files: DetectedSchemaFile[];
  suggested: string | null;
}

type DetectedSchemaFile = {
  path: string;
  schemaType: SchemaFormat;
  preview: string;
}
```

### Generation Output

```typescript
type GenerationResult = {
  data: string;
  tables: TableResult[];
  warnings: string[];
  generationId: string;
}

type TableResult = {
  name: string;
  recordCount: number;
}
```

---

## API Specification

### Base URL

- Development: `http://localhost:3001`
- Production: `https://api.seedling.dev`

### Endpoints

#### Generate Seed Data

```
POST /api/generate
```

**Request:**
```typescript
{
  schema: string;
  schemaFormat?: SchemaFormat;
  config: {
    counts?: Record<string, number>;
    context?: string;
    locale?: string;
    includeEdgeCases?: boolean;
    outputFormat?: OutputFormat;
    seed?: number;
  }
}
```

**Response:** Streamed text (SSE)

---

#### Refine Generation

```
POST /api/generate/refine
```

**Request:**
```typescript
{
  generationId: string;
  messages: {
    role: 'user' | 'assistant';
    content: string;
  }[];
  config?: Partial<GenerationConfig>;
}
```

**Response:** Streamed text (SSE)

---

#### Parse Schema

```
POST /api/schema/parse
```

**Request:**
```typescript
{
  schema: string;
  format?: SchemaFormat;
}
```

**Response:**
```typescript
{
  detected: SchemaFormat;
  normalized: Schema;
  warnings: string[];
}
```

---

#### Scan Repository

```
POST /api/repo/scan
```

**Request:**
```typescript
{
  url: string;
  branch?: string;
  accessToken?: string;
}
```

**Response:**
```typescript
{
  files: DetectedSchemaFile[];
  suggested: string | null;
}
```

---

#### Fetch File from Repository

```
POST /api/repo/fetch
```

**Request:**
```typescript
{
  url: string;
  branch?: string;
  path: string;
  accessToken?: string;
}
```

**Response:**
```typescript
{
  content: string;
  schemaType: SchemaFormat;
}
```

---

## User Flows

### Flow 1: Paste Schema and Generate

1. User lands on homepage
2. User pastes schema into text area
3. System auto-detects format, shows confirmation
4. User adjusts record counts and context (optional)
5. User clicks "Generate"
6. Data streams in real-time
7. User copies or downloads output

### Flow 2: Import from GitHub

1. User clicks "Import from GitHub"
2. User pastes repository URL
3. System scans repo, displays detected schema files
4. User selects desired file
5. System loads schema, continues to generation config
6. (Same as Flow 1 from step 4)

### Flow 3: Refine via Chat

1. User has generated data
2. User types refinement in chat: "Make emails more realistic"
3. System regenerates with context
4. User continues refining or exports

### Flow 4: VS Code Extension (Phase 2)

1. User opens schema file in VS Code
2. User right-clicks → "Generate Seed Data with Seedling"
3. Quick picker prompts for record counts
4. Extension calls API
5. Results written to new file or clipboard

---

## User Interface Design

### Design Principles

1. **Minimal friction** — Generate data in under 60 seconds from landing
2. **Familiar patterns** — Claude-like landing, Cursor-like workspace
3. **Progressive disclosure** — Simple by default, power features accessible
4. **Real-time feedback** — Streaming output, immediate validation

### Color Palette & Styling

| Element | Style |
|---------|-------|
| Primary | Green accent (growth/seedling theme) |
| Background | Light: white / Dark: near-black |
| Typography | Inter or system font stack |
| Code | JetBrains Mono or Fira Code |
| Borders | Subtle, rounded corners (8px) |

### Screen 1: Landing Page

Clean, centered layout inspired by Claude's chat interface.

```
┌─────────────────────────────────────────────────────────────────┐
│  [Logo] Seedling                              [GitHub] [Theme]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│                                                                 │
│                                                                 │
│                          🌱 Seedling                            │
│                                                                 │
│                 Generate realistic seed data                    │
│                     from your schema                            │
│                                                                 │
│                                                                 │
│     ┌─────────────────────────────────────────────────────┐     │
│     │                                                     │     │
│     │  Paste your schema or describe your data models...  │     │
│     │                                                     │     │
│     │                                                     │     │
│     │                                                     │     │
│     │                                                     │     │
│     └─────────────────────────────────────────────────────┘     │
│                                                                 │
│              [Import from GitHub]    [Upload File]              │
│                                                                 │
│                                                                 │
│     ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐         │
│     │  SQL    │  │ Prisma  │  │ TypeScript│ │ Drizzle │         │
│     └─────────┘  └─────────┘  └─────────┘  └─────────┘         │
│                       Supported formats                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Components:**

- **Header:** Logo, GitHub link, dark/light mode toggle
- **Hero:** App name, tagline, seedling icon
- **Input area:** Large textarea with placeholder, auto-resizing
- **Secondary actions:** GitHub import and file upload buttons
- **Format badges:** Show supported schema types

**Interactions:**

- Textarea expands as user types
- Schema format auto-detected, badge highlights
- Submit on Cmd/Ctrl+Enter or button click
- Drag-and-drop file support on textarea

---

### Screen 2: Generation Workspace

Split-pane layout inspired by Cursor, with chat/config on left and output on right.

```
┌─────────────────────────────────────────────────────────────────┐
│  [Logo] Seedling          [New] [History]     [GitHub] [Theme]  │
├───────────────────────────┬─────────────────────────────────────┤
│                           │                                     │
│  Schema                   │  Output                    [Copy]   │
│  ┌─────────────────────┐  │  ┌───────────────────────────────┐  │
│  │ ✓ Prisma detected   │  │  │ -- users                      │  │
│  │                     │  │  │ INSERT INTO users (id, email, │  │
│  │ model User {        │  │  │   name, created_at)           │  │
│  │   id Int @id        │  │  │ VALUES                        │  │
│  │   email String      │  │  │   (1, 'alex@gmail.com',       │  │
│  │   ...               │  │  │    'Alex Chen', '2024-03-...' │  │
│  │ }                   │  │  │   (2, 'maria@outlook.com',    │  │
│  └─────────────────────┘  │  │    'Maria Santos', '2024-01.. │  │
│                           │  │   ...                         │  │
│  Configuration            │  │                               │  │
│  ┌─────────────────────┐  │  │ -- products                   │  │
│  │ Tables:             │  │  │ INSERT INTO products ...      │  │
│  │ ├ users      [25 ▾] │  │  │                               │  │
│  │ ├ products   [50 ▾] │  │  │                               │  │
│  │ └ orders    [100 ▾] │  │  │                               │  │
│  │                     │  │  │                               │  │
│  │ Context:            │  │  └───────────────────────────────┘  │
│  │ [outdoor camping.. ]│  │                                     │
│  │                     │  │  ┌─────┬─────┬─────┬──────────────┐ │
│  │ ☐ Include edge cases│  │  │ SQL │JSON │ TS  │ Prisma Seed  │ │
│  │ ☐ Deterministic     │  │  └─────┴─────┴─────┴──────────────┘ │
│  └─────────────────────┘  │                                     │
│                           │           [Download]                │
│  Chat                     │                                     │
│  ┌─────────────────────┐  ├─────────────────────────────────────┤
│  │ You: Make the       │  │  Tables generated:                  │
│  │ prices more         │  │  ✓ users (25 records)               │
│  │ realistic, $50-200  │  │  ✓ products (50 records)            │
│  │                     │  │  ✓ orders (100 records)             │
│  │ Seedling: Updated   │  │                                     │
│  │ prices to range...  │  │  ⚠ 2 warnings                       │
│  └─────────────────────┘  │                                     │
│  ┌─────────────────────┐  │                                     │
│  │ Refine your data... │  │                                     │
│  └─────────────────────┘  │                                     │
│           [Send]          │                                     │
└───────────────────────────┴─────────────────────────────────────┘
```

**Left Panel - Chat & Config:**

- **Schema preview:** Collapsed view of input schema with detected format badge
- **Table config:** Expandable list with record count dropdowns (10, 25, 50, 100, 500, 1000)
- **Context input:** Text field for domain/scenario description
- **Options:** Edge cases toggle, deterministic seed checkbox
- **Chat history:** Scrollable conversation for refinements
- **Chat input:** Text field with send button

**Right Panel - Output:**

- **Code viewer:** Syntax-highlighted, scrollable output
- **Format tabs:** Switch between SQL, JSON, TypeScript, Prisma Seed
- **Actions:** Copy button (top right), Download button (bottom)
- **Status bar:** Record counts, warnings (expandable)

**Interactions:**

- Left panel resizable (drag handle)
- Output streams in real-time during generation
- Format switch regenerates output (client-side transform if possible)
- Chat refinements trigger partial regeneration
- Keyboard shortcuts: Cmd+Enter to send, Cmd+C to copy output

---

### Screen 3: GitHub Import Modal

```
┌─────────────────────────────────────────────────────────────┐
│  Import from GitHub                                    [X]  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Repository URL                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ https://github.com/username/repo                    │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Branch (optional)                                          │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ main                                                │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│                              [Scan Repository]              │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Found 3 schema files:                                      │
│                                                             │
│  ◉ prisma/schema.prisma                    Prisma           │
│    User, Product, Order, Category                           │
│                                                             │
│  ○ src/types/database.ts                   TypeScript       │
│    Type definitions                                         │
│                                                             │
│  ○ migrations/001_init.sql                 SQL              │
│    Initial migration                                        │
│                                                             │
│                              [Import Selected]              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

### Screen 4: Empty/Error States

**No schema detected:**
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                     ¯\_(ツ)_/¯                              │
│                                                             │
│           Couldn't detect a schema format.                  │
│                                                             │
│     Try pasting a Prisma schema, SQL CREATE TABLE,          │
│     or TypeScript interfaces.                               │
│                                                             │
│                    [See Examples]                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Generation error:**
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                         ⚠️                                  │
│                                                             │
│              Something went wrong generating                │
│                     your seed data.                         │
│                                                             │
│     "Column 'user_id' references table 'users' which        │
│      was not found in schema"                               │
│                                                             │
│              [Try Again]  [Edit Schema]                     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

### Responsive Behavior

| Breakpoint | Layout |
|------------|--------|
| Desktop (>1024px) | Side-by-side split pane |
| Tablet (768-1024px) | Stacked with tabs (Config | Output) |
| Mobile (<768px) | Single column, collapsible sections |

---

### Component Library

Build with composable components:

| Component | Description |
|-----------|-------------|
| `SchemaInput` | Textarea with format detection badge |
| `TableConfig` | Collapsible table list with count controls |
| `ChatPanel` | Message history + input |
| `CodeViewer` | Syntax-highlighted output with copy |
| `FormatTabs` | Output format switcher |
| `ImportModal` | GitHub repo scanner |
| `StatusBar` | Generation stats and warnings |

---

## Non-Functional Requirements

### Performance

- Initial generation should begin streaming within 2 seconds
- Support schemas with up to 50 tables
- Generate up to 10,000 records per request

### Security

- Anthropic API training disabled via header or account setting
- Access tokens encrypted at rest (when stored)
- Private repo tokens never logged
- Rate limiting: 20 requests/minute per IP (unauthenticated)

### Reliability

- Graceful degradation if GitHub API is unavailable
- Retry logic for Claude API (3 attempts with backoff)
- Clear error messages for malformed schemas

### Privacy

- No schema data persisted without user account
- Session data cleared after 24 hours
- Option to delete all data on demand

---

## Success Metrics

### MVP Launch

| Metric | Target |
|--------|--------|
| Time to first generation | < 60 seconds from landing |
| Generation success rate | > 95% |
| User completes generation | > 70% of sessions |

### Growth Phase

| Metric | Target |
|--------|--------|
| Weekly active users | 500+ |
| Return user rate | > 40% |
| VS Code extension installs | 1,000+ |
| GitHub stars | 500+ |

---

## Open Questions

1. **Monetization** — Freemium with limits? Pay per generation? Subscription?
2. **Multi-database output** — Should we support MySQL vs PostgreSQL syntax differences?
3. **Schema versioning** — Handle migrations/multiple schema versions from one repo?
4. **Collaboration** — Real-time shared sessions for teams?

---

## Timeline

| Phase | Scope | Duration |
|-------|-------|----------|
| Phase 1 | MVP (paste, generate, export) | 2-3 weeks |
| Phase 2 | GitHub import, chat refinement, accounts | 2-3 weeks |
| Phase 3 | VS Code extension | 2 weeks |
| Phase 4 | CLI, advanced features | Ongoing |

---

## Appendix

### Supported Schema Formats

| Format | Detection Pattern | Example |
|--------|-------------------|---------|
| SQL DDL | `CREATE TABLE` | `CREATE TABLE users (...)` |
| Prisma | `model X {` | `model User { id Int @id }` |
| TypeScript | `interface X {` or `type X =` | `interface User { id: number }` |
| JSON Schema | `"type": "object"` | `{ "type": "object", "properties": {} }` |
| Drizzle | `export const X = pgTable` | `export const users = pgTable('users', {...})` |
| TypeORM | `@Entity()` | `@Entity() export class User {...}` |

### Output Format Examples

**SQL:**
```sql
INSERT INTO users (id, email, name) VALUES
(1, 'alex@example.com', 'Alex Rivera'),
(2, 'jordan@example.com', 'Jordan Smith');
```

**JSON:**
```json
{
  "users": [
    { "id": 1, "email": "alex@example.com", "name": "Alex Rivera" }
  ]
}
```

**TypeScript:**
```typescript
export const users = [
  { id: 1, email: 'alex@example.com', name: 'Alex Rivera' },
] as const;
```

**Prisma Seed:**
```typescript
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  await prisma.user.createMany({
    data: [
      { id: 1, email: 'alex@example.com', name: 'Alex Rivera' },
    ],
  });
}

main();
```
