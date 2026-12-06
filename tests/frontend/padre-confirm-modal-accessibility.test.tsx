import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import { ConfirmModal } from '@/modules/padre/presentation/Padre/ConfirmModal';

function activate(button: HTMLElement) {
  button.focus();
  fireEvent.click(button);
}

function pressTab(focusOrder: HTMLElement[], shiftKey = false) {
  const activeElement = document.activeElement;
  if (!(activeElement instanceof HTMLElement)) throw new Error('No hay un control enfocado para Tab.');

  // JSDOM no aplica el movimiento nativo de foco para Tab; simúlalo si el diálogo no canceló el evento.
  const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true });
  activeElement.dispatchEvent(event);
  if (event.defaultPrevented) return;

  const currentIndex = focusOrder.indexOf(activeElement);
  const nextIndex = currentIndex < 0
    ? (shiftKey ? focusOrder.length - 1 : 0)
    : (currentIndex + (shiftKey ? -1 : 1) + focusOrder.length) % focusOrder.length;
  focusOrder[nextIndex].focus();
}

function ConfirmationHarness({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Abrir confirmación</button>
      {open && (
        <ConfirmModal
          title="Cancelar cita"
          desc="¿Deseas cancelar esta cita?"
          onClose={() => { onCancel(); setOpen(false); }}
          onConfirm={() => { onConfirm(); setOpen(false); }}
        />
      )}
    </>
  );
}

it('focuses the dialog, traps Tab in both directions, and restores focus after Escape', () => {
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  render(<ConfirmationHarness onCancel={onCancel} onConfirm={onConfirm} />);

  const trigger = screen.getByRole('button', { name: 'Abrir confirmación' });
  activate(trigger);

  const dialog = screen.getByRole('dialog', { name: 'Cancelar cita' });
  const close = within(dialog).getByRole('button', { name: 'Cerrar' });
  const cancel = within(dialog).getByRole('button', { name: 'Cancelar' });
  const confirm = within(dialog).getByRole('button', { name: 'Confirmar' });
  const focusOrder = [close, cancel, confirm];

  expect(document.activeElement).toBe(close);
  pressTab(focusOrder);
  expect(document.activeElement).toBe(cancel);
  pressTab(focusOrder, true);
  expect(document.activeElement).toBe(close);
  pressTab(focusOrder, true);
  expect(document.activeElement).toBe(confirm);
  pressTab(focusOrder);
  expect(document.activeElement).toBe(close);

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'Cancelar cita' })).not.toBeInTheDocument();
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onConfirm).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(trigger);
});

it('invokes each cancel or confirm action once for its button activation', () => {
  const onCancel = vi.fn();
  const onConfirm = vi.fn();
  render(<ConfirmationHarness onCancel={onCancel} onConfirm={onConfirm} />);

  const trigger = screen.getByRole('button', { name: 'Abrir confirmación' });
  activate(trigger);
  activate(screen.getByRole('button', { name: 'Cancelar' }));
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onConfirm).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(trigger);

  activate(trigger);
  activate(screen.getByRole('button', { name: 'Confirmar' }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(trigger);
});
