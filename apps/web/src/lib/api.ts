import type { GenerateRequest, ParseSchemaResponse, OutputFormat } from '@seedling/shared';

const API_BASE = '/api';

export async function parseSchema(schema: string): Promise<ParseSchemaResponse> {
  const response = await fetch(`${API_BASE}/schema/parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ schema }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to parse schema');
  }

  return response.json();
}

export interface GenerateOptions {
  schema: string;
  counts?: Record<string, number>;
  context?: string;
  outputFormat?: OutputFormat;
  includeEdgeCases?: boolean;
  onChunk: (chunk: string) => void;
  onMetadata: (metadata: {
    generationId: string;
    tables: string[];
    warnings: string[];
  }) => void;
  onComplete: (data: { generationId: string }) => void;
  onError: (error: string) => void;
}

export async function generateSeedData(options: GenerateOptions): Promise<void> {
  const request: GenerateRequest = {
    schema: options.schema,
    config: {
      counts: options.counts,
      context: options.context,
      outputFormat: options.outputFormat || 'sql',
      includeEdgeCases: options.includeEdgeCases || false,
    },
  };

  const response = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to generate seed data');
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('No response body');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          switch (data.type) {
            case 'metadata':
              options.onMetadata({
                generationId: data.generationId,
                tables: data.tables,
                warnings: data.warnings,
              });
              break;
            case 'chunk':
              options.onChunk(data.content);
              break;
            case 'complete':
              options.onComplete({ generationId: data.generationId });
              break;
            case 'error':
              options.onError(data.message);
              break;
          }
        } catch {
          // Ignore parse errors
        }
      }
    }
  }
}

export interface RefineOptions {
  generationId: string;
  message: string;
  onChunk: (chunk: string) => void;
  onComplete: (data: { generationId: string }) => void;
  onError: (error: string) => void;
}

export async function refineSeedData(options: RefineOptions): Promise<void> {
  const response = await fetch(`${API_BASE}/generate/refine`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      generationId: options.generationId,
      messages: [{ role: 'user', content: options.message }],
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to refine seed data');
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('No response body');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          switch (data.type) {
            case 'chunk':
              options.onChunk(data.content);
              break;
            case 'complete':
              options.onComplete({ generationId: data.generationId });
              break;
            case 'error':
              options.onError(data.message);
              break;
          }
        } catch {
          // Ignore parse errors
        }
      }
    }
  }
}
