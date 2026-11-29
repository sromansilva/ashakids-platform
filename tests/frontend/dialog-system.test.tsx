import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog, Dialog } from "@/shared/presentation/components/common/Dialog";

describe("Dialog", () => {
  it("expone el nombre y la descripción y cierra con Escape", () => {
    const close = vi.fn();
    render(<Dialog open onClose={close} title="Detalle de cita" description="Información de la cita">Contenido</Dialog>);
    const dialog = screen.getByRole("dialog", { name: "Detalle de cita", description: "Información de la cita" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(close).toHaveBeenCalledOnce();
  });

  it("mantiene Tab circular y devuelve el foco al cerrar", () => {
    function Example() {
      const [open, setOpen] = useState(false);
      return <><button onClick={() => setOpen(true)}>Abrir</button><Dialog open={open} onClose={() => setOpen(false)} title="Edición"><button>Guardar</button></Dialog></>;
    }
    render(<Example />);
    const trigger = screen.getByRole("button", { name: "Abrir" });
    trigger.focus(); fireEvent.click(trigger);
    const close = screen.getByRole("button", { name: "Cerrar" });
    const save = screen.getByRole("button", { name: "Guardar" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(save).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(close).toHaveFocus();
    fireEvent.click(close);
    expect(trigger).toHaveFocus();
  });

  it("mantiene abierto el diálogo no descartable ante Escape y el fondo", () => {
    const close = vi.fn();
    render(<Dialog open onClose={close} dismissible={false} title="Esperar">Contenido</Dialog>);
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByRole("dialog").parentElement!);
    expect(close).not.toHaveBeenCalled();
  });

  it("hereda el rol del elemento activo en el portal y permite forzarlo", () => {
    function Example() {
      const [open, setOpen] = useState(false);
      return <div data-role="terapeuta"><button onClick={() => setOpen(true)}>Abrir</button><Dialog open={open} onClose={() => setOpen(false)} title="Rol">Contenido</Dialog></div>;
    }
    const { unmount } = render(<Example />);
    const trigger = screen.getByRole("button", { name: "Abrir" });
    trigger.focus(); fireEvent.click(trigger);
    expect(screen.getByRole("dialog").parentElement).toHaveAttribute("data-role", "terapeuta");
    unmount();
    render(<Dialog open onClose={() => {}} title="Forzado" dataRole="admin">Contenido</Dialog>);
    expect(screen.getByRole("dialog").parentElement).toHaveAttribute("data-role", "admin");
  });

  it("en una confirmación peligrosa enfoca Cancelar", () => {
    render(<ConfirmDialog open onClose={() => {}} title="Eliminar cita" message="Esta acción no se puede deshacer." confirmLabel="Eliminar cita" tone="danger" onConfirm={() => {}} />);
    const dialog = screen.getByRole("dialog", { name: "Eliminar cita" });
    expect(within(dialog).getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });
});
