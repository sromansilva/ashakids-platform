import {
  type DensityMode,
  FICTIONAL_APPOINTMENTS,
  getAppointmentStatusStyle,
} from './data';

interface DensitySectionProps {
  density: DensityMode;
  onChangeDensity: (density: DensityMode) => void;
}

export function DensitySection({ density, onChangeDensity }: DensitySectionProps) {
  return (
    <section id="densidad" className="ak-panel" aria-labelledby="heading-densidad">
      <div className="ak-section-head">
        <h2 id="heading-densidad" className="ak-t-title">Densidad</h2>
        <p className="ak-t-body" style={{ color: 'var(--ak-text-2)' }}>
          La misma tabla de citas responde al atributo data-density y al token --ak-row-h: 52 px en comfortable y 40 px en compact.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--ak-space-3)',
        }}
      >
        <p className="ak-t-small ak-tabular">
          Densidad activa: <strong style={{ color: 'var(--ak-text)' }}>{density}</strong> ({density === 'comfortable' ? '52 px por fila' : '40 px por fila'})
        </p>
        <div className="ak-segmented" role="group" aria-label="Cambiar densidad de tabla">
          <button
            type="button"
            className="ak-seg-btn"
            aria-pressed={density === 'comfortable'}
            onClick={() => onChangeDensity('comfortable')}
          >
            comfortable (52 px)
          </button>
          <button
            type="button"
            className="ak-seg-btn"
            aria-pressed={density === 'compact'}
            onClick={() => onChangeDensity('compact')}
          >
            compact (40 px)
          </button>
        </div>
      </div>

      <div className="ak-table-wrap" role="region" aria-label="Tabla de citas ficticias" tabIndex={0}>
        <table className="ak-density-table">
          <thead>
            <tr>
              <th scope="col">Hora</th>
              <th scope="col">Paciente</th>
              <th scope="col">Motivo de sesión</th>
              <th scope="col">Modalidad</th>
              <th scope="col">Estado</th>
            </tr>
          </thead>
          <tbody>
            {FICTIONAL_APPOINTMENTS.map((appt) => {
              const statusStyle = getAppointmentStatusStyle(appt.status);
              const StatusIcon = statusStyle.Icon;
              return (
                <tr key={appt.id}>
                  <td className="ak-tabular" style={{ fontWeight: 700 }}>{appt.time}</td>
                  <td style={{ fontWeight: 700 }}>{appt.patient}</td>
                  <td>{appt.reason}</td>
                  <td>{appt.modality}</td>
                  <td>
                    <span
                      className="ak-status-pill"
                      style={{
                        backgroundColor: statusStyle.bg,
                        borderColor: statusStyle.border,
                        color: statusStyle.fg,
                      }}
                    >
                      <StatusIcon size={14} strokeWidth={2.2} aria-hidden={true} />
                      {appt.statusLabel}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
