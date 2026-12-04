import { useState } from "react";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { agendaService } from "@/modules/clinica/infrastructure/clinicalService";
import { readAllPages } from "@/core/api/readAllPages";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { BookingDialog } from "@/shared/presentation/components/common/BookingDialog";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { useSelectedFamilyPatient } from "@/modules/padre/application/useSelectedFamilyPatient";
import { ArrowRight, MessageCircle } from "lucide-react";

export function PadrePsicologos() {
  const { patient } = useSelectedFamilyPatient();
  const data = useRemote(['professionals'], (s) =>
    readAllPages((o) => agendaService.professionals({ limit: 100, offset: o }, s), s)
  );
  const [booking, setBooking] = useState<number | null>(null);

  // Avatar pastel backgrounds for therapists
  const avatarColors = ["bg-violet-50", "bg-ok-soft", "bg-warn-soft", "bg-pink-world-soft", "bg-teal-50"];

  return (
    <PageShell>
      <PageHeader
        eyebrow="Terapeutas"
        title="Encuentra a tu terapeuta"
        description="Elige un profesional para la introducción o para continuar el plan de tu hijo. Al agendar verás sus horarios disponibles."
      />

      <RemoteFeedback pending={data.isPending} error={data.error} retry={() => void data.refetch()} />

      <div className={`family-therapist-content${data.data?.length === 1 ? ' family-therapist-content--single' : ''}`}>
        {/* 3-Column Grid */}
        {!data.error && data.data && (
          <div className={`family-therapists-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6${data.data.length === 1 ? ' family-therapists-grid--single' : ''}`}>
            {data.data.map((t, idx) => {
            const initials = `${t.nombres?.[0] || 'T'}${t.apellidos?.[0] || 'L'}`.toUpperCase();
            const bgClass = avatarColors[idx % avatarColors.length];

            return (
              <Crd
                key={t.id_terapeuta}
                tone="plain"
                className="p-6 flex flex-col items-center text-center justify-between min-h-[330px]"
              >
                <div className="flex flex-col items-center w-full">
                  {/* Avatar circle with chat icon badge */}
                  <div className="relative mb-4">
                    <div className={`w-24 h-24 rounded-full ${bgClass} flex items-center justify-center font-display text-2xl font-bold text-violet-600`}>
                      {t.foto_perfil_url
                        ? <img src={t.foto_perfil_url} alt={`Foto de ${t.nombres} ${t.apellidos}`} loading="lazy" className="w-full h-full rounded-full object-cover" />
                        : initials}
                    </div>
                    <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-surface border-2 border-line flex items-center justify-center text-violet-600">
                      <MessageCircle size={15} />
                    </div>
                  </div>

                  {/* Name */}
                  <h2 className="font-display text-xl font-bold text-ink mb-1">
                    {t.nombres} {t.apellidos}
                  </h2>

                  {/* Specialty / Bio */}
                  <p className="text-xs font-semibold text-ink-2 mb-2">
                    {t.especialidad ?? 'Terapia de lenguaje'}
                  </p>
                  {t.descripcion_profesional && (
                    <p className="text-xs text-ink-3 font-medium leading-relaxed line-clamp-2 px-2">
                      {t.descripcion_profesional}
                    </p>
                  )}
                </div>

                {/* Booking Button */}
                <Btn
                  variant="primary"
                  size="lg"
                  onClick={() => setBooking(t.id_terapeuta)}
                  className="w-full mt-6"
                >
                  <span>Ver horarios y agendar cita</span>
                  <ArrowRight size={16} />
                </Btn>
              </Crd>
            );
            })}
          </div>
        )}

      {data.isSuccess && !data.data.length && (
        <Crd tone="plain" className="p-8 text-center">
          <p className="text-base text-ink-2 font-bold">Por ahora no hay profesionales activos disponibles en el directorio.</p>
        </Crd>
      )}

      </div>

      {booking !== null && <BookingDialog patientId={patient?.id_paciente} therapistId={booking} fixedTherapist close={() => setBooking(null)} />}
    </PageShell>
  );
}
