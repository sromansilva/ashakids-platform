import { useState } from "react";
import { Eye, Search } from "lucide-react";
import { B } from "@/shared/presentation/theme/brand/B";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Link } from "react-router-dom";
import { StateView } from "@/shared/presentation/components/common/StateView";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { patientsService, usersService } from "@/modules/clinica/infrastructure/clinicalService";
import { readAllPages } from "@/core/api/readAllPages";
import type { Patient } from "@/modules/clinica/domain/clinical";
import { PatientEditor } from "./PatientEditor";
import { getRemoteState } from "@/shared/presentation/components/common/StateView";
import { Av } from "@/shared/presentation/components/common/Av";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";

export function AdminPacientes() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Patient | 'new' | null>(null);
  const query = useRemote(['admin-patients'], s => readAllPages(offset => patientsService.list({ limit: 100, offset }, s), s));
  const parents = useRemote(['all-tutors'], s => readAllPages(offset => usersService.list({ rol: 'PADRE', limit: 100, offset }, s), s));
  const perfiles = (query.data ?? []).map(p => ({
    raw: p, id: `PAC-${p.id_paciente}`, initials: `${p.nombres_paciente} ${p.apellidos_paciente}`,
    av: `${p.nombres_paciente[0]}${p.apellidos_paciente[0]}`, color: B.violet,
    parent: (() => { const u = parents.data?.find(u => u.id_tutor === p.id_tutor); return u ? `${u.nombres} ${u.apellidos}` : `Tutor #${p.id_tutor}`; })(),
    accountStatus: p.activo ? 'Activo' : 'Inactivo',
  }));
  const filtered = perfiles.filter(p =>
    p.id.toLowerCase().includes(search.toLowerCase()) || p.initials.toLowerCase().includes(search.toLowerCase()) ||
    p.parent.toLowerCase().includes(search.toLowerCase())
  );
  const state = getRemoteState(
    { isLoading: query.isPending, error: query.error || parents.error, data: query.data },
    {
      onRetry: () => { void query.refetch(); void parents.refetch(); },
      errorMessage: "No pudimos cargar los pacientes. Intenta nuevamente.",
      empty: { title: "No hay pacientes registrados", description: "Registra un paciente para una familia que ya tiene cuenta.", action: { label: "Registrar paciente", onClick: () => setEditing("new") } },
      isEmpty: () => filtered.length === 0,
      filtered: search.trim().length > 0,
      onClearFilters: () => setSearch(""),
    },
  );
  return (
    <PageShell>
      {editing && <PatientEditor patient={editing === 'new' ? undefined : editing} close={() => setEditing(null)}/>}
      <PageHeader
        title="Pacientes"
        meta={<Bdg color="violet">{query.data ? `${perfiles.length} ${perfiles.length === 1 ? "paciente registrado" : "pacientes registrados"}` : "—"}</Bdg>}
        description="Registrar paciente es para una familia que ya tiene cuenta. Para crear una familia y sus hijos a la vez, ve a Gestión de cuentas."
        clampDescription={false}
        actions={
          <>
            <Link
              to="/admin/cuentas"
              className="inline-flex min-h-11 items-center rounded-2xl border-2 border-line-strong bg-white px-4 py-2 text-sm font-extrabold text-ink hover:bg-violet-50 asha-press asha-press-light"
            >
              Gestión de cuentas
            </Link>
            <Btn size="md" onClick={() => setEditing('new')}>Registrar paciente</Btn>
          </>
        }
      />
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
          <input
            className="w-full min-h-11 pl-9 pr-4 py-2 rounded-2xl border-2 border-line text-sm bg-white text-ink placeholder:text-ink-4 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 focus-visible:border-violet-500 font-medium"
            aria-label="Buscar pacientes por nombre, ID o tutor"
            placeholder="Buscar paciente o tutor…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>
      {state ? <StateView {...state} /> : <Crd className="overflow-hidden">
        <div className="divide-y divide-line sm:hidden">
          {filtered.map(p => (
            <article key={p.id} className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Av initials={p.av} color={p.color} size="sm" />
                  <div className="min-w-0">
                    <p className="break-words text-sm font-extrabold text-ink">{p.initials}</p>
                    <p className="font-mono text-xs text-ink-3">{p.id}</p>
                  </div>
                </div>
                <Bdg color={p.accountStatus === "Activo" ? "green" : p.accountStatus === "nuevo" ? "orange" : "gray"}>
                  {p.accountStatus}
                </Bdg>
              </div>
              <p className="text-xs text-ink-2 font-medium">Representante: <strong className="text-ink">{p.parent}</strong></p>
              <div className="flex justify-end">
                <Btn variant="outline" size="sm" onClick={() => setEditing(p.raw)} aria-label={`Ver detalle de ${p.initials}`} className="min-h-11">
                  <Eye size={14} /> Ver detalle
                </Btn>
              </div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full">
            <thead>
              <tr className="border-b border-line bg-surface-2">
                {["Paciente", "Representante", "Estado", ""].map(h => (
                  <th key={h} className="text-left text-xs font-bold text-ink-3 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map(p => (
                <tr key={p.id} className="h-14 hover:bg-violet-50 transition-colors">
                  <td className="px-4 py-2 max-w-[280px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <Av initials={p.av} color={p.color} size="sm" />
                      <span className="text-sm font-extrabold text-ink truncate">{p.initials}</span>
                      <span className="font-mono text-xs font-bold text-ink-3 shrink-0">{p.id}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2 text-sm text-ink-2 font-medium max-w-[240px] truncate">{p.parent}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <Bdg color={p.accountStatus === "Activo" ? "green" : p.accountStatus === "nuevo" ? "orange" : "gray"}>
                      {p.accountStatus}
                    </Bdg>
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <button type="button" onClick={() => setEditing(p.raw)} aria-label={`Ver detalle de ${p.initials}`} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl text-ink-3 hover:text-violet-600 hover:bg-violet-50 transition-colors cursor-pointer" title="Ver detalle operativo"><Eye size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Crd>}

    </PageShell>
  );
}
