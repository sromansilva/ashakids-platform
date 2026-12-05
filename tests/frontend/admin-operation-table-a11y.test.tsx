import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AdminOperacionTable } from '@/modules/admin/presentation/AdminOperacionTable';

const baseProps = {
  allItems: [],
  selected: null,
  setSelected: vi.fn(),
  onUpdateEstado: vi.fn().mockResolvedValue(undefined),
  onRedirigir: vi.fn().mockResolvedValue(undefined),
  onRevocar: vi.fn().mockResolvedValue(undefined),
  saving: null,
  actionError: '',
};

const sampleItems = [
  {
    id_incidencia: 1,
    codigo: 'INC-1',
    titulo: 'Incidencia familia',
    usuario: 'Ana Pérez',
    rol: 'PADRE',
    tipo: 'Reservas',
    area_destino: 'ADMINISTRACION',
    estado: 'RECIBIDA',
    fecha_creacion: '2026-10-10T10:00:00Z',
  },
  {
    id_incidencia: 2,
    codigo: 'INC-2',
    titulo: 'Incidencia terapeuta',
    usuario: 'Luis Gómez',
    rol: 'TERAPEUTA',
    tipo: 'Reportes',
    area_destino: 'TERAPEUTA',
    estado: 'EN ATENCIÓN',
    fecha_creacion: '2026-10-11T10:00:00Z',
  },
  {
    id_incidencia: 3,
    codigo: 'INC-3',
    titulo: 'Incidencia admin',
    usuario: 'Carla Ruiz',
    rol: 'ADMIN',
    tipo: 'Sistema',
    area_destino: 'ADMINISTRACION',
    estado: 'RESUELTA',
    fecha_creacion: '2026-10-12T10:00:00Z',
  },
  {
    id_incidencia: 4,
    codigo: 'INC-4',
    titulo: 'Incidencia soporte',
    usuario: 'Mario Díaz',
    rol: 'SOPORTE_TECNICO',
    tipo: 'Sistema',
    area_destino: 'SOPORTE_TECNICO',
    estado: 'RECIBIDA',
    fecha_creacion: '2026-10-13T10:00:00Z',
  },
];

describe('AdminOperacionTable', () => {
  it('muestra etiquetas correctas para PADRE, TERAPEUTA, ADMIN y SOPORTE_TECNICO en móvil y escritorio', () => {
    render(<AdminOperacionTable {...baseProps} items={sampleItems} />);

    expect(screen.getAllByText('Ana Pérez (Familia)')).toHaveLength(2);
    expect(screen.getAllByText('Luis Gómez (Terapeuta)')).toHaveLength(2);
    expect(screen.getAllByText('Carla Ruiz (Administración)')).toHaveLength(2);
    expect(screen.getAllByText('Mario Díaz (Soporte técnico)')).toHaveLength(2);

    expect(screen.queryByText('Carla Ruiz (Terapeuta)')).not.toBeInTheDocument();
    expect(screen.queryByText('Mario Díaz (Terapeuta)')).not.toBeInTheDocument();
  });

  it('renderiza el encabezado Fecha como botón accesible con aria-sort según sortOrder', () => {
    const onToggleSort = vi.fn();
    const { rerender } = render(
      <AdminOperacionTable
        {...baseProps}
        items={sampleItems}
        sortOrder="desc"
        onToggleSort={onToggleSort}
      />
    );

    const sortButton = screen.getByRole('button', { name: 'Fecha' });
    expect(sortButton).toHaveAttribute('type', 'button');
    const th = sortButton.closest('th');
    expect(th).toHaveAttribute('aria-sort', 'descending');

    fireEvent.click(sortButton);
    expect(onToggleSort).toHaveBeenCalledTimes(1);

    rerender(
      <AdminOperacionTable
        {...baseProps}
        items={sampleItems}
        sortOrder="asc"
        onToggleSort={onToggleSort}
      />
    );

    expect(screen.getByRole('button', { name: 'Fecha' }).closest('th')).toHaveAttribute(
      'aria-sort',
      'ascending'
    );
  });

  it('muestra Rol no especificado cuando el rol está vacío o es desconocido', () => {
    render(
      <AdminOperacionTable
        {...baseProps}
        items={[
          {
            id_incidencia: 5,
            codigo: 'INC-5',
            titulo: 'Incidencia sin rol',
            usuario: 'Sofía Mora',
            rol: '',
            tipo: 'Sistema',
            area_destino: 'ADMINISTRACION',
            estado: 'RECIBIDA',
            fecha_creacion: '2026-10-14T10:00:00Z',
          },
          {
            id_incidencia: 6,
            codigo: 'INC-6',
            titulo: 'Incidencia rol desconocido',
            usuario: 'Pedro León',
            rol: 'OTRO',
            tipo: 'Sistema',
            area_destino: 'ADMINISTRACION',
            estado: 'RECIBIDA',
            fecha_creacion: '2026-10-15T10:00:00Z',
          },
        ]}
      />
    );

    expect(screen.getAllByText('Sofía Mora (Rol no especificado)')).toHaveLength(2);
    expect(screen.getAllByText('Pedro León (Rol no especificado)')).toHaveLength(2);
    expect(screen.queryByText('Sofía Mora (Terapeuta)')).not.toBeInTheDocument();
    expect(screen.queryByText('Pedro León (Terapeuta)')).not.toBeInTheDocument();
  });
});
