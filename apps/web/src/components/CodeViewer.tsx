import { useCallback, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { clsx } from 'clsx';

interface CodeViewerProps {
  code: string;
  language?: string;
  filename?: string;
}

export default function CodeViewer({ code, language = 'sql', filename }: CodeViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  const handleDownload = useCallback(() => {
    const extensions: Record<string, string> = {
      sql: 'sql',
      json: 'json',
      typescript: 'ts',
      csv: 'csv',
      'prisma-seed': 'ts',
    };

    const ext = extensions[language] || 'txt';
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `seed-data.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [code, language, filename]);

  return (
    <div className="relative h-full">
      <div className="absolute top-3 right-3 flex gap-2 z-10">
        <button
          onClick={handleCopy}
          className={clsx(
            'p-2 rounded-md transition-colors',
            copied
              ? 'bg-primary-100 text-primary-600 dark:bg-primary-900 dark:text-primary-400'
              : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          )}
          title={copied ? 'Copied!' : 'Copy to clipboard'}
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>
        <button
          onClick={handleDownload}
          className="p-2 rounded-md bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          title="Download"
        >
          <Download className="w-4 h-4" />
        </button>
      </div>

      <pre className="h-full overflow-auto p-4 bg-[var(--bg-secondary)] rounded-lg">
        <code className="font-mono text-sm whitespace-pre-wrap break-words">
          {code || 'Generated data will appear here...'}
        </code>
      </pre>
    </div>
  );
}
