import { Clock, FileText } from 'lucide-react';
import { Crd } from '@/shared/presentation/components/common/Crd';

interface HistoryItem {
  id: number;
  archivo: string;
  fecha: string;
}

interface AdminMLHistoryTableProps {
  history: HistoryItem[];
}

export function AdminMLHistoryTable({ history }: AdminMLHistoryTableProps) {
  return (
    <Crd className="overflow-hidden mb-6">
      <div className="p-6 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
            <Clock size={20} />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-ink">Archivos procesados en esta vista</h2>
            <p className="text-xs text-ink-2">Lista temporal del navegador; no es un historial clínico guardado.</p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-surface-2 border-b border-line text-xs font-bold text-ink-3">
              <th className="py-4 px-6">Archivo de audio</th>
              <th className="py-4 px-6">Procesado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-sm">
            {history.map(item => (
              <tr key={item.id} className="hover:bg-surface-2 transition-colors">
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2.5">
                    <FileText size={16} className="text-ink-4" />
                    <span className="font-extrabold text-ink">{item.archivo}</span>
                  </div>
                </td>
                <td className="py-4 px-6 text-ink-2 font-medium">{item.fecha}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {history.length === 0 && <p className="p-6 text-sm text-ink-2">Todavía no se procesó ningún archivo en esta página.</p>}
      </div>
    </Crd>
  );
}

