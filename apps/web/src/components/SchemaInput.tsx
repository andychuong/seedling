import { useCallback, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { useGenerationStore } from '../stores/generation';
import type { SchemaFormat } from '@seedling/shared';
import { clsx } from 'clsx';

const FORMAT_LABELS: Record<SchemaFormat, string> = {
  sql: 'SQL',
  prisma: 'Prisma',
  typescript: 'TypeScript',
  'json-schema': 'JSON Schema',
  drizzle: 'Drizzle',
  typeorm: 'TypeORM',
  'natural-language': 'Natural Language',
};

interface SchemaInputProps {
  onSubmit: () => void;
  isLoading?: boolean;
}

export default function SchemaInput({ onSubmit, isLoading }: SchemaInputProps) {
  const { schemaInput, setSchemaInput, detectedFormat, setDetectedFormat } =
    useGenerationStore();
  const [isDragging, setIsDragging] = useState(false);

  // Detect format on input change
  useEffect(() => {
    if (!schemaInput.trim()) {
      setDetectedFormat(null);
      return;
    }

    // Simple client-side detection (mirrors server logic)
    const input = schemaInput;
    if (/CREATE\s+TABLE/i.test(input)) {
      setDetectedFormat('sql');
    } else if (/model\s+\w+\s*\{/.test(input)) {
      setDetectedFormat('prisma');
    } else if (/pgTable\s*\(|mysqlTable\s*\(/.test(input)) {
      setDetectedFormat('drizzle');
    } else if (/@Entity\s*\(/.test(input)) {
      setDetectedFormat('typeorm');
    } else if (/"type"\s*:\s*"object"/.test(input)) {
      setDetectedFormat('json-schema');
    } else if (/interface\s+\w+\s*\{|type\s+\w+\s*=/.test(input)) {
      setDetectedFormat('typescript');
    } else {
      setDetectedFormat('natural-language');
    }
  }, [schemaInput, setDetectedFormat]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result as string;
          setSchemaInput(content);
        };
        reader.readAsText(file);
      }
    },
    [setSchemaInput]
  );

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result as string;
          setSchemaInput(content);
        };
        reader.readAsText(file);
      }
    },
    [setSchemaInput]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div
        className={clsx(
          'relative rounded-lg border-2 border-dashed transition-colors',
          isDragging
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-950'
            : 'border-[var(--border-color)]'
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <textarea
          value={schemaInput}
          onChange={(e) => setSchemaInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Paste your schema or describe your data models..."
          className="schema-input border-0 bg-transparent"
          rows={8}
        />

        {detectedFormat && (
          <div className="absolute top-3 right-3">
            <span className="format-badge">{FORMAT_LABELS[detectedFormat]}</span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <label className="btn-secondary cursor-pointer flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload File
            <input
              type="file"
              accept=".sql,.prisma,.ts,.tsx,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        <button
          onClick={onSubmit}
          disabled={!schemaInput.trim() || isLoading}
          className="btn-primary"
        >
          {isLoading ? 'Generating...' : 'Generate'}
        </button>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {(['sql', 'prisma', 'typescript', 'drizzle'] as SchemaFormat[]).map(
          (format) => (
            <span
              key={format}
              className={clsx(
                'px-3 py-1 text-sm rounded-full border transition-colors',
                detectedFormat === format
                  ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                  : 'border-[var(--border-color)] text-[var(--text-secondary)]'
              )}
            >
              {FORMAT_LABELS[format]}
            </span>
          )
        )}
      </div>
    </div>
  );
}
