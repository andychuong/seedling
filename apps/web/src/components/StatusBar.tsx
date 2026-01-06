import { Check, AlertTriangle, Loader2 } from 'lucide-react';
import { useGenerationStore } from '../stores/generation';
import { clsx } from 'clsx';

interface StatusBarProps {
  isGenerating: boolean;
}

export default function StatusBar({ isGenerating }: StatusBarProps) {
  const { parsedSchema, counts, warnings } = useGenerationStore();

  return (
    <div className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)] px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {isGenerating ? (
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating...
            </div>
          ) : (
            parsedSchema?.tables.map((table) => (
              <div
                key={table.name}
                className="flex items-center gap-1.5 text-sm"
              >
                <Check className="w-4 h-4 text-primary-500" />
                <span>{table.name}</span>
                <span className="text-[var(--text-secondary)]">
                  ({counts[table.name] || 10} records)
                </span>
              </div>
            ))
          )}
        </div>

        {warnings.length > 0 && (
          <button
            className={clsx(
              'flex items-center gap-1.5 text-sm text-amber-600 dark:text-amber-400',
              'hover:underline'
            )}
          >
            <AlertTriangle className="w-4 h-4" />
            {warnings.length} warning{warnings.length !== 1 ? 's' : ''}
          </button>
        )}
      </div>
    </div>
  );
}
