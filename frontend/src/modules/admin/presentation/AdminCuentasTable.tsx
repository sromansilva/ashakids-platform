import React from "react";
import { Loader2, Pencil } from "lucide-react";
import type { CuentaItem } from "@/modules/auth/domain/auth";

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
    <div className="bg-ak-surface-card rounded-ak-card border border-ak-border-subtle shadow-sm overflow-hidden">
      {loading && (
        <div className="flex items-center justify-center py-16 gap-3 text-ak-text-muted">
          <Loader2 className="animate-spin text-ak-accent" size={24} />
          <span className="text-ak-caption font-extrabold">Cargando cuentas…</span>
        </div>
      )}

      {!loading && visible.length === 0 && (
        <div className="text-center py-16 text-ak-text-subtle font-medium text-ak-body">
          Sin cuentas que coincidan con los criterios.
        </div>
      )}

      {!loading && visible.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse md:min-w-[700px]">
            <thead>
              <tr className="border-b border-ak-border-subtle bg-ak-surface-subtle text-ak-caption font-extrabold text-ak-text-muted">
                <th className="py-4 px-3 sm:px-6">Usuario</th>
                <th className="hidden py-4 px-3 sm:px-6 sm:table-cell">Código</th>
                <th className="hidden py-4 px-3 sm:px-6 md:table-cell">Correo</th>
                <th className="py-4 px-3 sm:px-6">Estado</th>
                <th className="hidden py-4 px-3 sm:px-6 lg:table-cell">Registro</th>
                <th className="py-4 px-3 sm:px-6 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ak-border-subtle text-ak-body">
              {visible.map((acc) => {
                const initials = `${acc.nombres[0] || ""}${acc.apellidos[0] || ""}`.toUpperCase();
                return (
                  <tr
                    key={acc.id_usuario}
                    className="hover:bg-ak-surface-hover transition-colors"
                  >
                    {/* Usuario */}
                    <td className="py-4 px-3 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-ak-control bg-ak-accent text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                          {initials}
                        </div>
                        <span className="font-extrabold text-ak-text">
                          {acc.nombres} {acc.apellidos}
                        </span>
                      </div>
                    </td>

                    {/* Código */}
                    <td className="hidden py-4 px-3 sm:px-6 sm:table-cell">
                      <span className="inline-block px-2.5 py-1 rounded-ak-control bg-ak-surface-subtle border border-ak-border-subtle text-ak-text font-mono text-ak-caption font-bold uppercase">
                        {acc.codigo_usuario}
                      </span>
                    </td>

                    {/* Correo */}
                    <td className="hidden py-4 px-3 sm:px-6 text-ak-text-muted font-medium md:table-cell">
                      {acc.email}
                    </td>

                    {/* Estado */}
                    <td className="py-4 px-3 sm:px-6">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          acc.activo
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-rose-50 text-rose-800 border border-rose-200"
                        }`}
                      >
                        {acc.activo ? "Activa" : "Suspendida"}
                      </span>
                    </td>

                    {/* Registro */}
                    <td className="hidden py-4 px-3 sm:px-6 text-ak-text-muted lg:table-cell">
                      {formatDate(acc.creado_en ?? acc.fecha_creacion)}
                    </td>

                    {/* Acciones */}
                    <td className="py-4 px-3 sm:px-6 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <button
                          onClick={() => openEditar(acc)}
                          title="Editar cuenta"
                          className="w-9 h-9 rounded-ak-control border border-ak-border-subtle text-ak-text-muted hover:text-ak-accent hover:border-ak-accent hover:bg-ak-surface-hover transition flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-ak-focus"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => openDetail(acc)}
                          className="px-3.5 h-9 rounded-ak-control border border-ak-border-subtle font-bold text-ak-caption text-ak-text hover:bg-ak-surface-hover hover:border-ak-accent transition flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-ak-focus"
                        >
                          Ver
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
export default AdminCuentasTable;
