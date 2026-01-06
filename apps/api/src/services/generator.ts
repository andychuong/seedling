import { createAnthropic } from '@ai-sdk/anthropic';
import { streamText } from 'ai';
import type { Schema, GenerationConfig, OutputFormat } from '@seedling/shared';

const anthropic = createAnthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

function buildSystemPrompt(schema: Schema, config: GenerationConfig): string {
  const formatInstructions: Record<OutputFormat, string> = {
    sql: 'Generate SQL INSERT statements. Use standard SQL syntax compatible with PostgreSQL.',
    json: 'Generate a JSON object with table names as keys and arrays of records as values.',
    typescript: 'Generate TypeScript const declarations with as const assertions for type safety.',
    csv: 'Generate CSV format with headers. Separate tables with comments.',
    'prisma-seed': 'Generate a Prisma seed file using prisma.createMany() for each table.',
  };

  const tableDescriptions = schema.tables
    .map((t) => {
      const cols = t.columns.map((c) => `${c.name}: ${c.type}${c.nullable ? '?' : ''}${c.primaryKey ? ' (PK)' : ''}`).join(', ');
      const rels = t.relationships.map((r) => `${r.fromColumn} -> ${r.toTable}.${r.toColumn}`).join(', ');
      return `- ${t.name}: { ${cols} }${rels ? ` Relations: ${rels}` : ''}`;
    })
    .join('\n');

  const countInstructions = Object.entries(config.counts)
    .map(([table, count]) => `- ${table}: ${count} records`)
    .join('\n');

  return `You are Seedling, an AI assistant that generates realistic seed data for databases.

## Your Task
Generate seed data for the following schema in ${config.outputFormat.toUpperCase()} format.

## Schema
${schema.tables.length > 0 ? tableDescriptions : 'Parse the following raw schema:\n' + schema.rawInput}

## Record Counts
${countInstructions || 'Generate a reasonable number of records (10-25 per table)'}

## Context
${config.context || 'General purpose application data'}

## Requirements
1. ${formatInstructions[config.outputFormat]}
2. Maintain referential integrity - foreign keys must reference existing records
3. Generate realistic, contextually appropriate data (not lorem ipsum)
4. Use locale: ${config.locale}
${config.includeEdgeCases ? '5. Include edge cases: null values (where nullable), empty strings, unicode characters, boundary values' : ''}
${config.seed !== undefined ? `6. Use seed ${config.seed} for reproducibility (mention this in output)` : ''}

## Output Format
- Output ONLY the seed data, no explanations
- Start immediately with the data
- Ensure valid syntax that can be directly used`;
}

export async function generateSeedData(
  schema: Schema,
  config: GenerationConfig,
  onChunk?: (chunk: string) => void
): Promise<string> {
  const systemPrompt = buildSystemPrompt(schema, config);

  const result = streamText({
    model: anthropic('claude-sonnet-4-20250514'),
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Generate ${config.outputFormat} seed data for this schema now.`,
      },
    ],
    maxTokens: 8192,
  });

  let fullText = '';

  for await (const chunk of result.textStream) {
    fullText += chunk;
    onChunk?.(chunk);
  }

  return fullText;
}

export async function refineSeedData(
  schema: Schema,
  config: GenerationConfig,
  previousOutput: string,
  refinementRequest: string,
  onChunk?: (chunk: string) => void
): Promise<string> {
  const systemPrompt = buildSystemPrompt(schema, config);

  const result = streamText({
    model: anthropic('claude-sonnet-4-20250514'),
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Generate ${config.outputFormat} seed data for this schema.`,
      },
      {
        role: 'assistant',
        content: previousOutput,
      },
      {
        role: 'user',
        content: `Please refine the seed data: ${refinementRequest}`,
      },
    ],
    maxTokens: 8192,
  });

  let fullText = '';

  for await (const chunk of result.textStream) {
    fullText += chunk;
    onChunk?.(chunk);
  }

  return fullText;
}
