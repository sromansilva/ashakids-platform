import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getRemoteState, StateView } from '@/shared/presentation/components/common/StateView';

describe('StateView', () => {
  it('announces loading with optional text', () => {
    render(<StateView variant="loading" text="Cargando citas?" />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando citas?');
  });
  it('announces an error and retries when requested', () => {
    const retry = vi.fn();
    render(<StateView variant="error" message="No se pudieron cargar las citas." onRetry={retry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudieron cargar las citas.');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(retry).toHaveBeenCalledOnce();
  });
  it('explains an empty state and offers its action and illustration', () => {
    const action = vi.fn();
    const { container } = render(<StateView variant="empty" title="Aún no hay citas" description="Agenda una cita para comenzar." illustration="/illustrations/ashi-folder.png" action={{ label: 'Agendar cita', onClick: action }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Agenda una cita para comenzar.');
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
    fireEvent.click(screen.getByRole('button', { name: 'Agendar cita' }));
    expect(action).toHaveBeenCalledOnce();
  });
  it('distinguishes filtered results and clears filters', () => {
    const clear = vi.fn();
    render(<StateView variant="no-results" onClearFilters={clear} />);
    expect(screen.getByRole('status')).toHaveTextContent('No hay resultados con estos filtros');
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(clear).toHaveBeenCalledOnce();
  });
  it('prioritizes errors and loading over empty data and returns null for data', () => {
    const options = { onRetry: vi.fn(), empty: { title: 'Sin citas', description: 'Agenda una cita.' }, isEmpty: (data: number[]) => data.length === 0 };
    expect(getRemoteState({ isLoading: true, error: new Error('fallo'), data: [] }, options)?.variant).toBe('error');
    expect(getRemoteState({ isLoading: true, error: null, data: [] }, options)?.variant).toBe('loading');
    expect(getRemoteState({ isLoading: false, error: null, data: undefined }, options)?.variant).toBe('loading');
    expect(getRemoteState({ isLoading: false, error: null, data: [] }, options)?.variant).toBe('empty');
    expect(getRemoteState({ isLoading: false, error: null, data: [] }, { ...options, filtered: true })?.variant).toBe('no-results');
    expect(getRemoteState({ isLoading: false, error: null, data: [1] }, options)).toBeNull();
  });
});
