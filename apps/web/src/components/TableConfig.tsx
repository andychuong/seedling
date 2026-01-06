import { ChevronDown } from 'lucide-react';
import { useGenerationStore } from '../stores/generation';

const COUNT_OPTIONS = [10, 25, 50, 100, 500, 1000];

export default function TableConfig() {
  const { parsedSchema, counts, setCount } = useGenerationStore();

  if (!parsedSchema || parsedSchema.tables.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-[var(--text-secondary)]">
        Record Counts
      </h3>
      <div className="space-y-2">
        {parsedSchema.tables.map((table) => (
          <div
            key={table.name}
            className="flex items-center justify-between py-2 px-3 bg-[var(--bg-secondary)] rounded-lg"
          >
            <span className="text-sm font-medium">{table.name}</span>
            <div className="relative">
              <select
                value={counts[table.name] || 10}
                onChange={(e) => setCount(table.name, parseInt(e.target.value))}
                className="appearance-none bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-md pl-3 pr-8 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {COUNT_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-secondary)] pointer-events-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
