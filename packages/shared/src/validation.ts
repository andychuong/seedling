import { z } from 'zod';

export const schemaFormatSchema = z.enum([
  'sql',
  'prisma',
  'typescript',
  'json-schema',
  'drizzle',
  'typeorm',
  'natural-language',
]);

export const outputFormatSchema = z.enum([
  'sql',
  'json',
  'typescript',
  'csv',
  'prisma-seed',
]);

export const generateRequestSchema = z.object({
  schema: z.string().min(1, 'Schema is required'),
  schemaFormat: schemaFormatSchema.optional(),
  config: z.object({
    counts: z.record(z.string(), z.number().int().positive()).optional(),
    context: z.string().optional(),
    locale: z.string().default('en-US'),
    includeEdgeCases: z.boolean().default(false),
    outputFormat: outputFormatSchema.default('sql'),
    seed: z.number().int().optional(),
  }),
});

export const refineRequestSchema = z.object({
  generationId: z.string().min(1, 'Generation ID is required'),
  messages: z.array(
    z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string(),
    })
  ),
  config: z
    .object({
      counts: z.record(z.string(), z.number().int().positive()).optional(),
      context: z.string().optional(),
      locale: z.string().optional(),
      includeEdgeCases: z.boolean().optional(),
      outputFormat: outputFormatSchema.optional(),
      seed: z.number().int().optional(),
    })
    .optional(),
});

export const parseSchemaRequestSchema = z.object({
  schema: z.string().min(1, 'Schema is required'),
  format: schemaFormatSchema.optional(),
});

export const repoScanRequestSchema = z.object({
  url: z.string().url('Invalid repository URL'),
  branch: z.string().optional(),
  accessToken: z.string().optional(),
});

export const repoFetchRequestSchema = z.object({
  url: z.string().url('Invalid repository URL'),
  branch: z.string().optional(),
  path: z.string().min(1, 'File path is required'),
  accessToken: z.string().optional(),
});

export type GenerateRequestInput = z.infer<typeof generateRequestSchema>;
export type RefineRequestInput = z.infer<typeof refineRequestSchema>;
export type ParseSchemaRequestInput = z.infer<typeof parseSchemaRequestSchema>;
export type RepoScanRequestInput = z.infer<typeof repoScanRequestSchema>;
export type RepoFetchRequestInput = z.infer<typeof repoFetchRequestSchema>;
