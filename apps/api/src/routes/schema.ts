import { Router } from 'express';
import { parseSchemaRequestSchema } from '@seedling/shared';
import { parseSchema, detectSchemaFormat } from '../services/schemaParser.js';

export const schemaRouter = Router();

schemaRouter.post('/parse', (req, res) => {
  try {
    const validation = parseSchemaRequestSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation error',
        details: validation.error.flatten(),
      });
    }

    const { schema: schemaInput, format } = validation.data;
    const { schema, warnings } = parseSchema(schemaInput, format);

    res.json({
      detected: schema.detectedFormat,
      normalized: schema,
      warnings,
    });
  } catch (error) {
    console.error('Schema parse error:', error);
    res.status(500).json({ error: 'Failed to parse schema' });
  }
});

schemaRouter.post('/detect', (req, res) => {
  try {
    const { schema } = req.body;

    if (!schema || typeof schema !== 'string') {
      return res.status(400).json({ error: 'Schema string is required' });
    }

    const format = detectSchemaFormat(schema);
    res.json({ format });
  } catch (error) {
    console.error('Format detection error:', error);
    res.status(500).json({ error: 'Failed to detect schema format' });
  }
});
