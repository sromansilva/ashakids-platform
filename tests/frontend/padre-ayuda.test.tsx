import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { PadreAyuda } from '@/modules/padre/presentation/PadreAyuda';

it('associates each FAQ button with its panel using aria-controls and stable ids', () => {
  render(<PadreAyuda go={vi.fn()} />);

  const firstBtn = screen.getByRole('button', { name: '¿Cómo funcionan las terapias virtuales?' });
  const secondBtn = screen.getByRole('button', { name: '¿Dónde veo mis próximas citas?' });

  expect(firstBtn).toHaveAttribute('aria-expanded', 'true');
  const firstPanelId = firstBtn.getAttribute('aria-controls');
  expect(firstPanelId).toBe('faq-panel-0');
  expect(document.getElementById(firstPanelId!)).toBeInTheDocument();

  expect(secondBtn).toHaveAttribute('aria-expanded', 'false');
  expect(secondBtn).toHaveAttribute('aria-controls', 'faq-panel-1');

  fireEvent.click(secondBtn);
  expect(firstBtn).toHaveAttribute('aria-expanded', 'false');
  expect(secondBtn).toHaveAttribute('aria-expanded', 'true');
  expect(document.getElementById('faq-panel-1')).toBeInTheDocument();
});

it('navigates to /padre/incidencias from quick access', () => {
  const go = vi.fn();
  render(<PadreAyuda go={go} />);

  fireEvent.click(screen.getByRole('button', { name: 'Reportar incidencia' }));
  expect(go).toHaveBeenCalledWith('padre/incidencias');
});
