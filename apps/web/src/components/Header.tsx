import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, Github, Sprout } from 'lucide-react';
import { useThemeStore } from '../stores/theme';

export default function Header() {
  const { theme, toggleTheme } = useThemeStore();
  const location = useLocation();

  return (
    <header className="h-16 border-b border-[var(--border-color)] bg-[var(--bg-primary)]">
      <div className="h-full max-w-7xl mx-auto px-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-semibold">
          <Sprout className="w-6 h-6 text-primary-500" />
          <span>Seedling</span>
        </Link>

        <div className="flex items-center gap-4">
          {location.pathname === '/workspace' && (
            <Link to="/" className="btn-secondary text-sm">
              New
            </Link>
          )}

          <a
            href="https://github.com/seedling"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <Github className="w-5 h-5" />
          </a>

          <button
            onClick={toggleTheme}
            className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? (
              <Moon className="w-5 h-5" />
            ) : (
              <Sun className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
