import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { Star } from 'lucide-react';
import {
  StatusBadge,
  type StatusBadgeTone,
} from '@/shared/presentation/components/common/StatusBadge';
import {
  reservationStatusTone,
  sessionStatusTone,
  attendanceStatusTone,
  sessionOrAttendanceStatusTone,
  treatmentStatusTone,
  patientActiveStatusTone,
  reportStatusTone,
} from '@/shared/presentation/components/common/statusTone';

describe('StatusBadge component', () => {
  const tones: StatusBadgeTone[] = ['success', 'warning', 'danger', 'info', 'neutral'];

  tones.forEach((tone) => {
    it(`renders badge with tone "${tone}", visible text and aria-hidden icon`, () => {
      const { container } = render(
        <StatusBadge tone={tone}>Estado {tone}</StatusBadge>
      );

      // Texto visible obligatorio
      expect(screen.getByText(`Estado ${tone}`)).toBeInTheDocument();

      // Contenedor semántico
      const badge = container.querySelector(`[data-tone="${tone}"]`);
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveClass('rounded-ak-pill');
      expect(badge).toHaveClass('text-ak-micro');

      // Icono presente y oculto para lectores de pantalla
      const svg = container.querySelector('svg');
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('width', '14');
      expect(svg).toHaveAttribute('height', '14');
      expect(badge).toHaveClass(`bg-ak-${tone}-bg`, `border-ak-${tone}-border`, `text-ak-${tone}-fg`);
    });
  });

  it('renders custom icon passed as Lucide component', () => {
    const { container } = render(
      <StatusBadge tone="info" icon={Star}>
        Destacado
      </StatusBadge>
    );

    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Destacado')).toBeInTheDocument();
  });

  it('renders custom icon passed as JSX element preserving aria-hidden', () => {
    const { container } = render(
      <StatusBadge tone="neutral" icon={<Star data-testid="custom-star" />}>
        Elemento
      </StatusBadge>
    );

    const svg = screen.getByTestId('custom-star');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('applies sm and md sizes correctly', () => {
    const { container: containerMd } = render(
      <StatusBadge tone="success" size="md">
        Mediano
      </StatusBadge>
    );
    const mdBadge = containerMd.querySelector('[data-size="md"]');
    expect(mdBadge).toHaveClass('px-3', 'py-1');

    const { container: containerSm } = render(
      <StatusBadge tone="success" size="sm">
        Pequeño
      </StatusBadge>
    );
    const smBadge = containerSm.querySelector('[data-size="sm"]');
    expect(smBadge).toHaveClass('px-2', 'py-0.5');
  });

  it('merges custom className without losing essential badge styles', () => {
    const { container } = render(
      <StatusBadge tone="warning" className="custom-test-class">
        Alerta
      </StatusBadge>
    );

    const badge = container.firstChild as HTMLElement;
    expect(badge).toHaveClass('custom-test-class');
    expect(badge).toHaveClass('border');
    expect(badge).toHaveClass('rounded-ak-pill');
  });
});

describe('statusTone mapping functions', () => {
  describe('reservationStatusTone', () => {
    it('maps known reservation statuses to correct tones and labels', () => {
      expect(reservationStatusTone('PENDIENTE')).toEqual({
        tone: 'warning',
        label: 'Por confirmar',
      });
      expect(reservationStatusTone('CONFIRMADA')).toEqual({
        tone: 'info',
        label: 'Confirmada',
      });
      expect(reservationStatusTone('COMPLETADA')).toEqual({
        tone: 'success',
        label: 'Completada',
      });
      expect(reservationStatusTone('CANCELADA')).toEqual({
        tone: 'danger',
        label: 'Cancelada',
      });
    });

    it('maps unknown and null reservation values to neutral', () => {
      expect(reservationStatusTone('DESCONOCIDO')).toEqual({
        tone: 'neutral',
        label: 'DESCONOCIDO',
      });
      expect(reservationStatusTone(null)).toEqual({
        tone: 'neutral',
        label: '',
      });
      expect(reservationStatusTone(undefined)).toEqual({
        tone: 'neutral',
        label: '',
      });
    });
  });

  describe('sessionStatusTone & attendanceStatusTone', () => {
    it('maps known session states', () => {
      expect(sessionStatusTone('PROGRAMADA')).toEqual({
        tone: 'info',
        label: 'Programada',
      });
      expect(sessionStatusTone('EN_CURSO')).toEqual({
        tone: 'info',
        label: 'En curso',
      });
      expect(sessionStatusTone('FINALIZADA')).toEqual({
        tone: 'success',
        label: 'Finalizada',
      });
      expect(sessionStatusTone('OTRA')).toEqual({
        tone: 'neutral',
        label: 'OTRA',
      });
      expect(sessionStatusTone(null)).toEqual({
        tone: 'neutral',
        label: '',
      });
    });

    it('maps attendance states (ASISTIO -> success, NO_ASISTIO -> warning)', () => {
      expect(attendanceStatusTone('ASISTIO')).toEqual({
        tone: 'success',
        label: 'Asistió',
      });
      expect(attendanceStatusTone('NO_ASISTIO')).toEqual({
        tone: 'warning',
        label: 'No asistió',
      });
      expect(attendanceStatusTone('PENDIENTE')).toEqual({
        tone: 'neutral',
        label: 'PENDIENTE',
      });
      expect(attendanceStatusTone(null)).toEqual({
        tone: 'neutral',
        label: '',
      });
    });

    it('sessionOrAttendanceStatusTone handles both session and attendance', () => {
      expect(sessionOrAttendanceStatusTone('PROGRAMADA')).toEqual({
        tone: 'info',
        label: 'Programada',
      });
      expect(sessionOrAttendanceStatusTone('EN_CURSO')).toEqual({
        tone: 'info',
        label: 'En curso',
      });
      expect(sessionOrAttendanceStatusTone('FINALIZADA')).toEqual({
        tone: 'success',
        label: 'Finalizada',
      });
      expect(sessionOrAttendanceStatusTone('ASISTIO')).toEqual({
        tone: 'success',
        label: 'Asistió',
      });
      expect(sessionOrAttendanceStatusTone('NO_ASISTIO')).toEqual({
        tone: 'warning',
        label: 'No asistió',
      });
      expect(sessionOrAttendanceStatusTone('DESCONOCIDO')).toEqual({
        tone: 'neutral',
        label: 'DESCONOCIDO',
      });
    });
  });

  describe('treatmentStatusTone', () => {
    it('maps treatment states correctly', () => {
      expect(treatmentStatusTone('ACTIVO')).toEqual({
        tone: 'info',
        label: 'Plan activo',
      });
      expect(treatmentStatusTone('ALTA')).toEqual({
        tone: 'success',
        label: 'Alta terapéutica',
      });
      expect(treatmentStatusTone('ABANDONO')).toEqual({
        tone: 'warning',
        label: 'Abandono',
      });
      expect(treatmentStatusTone(null)).toEqual({
        tone: 'neutral',
        label: 'Sin plan publicado',
      });
      expect(treatmentStatusTone(undefined)).toEqual({
        tone: 'neutral',
        label: 'Sin plan publicado',
      });
      expect(treatmentStatusTone('')).toEqual({
        tone: 'neutral',
        label: 'Sin plan publicado',
      });
      expect(treatmentStatusTone('EN_ESPERA')).toEqual({
        tone: 'neutral',
        label: 'EN_ESPERA',
      });
    });
  });

  describe('patientActiveStatusTone', () => {
    it('maps boolean and string patient active statuses', () => {
      expect(patientActiveStatusTone(true)).toEqual({
        tone: 'success',
        label: 'Activo',
      });
      expect(patientActiveStatusTone('ACTIVO')).toEqual({
        tone: 'success',
        label: 'Activo',
      });
      expect(patientActiveStatusTone('Activo')).toEqual({
        tone: 'success',
        label: 'Activo',
      });

      expect(patientActiveStatusTone(false)).toEqual({
        tone: 'neutral',
        label: 'Inactivo',
      });
      expect(patientActiveStatusTone('INACTIVO')).toEqual({
        tone: 'neutral',
        label: 'Inactivo',
      });
      expect(patientActiveStatusTone('Inactivo')).toEqual({
        tone: 'neutral',
        label: 'Inactivo',
      });

      expect(patientActiveStatusTone('OTRO_ESTADO')).toEqual({ tone: 'neutral', label: 'OTRO_ESTADO' });
      expect(patientActiveStatusTone(null)).toEqual({
        tone: 'neutral',
        label: '',
      });
      expect(patientActiveStatusTone(undefined)).toEqual({
        tone: 'neutral',
        label: '',
      });
    });
  });

  describe('reportStatusTone', () => {
    it('maps clinical report states', () => {
      expect(reportStatusTone('SIN_REPORTE')).toEqual({
        tone: 'warning',
        label: 'Sin reporte',
      });
      expect(reportStatusTone(null)).toEqual({
        tone: 'warning',
        label: 'Sin reporte',
      });
      expect(reportStatusTone(undefined)).toEqual({
        tone: 'warning',
        label: 'Sin reporte',
      });
      expect(reportStatusTone('BORRADOR')).toEqual({
        tone: 'warning',
        label: 'Borrador',
      });
      expect(reportStatusTone('FIRMADO')).toEqual({
        tone: 'success',
        label: 'Firmado',
      });
      expect(reportStatusTone('FIRMADO', { reporteDisponible: false })).toEqual({
        tone: 'warning',
        label: 'Sin reporte',
      });
      expect(reportStatusTone('DESCONOCIDO')).toEqual({
        tone: 'neutral',
        label: 'DESCONOCIDO',
      });
    });
  });
});
