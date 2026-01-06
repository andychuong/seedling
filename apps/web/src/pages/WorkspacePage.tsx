import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGenerationStore } from '../stores/generation';
import { generateSeedData, refineSeedData } from '../lib/api';
import TableConfig from '../components/TableConfig';
import CodeViewer from '../components/CodeViewer';
import FormatTabs from '../components/FormatTabs';
import ChatPanel from '../components/ChatPanel';
import StatusBar from '../components/StatusBar';
import { AlertTriangle } from 'lucide-react';

export default function WorkspacePage() {
  const navigate = useNavigate();
  const {
    schemaInput,
    parsedSchema,
    detectedFormat,
    counts,
    context,
    setContext,
    outputFormat,
    setOutputFormat,
    includeEdgeCases,
    setIncludeEdgeCases,
    isGenerating,
    setIsGenerating,
    generationId,
    setGenerationId,
    output,
    setOutput,
    appendOutput,
    warnings,
    setWarnings,
    addMessage,
  } = useGenerationStore();

  // Redirect if no schema
  useEffect(() => {
    if (!schemaInput) {
      navigate('/');
    }
  }, [schemaInput, navigate]);

  const handleRegenerate = async () => {
    if (isGenerating || !schemaInput) return;

    setIsGenerating(true);
    setOutput('');

    try {
      await generateSeedData({
        schema: schemaInput,
        counts,
        context,
        outputFormat,
        includeEdgeCases,
        onChunk: (chunk) => appendOutput(chunk),
        onMetadata: (metadata) => {
          setGenerationId(metadata.generationId);
          setWarnings(metadata.warnings);
        },
        onComplete: ({ generationId: newId }) => {
          setGenerationId(newId);
          setIsGenerating(false);
        },
        onError: (error) => {
          console.error('Generation error:', error);
          setIsGenerating(false);
        },
      });
    } catch (error) {
      console.error('Error:', error);
      setIsGenerating(false);
    }
  };

  const handleRefine = async (message: string) => {
    if (!generationId || isGenerating) return;

    addMessage({ role: 'user', content: message });
    setIsGenerating(true);
    setOutput('');

    try {
      await refineSeedData({
        generationId,
        message,
        onChunk: (chunk) => appendOutput(chunk),
        onComplete: ({ generationId: newId }) => {
          setGenerationId(newId);
          setIsGenerating(false);
          addMessage({
            role: 'assistant',
            content: 'Data regenerated based on your feedback.',
          });
        },
        onError: (error) => {
          console.error('Refinement error:', error);
          setIsGenerating(false);
          addMessage({
            role: 'assistant',
            content: `Error: ${error}`,
          });
        },
      });
    } catch (error) {
      console.error('Error:', error);
      setIsGenerating(false);
    }
  };

  const handleFormatChange = (format: typeof outputFormat) => {
    setOutputFormat(format);
    // Regenerate with new format
    handleRegenerate();
  };

  if (!schemaInput) {
    return null;
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Config */}
        <div className="w-[400px] min-w-[300px] border-r border-[var(--border-color)] flex flex-col">
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* Schema Preview */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-[var(--text-secondary)]">
                  Schema
                </h3>
                {detectedFormat && (
                  <span className="format-badge">{detectedFormat}</span>
                )}
              </div>
              <pre className="p-3 bg-[var(--bg-secondary)] rounded-lg text-xs font-mono max-h-32 overflow-y-auto">
                {schemaInput.slice(0, 500)}
                {schemaInput.length > 500 && '...'}
              </pre>
            </div>

            {/* Table Config */}
            <TableConfig />

            {/* Context */}
            <div>
              <label className="text-sm font-medium text-[var(--text-secondary)] block mb-2">
                Context / Domain
              </label>
              <input
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="e.g., outdoor camping e-commerce"
                className="w-full px-3 py-2 text-sm bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Options */}
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={includeEdgeCases}
                  onChange={(e) => setIncludeEdgeCases(e.target.checked)}
                  className="rounded border-[var(--border-color)] text-primary-600 focus:ring-primary-500"
                />
                Include edge cases (nulls, unicode, boundaries)
              </label>
            </div>

            <button onClick={handleRegenerate} disabled={isGenerating} className="btn-primary w-full">
              {isGenerating ? 'Generating...' : 'Regenerate'}
            </button>

            {/* Warnings */}
            {warnings.length > 0 && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm font-medium">Warnings</span>
                </div>
                <ul className="text-xs text-amber-700 dark:text-amber-300 space-y-1">
                  {warnings.map((warning, i) => (
                    <li key={i}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Chat Panel */}
            <ChatPanel onSendMessage={handleRefine} isLoading={isGenerating} />
          </div>
        </div>

        {/* Right Panel - Output */}
        <div className="flex-1 flex flex-col">
          <FormatTabs
            value={outputFormat}
            onChange={handleFormatChange}
            disabled={isGenerating}
          />
          <div className="flex-1 p-4">
            <CodeViewer code={output} language={outputFormat} />
          </div>
        </div>
      </div>

      <StatusBar isGenerating={isGenerating} />
    </div>
  );
}
