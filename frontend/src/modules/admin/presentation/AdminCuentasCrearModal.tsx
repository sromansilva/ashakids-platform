import { TherapistProfileExtras } from './TherapistProfileExtras';
import { childAge } from './childAge';
import { AccountSelect } from './AccountSelect';
import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { publicAssets } from "@/shared/presentation/components/illustrations/publicAssets";
import type { CrearPadrePayload, CrearTerapeutaPayload, RegistroHijo } from "@/modules/auth/domain/auth";
import { TabRole } from "./AdminCuentas";
import { emptyChild, FamilyChildrenFields } from "./FamilyChildrenFields";
import { DniConsultarField } from "./DniConsultarField";
import { RucConsultarField } from "./RucConsultarField";

interface AdminCuentasCrearModalProps {
  isOpen: boolean;
  tab: TabRole;
  errorBanner: string | null;
  formPadre: CrearPadrePayload;
  formTerapeuta: CrearTerapeutaPayload;
  setFormPadre: React.Dispatch<React.SetStateAction<CrearPadrePayload>>;
  setFormTerapeuta: React.Dispatch<React.SetStateAction<CrearTerapeutaPayload>>;
  hijoEnEdicion: RegistroHijo;
  setHijoEnEdicion: React.Dispatch<React.SetStateAction<RegistroHijo>>;
  submitting: boolean;
  onClose: () => void;
  onCrear: () => void;
}

const inputClass =
  "w-full min-h-11 rounded-2xl border-2 border-line bg-surface px-3.5 py-2.5 text-sm font-semibold text-ink outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-ink-3";
const labelClass = "block text-sm font-extrabold text-ink";
const helpClass = "mt-1.5 text-xs leading-5 text-ink-2";
const languageAreas = ["Habla y articulación", "Comprensión y expresión del lenguaje", "Fluidez del habla", "Voz", "Motricidad orofacial"] as const;
const illustration = publicAssets["/illustrations/family-v1.png"];
const MAX_ADDRESS_LENGTH = 200;
const APPROXIMATE_LOCATION_MARKER = " · Ubicación aproximada: ";

function splitApproximateLocation(value: string): { address: string; coordinates: string | null } {
  const markerIndex = value.lastIndexOf(APPROXIMATE_LOCATION_MARKER);
  if (markerIndex >= 0) {
    const coordinates = value.slice(markerIndex + APPROXIMATE_LOCATION_MARKER.length);
    if (/^-?\d{1,3}\.\d{3}, -?\d{1,3}\.\d{3}$/.test(coordinates)) {
      return { address: value.slice(0, markerIndex), coordinates };
    }
  }

  const standalonePrefix = "Ubicación aproximada: ";
  if (value.startsWith(standalonePrefix)) {
    const coordinates = value.slice(standalonePrefix.length);
    if (/^-?\d{1,3}\.\d{3}, -?\d{1,3}\.\d{3}$/.test(coordinates)) {
      return { address: "", coordinates };
    }
  }

  return { address: value, coordinates: null };
}

function formatAddressWithLocation(address: string, coordinates: string | null): string {
  if (!coordinates) return address;
  return address.trim()
    ? `${address}${APPROXIMATE_LOCATION_MARKER}${coordinates}`
    : `Ubicación aproximada: ${coordinates}`;
}

export function AdminCuentasCrearModal({
  isOpen,
  tab,
  errorBanner,
  formPadre,
  formTerapeuta,
  setFormPadre,
  setFormTerapeuta,
  hijoEnEdicion,
  setHijoEnEdicion,
  submitting,
  onClose,
  onCrear,
}: AdminCuentasCrearModalProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const locationRequestId = useRef(0);
  const closeRef = useRef(onClose);
  const busyRef = useRef(submitting);
  const [step, setStep] = useState(0);
  const [locationState, setLocationState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [locationCoordinates, setLocationCoordinates] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [childError, setChildError] = useState<string | null>(null);
  const parent = tab === "PADRE";
  const storedLocation = splitApproximateLocation(formPadre.direccion ?? "");
  const approximateCoordinates = locationCoordinates ?? storedLocation.coordinates;
  const addressValue = storedLocation.address;
  const addressSuffix = approximateCoordinates
    ? `${APPROXIMATE_LOCATION_MARKER}${approximateCoordinates}`
    : "";
  const addressMaxLength = Math.max(0, MAX_ADDRESS_LENGTH - addressSuffix.length);
  const addressRef = useRef(formPadre.direccion ?? "");
  addressRef.current = formPadre.direccion ?? "";
  const steps = parent
    ? ["Identificación", "Contacto y dirección", "Hijos"]
    : ["Identificación", "Perfil profesional", "Revisión"];
  const lastStep = steps.length - 1;
  closeRef.current = onClose;
  busyRef.current = submitting;
  useEffect(() => {
    locationRequestId.current += 1;
    if (isOpen) {
      setStep(0);
      setLocationState("idle");
      setLocationCoordinates(null);
      setLocationError(null);
      setChildError(null);
    }
  }, [isOpen, tab]);
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusFirst = () => {
      dialog.current
        ?.querySelector<HTMLElement>(
          "input:not([disabled]), select:not([disabled]), button:not([disabled])",
        )
        ?.focus();
    };
    const timer = window.setTimeout(focusFirst, 0);
    function keyboard(event: KeyboardEvent) {
      if (event.key === "Escape" && !busyRef.current) closeRef.current();
      if (event.key !== "Tab") return;
      const controls = dialog.current?.querySelectorAll<HTMLElement>(
        "button:not(:disabled), input:not(:disabled), select:not(:disabled)",
      );
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", keyboard);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", keyboard);
      previous?.focus();
    };
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      dialog.current
        ?.querySelector<HTMLElement>("input:not([disabled]), select:not([disabled]), button[role=combobox]:not([disabled])")
        ?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [step, isOpen]);
  if (!isOpen) return null;
  function validateStep() {
    return dialog.current?.querySelector<HTMLFormElement>("form")?.reportValidity() ?? false;
  }
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !validateStep()) return;
    if (step < lastStep) {
      setStep((current) => current + 1);
      return;
    }
    if (parent && !(formPadre.hijos?.length)) {
      setChildError("Guarda al menos un niño antes de crear la cuenta.");
      return;
    }
    onCrear();
  }
  function validateChildDraft() {
    const draft = hijoEnEdicion;
    if (!draft.nombres_paciente.trim() || !draft.apellidos_paciente.trim() || !draft.fecha_nacimiento || !draft.sexo) {
      setChildError("Completa nombres, apellidos, fecha de nacimiento y sexo.");
      return false;
    }
    const age = childAge(draft.fecha_nacimiento);
    if (age == null || age < 3 || age > 12) {
      setChildError("Selecciona una fecha de nacimiento correspondiente a una edad de 3 a 12 años.");
      return false;
    }
    return true;
  }
  function saveChild() {
    if (!validateChildDraft()) return;
    setFormPadre((form) => ({ ...form, hijos: [...(form.hijos ?? []), { ...hijoEnEdicion, edad: childAge(hijoEnEdicion.fecha_nacimiento) }] }));
    setHijoEnEdicion(emptyChild());
    setChildError(null);
  }
  function editChild(index: number) {
    const selected = formPadre.hijos?.[index];
    if (!selected) return;
    setHijoEnEdicion({ ...selected, edad: childAge(selected.fecha_nacimiento) });
    setFormPadre((form) => ({ ...form, hijos: (form.hijos ?? []).filter((_, itemIndex) => itemIndex !== index) }));
    setChildError(null);
  }

  function removeChild(index: number) {
    setFormPadre((form) => ({ ...form, hijos: (form.hijos ?? []).filter((_, itemIndex) => itemIndex !== index) }));
    setChildError(null);
  }

  function goBack() {
    if (!submitting) setStep((current) => Math.max(0, current - 1));
  }

  function requestCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationState("error");
      setLocationError("Este navegador no permite obtener la ubicación. Puedes escribir la dirección manualmente.");
      return;
    }
    const requestId = ++locationRequestId.current;
    setLocationState("loading");
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (requestId !== locationRequestId.current) return;
        const coordinates = `${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}`;
        const latestAddress = splitApproximateLocation(addressRef.current).address;
        if (formatAddressWithLocation(latestAddress, coordinates).length > MAX_ADDRESS_LENGTH) {
          setLocationState("error");
          setLocationError("La ubicación no se agregó para conservar la dirección completa. Acórtala o quita la ubicación antes de volver a intentarlo.");
          return;
        }
        setLocationCoordinates(coordinates);
        setFormPadre((form) => ({
          ...form,
          direccion: formatAddressWithLocation(splitApproximateLocation(form.direccion ?? "").address, coordinates),
        }));
        setLocationState("ready");
      },
      () => {
        if (requestId !== locationRequestId.current) return;
        setLocationState("error");
        setLocationError("No pudimos obtener la ubicación. Escribe la dirección o usa el mapa manual.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function removeApproximateLocation() {
    locationRequestId.current += 1;
    setLocationCoordinates(null);
    setFormPadre((form) => ({
      ...form,
      direccion: splitApproximateLocation(form.direccion ?? "").address,
    }));
    setLocationError(null);
    setLocationState("idle");
  }

  const progress = ((step + 1) / steps.length) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-3 backdrop-blur-md sm:p-6">
      <div ref={dialog} className="w-full max-w-5xl">
      <Crd
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-account-title"
        className="flex max-h-[95dvh] w-full flex-col overflow-hidden"
      >
        <header className="flex items-start justify-between border-b border-line px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex items-start gap-3 sm:gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700 sm:h-16 sm:w-16">
              {parent ? <UsersRound size={28} strokeWidth={2.4} /> : <UserRound size={27} strokeWidth={2.4} />}
            </span>
            <div>
              <p className="mb-1 text-xs font-bold text-violet-600">
                Nueva cuenta · Paso {step + 1} de {steps.length}
              </p>
              <h2 id="create-account-title" className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {parent ? "Nueva cuenta de Familia" : "Nueva cuenta de Terapeuta"}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-ink-2">
                {parent
                  ? "Crea la cuenta familiar para acompañar el progreso terapéutico de sus hijos."
                  : "Crea una cuenta para el profesional que acompañará a las familias."}
              </p>
            </div>
          </div>
          <Btn
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Cerrar formulario"
            disabled={submitting}
            onClick={onClose}
            className="min-h-11 min-w-11 rounded-full bg-violet-50 !px-0 text-ink-2 hover:bg-violet-100"
          >
            <X size={20} />
          </Btn>
        </header>

        <div className="border-b border-line px-5 py-4 sm:px-8 sm:py-5">
          <div className="flex items-start gap-2 sm:gap-3" role="list" aria-label="Progreso del formulario">
            {steps.map((title, index) => (
              <React.Fragment key={title}>
                <div role="listitem" className="min-w-0 flex-1 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <span
                      aria-current={index === step ? "step" : undefined}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black transition sm:h-11 sm:w-11 sm:text-base ${
                        index < step
                          ? "bg-ok text-white"
                          : index === step
                            ? "bg-violet-600 text-white ring-4 ring-violet-100"
                            : "bg-violet-100 text-ink-2"
                      }`}
                    >
                      {index < step ? <Check size={18} strokeWidth={3} /> : index + 1}
                    </span>
                  </div>
                  <span className={`mt-2 block truncate text-xs font-extrabold sm:text-sm ${index === step ? "text-violet-700" : "text-ink-2"}`}>
                    {title}
                  </span>
                </div>
                {index < lastStep && <span className={`mt-5 h-0.5 flex-1 rounded-full sm:mt-6 ${index < step ? "bg-ok-soft" : "bg-line"}`} />}
              </React.Fragment>
            ))}
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-violet-100" aria-hidden="true">
            <div className="h-full rounded-full bg-violet-600 transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-right text-xs font-extrabold text-ink-2" aria-live="polite">Paso {step + 1} de {steps.length}</p>
        </div>

        <form autoComplete="off" onSubmit={handleSubmit} className="min-h-0 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
          {errorBanner && (
            <div role="alert" aria-live="assertive" className="mb-4 flex items-center gap-2 rounded-2xl border border-danger/30 bg-danger-soft p-3 text-xs font-bold text-danger-ink">
              <AlertTriangle size={15} className="shrink-0 text-danger" />
              <span>{errorBanner}</span>
            </div>
          )}

          {step === 0 && parent && (
            <Crd tone="violet" aria-labelledby="account-step-identification" className="p-4 sm:p-5">
              <div className="mb-4">
                <h3 id="account-step-identification" className="font-display text-2xl font-semibold tracking-tight text-ink">Paso 1: Identificación</h3>
                <p className="mt-1 text-base text-ink-2">Ingresa el número de documento para completar los datos del titular.</p>
              </div>
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
                <Crd className="p-4 sm:p-5">
                  <DniConsultarField
                    id="account-document-number"
                    value={formPadre.numero_documento || ""}
                    tipoDocumento={formPadre.tipo_documento || "DNI"}
                    onTipoDocumentoChange={(tipo) => setFormPadre((form) => ({ ...form, tipo_documento: tipo }))}
                    disabled={submitting}
                    required
                    inputClass={inputClass}
                    labelClass={labelClass}
                    onChange={(val) => setFormPadre((form) => ({ ...form, numero_documento: val }))}
                    onSuccess={(data) => setFormPadre((prev) => ({ ...prev, nombres: data.nombres, apellidos: data.apellidos }))}
                  />
                  <div className="mt-3" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label htmlFor="account-names" className={labelClass}>Nombres *<input id="account-names" autoComplete="given-name" required maxLength={60} disabled={submitting} value={formPadre.nombres} onChange={(event) => setFormPadre((form) => ({ ...form, nombres: event.target.value }))} placeholder="Ej. Juan" className={`${inputClass} mt-1.5`} /></label>
                    <label htmlFor="account-surnames" className={labelClass}>Apellidos *<input id="account-surnames" autoComplete="family-name" required maxLength={80} disabled={submitting} value={formPadre.apellidos} onChange={(event) => setFormPadre((form) => ({ ...form, apellidos: event.target.value }))} placeholder="Ej. Pérez" className={`${inputClass} mt-1.5`} /></label>
                  </div>
                  <label htmlFor="account-email" className={`${labelClass} mt-4`}>Correo electrónico *<span className="relative mt-1.5 block"><Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" size={18} /><input id="account-email" autoComplete="email" required maxLength={150} disabled={submitting} type="email" value={formPadre.email} onChange={(event) => setFormPadre((form) => ({ ...form, email: event.target.value }))} placeholder="correo@ejemplo.com" className={`${inputClass} pl-10`} /></span></label>
                  <p className={helpClass}>Se enviará un enlace de un solo uso para crear la contraseña. Vence en dos horas.</p>
                </Crd>

                <Crd tone="violet" className="hidden flex-col items-center justify-center p-4 text-center lg:flex">
                  <img src={illustration?.src} srcSet={illustration?.srcSet} alt="Familia acompañándose" className="h-44 w-44 object-contain" />
                  <div className="rounded-2xl bg-surface/80 p-3 text-left">
                    <div className="flex items-center gap-2 text-sm font-black text-violet-700"><ShieldCheck size={17} />Tus datos están seguros</div>
                  </div>
                </Crd>
              </div>
            </Crd>
          )}

          {step === 0 && !parent && (
            <Crd tone="violet" aria-labelledby="therapist-step-identification" className="space-y-4 p-4 sm:p-5">
              <div><h3 id="therapist-step-identification" className="font-display text-2xl font-semibold tracking-tight text-ink">Paso 1: Identificación</h3><p className="mt-1 text-base text-ink-2">Registra los datos básicos del profesional.</p></div>
              <Crd className="p-4 sm:p-5">
                <DniConsultarField
                  id="therapist-document-number"
                  value={formTerapeuta.numero_documento || ""}
                  tipoDocumento={formTerapeuta.tipo_documento || "DNI"}
                  onTipoDocumentoChange={(tipo) => setFormTerapeuta((form) => ({ ...form, tipo_documento: tipo }))}
                  disabled={submitting}
                  required
                  inputClass={inputClass}
                  labelClass={labelClass}
                  onChange={(val) => setFormTerapeuta((form) => ({ ...form, numero_documento: val }))}
                  onSuccess={(data) => setFormTerapeuta((prev) => ({ ...prev, nombres: data.nombres, apellidos: data.apellidos }))}
                />
                <div className="mb-4" />
                <div className="grid gap-3 sm:grid-cols-2"><label htmlFor="therapist-names" className={labelClass}>Nombres *<input id="therapist-names" required maxLength={60} disabled={submitting} value={formTerapeuta.nombres} onChange={(event) => setFormTerapeuta((form) => ({ ...form, nombres: event.target.value }))} placeholder="Ej. Ana" className={`${inputClass} mt-1.5`} /></label><label htmlFor="therapist-surnames" className={labelClass}>Apellidos *<input id="therapist-surnames" required maxLength={80} disabled={submitting} value={formTerapeuta.apellidos} onChange={(event) => setFormTerapeuta((form) => ({ ...form, apellidos: event.target.value }))} placeholder="Ej. Ruiz" className={`${inputClass} mt-1.5`} /></label></div>
                <label htmlFor="therapist-email" className={`${labelClass} mt-4`}>Correo electrónico *<input id="therapist-email" required maxLength={150} type="email" disabled={submitting} value={formTerapeuta.email} onChange={(event) => setFormTerapeuta((form) => ({ ...form, email: event.target.value }))} placeholder="correo@ejemplo.com" className={`${inputClass} mt-1.5`} /></label>
                <p className={helpClass}>Se enviará un enlace de un solo uso para crear la contraseña. Vence en dos horas.</p>
              </Crd>
            </Crd>
          )}

          {step === 1 && parent && (
            <Crd tone="violet" aria-labelledby="account-step-contact" className="space-y-4 p-4 sm:p-5">
              <div><h3 id="account-step-contact" className="font-display text-2xl font-semibold tracking-tight text-ink">Paso 2: Contacto y dirección</h3><p className="mt-1 text-base text-ink-2">Agrega los datos de contacto y ubicación de la familia.</p></div>
              <Crd className="p-4 sm:p-5">
                <div className="grid gap-3 sm:grid-cols-2"><label htmlFor="account-relationship" className={labelClass}><span className="flex items-center gap-2"><UsersRound size={17} className="text-violet-600" />Parentesco</span><AccountSelect id="account-relationship" label="Parentesco" disabled={submitting} value={formPadre.parentesco || "Padre"} options={["Padre", "Madre", "Tutor"]} onChange={(parentesco) => setFormPadre((form) => ({ ...form, parentesco }))} /></label><label htmlFor="account-phone" className={labelClass}><span className="flex items-center gap-2"><Phone size={17} className="text-violet-600" />Teléfono</span><input id="account-phone" autoComplete="tel" maxLength={12} inputMode="tel" disabled={submitting} value={formPadre.telefono || ""} onChange={(event) => setFormPadre((form) => ({ ...form, telefono: event.target.value }))} placeholder="999 999 999" className={`${inputClass} mt-1.5`} /></label></div>
                <div className="mt-5 border-t border-line pt-5"><label htmlFor="account-address" className={labelClass}><span className="flex items-center gap-2"><MapPin size={17} className="text-violet-600" />Dirección domiciliaria</span><input id="account-address" autoComplete="street-address" maxLength={addressMaxLength} disabled={submitting} value={addressValue} onChange={(event) => setFormPadre((form) => ({ ...form, direccion: formatAddressWithLocation(event.target.value, approximateCoordinates) }))} placeholder="Calle / Av. y número" className={`${inputClass} mt-1.5`} /></label>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"><Btn type="button" variant="secondary" onClick={requestCurrentLocation} disabled={submitting || locationState === "loading"}><MapPin size={17} />{locationState === "loading" ? "Buscando ubicación…" : "Usar mi ubicación actual"}</Btn><a href="https://www.google.com/maps" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-line-strong bg-surface px-4 text-sm font-extrabold text-ink-2 asha-press asha-press-light transition hover:bg-violet-50"><Search size={16} />Abrir mapa para ubicar manualmente</a></div>
                  <p className={helpClass}>La ubicación es opcional. Si la solicitas, se redondea a una referencia de aproximadamente 100 m y se guarda como una etiqueta aparte en el campo de dirección. Puedes quitarla antes de guardar.</p>
                  {approximateCoordinates && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3">
                    <p className="text-sm font-semibold text-ink-2"><span className="block text-xs font-extrabold text-violet-700">Ubicación aproximada · ≈100 m</span><span className="mt-1 block font-mono text-xs">{approximateCoordinates}</span></p>
                    <Btn type="button" variant="ghost" size="sm" onClick={removeApproximateLocation} disabled={submitting} aria-label="Quitar ubicación aproximada">Quitar ubicación</Btn>
                  </div>}
                  <p className={helpClass} role="status">{locationError ?? (locationState === "idle" && "Puedes escribir la dirección sin compartir ubicación.")}{locationState === "loading" && "El navegador solicitará permiso para usar tu ubicación."}{locationState === "ready" && !locationError && "Ubicación aproximada agregada. Puedes quitarla antes de guardar."}</p>
                </div>
              </Crd>
            </Crd>
          )}

          {step === 1 && !parent && (
            <Crd tone="violet" aria-labelledby="therapist-step-profile" className="space-y-4 p-4 sm:p-5">
              <div><h3 id="therapist-step-profile" className="font-display text-2xl font-semibold tracking-tight text-ink">Paso 2: Perfil profesional</h3><p className="mt-1 text-base text-ink-2">Completa la información que verá el equipo administrativo.</p></div>
              <Crd className="p-4 sm:p-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label htmlFor="account-specialty" className={labelClass}>Área de especialización<AccountSelect id="account-specialty" label="Área de especialización" disabled={submitting} value={formTerapeuta.especialidad || "Selecciona un área"} options={languageAreas} onChange={(especialidad) => setFormTerapeuta((form) => ({ ...form, especialidad }))} /></label>
                  <label htmlFor="account-experience" className={labelClass}>Años de experiencia<input id="account-experience" type="number" min="0" max="70" disabled={submitting} value={formTerapeuta.anios_experiencia ?? 0} onChange={(event) => setFormTerapeuta((form) => ({ ...form, anios_experiencia: Number(event.target.value) || 0 }))} className={`${inputClass} mt-1.5`} /></label>
                </div>
                <div className="mt-4 border-t border-line pt-4">
                  <RucConsultarField
                    id="therapist-ruc"
                    value={formTerapeuta.ruc || ""}
                    disabled={submitting}
                    inputClass={inputClass}
                    labelClass={labelClass}
                    onChange={(val) => setFormTerapeuta((form) => ({ ...form, ruc: val }))}
                    onSuccess={(rucData) => {
                      setFormTerapeuta((form) => ({
                        ...form,
                        ruc: rucData.ruc,
                        razon_social: rucData.razonSocial,
                      }));
                    }}
                  />
                </div>
                <TherapistProfileExtras form={formTerapeuta} disabled={submitting} onChange={(patch) => setFormTerapeuta((form) => ({ ...form, ...patch }))} />
              </Crd>
            </Crd>
          )}

          {step === lastStep && (
            <Crd tone="violet" aria-labelledby="account-step-review" className="space-y-4 p-4 sm:p-5">
              <div><h3 id="account-step-review" className="font-display text-2xl font-semibold tracking-tight text-ink">{parent ? "Paso 3: Hijos" : "Paso 3: Revisión"}</h3><p className="mt-1 text-base text-ink-2">{parent ? "Registra a los hijos asociados y crea la cuenta." : "Revisa los datos antes de crear la cuenta."}</p></div>
              {parent ? (
                <Crd className="p-4"><FamilyChildrenFields children={formPadre.hijos ?? []} draft={hijoEnEdicion} onDraftChange={setHijoEnEdicion} onSaveChild={saveChild} onEditChild={editChild} onRemoveChild={removeChild} draftError={childError} disabled={submitting} /></Crd>
              ) : (
                <Crd className="p-4 text-sm text-ink-2 space-y-1.5">
                  <p><span className="font-bold text-ink">Documento:</span> {formTerapeuta.tipo_documento || "DNI"} · {formTerapeuta.numero_documento || "No registrado"}</p>
                  <p><span className="font-bold text-ink">Especialidad:</span> {formTerapeuta.especialidad || "No especificada"}</p>
                  <p><span className="font-bold text-ink">Experiencia:</span> {formTerapeuta.anios_experiencia ?? 0} años</p>
                  {formTerapeuta.ruc && (
                    <p><span className="font-bold text-ink">RUC (SUNAT):</span> {formTerapeuta.ruc} {formTerapeuta.razon_social ? `· ${formTerapeuta.razon_social}` : ""}</p>
                  )}
                  <p><span className="font-bold text-ink">Idiomas:</span> {formTerapeuta.idiomas || "No especificados"}</p>
                  {formTerapeuta.descripcion_profesional && <p className="whitespace-pre-line"><span className="font-bold text-ink">Perfil:</span> {formTerapeuta.descripcion_profesional}</p>}
                </Crd>
              )}
            </Crd>
          )}

          <footer className="mt-6 flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Btn type="button" variant="outline" onClick={step > 0 ? goBack : onClose} disabled={submitting}>{step > 0 && <ChevronLeft size={18} />}{step > 0 ? "Atrás" : "Cancelar"}</Btn>
            <Btn type="submit" variant="primary" disabled={submitting}>{submitting ? <Loader2 size={17} className="animate-spin motion-reduce:animate-none" /> : step < lastStep ? <ChevronRight size={18} /> : <Check size={17} strokeWidth={3} />}{step < lastStep ? "Siguiente" : "Crear cuenta"}</Btn>
          </footer>
        </form>
      </Crd>
      </div>
    </div>
  );
}
