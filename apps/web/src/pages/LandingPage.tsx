import { useNavigate } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import SchemaInput from '../components/SchemaInput';
import { useGenerationStore } from '../stores/generation';
import { parseSchema, generateSeedData } from '../lib/api';

export default function LandingPage() {
  const navigate = useNavigate();
  const {
    schemaInput,
    outputFormat,
    context,
    includeEdgeCases,
    isGenerating,
    setIsGenerating,
    setParsedSchema,
    setCounts,
    setGenerationId,
    setOutput,
    appendOutput,
    setWarnings,
  } = useGenerationStore();

  const handleSubmit = async () => {
    if (!schemaInput.trim() || isGenerating) return;

    setIsGenerating(true);
    setOutput('');

    try {
      // First parse the schema
      const parsed = await parseSchema(schemaInput);
      setParsedSchema(parsed.normalized);
      setWarnings(parsed.warnings);

      // Set default counts
      const defaultCounts: Record<string, number> = {};
      for (const table of parsed.normalized.tables) {
        defaultCounts[table.name] = 10;
      }
      setCounts(defaultCounts);

      // Navigate to workspace
      navigate('/workspace');

      // Start generation
      await generateSeedData({
        schema: schemaInput,
        counts: defaultCounts,
        context,
        outputFormat,
        includeEdgeCases,
        onChunk: (chunk) => appendOutput(chunk),
        onMetadata: (metadata) => {
          setGenerationId(metadata.generationId);
          setWarnings(metadata.warnings);
        },
        onComplete: ({ generationId }) => {
          setGenerationId(generationId);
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

  return (
    <main className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-12">
      <div className="text-center mb-12">
        <div className="flex items-center justify-center gap-3 mb-4">
          <Sprout className="w-12 h-12 text-primary-500" />
        </div>
        <h1 className="text-4xl font-bold mb-3">Seedling</h1>
        <p className="text-xl text-[var(--text-secondary)]">
          Generate realistic seed data from your schema
        </p>
      </div>

      <SchemaInput onSubmit={handleSubmit} isLoading={isGenerating} />

      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl text-center">
        <div>
          <h3 className="font-semibold mb-2">Speed</h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Generate hundreds of realistic records in seconds
          </p>
        </div>
        <div>
          <h3 className="font-semibold mb-2">Context-Aware</h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Data reflects your business domain automatically
          </p>
        </div>
        <div>
          <h3 className="font-semibold mb-2">Referential Integrity</h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Foreign keys always valid, relationships make sense
          </p>
        </div>
      </div>
    </main>
  );
}
