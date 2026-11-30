import React from 'react';
import Calculator from './components/Calculator';
import Header from './components/Header';

const App: React.FC = () => {
  return (
    <div className="min-h-screen lg:h-screen flex flex-col lg:grid lg:grid-rows-[auto_1fr_auto] bg-[var(--bg)] text-[var(--ink)] lg:overflow-hidden">
      <Header />
      <main className="flex-1 lg:min-h-0 lg:overflow-hidden">
        <Calculator />
      </main>
      <footer className="border-t border-[var(--ink-faint)] px-6 lg:px-8 py-4 text-center font-mono-space text-[10px] uppercase tracking-widest text-[var(--ink)]/50">
        Creado por Gianluca Sanchez para{' '}
        <strong className="font-bold text-[var(--ink)]">PUMP Barrilito</strong>.
      </footer>
    </div>
  );
};

export default App;
