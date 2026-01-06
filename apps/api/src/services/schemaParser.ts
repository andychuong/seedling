import type { Schema, SchemaFormat, Table, Column, Relationship, ColumnType } from '@seedling/shared';

const FORMAT_PATTERNS: Record<SchemaFormat, RegExp[]> = {
  sql: [/CREATE\s+TABLE/i, /ALTER\s+TABLE/i],
  prisma: [/model\s+\w+\s*\{/, /@id/, /@relation/],
  typescript: [/interface\s+\w+\s*\{/, /type\s+\w+\s*=/, /:\s*(string|number|boolean)/],
  'json-schema': [/"type"\s*:\s*"object"/, /"\$schema"/, /"properties"\s*:/],
  drizzle: [/pgTable\s*\(/, /mysqlTable\s*\(/, /sqliteTable\s*\(/],
  typeorm: [/@Entity\s*\(/, /@Column\s*\(/, /@PrimaryGeneratedColumn/],
  'natural-language': [],
};

export function detectSchemaFormat(input: string): SchemaFormat {
  for (const [format, patterns] of Object.entries(FORMAT_PATTERNS)) {
    if (patterns.some((pattern) => pattern.test(input))) {
      return format as SchemaFormat;
    }
  }
  return 'natural-language';
}

function mapSqlType(sqlType: string): ColumnType {
  const type = sqlType.toUpperCase();
  if (type.includes('INT') || type.includes('SERIAL')) return 'number';
  if (type.includes('DECIMAL') || type.includes('NUMERIC') || type.includes('FLOAT') || type.includes('DOUBLE')) return 'decimal';
  if (type.includes('BOOL')) return 'boolean';
  if (type.includes('DATE') && !type.includes('TIME')) return 'date';
  if (type.includes('TIME') || type.includes('TIMESTAMP')) return 'datetime';
  if (type.includes('JSON')) return 'json';
  if (type.includes('UUID')) return 'uuid';
  return 'string';
}

function parseSqlSchema(input: string): Table[] {
  const tables: Table[] = [];
  const tableRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["'`]?(\w+)["'`]?\s*\(([\s\S]*?)\);/gi;

  let match;
  while ((match = tableRegex.exec(input)) !== null) {
    const tableName = match[1];
    const columnsBlock = match[2];
    const columns: Column[] = [];
    const relationships: Relationship[] = [];

    const lines = columnsBlock.split(',').map((l) => l.trim()).filter(Boolean);

    for (const line of lines) {
      // Skip constraints
      if (/^(PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|CONSTRAINT)/i.test(line)) {
        // Parse foreign key
        const fkMatch = line.match(/FOREIGN\s+KEY\s*\(["'`]?(\w+)["'`]?\)\s*REFERENCES\s+["'`]?(\w+)["'`]?\s*\(["'`]?(\w+)["'`]?\)/i);
        if (fkMatch) {
          relationships.push({
            type: 'one-to-many',
            fromColumn: fkMatch[1],
            toTable: fkMatch[2],
            toColumn: fkMatch[3],
          });
        }
        continue;
      }

      const colMatch = line.match(/^["'`]?(\w+)["'`]?\s+(\w+(?:\([^)]+\))?)/i);
      if (colMatch) {
        const colName = colMatch[1];
        const colType = colMatch[2];

        columns.push({
          name: colName,
          type: mapSqlType(colType),
          nullable: !/NOT\s+NULL/i.test(line),
          unique: /UNIQUE/i.test(line),
          primaryKey: /PRIMARY\s+KEY/i.test(line),
          default: line.match(/DEFAULT\s+([^\s,]+)/i)?.[1],
        });

        // Inline foreign key reference
        const refMatch = line.match(/REFERENCES\s+["'`]?(\w+)["'`]?\s*\(["'`]?(\w+)["'`]?\)/i);
        if (refMatch) {
          relationships.push({
            type: 'one-to-many',
            fromColumn: colName,
            toTable: refMatch[1],
            toColumn: refMatch[2],
          });
        }
      }
    }

    tables.push({ name: tableName, columns, relationships });
  }

  return tables;
}

function mapPrismaType(prismaType: string): ColumnType {
  const type = prismaType.replace('?', '').replace('[]', '');
  switch (type) {
    case 'Int':
    case 'BigInt':
      return 'number';
    case 'Float':
    case 'Decimal':
      return 'decimal';
    case 'Boolean':
      return 'boolean';
    case 'DateTime':
      return 'datetime';
    case 'Json':
      return 'json';
    case 'String':
    default:
      return 'string';
  }
}

function parsePrismaSchema(input: string): Table[] {
  const tables: Table[] = [];
  const modelRegex = /model\s+(\w+)\s*\{([\s\S]*?)\n\}/g;

  let match;
  while ((match = modelRegex.exec(input)) !== null) {
    const tableName = match[1];
    const fieldsBlock = match[2];
    const columns: Column[] = [];
    const relationships: Relationship[] = [];

    const lines = fieldsBlock.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//') && !l.startsWith('@@'));

    for (const line of lines) {
      const fieldMatch = line.match(/^(\w+)\s+(\w+\??(?:\[\])?)/);
      if (!fieldMatch) continue;

      const fieldName = fieldMatch[1];
      const fieldType = fieldMatch[2];

      // Skip relation fields (they reference other models)
      if (line.includes('@relation')) {
        const relMatch = line.match(/@relation\s*\([^)]*references:\s*\[(\w+)\]/);
        const fieldsMatch = line.match(/@relation\s*\([^)]*fields:\s*\[(\w+)\]/);
        if (relMatch && fieldsMatch) {
          relationships.push({
            type: fieldType.includes('[]') ? 'one-to-many' : 'one-to-one',
            fromColumn: fieldsMatch[1],
            toTable: fieldType.replace('?', '').replace('[]', ''),
            toColumn: relMatch[1],
          });
        }
        continue;
      }

      // Skip if type is another model (starts with uppercase and not a known type)
      const knownTypes = ['String', 'Int', 'BigInt', 'Float', 'Decimal', 'Boolean', 'DateTime', 'Json', 'Bytes'];
      const cleanType = fieldType.replace('?', '').replace('[]', '');
      if (!knownTypes.includes(cleanType) && /^[A-Z]/.test(cleanType)) {
        continue;
      }

      columns.push({
        name: fieldName,
        type: mapPrismaType(fieldType),
        nullable: fieldType.includes('?'),
        unique: line.includes('@unique'),
        primaryKey: line.includes('@id'),
        default: line.match(/@default\(([^)]+)\)/)?.[1],
      });
    }

    tables.push({ name: tableName, columns, relationships });
  }

  return tables;
}

function mapTypeScriptType(tsType: string): ColumnType {
  const type = tsType.replace(/\s/g, '').toLowerCase();
  if (type === 'number') return 'number';
  if (type === 'boolean') return 'boolean';
  if (type.includes('date')) return 'datetime';
  return 'string';
}

function parseTypeScriptSchema(input: string): Table[] {
  const tables: Table[] = [];
  const interfaceRegex = /(?:interface|type)\s+(\w+)\s*(?:=\s*)?\{([\s\S]*?)\n\}/g;

  let match;
  while ((match = interfaceRegex.exec(input)) !== null) {
    const tableName = match[1];
    const fieldsBlock = match[2];
    const columns: Column[] = [];

    const lines = fieldsBlock.split(/[;\n]/).map((l) => l.trim()).filter((l) => l && !l.startsWith('//'));

    for (const line of lines) {
      const fieldMatch = line.match(/(\w+)(\?)?:\s*([^;]+)/);
      if (!fieldMatch) continue;

      const fieldName = fieldMatch[1];
      const optional = !!fieldMatch[2];
      const fieldType = fieldMatch[3].trim();

      columns.push({
        name: fieldName,
        type: mapTypeScriptType(fieldType),
        nullable: optional,
        unique: false,
        primaryKey: fieldName.toLowerCase() === 'id',
      });
    }

    if (columns.length > 0) {
      tables.push({ name: tableName, columns, relationships: [] });
    }
  }

  return tables;
}

function parseJsonSchema(input: string): Table[] {
  try {
    const schema = JSON.parse(input);
    const tables: Table[] = [];

    function processObject(name: string, obj: Record<string, unknown>): void {
      if (obj.type !== 'object' || !obj.properties) return;

      const properties = obj.properties as Record<string, Record<string, unknown>>;
      const required = (obj.required as string[]) || [];
      const columns: Column[] = [];

      for (const [propName, propSchema] of Object.entries(properties)) {
        let colType: ColumnType = 'string';
        const propType = propSchema.type as string;

        if (propType === 'integer' || propType === 'number') colType = 'number';
        else if (propType === 'boolean') colType = 'boolean';
        else if (propSchema.format === 'date') colType = 'date';
        else if (propSchema.format === 'date-time') colType = 'datetime';
        else if (propSchema.format === 'uuid') colType = 'uuid';
        else if (propType === 'object' || propType === 'array') colType = 'json';

        columns.push({
          name: propName,
          type: colType,
          nullable: !required.includes(propName),
          unique: false,
          primaryKey: propName.toLowerCase() === 'id',
        });
      }

      tables.push({ name, columns, relationships: [] });
    }

    if (schema.definitions) {
      for (const [name, def] of Object.entries(schema.definitions)) {
        processObject(name, def as Record<string, unknown>);
      }
    } else if (schema.type === 'object') {
      processObject(schema.title || 'Root', schema);
    }

    return tables;
  } catch {
    return [];
  }
}

export function parseSchema(input: string, format?: SchemaFormat): { schema: Schema; warnings: string[] } {
  const detectedFormat = format || detectSchemaFormat(input);
  const warnings: string[] = [];
  let tables: Table[] = [];

  switch (detectedFormat) {
    case 'sql':
      tables = parseSqlSchema(input);
      break;
    case 'prisma':
      tables = parsePrismaSchema(input);
      break;
    case 'typescript':
      tables = parseTypeScriptSchema(input);
      break;
    case 'json-schema':
      tables = parseJsonSchema(input);
      break;
    case 'drizzle':
    case 'typeorm':
      warnings.push(`${detectedFormat} parsing is simplified. Complex schemas may need manual adjustment.`);
      tables = parseTypeScriptSchema(input);
      break;
    case 'natural-language':
      warnings.push('Natural language schema detected. The AI will interpret your description.');
      break;
  }

  if (tables.length === 0 && detectedFormat !== 'natural-language') {
    warnings.push('No tables could be parsed from the schema. The AI will attempt to interpret it directly.');
  }

  return {
    schema: {
      tables,
      rawInput: input,
      detectedFormat,
    },
    warnings,
  };
}
