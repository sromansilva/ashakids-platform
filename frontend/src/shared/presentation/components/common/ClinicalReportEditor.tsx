import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Mic, Save } from 'lucide-react';
import { useRemote, useWrite } from '@/shared/application/hooks/useRemoteData';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Report, ReportData } from '@/modules/clinica/domain/clinical';
import { RemoteFeedback } from './RemoteFeedback';
import { ReportHelpLevel } from './ReportHelpLevel';
import { TherapistVoiceAIWidget } from './TherapistVoiceAIWidget';
import { helpLevels, incompleteTemplateFields, reportTemplates, type NarrativeField } from './reportFormGuidance';
import { appendArticulationResultToObservations, parseArticulationHistory } from '@/shared/application/articulationReportEntries';
import { useAuth } from '@/modules/auth/application/useAuth';
import { Btn } from './Btn';
import { ConfirmDialog } from './Dialog';
import { StatusBadge } from './StatusBadge';
import { reportStatusTone } from './statusTone';

export const REPORT_AUTOSAVE_DELAY_MS = 20_000;

export const reportLabels = {
  observaciones_iniciales: 'Observaciones iniciales',
  objetivos_trabajados: 'Objetivos trabajados',
  nivel_ayuda: 'Nivel de autosuficiencia',
  proximos_pasos: 'Próximos pasos',
} as const;

export const emptyReport: ReportData = {
  observaciones_iniciales: '',
  objetivos_trabajados: '',
  nivel_ayuda: '',
  proximos_pasos: '',
};

export function ClinicalReportEditor({
  id,
  initial,
  patientName,
  patientId,
  sessionType = 'INTRODUCTORIA',
  twoColumns = false,
  downloadAction,
  previewAction,
  planAction,
  onSaved,
}: {
  id: number;
  initial: ReportData & Partial<Pick<Report, 'estado_reporte' | 'fecha_firma'>>;
  patientName?: string;
  patientId?: number;
  sessionType?: 'INTRODUCTORIA' | 'TERAPIA';
  twoColumns?: boolean;
  downloadAction?: ReactNode;
  previewAction?: ReactNode;
  planAction?: ReactNode;
  onSaved?: () => void;
}) {
  const { role } = useAuth();
  const isTherapist = String(role ?? '').toUpperCase() === 'TERAPEUTA';
  const [form, setForm] = useState<ReportData>(() => ({
    observaciones_iniciales: initial.observaciones_iniciales,
    objetivos_trabajados: initial.objetivos_trabajados,
    nivel_ayuda: initial.nivel_ayuda,
    proximos_pasos: initial.proximos_pasos,
  }));
  const formId = useId();
  const textareas = useRef<Partial<Record<NarrativeField, HTMLTextAreaElement>>>({});
  const templates = reportTemplates(patientName);
  const [dirty, setDirty] = useState(false);
  const [reportStatus, setReportStatus] = useState<'BORRADOR' | 'FIRMADO'>(initial.estado_reporte ?? 'BORRADOR');
  const [signedAt, setSignedAt] = useState(initial.fecha_firma ?? null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [lastSaveWasAutomatic, setLastSaveWasAutomatic] = useState(false);
  const [validation, setValidation] = useState(false);
  const editRevision = useRef(0);
  const submittedRevision = useRef(0);
  const lastAutoSaveAttempt = useRef(0);
  const saveWasAutomatic = useRef(false);
  const incomplete = incompleteTemplateFields(form);
  const session = useRemote(['session-for-signing', id], (signal) => sessionsService.get(id, signal));
  const history = useRemote(
    ['articulation-history', id],
    (signal) => sessionsService.articulationHistory(id, signal),
    typeof patientId === 'number' && Number.isInteger(patientId) && patientId > 0,
  );
  const priorResults = parseArticulationHistory(history.data ?? []);
  const hasStandardHelpLevel = helpLevels.some((level) => level.value === form.nivel_ayuda);

  const update = (key: keyof ReportData, value: string) => {
    editRevision.current += 1;
    setDirty(true);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const useTemplate = (key: NarrativeField) => {
    if (form[key]?.trim()) return;
    update(key, templates[key]);
    requestAnimationFrame(() => {
      const textarea = textareas.current[key];
      textarea?.focus();
      const first = templates[key].indexOf('[');
      const last = templates[key].indexOf(']', first);
      if (first >= 0) textarea?.setSelectionRange(first, last + 1);
    });
  };

  const save = useWrite(
    (draft: ReportData) => sessionsService.saveReport(id, draft),
    () => {
      setDirty(editRevision.current !== submittedRevision.current);
      setLastSavedAt(new Date());
      setLastSaveWasAutomatic(saveWasAutomatic.current);
      saveWasAutomatic.current = false;
      onSaved?.();
    }
  );
  const saveSubmitRef = useRef(save.submit);
  saveSubmitRef.current = save.submit;
  useEffect(() => {
    if (!dirty || reportStatus === 'FIRMADO' || save.isPending || editRevision.current <= lastAutoSaveAttempt.current) return;
    const revision = editRevision.current;
    const draft = { ...form };
    const timeout = window.setTimeout(() => {
      if (editRevision.current !== revision || revision <= lastAutoSaveAttempt.current) return;
      lastAutoSaveAttempt.current = revision;
      submittedRevision.current = revision;
      saveWasAutomatic.current = true;
      void saveSubmitRef.current(draft);
    }, REPORT_AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [dirty, form, reportStatus, save.isPending]);
  const sign = useWrite<void>(
    () => sessionsService.signReport(id),
    () => {
      setReportStatus('FIRMADO');
      setSignedAt(new Date().toISOString());
      onSaved?.();
    },
  );
  const [confirmingSign, setConfirmingSign] = useState(false);
  // Qué falta para poder firmar: se muestra mientras «Firmar y publicar» está apagado.
  const signBlockers: string[] = [];
  if (session.data?.estado_sesion !== 'FINALIZADA' || session.data?.asistencia !== 'ASISTIO') signBlockers.push('La sesión debe estar finalizada y registrar asistencia para firmar');
  if (!form.observaciones_iniciales?.trim()) signBlockers.push('Completa las observaciones iniciales');
  if (!form.objetivos_trabajados?.trim()) signBlockers.push('Completa los objetivos trabajados');
  if (!form.nivel_ayuda?.trim()) signBlockers.push('Elige el nivel de autosuficiencia');
  else if (!hasStandardHelpLevel) signBlockers.push('Selecciona uno de los cinco niveles de autosuficiencia (el nivel histórico solo se conserva al guardar)');
  if (!form.proximos_pasos?.trim()) signBlockers.push('Completa los próximos pasos');
  if (dirty || save.isPending) signBlockers.push('Espera a que se guarde el borrador');
  const blockersId = `${formId}-sign-blockers`;

  return (
    <form
      className={isTherapist && twoColumns
        ? 'flex h-full min-h-0 flex-col gap-3'
        : isTherapist
          ? 'in-data-[role=terapeuta]:flex in-data-[role=terapeuta]:min-h-full in-data-[role=terapeuta]:flex-col in-data-[role=terapeuta]:gap-4 in-data-[role=terapeuta]:space-y-0'
          : ''}
      onSubmit={(e) => {
        e.preventDefault();
        setValidation(true);
        if (incomplete.length) {
          textareas.current[incomplete[0]]?.focus();
          return;
        }
        saveWasAutomatic.current = false;
        submittedRevision.current = editRevision.current;
        void save.submit({ ...form });
      }}
    >
      <div className={isTherapist && twoColumns
        ? 'min-h-0 flex-1 space-y-3 overflow-y-auto pr-2 pb-2'
        : isTherapist
          ? 'space-y-4'
          : twoColumns ? 'space-y-3' : 'space-y-4'}>
      {!twoColumns && (
        <div className="flex flex-col gap-x-3 gap-y-1 rounded-xl border border-violet-100 bg-violet-50/60 px-4 py-3 text-sm text-[#4B4264] sm:flex-row sm:items-start">
          <p className="shrink-0 font-extrabold text-[#1C1135]">
            {sessionType === 'INTRODUCTORIA' ? 'Línea base de la sesión introductoria' : 'Seguimiento de objetivos'}
          </p>
          <p className="text-xs leading-relaxed">
            {sessionType === 'INTRODUCTORIA'
              ? 'Registra lo que se observó realmente en esta sesión. El reporte no crea resultados previos ni completa datos clínicos automáticamente.'
              : 'Consulta resultados revisados que ya fueron guardados en reportes anteriores del mismo paciente. La comparación y las conclusiones quedan a cargo del terapeuta.'}
          </p>
        </div>
      )}

      {sessionType === 'TERAPIA' && (
        <section className="space-y-2 rounded-2xl border border-[#E8E5F4] bg-white p-4" aria-labelledby="articulation-history-title">
          <h3 id="articulation-history-title" className="text-sm font-extrabold text-[#1C1135]">Resultados anteriores guardados</h3>
          <p className="text-xs text-[#615274]">Este historial se consulta solo desde reportes clínicos guardados. Los intentos y medallas de los juegos educativos se muestran por separado y no se usan como progreso por objetivo.</p>
          <RemoteFeedback pending={history.isPending} error={history.error} retry={() => void history.refetch()} />
          {history.isSuccess && !history.error && priorResults.length === 0 && (
            <p className="text-xs text-[#615274]">No hay resultados revisados de articulación guardados en reportes anteriores para este paciente.</p>
          )}
          {history.isSuccess && priorResults.length > 0 && (
            <ul className="space-y-2">
              {priorResults.map((entry, index) => (
                <li key={`${entry.id_sesion}-${index}`} className="rounded-xl bg-[#F8F7FC] p-3 text-xs text-[#4B4264]">
                  <p className="font-bold text-[#1C1135]">
                    Sesión #{entry.id_sesion} · {new Date(entry.fecha_hora_inicio).toLocaleDateString('es-PE', { timeZone: 'America/Lima', dateStyle: 'medium' })}
                  </p>
                  <p className="mt-1">Objetivo: {entry.objetivo_articulacion} · Palabra: {entry.palabra_esperada}</p>
                  <p>Resultado revisado: {entry.resultado_revisado}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {isTherapist && planAction && (
        <div className="flex justify-end in-data-[role=terapeuta]:pb-3 in-data-[role=terapeuta]:border-b in-data-[role=terapeuta]:border-ak-border-subtle">
          {planAction}
        </div>
      )}

      {reportStatus !== 'FIRMADO' && <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl border border-violet-100 bg-violet-50/35 px-4 py-3 transition-colors hover:bg-violet-50">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-[#6B46FE] shadow-sm"><Mic size={17} /></span>
          <span>
            <span className="block text-sm font-extrabold text-[#1C1135]">Evaluación fonológica opcional</span>
            <span className="block text-xs text-[#615274]">Transcripción tentativa con consentimiento y revisión del terapeuta</span>
          </span>
          <ChevronDown size={17} className="ml-auto shrink-0 text-[#6B46FE] transition-transform group-open:rotate-180" />
        </summary>
        <div className="pt-3">
          <TherapistVoiceAIWidget
            sessionId={id}
            patientId={patientId}
            patientName={patientName}
            onConfirmResult={(result) => {
              editRevision.current += 1;
              setDirty(true);
              setForm((current) => {
                const nextObservations = appendArticulationResultToObservations(current.observaciones_iniciales, result);
                return nextObservations === current.observaciones_iniciales
                  ? current
                  : { ...current, observaciones_iniciales: nextObservations };
              });
            }}
          />
        </div>
      </details>}

      <div className={twoColumns ? 'grid min-w-0 grid-cols-1 gap-x-4 gap-y-3 xl:grid-cols-2' : 'space-y-4'}>
        {Object.entries(reportLabels).map(([key, label]) => {
          if (key === 'nivel_ayuda') {
            return (
              <div key={key} className="min-w-0">
                <ReportHelpLevel
                  id={`${formId}-help`}
                  value={form.nivel_ayuda}
                  disabled={save.isPending || reportStatus === 'FIRMADO'}
                  onChange={(value) => update(key, value)}
                />
              </div>
            );
          }
          const narrative = key as NarrativeField;
          const invalid = validation && incomplete.includes(narrative);
          return (
            <div className="min-w-0 space-y-2 text-sm text-[#1C1135] in-data-[role=terapeuta]:max-w-[72ch] in-data-[role=terapeuta]:text-ak-text" key={key}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-extrabold text-sm text-[#1C1135]" htmlFor={`${formId}-${key}`}>
                  {label}
                </label>
                {!form[narrative]?.trim() && (
                  <button
                    type="button"
                    disabled={save.isPending || reportStatus === 'FIRMADO'}
                    aria-label={`Usar plantilla de ${label.toLowerCase()}`}
                    className="rounded-xl px-3 py-1 text-xs font-bold text-[#6B46FE] hover:bg-violet-50 transition-colors in-data-[role=terapeuta]:text-ak-accent-text in-data-[role=terapeuta]:hover:bg-ak-accent-soft"
                    onClick={() => useTemplate(narrative)}
                  >
                    Usar plantilla
                  </button>
                )}
              </div>
              <textarea
                ref={(node) => {
                  if (node) textareas.current[narrative] = node;
                }}
                id={`${formId}-${key}`}
                rows={twoColumns ? 3 : 4}
                maxLength={10000}
                disabled={save.isPending || reportStatus === 'FIRMADO'}
                placeholder={templates[narrative]}
                aria-invalid={invalid}
                aria-describedby={invalid ? `${formId}-${key}-error` : undefined}
                className={`w-full rounded-2xl border border-[#E8E5F4] bg-[#F8F7FC] p-3.5 text-xs font-medium leading-relaxed text-[#1C1135] placeholder:text-[#9E95B7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6B46FE] transition-all ${twoColumns ? 'min-h-[76px]' : 'min-h-[90px]'} in-data-[role=terapeuta]:max-w-[72ch] in-data-[role=terapeuta]:rounded-ak-control in-data-[role=terapeuta]:border-ak-border-strong in-data-[role=terapeuta]:bg-ak-surface-card in-data-[role=terapeuta]:text-ak-body-read in-data-[role=terapeuta]:text-ak-text in-data-[role=terapeuta]:placeholder:text-ak-text-muted in-data-[role=terapeuta]:focus:ring-ak-focus`}
                value={form[narrative] ?? ''}
                onChange={(e) => update(narrative, e.target.value)}
              />
              {invalid && (
                <p id={`${formId}-${key}-error`} className="text-xs font-bold text-red-600 in-data-[role=terapeuta]:text-ak-danger-fg">
                  Completa o elimina los espacios entre corchetes de esta plantilla.
                </p>
              )}
            </div>
          );
        })}
      </div>

      {validation && incomplete.length > 0 && (
        <p role="alert" className="text-xs font-bold text-red-600 in-data-[role=terapeuta]:text-ak-danger-fg">
          Completa la plantilla antes de guardar: {incomplete.map((key) => reportLabels[key]).join(', ')}.
        </p>
      )}

      <RemoteFeedback error={save.error} />
      <RemoteFeedback error={sign.error} />
      </div>
      {isTherapist ? (
        <div className={`${twoColumns ? 'shrink-0' : 'sticky bottom-0 mt-auto'} z-(--ak-z-sticky) flex min-w-0 flex-col gap-2 border-t border-ak-border-subtle bg-ak-surface-card px-3 py-3 shadow-ak-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4 sm:pr-48`}>
          {reportStatus === 'FIRMADO' ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusBadge tone={reportStatusTone(reportStatus).tone}>Firmado</StatusBadge>
              {downloadAction}
            </div>
          ) : (
            <>
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <p role="status" aria-live="polite" className="mr-auto text-ak-small font-semibold text-ak-text-2 tabular-nums">
                  {save.isPending
                    ? 'Guardando…'
                    : dirty
                      ? 'Autoguardado tras 20 s sin edición'
                      : lastSavedAt
                        ? `${lastSaveWasAutomatic ? 'Autoguardado' : 'Guardado'} ${new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' }).format(lastSavedAt)}`
                        : 'Autoguardado cada 20 s'}
                </p>
                {previewAction}
                <Btn
                  type="submit"
                  variant="secondary"
                  disabled={save.isPending}
                  loading={save.isPending}
                  leadingIcon={<Save size={16} aria-hidden="true" />}
                  aria-label={save.isPending ? 'Guardando reporte…' : 'Guardar reporte'}
                >
                  {save.isPending ? 'Guardando…' : 'Guardar'}
                </Btn>
                <Btn
                  variant="primary"
                  disabled={sign.isPending || signBlockers.length > 0}
                  aria-describedby={signBlockers.length ? blockersId : undefined}
                  onClick={() => setConfirmingSign(true)}
                  aria-label="Firmar y publicar reporte"
                >
                  {sign.isPending ? 'Firmando…' : 'Firmar y publicar'}
                </Btn>
              </div>
              {signBlockers.length > 0 && (
                <ul id={blockersId} role="note" aria-label="Qué falta para firmar" className="w-full list-disc space-y-0.5 pl-5 text-ak-small font-semibold text-ak-text-2">
                  {signBlockers.map((item) => <li key={item}>{item}</li>)}
                </ul>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {planAction}
          <div className="flex flex-wrap items-center justify-end gap-3">
            {reportStatus === 'FIRMADO' ? (
              <p role="status" className="text-xs font-bold text-emerald-700">
                Reporte firmado{signedAt ? ' · ' + new Date(signedAt).toLocaleString('es-PE') : ''}.
              </p>
            ) : (
              <>
                <button
                  type="button"
                  disabled={sign.isPending || signBlockers.length > 0}
                  aria-describedby={signBlockers.length ? blockersId : undefined}
                  onClick={() => setConfirmingSign(true)}
                  className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-extrabold text-emerald-800 disabled:opacity-50"
                >
                  {sign.isPending ? 'Firmando…' : 'Firmar y publicar reporte'}
                </button>
                {signBlockers.length > 0 && (
                  <ul id={blockersId} role="note" aria-label="Qué falta para firmar" className="w-full list-disc space-y-0.5 pl-5 text-left text-xs font-semibold text-[#615274]">
                    {signBlockers.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                )}
                {confirmingSign && signBlockers.length === 0 && (
                  <div role="alertdialog" aria-label="Confirmar firma del reporte" className="w-full space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-sm font-bold text-emerald-900">
                      Firmar es irreversible: el reporte quedará publicado para la familia y ya no podrás editarlo. ¿Deseas continuar?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={sign.isPending}
                        onClick={() => { setConfirmingSign(false); void sign.submit(undefined); }}
                        className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50">
                        Sí, firmar y publicar
                      </button>
                      <button type="button" onClick={() => setConfirmingSign(false)}
                        className="rounded-xl border border-[#E8E5F4] bg-white px-4 py-2 text-xs font-bold text-[#615274]">
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
            {save.isPending && <p role="status" className="text-xs font-bold text-[#6B46FE]">Guardando borrador automáticamente…</p>}
            {save.isSuccess && !dirty && <p role="status" className="text-xs font-bold text-[#16A34A]">Reporte guardado en el servidor.</p>}
            {dirty && !save.isPending && <p role="status" className="text-xs font-bold text-[#EA580C]">Cambios sin guardar. Se guardarán automáticamente tras 20 segundos sin edición.</p>}
            {downloadAction}
            <button
              type="submit"
              disabled={save.isPending || reportStatus === 'FIRMADO'}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#6B46FE] px-5 py-2.5 text-sm font-extrabold text-white shadow-md transition-all hover:bg-[#5833EA] active:scale-[.98] disabled:opacity-50 cursor-pointer"
            >
              <Save size={16} />
              {save.isPending ? 'Guardando reporte…' : 'Guardar reporte'}
            </button>
          </div>
        </div>
      )}

      {isTherapist && (
        <ConfirmDialog
          open={confirmingSign && signBlockers.length === 0}
          onClose={() => setConfirmingSign(false)}
          title="Confirmar firma del reporte"
          message="Firmar es irreversible: el reporte quedará publicado para la familia y ya no podrás editarlo. ¿Deseas continuar?"
          confirmLabel="Firmar y publicar"
          onConfirm={() => {
            setConfirmingSign(false);
            void sign.submit(undefined);
          }}
          busy={sign.isPending}
        />
      )}
    </form>
  );
}
