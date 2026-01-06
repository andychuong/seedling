import { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import { useGenerationStore } from '../stores/generation';
import { clsx } from 'clsx';

interface ChatPanelProps {
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
}

export default function ChatPanel({ onSendMessage, isLoading }: ChatPanelProps) {
  const { messages } = useGenerationStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  return (
    <div className="flex flex-col h-64">
      <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3">
        Refine Your Data
      </h3>

      <div className="flex-1 overflow-y-auto space-y-3 mb-3">
        {messages.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] italic">
            Ask me to adjust the generated data...
          </p>
        ) : (
          messages.map((msg, i) => (
            <div
              key={i}
              className={clsx(
                'p-3 rounded-lg text-sm',
                msg.role === 'user'
                  ? 'bg-primary-100 dark:bg-primary-900 ml-4'
                  : 'bg-[var(--bg-secondary)] mr-4'
              )}
            >
              <span className="font-medium text-xs text-[var(--text-secondary)] block mb-1">
                {msg.role === 'user' ? 'You' : 'Seedling'}
              </span>
              {msg.content}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Make emails more realistic..."
          disabled={isLoading}
          className="flex-1 px-3 py-2 text-sm bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="btn-primary px-3"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
