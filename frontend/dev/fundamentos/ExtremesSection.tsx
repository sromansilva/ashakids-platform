import type React from 'react';
import { useState } from 'react';
import { CircleCheck, Download, Eye, Info, Lock, Star } from 'lucide-react';
import {
  type ComposerMode,
  INITIAL_SUPPORT_MESSAGES,
  SELF_SUFFICIENCY_SCALE,
  type SupportMessage,
} from './data';

export function ExtremesSection() {
  const [mundoNotice, setMundoNotice] = useState<string>('');
  const [composerMode, setComposerMode] = useState<ComposerMode>('public');
  const [composerDraft, setComposerDraft] = useState<string>('');
  const [supportMessages, setSupportMessages] = useState<readonly SupportMessage[]>(INITIAL_SUPPORT_MESSAGES);
  const [pdfMessage, setPdfMessage] = useState<string>('');

  const handleSupportSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = composerDraft.trim();
    if (!trimmed) return;
    const nextMessage: SupportMessage = {
      id: `msg-${supportMessages.length + 1}`,
      visibility: composerMode,
      author: composerMode === 'public' ? 'Valeria Soporte' : 'Equipo técnico',
      time: 'Ahora mismo',
      body: trimmed,
    };
    setSupportMessages([...supportMessages, nextMessage]);
    setComposerDraft('');
  };

  return (
    <section id="extremos" className="ak-panel" aria-labelledby="heading-extremos">
      <div className="ak-section-head">
        <h2 id="heading-extremos" className="ak-t-title">Prueba de extremos</h2>
        <p className="ak-t-body" style={{ color: 'var(--ak-text-2)' }}>
          Tres bocetos funcionales de bajo costo construidos únicamente con los tokens del sistema para verificar rango infantil, soporte técnico y lectura clínica.
        </p>
      </div>

      <div className="ak-extremes-grid">
        {/* Extremo 1: Mundo ASHA */}
        <article className="ak-extreme-frame" data-role="padre" aria-labelledby="extremo-mundo-title">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--ak-space-3)' }}>
            <h3 id="extremo-mundo-title" className="ak-t-subtitle">
              Boceto 1: Mundo ASHA (forzado con data-role=&quot;padre&quot;)
            </h3>
            <button
              type="button"
              className="ak-btn-secondary"
              onClick={() => setMundoNotice('Regreso al espacio familiar activado.')}
            >
              Volver al espacio familiar
            </button>
          </div>

          <div className="ak-mundo-stage">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ak-space-4)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ak-space-2)' }}>
                <h4 className="ak-t-display">Hola, Nico</h4>
                <p className="ak-t-body" style={{ color: 'var(--ak-text-2)' }}>
                  Hoy practicamos sonidos suaves en el Mundo del Habla junto a Ashi.
                </p>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ak-space-3)' }}>
                <button
                  type="button"
                  className="ak-mundo-btn-primary"
                  onClick={() => setMundoNotice('Actividad iniciada en el Mundo del Habla.')}
                >
                  Jugar ahora
                </button>
                <button
                  type="button"
                  className="ak-mundo-btn-secondary"
                  onClick={() => setMundoNotice('Selector de los 5 mundos disponible.')}
                >
                  Cambiar de mundo
                </button>
              </div>

              {mundoNotice && (
                <p className="ak-t-small" aria-live="polite" style={{ color: 'var(--ak-accent-text)' }}>
                  {mundoNotice}
                </p>
              )}
            </div>

            <img
              src="/illustrations/ashi-hero-v1.png"
              alt="Ashi acompaña a Nico en el Mundo del Habla"
              className="ak-mundo-img"
            />
          </div>
        </article>

        {/* Extremo 2: Ticket de Soporte */}
        <article className="ak-extreme-frame" data-role="soporte" aria-labelledby="extremo-soporte-title">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--ak-space-3)' }}>
            <h3 id="extremo-soporte-title" className="ak-t-subtitle">
              Boceto 2: Ticket de Soporte con respuesta pública y nota interna
            </h3>
            <span
              className="ak-status-pill"
              style={{ backgroundColor: 'var(--ak-info-bg)', borderColor: 'var(--ak-info-border)', color: 'var(--ak-info-fg)' }}
            >
              <Info size={14} strokeWidth={2.2} aria-hidden={true} />
              En atención
            </span>
          </div>

          <div className="ak-ticket-shell">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ak-space-1)' }}>
              <span className="ak-t-small ak-tabular">Incidencia técnica #INC-204</span>
              <h4 className="ak-t-title">Audio intermitente al iniciar sesión virtual</h4>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ak-space-3)' }}>
              {supportMessages.map((msg) => {
                const isInternal = msg.visibility === 'internal';
                return (
                  <div
                    key={msg.id}
                    className={isInternal ? 'ak-msg-internal' : 'ak-msg-public'}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--ak-space-2)' }}>
                      <span
                        className="ak-status-pill"
                        style={
                          isInternal
                            ? { backgroundColor: 'var(--ak-surface-card)', borderColor: 'var(--ak-warning-border)', color: 'var(--ak-warning-fg)' }
                            : { backgroundColor: 'var(--ak-surface-sunken)', borderColor: 'var(--ak-border)', color: 'var(--ak-text)' }
                        }
                      >
                        {isInternal ? (
                          <Lock size={14} strokeWidth={2.2} aria-hidden={true} />
                        ) : (
                          <Eye size={14} strokeWidth={2.2} aria-hidden={true} />
                        )}
                        {isInternal ? 'Nota interna · solo soporte' : 'Visible para el solicitante'}
                      </span>
                      <span className="ak-t-small ak-tabular">
                        {msg.author}, {msg.time}
                      </span>
                    </div>
                    <p className="ak-t-body" style={{ color: isInternal ? 'var(--ak-warning-fg)' : 'var(--ak-text)' }}>
                      {msg.body}
                    </p>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSupportSubmit}
              className={`ak-composer ${composerMode === 'internal' ? 'ak-composer-internal' : 'ak-composer-public'}`}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--ak-space-3)' }}>
                <div className="ak-segmented" role="group" aria-label="Modo del compositor de soporte">
                  <button
                    type="button"
                    className="ak-seg-btn"
                    aria-pressed={composerMode === 'public'}
                    onClick={() => setComposerMode('public')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--ak-space-1)' }}
                  >
                    <Eye size={15} strokeWidth={2.2} aria-hidden={true} />
                    Respuesta pública
                  </button>
                  <button
                    type="button"
                    className="ak-seg-btn"
                    aria-pressed={composerMode === 'internal'}
                    onClick={() => setComposerMode('internal')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--ak-space-1)' }}
                  >
                    <Lock size={15} strokeWidth={2.2} aria-hidden={true} />
                    Nota interna
                  </button>
                </div>

                <span
                  className="ak-t-small"
                  style={{ color: composerMode === 'internal' ? 'var(--ak-warning-fg)' : 'var(--ak-text-2)' }}
                >
                  Modo activo: {composerMode === 'internal' ? 'Nota interna · solo soporte' : 'Visible para el solicitante'}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ak-space-1)' }}>
                <label htmlFor="support-composer-input" className="ak-t-small" style={{ color: 'var(--ak-text)' }}>
                  {composerMode === 'internal' ? 'Escribir nota interna del equipo técnico' : 'Escribir respuesta para el solicitante'}
                </label>
                <textarea
                  id="support-composer-input"
                  className="ak-textarea"
                  value={composerDraft}
                  onChange={(e) => setComposerDraft(e.target.value)}
                  placeholder={
                    composerMode === 'internal'
                      ? 'Anota detalles de diagnóstico visibles solo para soporte...'
                      : 'Redacta indicaciones claras para la persona usuaria...'
                  }
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="ak-btn-primary">
                  {composerMode === 'internal' ? 'Guardar nota interna' : 'Enviar respuesta pública'}
                </button>
              </div>
            </form>
          </div>
        </article>

        {/* Extremo 3: Informe clínico firmado */}
        <article className="ak-extreme-frame" aria-labelledby="extremo-informe-title">
          <h3 id="extremo-informe-title" className="ak-t-subtitle">
            Boceto 3: Informe clínico firmado (columna máxima de 72 caracteres)
          </h3>

          <div className="ak-report-sheet">
            <div className="ak-report-header">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ak-space-2)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--ak-space-2)' }}>
                  <h4 className="ak-t-title">Informe de evolución clínica</h4>
                  <span
                    className="ak-status-pill"
                    style={{ backgroundColor: 'var(--ak-success-bg)', borderColor: 'var(--ak-success-border)', color: 'var(--ak-success-fg)' }}
                  >
                    <CircleCheck size={14} strokeWidth={2.2} aria-hidden={true} />
                    Firmado
                  </span>
                </div>
                <p className="ak-t-small ak-tabular">
                  Paciente: Nico Prueba, sesión del 14 de noviembre de 2026, especialista Valeria Mendoza
                </p>
              </div>

              <button
                type="button"
                className="ak-btn-primary"
                onClick={() => setPdfMessage('PDF generado para descarga en entorno local.')}
              >
                <Download size={18} strokeWidth={2.2} aria-hidden={true} />
                Descargar PDF
              </button>
            </div>

            {pdfMessage && (
              <p className="ak-t-small" aria-live="polite" style={{ color: 'var(--ak-success-fg)' }}>
                {pdfMessage}
              </p>
            )}

            <div className="ak-report-column">
              <div className="ak-report-field">
                <h5 className="ak-t-subtitle">Observaciones</h5>
                <p className="ak-t-body-read">
                  Nico participó de forma constante durante toda la sesión presencial. Logró mantener el punto articulatorio alveolar en repeticiones aisladas y en sílabas directas con apoyo visual breve.
                </p>
              </div>

              <div className="ak-report-field">
                <h5 className="ak-t-subtitle">Objetivos trabajados</h5>
                <p className="ak-t-body-read">
                  Consolidar la producción del fonema /r/ simple en posición intervocálica y favorecer la autocorrección auditiva en palabras de uso cotidiano.
                </p>
              </div>

              <div className="ak-report-field">
                <h5 className="ak-t-subtitle">Nivel de autosuficiencia (1 a 5)</h5>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--ak-space-3)' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }} aria-hidden="true">
                    {SELF_SUFFICIENCY_SCALE.map((item) => {
                      const active = item.level <= 4;
                      return (
                        <Star
                          key={item.level}
                          size={20}
                          strokeWidth={2}
                          color={active ? 'var(--ak-accent)' : 'var(--ak-border-strong)'}
                          fill={active ? 'var(--ak-accent)' : 'none'}
                        />
                      );
                    })}
                  </div>
                  <span className="ak-t-body-read ak-tabular" style={{ fontWeight: 700 }}>
                    Nivel 4 de 5: Independiente con apoyo verbal mínimo
                  </span>
                </div>
              </div>

              <div className="ak-report-field">
                <h5 className="ak-t-subtitle">Próximos pasos</h5>
                <p className="ak-t-body-read">
                  Continuar con diez minutos de práctica en el Mundo del Habla tres veces por semana y reevaluar el avance en la siguiente sesión de control.
                </p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
