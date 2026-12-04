import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TreasureCelebration } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/TreasureCelebration';

describe('Celebración del tesoro', () => {
  it('muestra las palabras encontradas y ejecuta las acciones', () => {
    const again = vi.fn(), back = vi.fn(), retry = vi.fn();
    render(<TreasureCelebration found={['cat', 'dog', 'apple']} muted volume={0.7} onVolume={vi.fn()} onMute={vi.fn()} onBack={back} onRepeat={again} onSpeak={vi.fn()} saveState="error" onRetrySave={retry}/>);
    expect(screen.getByRole('img', { name: 'Gato' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Perro' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Manzana' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Otra vez/i }));
    fireEvent.click(within(screen.getByLabelText('Juego completado')).getByRole('button', { name: /Volver a los juegos/i }));
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));
    expect(again).toHaveBeenCalledOnce(); expect(back).toHaveBeenCalledOnce(); expect(retry).toHaveBeenCalledOnce();
  });
});
