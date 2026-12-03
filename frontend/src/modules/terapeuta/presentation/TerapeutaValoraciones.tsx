import { Star, RefreshCw } from 'lucide-react';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { reviewsService, reviewsPending } from '@/modules/terapeuta/infrastructure/reviewsService';
import { readAllPages } from '@/core/api/readAllPages';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { ComingSoon } from '@/shared/presentation/components/common/ComingSoon';

export function TerapeutaValoraciones() {
  const query = useRemote(['therapist-reviews'], signal => readAllPages(offset => reviewsService.list({ limit: 100, offset }, signal), signal));
  if (reviewsPending(query.error)) return <ComingSoon title="Valoraciones" description="Las familias podrán calificar las sesiones atendidas desde su agenda."/>;

  const rows = query.error ? [] : query.data ?? [];
  const average = rows.length ? (rows.reduce((sum, row) => sum + row.calificacion, 0) / rows.length).toFixed(1) : null;
  const countLabel = `${rows.length} ${rows.length === 1 ? 'valoración' : 'valoraciones'}`;

  return (
    <section className="therapist-page text-ink">
      <PageShell>
        <PageHeader
          title="Valoraciones"
          description="Opiniones de familias sobre sus sesiones contigo."
          meta={rows.length > 0 ? <Bdg color="violet">{countLabel}</Bdg> : undefined}
          actions={
            <Btn size="sm" variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
              <RefreshCw size={15} className={query.isFetching ? 'animate-spin' : ''} aria-hidden="true" />
              Actualizar valoraciones
            </Btn>
          }
        />

      <RemoteFeedback pending={query.isPending} error={query.error} retry={() => void query.refetch()}/>

      {query.isSuccess && !rows.length && (
        <div className="asha-card flex min-h-[min(48vh,440px)] flex-col items-center justify-center border-dashed border-line-strong px-6 py-12 text-center">
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-violet-50 text-violet-600">
            <Star size={27} aria-hidden="true" />
          </span>
          <h2 className="font-display text-lg font-bold">Todavía no tienes valoraciones</h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-2">Aparecerán aquí cuando una familia califique una sesión atendida.</p>
        </div>
      )}

      {!!rows.length && (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(300px,.8fr)_minmax(0,1.6fr)]">
          <section aria-label="Resumen de valoraciones" className="overflow-hidden rounded-3xl border-2 border-violet-800 bg-violet-600 p-6 text-white shadow-[0_var(--press)_0_var(--color-violet-800)]">
            <p className="text-xs font-bold text-white/80">Calificación media</p>
            <div className="mt-3 flex items-end gap-2">
              <p className="font-display text-5xl font-bold leading-none tabular-nums">{average}</p>
              <span className="pb-1 text-sm font-bold text-white/80">/ 5</span>
            </div>
            <div className="mt-3 flex items-center gap-1 text-orange-300" aria-label={`${average} de 5 estrellas`}>
              {[1, 2, 3, 4, 5].map(star => <Star key={star} size={17} fill={Number(average) >= star ? 'currentColor' : 'none'} aria-hidden="true" />)}
            </div>
            <dl className="mt-6 space-y-3 border-t border-white/20 pt-5">
              {[5, 4, 3, 2, 1].map(stars => {
                const count = rows.filter(row => row.calificacion === stars).length;
                const share = count / rows.length * 100;
                return (
                  <div key={stars} className="grid grid-cols-[2rem_minmax(0,1fr)_1.5rem] items-center gap-3 text-xs">
                    <dt className="inline-flex items-center gap-1 font-bold">{stars}<Star size={11} fill="currentColor" aria-hidden="true" /></dt>
                    <dd aria-label={`${share}%`} className="h-2 overflow-hidden rounded-full bg-white/20">
                      <span className="block h-full rounded-full bg-white transition-[width] duration-500" style={{ width: `${share}%` }} />
                    </dd>
                    <dd className="text-right font-bold tabular-nums">{count}</dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section aria-label="Opiniones recibidas" className="min-w-0 space-y-3">
            <div className="px-1">
              <h2 className="font-display text-base font-bold">Opiniones recibidas</h2>
              <p className="mt-0.5 text-xs font-semibold text-ink-3">Comentarios asociados a tus sesiones</p>
            </div>
            <ul className={`grid grid-cols-1 gap-3 ${rows.length > 1 ? '2xl:grid-cols-2' : ''}`}>
              {rows.map(row => (
                <li key={row.id_valoracion} className="asha-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-extrabold">{row.autor_nombre}</p>
                      <p className="mt-0.5 text-xs font-semibold text-ink-2">Sesión del {new Date(row.fecha_sesion).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-extrabold text-violet-800">
                      <Star size={13} fill="currentColor" aria-hidden="true" /> {row.calificacion} de 5
                    </span>
                  </div>
                  {row.comentario && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-2 [overflow-wrap:anywhere]">“{row.comentario}”</p>}
                  <p className="mt-3 border-t border-line pt-2.5 text-xs font-semibold text-ink-3">Enviada el {new Date(row.fecha_creacion).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
      </PageShell>
    </section>
  );
}
