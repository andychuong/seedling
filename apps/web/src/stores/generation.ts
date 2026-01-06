import { create } from 'zustand';
import type { Schema, OutputFormat, SchemaFormat } from '@seedling/shared';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface GenerationState {
  // Schema input
  schemaInput: string;
  detectedFormat: SchemaFormat | null;
  parsedSchema: Schema | null;

  // Generation config
  counts: Record<string, number>;
  context: string;
  outputFormat: OutputFormat;
  includeEdgeCases: boolean;

  // Generation state
  isGenerating: boolean;
  generationId: string | null;
  output: string;
  warnings: string[];

  // Chat refinement
  messages: Message[];

  // Actions
  setSchemaInput: (input: string) => void;
  setDetectedFormat: (format: SchemaFormat | null) => void;
  setParsedSchema: (schema: Schema | null) => void;
  setCount: (table: string, count: number) => void;
  setCounts: (counts: Record<string, number>) => void;
  setContext: (context: string) => void;
  setOutputFormat: (format: OutputFormat) => void;
  setIncludeEdgeCases: (include: boolean) => void;
  setIsGenerating: (isGenerating: boolean) => void;
  setGenerationId: (id: string | null) => void;
  appendOutput: (chunk: string) => void;
  setOutput: (output: string) => void;
  setWarnings: (warnings: string[]) => void;
  addMessage: (message: Message) => void;
  reset: () => void;
}

const initialState = {
  schemaInput: '',
  detectedFormat: null,
  parsedSchema: null,
  counts: {},
  context: '',
  outputFormat: 'sql' as OutputFormat,
  includeEdgeCases: false,
  isGenerating: false,
  generationId: null,
  output: '',
  warnings: [],
  messages: [],
};

export const useGenerationStore = create<GenerationState>((set) => ({
  ...initialState,

  setSchemaInput: (input) => set({ schemaInput: input }),
  setDetectedFormat: (format) => set({ detectedFormat: format }),
  setParsedSchema: (schema) => set({ parsedSchema: schema }),
  setCount: (table, count) =>
    set((state) => ({ counts: { ...state.counts, [table]: count } })),
  setCounts: (counts) => set({ counts }),
  setContext: (context) => set({ context }),
  setOutputFormat: (format) => set({ outputFormat: format }),
  setIncludeEdgeCases: (include) => set({ includeEdgeCases: include }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setGenerationId: (id) => set({ generationId: id }),
  appendOutput: (chunk) => set((state) => ({ output: state.output + chunk })),
  setOutput: (output) => set({ output }),
  setWarnings: (warnings) => set({ warnings }),
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  reset: () => set(initialState),
}));
