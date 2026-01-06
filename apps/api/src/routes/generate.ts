import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { generateRequestSchema, refineRequestSchema } from '@seedling/shared';
import type { GenerationConfig } from '@seedling/shared';
import { parseSchema } from '../services/schemaParser.js';
import { generateSeedData, refineSeedData } from '../services/generator.js';

export const generateRouter = Router();

// In-memory store for generation sessions (would use Redis/DB in production)
const generationSessions = new Map<
  string,
  {
    schema: ReturnType<typeof parseSchema>['schema'];
    config: GenerationConfig;
    output: string;
    createdAt: Date;
  }
>();

// Clean up old sessions (24 hour TTL)
setInterval(() => {
  const now = new Date();
  for (const [id, session] of generationSessions) {
    if (now.getTime() - session.createdAt.getTime() > 24 * 60 * 60 * 1000) {
      generationSessions.delete(id);
    }
  }
}, 60 * 60 * 1000); // Run every hour

generateRouter.post('/', async (req, res) => {
  try {
    const validation = generateRequestSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation error',
        details: validation.error.flatten(),
      });
    }

    const { schema: schemaInput, schemaFormat, config: inputConfig } = validation.data;

    // Parse the schema
    const { schema, warnings } = parseSchema(schemaInput, schemaFormat);

    // Build generation config with defaults
    const config: GenerationConfig = {
      counts: inputConfig.counts || {},
      context: inputConfig.context,
      locale: inputConfig.locale || 'en-US',
      includeEdgeCases: inputConfig.includeEdgeCases || false,
      outputFormat: inputConfig.outputFormat || 'sql',
      seed: inputConfig.seed,
    };

    // Set default counts if not specified
    if (Object.keys(config.counts).length === 0) {
      for (const table of schema.tables) {
        config.counts[table.name] = 10;
      }
    }

    // Set up SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const generationId = uuidv4();

    // Send initial metadata
    res.write(
      `data: ${JSON.stringify({
        type: 'metadata',
        generationId,
        detected: schema.detectedFormat,
        tables: schema.tables.map((t) => t.name),
        warnings,
      })}\n\n`
    );

    let fullOutput = '';

    // Stream generation
    await generateSeedData(schema, config, (chunk) => {
      fullOutput += chunk;
      res.write(`data: ${JSON.stringify({ type: 'chunk', content: chunk })}\n\n`);
    });

    // Store session for refinement
    generationSessions.set(generationId, {
      schema,
      config,
      output: fullOutput,
      createdAt: new Date(),
    });

    // Send completion
    res.write(
      `data: ${JSON.stringify({
        type: 'complete',
        generationId,
        tables: schema.tables.map((t) => ({
          name: t.name,
          recordCount: config.counts[t.name] || 10,
        })),
      })}\n\n`
    );

    res.end();
  } catch (error) {
    console.error('Generation error:', error);

    // If headers already sent, send error as SSE
    if (res.headersSent) {
      res.write(
        `data: ${JSON.stringify({
          type: 'error',
          message: error instanceof Error ? error.message : 'Generation failed',
        })}\n\n`
      );
      res.end();
    } else {
      res.status(500).json({ error: 'Generation failed' });
    }
  }
});

generateRouter.post('/refine', async (req, res) => {
  try {
    const validation = refineRequestSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation error',
        details: validation.error.flatten(),
      });
    }

    const { generationId, messages, config: configOverrides } = validation.data;

    // Get the session
    const session = generationSessions.get(generationId);
    if (!session) {
      return res.status(404).json({ error: 'Generation session not found or expired' });
    }

    // Merge config overrides
    const config: GenerationConfig = {
      ...session.config,
      ...configOverrides,
    };

    // Get the last user message as the refinement request
    const lastUserMessage = messages.filter((m) => m.role === 'user').pop();
    if (!lastUserMessage) {
      return res.status(400).json({ error: 'No refinement request provided' });
    }

    // Set up SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const newGenerationId = uuidv4();

    res.write(
      `data: ${JSON.stringify({
        type: 'metadata',
        generationId: newGenerationId,
        previousGenerationId: generationId,
      })}\n\n`
    );

    let fullOutput = '';

    // Stream refined generation
    await refineSeedData(session.schema, config, session.output, lastUserMessage.content, (chunk) => {
      fullOutput += chunk;
      res.write(`data: ${JSON.stringify({ type: 'chunk', content: chunk })}\n\n`);
    });

    // Store new session
    generationSessions.set(newGenerationId, {
      schema: session.schema,
      config,
      output: fullOutput,
      createdAt: new Date(),
    });

    res.write(
      `data: ${JSON.stringify({
        type: 'complete',
        generationId: newGenerationId,
      })}\n\n`
    );

    res.end();
  } catch (error) {
    console.error('Refinement error:', error);

    if (res.headersSent) {
      res.write(
        `data: ${JSON.stringify({
          type: 'error',
          message: error instanceof Error ? error.message : 'Refinement failed',
        })}\n\n`
      );
      res.end();
    } else {
      res.status(500).json({ error: 'Refinement failed' });
    }
  }
});
