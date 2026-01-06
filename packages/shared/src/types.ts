// Schema Input Types
export type SchemaFormat =
  | 'sql'
  | 'prisma'
  | 'typescript'
  | 'json-schema'
  | 'drizzle'
  | 'typeorm'
  | 'natural-language';

export type ColumnType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'decimal'
  | 'json'
  | 'uuid';

export type Column = {
  name: string;
  type: ColumnType;
  nullable: boolean;
  unique: boolean;
  primaryKey: boolean;
  default?: string;
};

export type Relationship = {
  type: 'one-to-many' | 'many-to-many' | 'one-to-one';
  fromColumn: string;
  toTable: string;
  toColumn: string;
};

export type Table = {
  name: string;
  columns: Column[];
  relationships: Relationship[];
};

export type Schema = {
  tables: Table[];
  rawInput: string;
  detectedFormat: SchemaFormat;
};

// Generation Configuration
export type OutputFormat = 'sql' | 'json' | 'typescript' | 'csv' | 'prisma-seed';

export type GenerationConfig = {
  counts: Record<string, number>;
  context?: string;
  locale: string;
  includeEdgeCases: boolean;
  outputFormat: OutputFormat;
  seed?: number;
};

// Git Repository Input
export type GitRepoInput = {
  url: string;
  branch?: string;
  path?: string;
  accessToken?: string;
};

export type DetectedSchemaFile = {
  path: string;
  schemaType: SchemaFormat;
  preview: string;
};

export type RepoScanResult = {
  files: DetectedSchemaFile[];
  suggested: string | null;
};

// Generation Output
export type TableResult = {
  name: string;
  recordCount: number;
};

export type GenerationResult = {
  data: string;
  tables: TableResult[];
  warnings: string[];
  generationId: string;
};

// API Request/Response Types
export type GenerateRequest = {
  schema: string;
  schemaFormat?: SchemaFormat;
  config: {
    counts?: Record<string, number>;
    context?: string;
    locale?: string;
    includeEdgeCases?: boolean;
    outputFormat?: OutputFormat;
    seed?: number;
  };
};

export type RefineRequest = {
  generationId: string;
  messages: {
    role: 'user' | 'assistant';
    content: string;
  }[];
  config?: Partial<GenerationConfig>;
};

export type ParseSchemaRequest = {
  schema: string;
  format?: SchemaFormat;
};

export type ParseSchemaResponse = {
  detected: SchemaFormat;
  normalized: Schema;
  warnings: string[];
};

export type RepoScanRequest = {
  url: string;
  branch?: string;
  accessToken?: string;
};

export type RepoFetchRequest = {
  url: string;
  branch?: string;
  path: string;
  accessToken?: string;
};

export type RepoFetchResponse = {
  content: string;
  schemaType: SchemaFormat;
};
