import {
  LEAF_SCALE,
  PRIMITIVE_SWATCHES,
  type RoleMode,
  SEMANTIC_ACCENT_TOKENS,
  SEMANTIC_COMMON_TOKENS,
  STATUS_ITEMS,
} from './data';

interface ColorSectionProps {
  role: RoleMode;
}

export function ColorSection({ role }: ColorSectionProps) {
  return (
    <section id="color" className="ak-panel" aria-labelledby="heading-color">
      <div className="ak-section-head">
        <h2 id="heading-color" className="ak-t-title">Color</h2>
        <p className="ak-t-body" style={{ color: 'var(--ak-text-2)' }}>
          Primitivos comunes, escala verde hoja para Terapeuta, tokens semánticos vinculados al atributo{' '}
          <span className="ak-tabular">data-role=&quot;{role}&quot;</span> y estados con icono más texto.
        </p>
      </div>

      <div className="ak-subblock">
        <h3 className="ak-t-subtitle">Primitivos comunes</h3>
        <div className="ak-swatch-grid">
          {PRIMITIVE_SWATCHES.map((item) => (
            <div key={item.token} className="ak-swatch-row">
              <span
                className="ak-swatch-chip"
                style={{ backgroundColor: item.cssVar ?? item.hex }}
                aria-hidden="true"
              />
              <div className="ak-swatch-meta">
                <span className="ak-t-micro" style={{ color: 'var(--ak-text)' }}>{item.token}</span>
                <span className="ak-t-small ak-tabular">{item.hex}</span>
                <span className="ak-t-small" style={{ color: 'var(--ak-text-muted)', fontWeight: 500 }}>
                  {item.usage}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="ak-subblock">
        <h3 className="ak-t-subtitle">Escala verde hoja (Terapeuta, 50 a 900)</h3>
        <div className="ak-leaf-strip">
          {LEAF_SCALE.map((step) => (
            <div key={step.step} className="ak-leaf-tile">
              <div
                className="ak-leaf-color"
                style={{ backgroundColor: `var(${step.token})` }}
                aria-hidden="true"
              />
              <div className="ak-leaf-info">
                <span className="ak-t-micro ak-tabular" style={{ color: 'var(--ak-text)' }}>
                  {step.token}
                </span>
                <span className="ak-t-small ak-tabular">{step.hex}</span>
                <span className="ak-t-small" style={{ color: 'var(--ak-text-muted)', fontWeight: 500 }}>
                  {step.note}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="ak-subblock">
        <h3 className="ak-t-subtitle">
          Semánticos de acento (activos ahora para {role})
        </h3>
        <div className="ak-swatch-grid">
          {SEMANTIC_ACCENT_TOKENS.map((item) => {
            const activeHex = role === 'terapeuta' ? item.terapeutaHex : item.padreHex;
            return (
              <div key={item.token} className="ak-swatch-row">
                <span
                  className="ak-swatch-chip"
                  style={{ backgroundColor: `var(${item.token})` }}
                  aria-hidden="true"
                />
                <div className="ak-swatch-meta">
                  <span className="ak-t-micro" style={{ color: 'var(--ak-text)' }}>{item.token}</span>
                  <span className="ak-t-small ak-tabular">{activeHex}</span>
                  <span className="ak-t-small" style={{ color: 'var(--ak-text-muted)', fontWeight: 500 }}>
                    {item.usage}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="ak-subblock">
        <h3 className="ak-t-subtitle">Semánticos comunes (no varían por rol)</h3>
        <div className="ak-swatch-grid">
          {SEMANTIC_COMMON_TOKENS.map((item) => (
            <div key={item.token} className="ak-swatch-row">
              <span
                className="ak-swatch-chip"
                style={{ backgroundColor: item.cssVar ?? item.hex }}
                aria-hidden="true"
              />
              <div className="ak-swatch-meta">
                <span className="ak-t-micro" style={{ color: 'var(--ak-text)' }}>{item.token}</span>
                <span className="ak-t-small ak-tabular">{item.hex}</span>
                <span className="ak-t-small" style={{ color: 'var(--ak-text-muted)', fontWeight: 500 }}>
                  {item.usage}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="ak-subblock">
        <h3 className="ak-t-subtitle">Estados (siempre con icono y texto)</h3>
        <div className="ak-status-grid">
          {STATUS_ITEMS.map(({ id, label, sampleText, iconName, bg, border, fg, Icon }) => (
            <div
              key={id}
              className="ak-status-card"
              style={{ backgroundColor: bg, borderColor: border, color: fg }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--ak-space-2)' }}>
                <Icon size={20} strokeWidth={2.2} aria-hidden={true} />
                <span className="ak-t-subtitle" style={{ color: fg }}>{label}</span>
              </div>
              <p className="ak-t-body" style={{ color: fg }}>{sampleText}</p>
              <p className="ak-t-small ak-tabular" style={{ color: fg }}>
                Icono {iconName}, fondo {bg}, borde {border}, texto {fg}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
