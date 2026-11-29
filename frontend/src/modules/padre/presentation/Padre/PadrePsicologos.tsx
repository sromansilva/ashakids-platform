import { useState } from "react";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { agendaService } from "@/modules/clinica/infrastructure/clinicalService";
import { readAllPages } from "@/core/api/readAllPages";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { BookingDialog } from "@/shared/presentation/components/common/BookingDialog";
import { useSelectedFamilyPatient } from "@/modules/padre/application/useSelectedFamilyPatient";
import { ArrowRight, MessageCircle, Sparkles } from "lucide-react";

export function PadrePsicologos() {
  const { patient } = useSelectedFamilyPatient();
  const data = useRemote(['professionals'], (s) =>
    readAllPages((o) => agendaService.professionals({ limit: 100, offset: o }, s), s)
  );
  const [booking, setBooking] = useState<number | null>(null);

  // Avatar pastel backgrounds for therapists
  const avatarColors = ["bg-[#E8F0FE]", "bg-[#E6F4EA]", "bg-[#FEF7E0]", "bg-[#FCE8E6]", "bg-[#F3E8FD]"];

  return (
    <section className="w-full max-w-[1500px] mx-auto p-4 sm:p-8 text-ak-text">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-black uppercase tracking-wider text-ak-accent mb-2 flex items-center gap-1.5">
          <Sparkles size={14} /> TERAPEUTAS
        </p>
        <h1 className="text-3xl font-black text-ak-text tracking-tight">Encuentra a tu terapeuta</h1>
        <p className="text-sm font-medium text-ak-text-muted mt-1.5 max-w-2xl leading-relaxed">
          Elige un profesional para la introducción o para continuar el plan de tu hijo. Al reservar verás sus horarios disponibles.
        </p>
      </div>

      <RemoteFeedback pending={data.isPending} error={data.error} retry={() => void data.refetch()} />

      <div className={`family-therapist-content${data.data?.length === 1 ? ' family-therapist-content--single' : ''}`}>
        {/* 3-Column Grid */}
        {!data.error && data.data && (
          <div className={`family-therapists-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6${data.data.length === 1 ? ' family-therapists-grid--single' : ''}`}>
            {data.data.map((t, idx) => {
            const initials = `${t.nombres?.[0] || 'T'}${t.apellidos?.[0] || 'L'}`.toUpperCase();
            const bgClass = avatarColors[idx % avatarColors.length];

            return (
              <div
                key={t.id_terapeuta}
                className="bg-white rounded-3xl border border-ak-border p-6 shadow-xs flex flex-col items-center text-center justify-between min-h-[330px] hover:border-ak-accent/40 transition-all"
              >
                <div className="flex flex-col items-center w-full">
                  {/* Avatar circle with chat icon badge */}
                  <div className="relative mb-4">
                    <div className={`w-24 h-24 rounded-full ${bgClass} flex items-center justify-center text-2xl font-black text-ak-accent shadow-inner`}>
                      {t.foto_perfil_url
                        ? <img src={t.foto_perfil_url} alt={`Foto de ${t.nombres} ${t.apellidos}`} loading="lazy" className="w-full h-full rounded-full object-cover" />
                        : initials}
                    </div>
                    <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white border border-ak-border flex items-center justify-center text-ak-accent shadow-xs">
                      <MessageCircle size={15} />
                    </div>
                  </div>

                  {/* Name */}
                  <h2 className="text-xl font-black text-ak-text mb-1">
                    {t.nombres} {t.apellidos}
                  </h2>

                  {/* Specialty / Bio */}
                  <p className="text-xs font-semibold text-ak-text-muted mb-2">
                    {t.especialidad ?? 'Terapia de lenguaje'}
                  </p>
                  {t.descripcion_profesional && (
                    <p className="text-xs text-ak-text-subtle font-medium leading-relaxed line-clamp-2 px-2">
                      {t.descripcion_profesional}
                    </p>
                  )}
                </div>

                {/* Booking Button */}
                <button
                  type="button"
                  onClick={() => setBooking(t.id_terapeuta)}
                  className="w-full mt-6 flex items-center justify-center gap-2 bg-ak-accent hover:bg-ak-accent-hover text-white py-3 px-4 rounded-2xl font-extrabold text-sm shadow-md shadow-violet-500/25 transition-all active:scale-[.98]"
                >
                  <span>Ver horarios y reservar</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            );
            })}
          </div>
        )}

      {data.isSuccess && !data.data.length && (
        <div className="bg-white rounded-3xl border border-ak-border p-8 text-center">
          <p className="text-base text-ak-text-muted font-bold">Por ahora no hay profesionales activos disponibles en el directorio.</p>
        </div>
      )}

      </div>

      {booking !== null && <BookingDialog patientId={patient?.id_paciente} therapistId={booking} fixedTherapist close={() => setBooking(null)} />}
    </section>
  );
}
