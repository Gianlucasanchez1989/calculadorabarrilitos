import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="border-b-2 border-[var(--ink)] bg-[var(--bg)] px-6 lg:px-8 py-4 flex items-center justify-between">
      <a
        href="/"
        className="font-syne font-extrabold text-2xl tracking-[-0.04em] text-[var(--ink)]"
      >
        PUMP
      </a>
      <nav className="flex items-center space-x-6 lg:space-x-8">
        <a
          href="https://barrilesya.netlify.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono-space text-xs uppercase tracking-[0.1em] text-[var(--ink)] opacity-60 hover:opacity-100 transition-opacity"
        >
          BarrilesYA!
        </a>
        <a
          href="https://pumpbarrilito.carrd.co"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono-space text-xs uppercase tracking-[0.1em] text-[var(--ink)] opacity-60 hover:opacity-100 transition-opacity"
        >
          Web
        </a>
        <a
          href="https://www.instagram.com/pumpbarrilito/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono-space text-xs uppercase tracking-[0.1em] text-[var(--ink)] opacity-60 hover:opacity-100 transition-opacity"
        >
          Instagram
        </a>
      </nav>
    </header>
  );
};

export default Header;
