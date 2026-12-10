import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, UserCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  adminService,
  SOLICITUDES_QUERY_KEY,
  type SolicitudAcceso,
} from "@/modules/admin/infrastructure/adminService";
import { SolicitudCard } from "./solicitudes/SolicitudCard";
import { SolicitudDetalle } from "./solicitudes/SolicitudDetalle";
import { RechazoSolicitudDialog } from "./solicitudes/RechazoSolicitudDialog";
import {
  describirResultado,
  type DniFeedback,
  type Resultado,
} from "./solicitudes/solicitudesFormat";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { SplitView } from "@/shared/presentation/components/common/SplitView";

type Filtro = "PENDIENTE" | "APROBADA" | "RECHAZADA";

const FILTROS: Array<{ key: Filtro; label: string; toneClass: string }> = [
  { key: "PENDIENTE", label: "Pendientes", toneClass: "text-orange-600" },
  { key: "APROBADA", label: "Aprobadas", toneClass: "text-ok-ink" },
  { key: "RECHAZADA", label: "Rechazadas", toneClass: "text-danger-ink" },
];

const TONE_CLASS: Record<Resultado["tone"], string> = {
  ok: "border-ok/30 bg-ok-soft text-ok-ink",
  warn: "border-warn/30 bg-warn-soft text-warn-ink",
  error: "border-danger/30 bg-danger-soft text-danger-ink",
};

export function AdminSolicitudes() {
  const queryClient = useQueryClient();
  const [filtro, setFiltro] = useState<Filtro>("PENDIENTE");
  const [items, setItems] = useState<SolicitudAcceso[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Confirmación inline para aprobar
  const [confirmingAprobar, setConfirmingAprobar] = useState(false);

  // Diálogo modal para rechazar con motivo
  const [rejectingSolicitud, setRejectingSolicitud] = useState<SolicitudAcceso | null>(null);
  const [rejectError, setRejectError] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [reenviando, setReenviando] = useState(false);
  const [verificandoDni, setVerificandoDni] = useState(false);
  const [dniFeedbackMap, setDniFeedbackMap] = useState<Record<number, DniFeedback>>({});
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<{ index: number } | null>(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await adminService.getSolicitudesAcceso();
      setItems(Array.isArray(res?.items) ? res.items : []);
      void queryClient.invalidateQueries({ queryKey: SOLICITUDES_QUERY_KEY });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "No se pudieron cargar las solicitudes.");
    } finally {
      setLoading(false);
    }
  }, [queryClient]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const counts = useMemo(
    () => ({
      PENDIENTE: items.filter((i) => i.estado === "PENDIENTE" || i.estado === "PROCESANDO").length,
      APROBADA: items.filter((i) => i.estado === "APROBADA").length,
      RECHAZADA: items.filter((i) => i.estado === "RECHAZADA").length,
    }),
    [items],
  );

  const visibles = useMemo(
    () =>
      items.filter((i) =>
        filtro === "PENDIENTE" ? i.estado === "PENDIENTE" || i.estado === "PROCESANDO" : i.estado === filtro,
      ),
    [items, filtro],
  );
  const seleccionada = visibles.find((i) => i.id_solicitud === selectedId) ?? null;

  useEffect(() => {
    if (loading || pendingFocusRef.current === null) return;
    const { index } = pendingFocusRef.current;
    pendingFocusRef.current = null;
    requestAnimationFrame(() => {
      const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button");
      if (buttons && buttons.length > 0) {
        buttons[Math.min(index, buttons.length - 1)]?.focus();
      } else {
        listRef.current?.focus();
      }
    });
  }, [loading, visibles]);

  const cambiarFiltro = (f: Filtro) => {
    setFiltro(f);
    setSelectedId(null);
    setConfirmingAprobar(false);
    setRejectingSolicitud(null);
  };

  async function reenviar(s: SolicitudAcceso) {
    if (!s.id_usuario_creado) return;
    setReenviando(true);
    setResultado(null);
    try {
      const res = await adminService.reenviarActivacion(s.id_usuario_creado);
      setResultado({
        tone: res.correo_estado === "ENVIADO" ? "ok" : "warn",
        lines: [
          res.correo_estado === "ENVIADO"
            ? "Correo de activación enviado."
            : `Correo de activación: ${res.correo_estado}.`,
        ],
      });
      if (res.correo_estado === "ENVIADO") {
        setItems((current) =>
          current.map((item) => (item.id_solicitud === s.id_solicitud ? { ...item, correo_estado: "ENVIADO" } : item)),
        );
      }
    } catch (err) {
      setResultado({
        tone: "error",
        lines: [err instanceof Error ? err.message : "No se pudo reenviar la activación."],
      });
    } finally {
      setReenviando(false);
    }
  }

  async function ejecutarAprobacion(s: SolicitudAcceso) {
    const index = visibles.findIndex((item) => item.id_solicitud === s.id_solicitud);
    setBusy(true);
    try {
      const res = await adminService.aprobarSolicitudAcceso(s.id_solicitud);
      setResultado(describirResultado("aprobar", res));
      setSelectedId(null);
      pendingFocusRef.current = { index: index >= 0 ? index : 0 };
      void queryClient.invalidateQueries({ queryKey: SOLICITUDES_QUERY_KEY });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo completar la acción.";
      setResultado({ tone: "error", lines: [msg] });
    } finally {
      setConfirmingAprobar(false);
      setBusy(false);
      await cargar();
    }
  }

  async function ejecutarRechazo(s: SolicitudAcceso, motivo: string) {
    const index = visibles.findIndex((item) => item.id_solicitud === s.id_solicitud);
    setBusy(true);
    setRejectError(null);
    try {
      const res = await adminService.rechazarSolicitud(s.id_solicitud, motivo);
      setResultado(describirResultado("rechazar", res));
      setRejectingSolicitud(null);
      setSelectedId(null);
      pendingFocusRef.current = { index: index >= 0 ? index : 0 };
      void queryClient.invalidateQueries({ queryKey: SOLICITUDES_QUERY_KEY });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo rechazar la solicitud.";
      setRejectError(msg);
      setResultado({ tone: "error", lines: [msg] });
    } finally {
      setBusy(false);
      await cargar();
    }
  }

  async function verificarDni(s: SolicitudAcceso) {
    setVerificandoDni(true);
    try {
      const res = await adminService.verificarDniSolicitud(s.id_solicitud);
      setDniFeedbackMap((prev) => ({
        ...prev,
        [s.id_solicitud]: {
          estado: res.estado,
          verificado_en: res.verificado_en,
          nombre_reniec: res.nombre_reniec,
        },
      }));
      setItems((current) =>
        current.map((item) =>
          item.id_solicitud === s.id_solicitud
            ? {
                ...item,
                dni_verificacion_estado: res.estado,
                dni_verificado_en: res.verificado_en,
              }
            : item,
        ),
      );
    } catch (err) {
      setDniFeedbackMap((prev) => ({
        ...prev,
        [s.id_solicitud]: {
          estado: "ERROR",
          verificado_en: new Date().toISOString(),
        },
      }));
    } finally {
      setVerificandoDni(false);
    }
  }

  return (
    <PageShell>
      <PageHeader
        title="Solicitudes de acceso"
        description="Acceso por WhatsApp. Aprueba antes de crear la cuenta."
        actions={
          <Btn
            type="button"
            variant="outline"
            size="md"
            onClick={() => void cargar()}
            disabled={loading}
            aria-label="Actualizar solicitudes"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Actualizar
          </Btn>
        }
      />

      <div
        role="note"
        className="rounded-2xl border border-line bg-surface-2 px-4 py-3 text-xs leading-relaxed text-ink-2 sm:text-sm"
      >
        Las solicitudes pendientes se conservan hasta su revisión. En las solicitudes aprobadas, los nombres, apellidos y correo se depuran 30 días después de la revisión.
      </div>

      {resultado && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-start gap-3 rounded-2xl border p-4 text-sm font-semibold ${TONE_CLASS[resultado.tone]}`}
        >
          {resultado.tone === "ok" ? (
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            {resultado.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <button type="button" onClick={() => setResultado(null)} className="text-xs font-bold underline cursor-pointer">
            Cerrar
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {FILTROS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filtro === f.key}
            onClick={() => cambiarFiltro(f.key)}
            className={`rounded-3xl border-2 p-3 text-left transition-all sm:p-3.5 cursor-pointer ${
              filtro === f.key
                ? "border-violet-600 bg-violet-100 asha-press asha-press-violet"
                : "border-line bg-white hover:bg-violet-50"
            }`}
          >
            <span className={`block font-display text-2xl font-semibold ${f.toneClass}`}>
              {counts[f.key]}
            </span>
            <span className="text-xs font-bold text-ink-2">{f.label}</span>
          </button>
        ))}
      </div>

      {loadError ? (
        <div role="alert" className="rounded-3xl border-2 border-danger/30 bg-danger-soft p-6 text-center">
          <p className="mb-3 font-bold text-danger-ink">{loadError}</p>
          <Btn
            type="button"
            variant="primary"
            size="md"
            onClick={() => void cargar()}
          >
            Reintentar
          </Btn>
        </div>
      ) : loading && items.length === 0 ? (
        <Crd className="flex items-center justify-center gap-2 p-10 text-sm font-bold text-ink-2">
          <Loader2 size={18} className="animate-spin" /> Cargando solicitudes…
        </Crd>
      ) : (
        <SplitView
          detailLabel="Detalle de la solicitud"
          detailKey={seleccionada?.id_solicitud ?? null}
          onCloseDetail={seleccionada ? () => setSelectedId(null) : undefined}
          backLabel="Volver a solicitudes"
          list={
            <div ref={listRef} tabIndex={-1} className="flex flex-col gap-2.5 focus:outline-none">
              {visibles.length === 0 && (
                <Crd className="p-8 text-center">
                  <p className="font-extrabold text-ink">
                    No hay solicitudes {FILTROS.find((f) => f.key === filtro)?.label.toLowerCase()}
                  </p>
                  <p className="text-sm font-medium text-ink-2">
                    Cuando una familia escriba por WhatsApp, aparecerá aquí.
                  </p>
                </Crd>
              )}
              {visibles.map((s) => (
                <SolicitudCard
                  key={s.id_solicitud}
                  solicitud={s}
                  selected={selectedId === s.id_solicitud}
                  onSelect={() => {
                    setSelectedId(s.id_solicitud);
                    setConfirmingAprobar(false);
                    setRejectingSolicitud(null);
                  }}
                />
              ))}
            </div>
          }
          detail={
            !seleccionada ? (
              <Crd className="hidden xl:flex flex-col items-center justify-center p-10 text-center">
                <UserCheck size={32} className="mb-3 text-violet-600" />
                <p className="mb-1 font-extrabold text-ink">Selecciona una solicitud</p>
                <p className="text-sm font-medium text-ink-2">Elige una tarjeta para ver los datos y decidir.</p>
              </Crd>
            ) : (
              <SolicitudDetalle
                s={seleccionada}
                dniFeedback={dniFeedbackMap[seleccionada.id_solicitud]}
                confirmingAprobar={confirmingAprobar}
                busy={busy}
                verificandoDni={verificandoDni}
                onAskAprobar={() => setConfirmingAprobar(true)}
                onCancelAprobar={() => setConfirmingAprobar(false)}
                onConfirmAprobar={() => void ejecutarAprobacion(seleccionada)}
                onOpenRejectDialog={() => {
                  setConfirmingAprobar(false);
                  setRejectError(null);
                  setRejectingSolicitud(seleccionada);
                }}
                onVerificarDni={() => void verificarDni(seleccionada)}
                onReenviar={() => void reenviar(seleccionada)}
                reenviando={reenviando}
              />
            )
          }
        />
      )}

      {rejectingSolicitud && (
        <RechazoSolicitudDialog
          solicitud={rejectingSolicitud}
          busy={busy}
          error={rejectError}
          onClose={() => {
            if (!busy) {
              setRejectingSolicitud(null);
              setRejectError(null);
            }
          }}
          onConfirm={(motivo) => void ejecutarRechazo(rejectingSolicitud, motivo)}
        />
      )}
    </PageShell>
  );
}
