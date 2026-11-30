import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="w-full min-w-0 border-b-2 border-[var(--ink)] bg-[var(--bg)] px-4 sm:px-6 lg:px-8 py-3 lg:py-4 flex items-center justify-between gap-3">
      <a
        href="/"
        className="font-syne font-extrabold text-xl sm:text-2xl tracking-[-0.04em] text-[var(--ink)] shrink-0"
      >
        PUMP
      </a>
      <nav className="flex items-center gap-3 sm:gap-6 lg:gap-8 min-w-0">
        <a
          href="https://barrilesya.netlify.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono-space text-[11px] sm:text-xs uppercase tracking-[0.08em] sm:tracking-[0.1em] text-[var(--ink)] opacity-60 hover:opacity-100 transition-opacity whitespace-nowrap"
        >
          BarrilesYA!
        </a>
        <a
          href="https://pumpbarrilito.carrd.co"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono-space text-[11px] sm:text-xs uppercase tracking-[0.08em] sm:tracking-[0.1em] text-[var(--ink)] opacity-60 hover:opacity-100 transition-opacity whitespace-nowrap"
        >
          Web
        </a>
        <a
          href="https://www.instagram.com/pumpbarrilito/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono-space text-[11px] sm:text-xs uppercase tracking-[0.08em] sm:tracking-[0.1em] text-[var(--ink)] opacity-60 hover:opacity-100 transition-opacity whitespace-nowrap"
        >
          Instagram
        </a>
      </nav>
    </header>
  );
};

export default Header;
