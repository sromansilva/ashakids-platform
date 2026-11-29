import { ELEVATION_STEPS, RADIUS_STEPS, SPACING_STEPS } from './data';

export function ScalesSection() {
  return (
    <section id="escalas" className="ak-panel" aria-labelledby="heading-escalas">
      <div className="ak-section-head">
        <h2 id="heading-escalas" className="ak-t-title">Escalas</h2>
        <p className="ak-t-body" style={{ color: 'var(--ak-text-2)' }}>
          Espaciado base 4, radios diferenciados por jerarquía visual, elevación reservada a capas flotantes y anillo de foco visible.
        </p>
      </div>

      <div className="ak-scales-two-col">
        <div className="ak-subblock">
          <h3 className="ak-t-subtitle">Espaciado</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ak-space-2)' }}>
            {SPACING_STEPS.map((item) => (
              <div key={item.token} className="ak-space-row">
                <span className="ak-t-small ak-tabular" style={{ color: 'var(--ak-text)' }}>{item.token}</span>
                <span className="ak-t-small ak-tabular">{item.px} px</span>
                <div
                  className="ak-space-bar"
                  style={{ width: `var(${item.token})` }}
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="ak-subblock">
          <h3 className="ak-t-subtitle">Radios por jerarquía</h3>
          <div className="ak-radius-demo-grid">
            {RADIUS_STEPS.map((item) => (
              <div
                key={item.token}
                className="ak-radius-demo"
                style={{ borderRadius: `var(${item.token})` }}
              >
                <span className="ak-t-subtitle ak-tabular">{item.px}</span>
                <span className="ak-t-micro" style={{ color: 'var(--ak-accent-text)' }}>{item.token}</span>
                <span className="ak-t-small">{item.role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="ak-subblock">
        <h3 className="ak-t-subtitle">Elevación</h3>
        <div className="ak-elevation-grid">
          {ELEVATION_STEPS.map((item) => (
            <div
              key={item.token}
              className="ak-elevation-box"
              style={{ boxShadow: `var(${item.token})` }}
            >
              <span className="ak-t-subtitle">{item.token}</span>
              <span className="ak-t-small ak-tabular">{item.spec}</span>
              <span className="ak-t-small" style={{ color: 'var(--ak-text-muted)', fontWeight: 500 }}>
                {item.usage}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="ak-subblock">
        <h3 className="ak-t-subtitle">Foco visible con :focus-visible</h3>
        <p className="ak-t-small">
          Navega con la tecla Tab hacia el botón y el campo de texto para comprobar el anillo de 2 px en --ak-focus con separación blanca de 2 px.
        </p>
        <div className="ak-focus-demo-row">
          <button type="button" className="ak-btn-primary">
            Guardar evolución clínica
          </button>
          <div className="ak-field-wrap">
            <label htmlFor="focus-demo-input" className="ak-t-small" style={{ color: 'var(--ak-text)' }}>
              Buscar paciente por nombre
            </label>
            <input
              id="focus-demo-input"
              type="text"
              className="ak-input"
              defaultValue="Nico Prueba"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
