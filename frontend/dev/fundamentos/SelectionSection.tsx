import type React from 'react';
import { useRef, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { FICTIONAL_PATIENTS } from './data';

export function SelectionSection() {
  const [selectedPatientId, setSelectedPatientId] = useState<string>('pac-1');
  const [focusedPatientIdx, setFocusedPatientIdx] = useState<number>(0);
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);

  const selectedPatient =
    FICTIONAL_PATIENTS.find((p) => p.id === selectedPatientId) ?? FICTIONAL_PATIENTS[0];

  const handleOptionKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, index: number) => {
    const count = FICTIONAL_PATIENTS.length;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (index + 1) % count;
      setFocusedPatientIdx(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (index - 1 + count) % count;
      setFocusedPatientIdx(prev);
      optionRefs.current[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setFocusedPatientIdx(0);
      optionRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = count - 1;
      setFocusedPatientIdx(last);
      optionRefs.current[last]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedPatientId(FICTIONAL_PATIENTS[index].id);
      setFocusedPatientIdx(index);
    }
  };

  return (
    <section id="marcador" className="ak-panel" aria-labelledby="heading-marcador">
      <div className="ak-section-head">
        <h2 id="heading-marcador" className="ak-t-title">Marcador de selección</h2>
        <p className="ak-t-body" style={{ color: 'var(--ak-text-2)' }}>
          Rasgo reconocible en todo el sistema: tinte --ak-accent-soft, barra izquierda de 3 px en --ak-select-bar y texto en peso 700. Usa las flechas arriba o abajo y pulsa Enter para seleccionar.
        </p>
      </div>

      <div
        role="listbox"
        aria-label="Pacientes ficticios asignados"
        className="ak-listbox"
      >
        {FICTIONAL_PATIENTS.map((patient, index) => {
          const isSelected = patient.id === selectedPatientId;
          return (
            <div
              key={patient.id}
              ref={(el) => {
                optionRefs.current[index] = el;
              }}
              role="option"
              aria-selected={isSelected}
              tabIndex={index === focusedPatientIdx ? 0 : -1}
              className="ak-listbox-option"
              onClick={() => {
                setSelectedPatientId(patient.id);
                setFocusedPatientIdx(index);
              }}
              onKeyDown={(e) => handleOptionKeyDown(e, index)}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span
                  style={{
                    fontSize: '16px',
                    lineHeight: '24px',
                    fontWeight: isSelected ? 700 : 500,
                    color: isSelected ? 'var(--ak-accent-text)' : 'var(--ak-text)',
                  }}
                >
                  {patient.name}
                </span>
                <span className="ak-t-small">{patient.area}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--ak-space-3)' }}>
                <span className="ak-t-small ak-tabular" style={{ fontWeight: 700, color: 'var(--ak-text)' }}>
                  {patient.nextTime}
                </span>
                {isSelected && (
                  <span
                    className="ak-status-pill"
                    style={{
                      backgroundColor: 'var(--ak-surface-card)',
                      borderColor: 'var(--ak-accent)',
                      color: 'var(--ak-accent-text)',
                    }}
                  >
                    <CircleCheck size={14} strokeWidth={2.2} aria-hidden={true} />
                    Seleccionado
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="ak-t-small" aria-live="polite">
        Paciente activo en el panel: <strong style={{ color: 'var(--ak-text)' }}>{selectedPatient.name}</strong> ({selectedPatient.area}, próxima cita {selectedPatient.nextTime}).
      </p>
    </section>
  );
}
