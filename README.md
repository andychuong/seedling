# Seedling

AI-powered seed data generation tool that creates realistic, contextually appropriate test data from your database schema.

## Features

- **Schema Auto-Detection** - Paste SQL DDL, Prisma, TypeScript interfaces, or JSON Schema
- **Context-Aware Generation** - Data reflects your business domain (e-commerce, healthcare, social, etc.)
- **Referential Integrity** - Foreign keys always valid, relationships make sense
- **Multiple Output Formats** - SQL, JSON, TypeScript, CSV, Prisma Seed
- **Real-Time Streaming** - Watch data generate in real-time
- **Chat Refinement** - Iterate on output via conversation
- **Dark/Light Mode** - Comfortable viewing in any environment

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- Anthropic API key

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/seedling.git
cd seedling

# Install dependencies
pnpm install

# Set up environment variables
cp apps/api/.env.example apps/api/.env
# Edit apps/api/.env and add your ANTHROPIC_API_KEY
```

### Development

```bash
# Start both frontend and backend
pnpm dev

# Or run individually
pnpm --filter @seedling/api dev    # API on http://localhost:3001
pnpm --filter @seedling/web dev    # Web on http://localhost:5173
```

### Build

```bash
pnpm build
```

## Project Structure

```
seedling/
├── apps/
│   ├── api/                 # Express backend
│   │   ├── src/
│   │   │   ├── routes/      # API endpoints
│   │   │   └── services/    # Business logic
│   │   └── package.json
│   │
│   └── web/                 # React frontend
│       ├── src/
│       │   ├── components/  # UI components
│       │   ├── pages/       # Page components
│       │   ├── stores/      # Zustand stores
│       │   └── lib/         # API client
│       └── package.json
│
├── packages/
│   └── shared/              # Shared types & validation
│
├── pnpm-workspace.yaml
└── turbo.json
```

## Supported Schema Formats

| Format | Detection Pattern | Example |
|--------|-------------------|---------|
| SQL DDL | `CREATE TABLE` | `CREATE TABLE users (...)` |
| Prisma | `model X {` | `model User { id Int @id }` |
| TypeScript | `interface X {` | `interface User { id: number }` |
| JSON Schema | `"type": "object"` | `{ "type": "object", ... }` |
| Drizzle | `pgTable(` | `export const users = pgTable(...)` |
| TypeORM | `@Entity()` | `@Entity() class User {...}` |

## API Endpoints

### Generate Seed Data
```
POST /api/generate
Content-Type: application/json

{
  "schema": "CREATE TABLE users (...)",
  "config": {
    "counts": { "users": 25 },
    "context": "e-commerce platform",
    "outputFormat": "sql"
  }
}
```
Response: Server-Sent Events (SSE) stream

### Refine Generation
```
POST /api/generate/refine
Content-Type: application/json

{
  "generationId": "uuid",
  "messages": [{ "role": "user", "content": "Make emails more realistic" }]
}
```

### Parse Schema
```
POST /api/schema/parse
Content-Type: application/json

{
  "schema": "model User { id Int @id }"
}
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, TailwindCSS |
| State | Zustand, TanStack Query |
| Backend | Express.js, TypeScript |
| AI | Vercel AI SDK, Anthropic Claude |
| Monorepo | pnpm workspaces, Turborepo |

## Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `ANTHROPIC_API_KEY` | Your Anthropic API key | Yes |
| `PORT` | API server port (default: 3001) | No |
| `CORS_ORIGIN` | Allowed origins (default: http://localhost:5173) | No |

## License

MIT
