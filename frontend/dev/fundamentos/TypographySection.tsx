export function TypographySection() {
  return (
    <section id="tipografia" className="ak-panel" aria-labelledby="heading-tipografia">
      <div className="ak-section-head">
        <h2 id="heading-tipografia" className="ak-t-title">Tipografía</h2>
        <p className="ak-t-body" style={{ color: 'var(--ak-text-2)' }}>
          Familia única Nunito con jerarquía por tamaño, peso e interlineado. Sin mayúsculas sostenidas ni fuentes monoespaciadas.
        </p>
      </div>

      <div className="ak-type-list">
        <div className="ak-type-row">
          <div>
            <div className="ak-t-subtitle">display</div>
            <div className="ak-t-small ak-tabular">28/34, peso 800</div>
          </div>
          <div className="ak-t-display">Agenda clínica de la semana</div>
        </div>

        <div className="ak-type-row">
          <div>
            <div className="ak-t-subtitle">title</div>
            <div className="ak-t-small ak-tabular">20/28, peso 800</div>
          </div>
          <div className="ak-t-title">Sesión de seguimiento con Nico Prueba</div>
        </div>

        <div className="ak-type-row">
          <div>
            <div className="ak-t-subtitle">subtitle</div>
            <div className="ak-t-small ak-tabular">16/24, peso 700</div>
          </div>
          <div className="ak-t-subtitle">Reporte pendiente de firma</div>
        </div>

        <div className="ak-type-row">
          <div>
            <div className="ak-t-subtitle">body</div>
            <div className="ak-t-small ak-tabular">15/24 (16 en móvil), peso 500</div>
          </div>
          <p className="ak-t-body">
            La familia confirmó la asistencia presencial para continuar trabajando la articulación del fonema /r/ en sílabas directas.
          </p>
        </div>

        <div className="ak-type-row">
          <div>
            <div className="ak-t-subtitle">body-read</div>
            <div className="ak-t-small ak-tabular">16/27, peso 500, máx. 72 ch</div>
          </div>
          <p className="ak-t-body-read">
            Durante la sesión de hoy, Nico mantuvo la atención durante veinticinco minutos en tareas de repetición guiada con tarjetas visuales. Se observa mayor control respiratorio al inicio de frase y buena respuesta ante el modelado visual del terapeuta.
          </p>
        </div>

        <div className="ak-type-row">
          <div>
            <div className="ak-t-subtitle">small</div>
            <div className="ak-t-small ak-tabular">13/20, peso 600</div>
          </div>
          <p className="ak-t-small">
            Actualizado hace 10 minutos por la especialista Valeria Mendoza
          </p>
        </div>

        <div className="ak-type-row">
          <div>
            <div className="ak-t-subtitle">micro</div>
            <div className="ak-t-small ak-tabular">12/16, peso 700 (mínimo absoluto)</div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ak-space-2)' }}>
            <span
              className="ak-status-pill"
              style={{ backgroundColor: 'var(--ak-accent-soft)', borderColor: 'var(--ak-accent)', color: 'var(--ak-accent-text)' }}
            >
              En curso
            </span>
            <span
              className="ak-status-pill"
              style={{ backgroundColor: 'var(--ak-warning-bg)', borderColor: 'var(--ak-warning-border)', color: 'var(--ak-warning-fg)' }}
            >
              Pendiente de firma
            </span>
            <span
              className="ak-status-pill ak-tabular"
              style={{ backgroundColor: 'var(--ak-surface-sunken)', borderColor: 'var(--ak-border)', color: 'var(--ak-text-2)' }}
            >
              3 sesiones esta semana
            </span>
          </div>
        </div>

        <div className="ak-type-row">
          <div>
            <div className="ak-t-subtitle">data</div>
            <div className="ak-t-small ak-tabular">tabular-nums, peso 700</div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ak-space-4)', alignItems: 'center' }}>
            <span className="ak-t-title ak-tabular" style={{ fontWeight: 700 }}>
              08:00 09:40 10:20
            </span>
            <span className="ak-t-small ak-tabular">
              11:15 14:05 16:45
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
