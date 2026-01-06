import { clsx } from 'clsx';
import type { OutputFormat } from '@seedling/shared';

const FORMATS: { value: OutputFormat; label: string }[] = [
  { value: 'sql', label: 'SQL' },
  { value: 'json', label: 'JSON' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'csv', label: 'CSV' },
  { value: 'prisma-seed', label: 'Prisma Seed' },
];

interface FormatTabsProps {
  value: OutputFormat;
  onChange: (format: OutputFormat) => void;
  disabled?: boolean;
}

export default function FormatTabs({ value, onChange, disabled }: FormatTabsProps) {
  return (
    <div className="flex border-b border-[var(--border-color)]">
      {FORMATS.map((format) => (
        <button
          key={format.value}
          onClick={() => onChange(format.value)}
          disabled={disabled}
          className={clsx(
            'px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px',
            value === format.value
              ? 'border-primary-500 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          {format.label}
        </button>
      ))}
    </div>
  );
}
