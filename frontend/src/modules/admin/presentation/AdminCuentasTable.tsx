import React from "react";
import { Loader2, Pencil } from "lucide-react";
import type { CuentaItem } from "@/modules/auth/domain/auth";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";

interface AdminCuentasTableProps {
  loading: boolean;
  visible: CuentaItem[];
  openDetail: (acc: CuentaItem) => void;
  openEditar: (acc: CuentaItem) => void;
  formatDate: (s?: string | null) => string;
}

export const AdminCuentasTable: React.FC<AdminCuentasTableProps> = ({
  loading,
  visible,
  openDetail,
  openEditar,
  formatDate,
}) => {
  return (
    <Crd className="overflow-hidden">
      {loading && (
        <div className="flex items-center justify-center py-16 gap-3 text-ink-2">
          <Loader2 className="animate-spin text-violet-600" size={24} />
          <span className="text-sm font-extrabold">Cargando cuentas…</span>
        </div>
      )}

      {!loading && visible.length === 0 && (
        <div className="text-center py-16 text-ink-3 font-medium text-sm">
          Sin cuentas que coincidan con los criterios.
        </div>
      )}

      {!loading && visible.length > 0 && (
        <>
          <div className="divide-y divide-line sm:hidden">
            {visible.map((acc) => {
              const initials = `${acc.nombres[0] || ""}${acc.apellidos[0] || ""}`.toUpperCase();
              return (
                <article key={acc.id_usuario} className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-violet-600 text-white flex items-center justify-center font-black text-sm shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold text-sm text-ink break-words">
                          {acc.nombres} {acc.apellidos}
                        </p>
                        <p className="font-mono text-xs text-ink-3 break-all">{acc.codigo_usuario}</p>
                      </div>
                    </div>
                    <Bdg color={acc.activo ? "green" : "red"}>
                      {acc.activo ? "Activa" : "Suspendida"}
                    </Bdg>
                  </div>
                  <p className="text-xs text-ink-2 break-all">{acc.email}</p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-ink-3">Registro: {formatDate(acc.creado_en ?? acc.fecha_creacion)}</span>
                    <div className="inline-flex items-center gap-2">
                      <Btn
                        variant="outline"
                        size="sm"
                        onClick={() => openEditar(acc)}
                        title="Editar cuenta"
                        aria-label={`Editar cuenta de ${acc.nombres} ${acc.apellidos}`}
                        className="min-h-11 min-w-11 !px-2.5 text-violet-600"
                      >
                        <Pencil size={15} />
                      </Btn>
                      <Btn
                        variant="outline"
                        size="sm"
                        onClick={() => openDetail(acc)}
                        aria-label={`Ver detalle de ${acc.nombres} ${acc.apellidos}`}
                        className="min-h-11"
                      >
                        Ver
                      </Btn>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left border-collapse md:min-w-[700px]">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-xs font-bold text-ink-3">
                  <th className="py-3 px-4">Usuario</th>
                  <th className="hidden py-3 px-4 sm:table-cell">Código</th>
                  <th className="hidden py-3 px-4 md:table-cell">Correo</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="hidden py-3 px-4 lg:table-cell">Registro</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {visible.map((acc) => {
                  const initials = `${acc.nombres[0] || ""}${acc.apellidos[0] || ""}`.toUpperCase();
                  return (
                    <tr
                      key={acc.id_usuario}
                      className="h-14 hover:bg-surface-2 transition-colors"
                    >
                      {/* Usuario */}
                      <td className="py-2 px-4 max-w-[240px]">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center font-black text-xs shrink-0">
                            {initials}
                          </div>
                          <span className="font-extrabold text-ink truncate">
                            {acc.nombres} {acc.apellidos}
                          </span>
                        </div>
                      </td>

                      {/* Código */}
                      <td className="hidden py-2 px-4 sm:table-cell whitespace-nowrap">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-ink-2 font-mono text-xs font-bold">
                          {acc.codigo_usuario}
                        </span>
                      </td>

                      {/* Correo */}
                      <td className="hidden py-2 px-4 text-ink-2 font-medium md:table-cell max-w-[220px] truncate">
                        {acc.email}
                      </td>

                      {/* Estado */}
                      <td className="py-2 px-4 whitespace-nowrap">
                        <Bdg color={acc.activo ? "green" : "red"}>
                          {acc.activo ? "Activa" : "Suspendida"}
                        </Bdg>
                      </td>

                      {/* Registro */}
                      <td className="hidden py-2 px-4 text-ink-2 lg:table-cell whitespace-nowrap">
                        {formatDate(acc.creado_en ?? acc.fecha_creacion)}
                      </td>

                      {/* Acciones */}
                      <td className="py-2 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <Btn
                            variant="outline"
                            size="sm"
                            onClick={() => openEditar(acc)}
                            title="Editar cuenta"
                            aria-label={`Editar cuenta de ${acc.nombres} ${acc.apellidos}`}
                            className="min-h-11 min-w-11 !px-2.5 text-violet-600"
                          >
                            <Pencil size={15} />
                          </Btn>
                          <Btn
                            variant="outline"
                            size="sm"
                            onClick={() => openDetail(acc)}
                            aria-label={`Ver detalle de ${acc.nombres} ${acc.apellidos}`}
                            className="min-h-11"
                          >
                            Ver
                          </Btn>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Crd>
  );
};
export default AdminCuentasTable;
