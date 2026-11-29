import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/Index.css';
import './fundamentos/base.css';
import './fundamentos/sections.css';
import './fundamentos/extremes.css';
import { ColorSection } from './fundamentos/ColorSection';
import { DensitySection } from './fundamentos/DensitySection';
import { ExtremesSection } from './fundamentos/ExtremesSection';
import { ScalesSection } from './fundamentos/ScalesSection';
import { SelectionSection } from './fundamentos/SelectionSection';
import { TypographySection } from './fundamentos/TypographySection';
import type { DensityMode, RoleMode } from './fundamentos/data';

function FundamentosApp() {
  const [role, setRole] = useState<RoleMode>('terapeuta');
  const [density, setDensity] = useState<DensityMode>('comfortable');

  return (
    <div
      className="ak-fund-root bg-ak-surface-page text-ak-text"
      data-role={role}
      data-density={density}
    >
      <header className="ak-header">
        <div className="ak-header-inner">
          <div className="ak-header-top">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ak-space-1)' }}>
              <h1 className="ak-t-display">Fundamentos del sistema de diseño</h1>
              <p className="ak-t-body" style={{ color: 'var(--ak-text-2)' }}>
                Referencia viva solo de desarrollo. Cambiar de rol modifica únicamente el acento; cambiar de densidad ajusta la altura de fila.
              </p>
            </div>

            <div className="ak-controls-bar">
              <div className="ak-segmented" role="group" aria-label="Selector de rol">
                <span className="ak-seg-group-label">Rol</span>
                <button
                  type="button"
                  className="ak-seg-btn"
                  aria-pressed={role === 'terapeuta'}
                  onClick={() => setRole('terapeuta')}
                >
                  terapeuta
                </button>
                <button
                  type="button"
                  className="ak-seg-btn"
                  aria-pressed={role === 'padre'}
                  onClick={() => setRole('padre')}
                >
                  padre
                </button>
              </div>

              <div className="ak-segmented" role="group" aria-label="Selector de densidad">
                <span className="ak-seg-group-label">Densidad</span>
                <button
                  type="button"
                  className="ak-seg-btn"
                  aria-pressed={density === 'comfortable'}
                  onClick={() => setDensity('comfortable')}
                >
                  comfortable
                </button>
                <button
                  type="button"
                  className="ak-seg-btn"
                  aria-pressed={density === 'compact'}
                  onClick={() => setDensity('compact')}
                >
                  compact
                </button>
              </div>
            </div>
          </div>

          <nav className="ak-toc" aria-label="Secciones de fundamentos">
            <a className="ak-toc-link" href="#color">Color</a>
            <a className="ak-toc-link" href="#tipografia">Tipografía</a>
            <a className="ak-toc-link" href="#escalas">Escalas</a>
            <a className="ak-toc-link" href="#marcador">Marcador de selección</a>
            <a className="ak-toc-link" href="#densidad">Densidad</a>
            <a className="ak-toc-link" href="#extremos">Prueba de extremos</a>
          </nav>
        </div>
      </header>

      <main className="ak-main">
        <ColorSection role={role} />
        <TypographySection />
        <ScalesSection />
        <SelectionSection />
        <DensitySection density={density} onChangeDensity={setDensity} />
        <ExtremesSection />
      </main>
    </div>
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <FundamentosApp />
    </React.StrictMode>,
  );
}
