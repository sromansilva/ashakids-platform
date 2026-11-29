import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Field } from "@/shared/presentation/components/common/Field";
import { Checkbox, Select, Switch, TextArea, TextInput } from "@/shared/presentation/components/common/FormControls";
import { Inp } from "@/shared/presentation/components/common/Inp";

describe("Campos de formulario", () => {
  it("asocia etiqueta, ayuda y error al control", () => {
    render(<Field label="Nombre" help="Como figura en el documento" error="Escribe un nombre" required>{({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} required />}</Field>);
    const input = screen.getByRole("textbox", { name: "Nombre (obligatorio)" });
    const descriptions = input.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(descriptions).toHaveLength(2);
    expect(document.getElementById(descriptions[0])).toHaveTextContent("Como figura en el documento");
    expect(document.getElementById(descriptions[1])).toHaveTextContent("Escribe un nombre");
    expect(input).toHaveAccessibleDescription("Como figura en el documento Escribe un nombre");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toBeRequired();
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe un nombre");
  });

  it("permite id explícito y reenvía ref y propiedades nativas", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Field id="nota" label="Nota">{({ id, describedBy, invalid }) => <TextArea id={id} ref={ref} aria-describedby={describedBy} invalid={invalid} readOnly value="Texto" />}</Field>);
    expect(screen.getByLabelText("Nota")).toBe(ref.current);
    expect(ref.current).toHaveAttribute("readonly");
    expect(ref.current).not.toHaveAttribute("aria-describedby");
  });

  it("ofrece selección nativa y respeta el estado deshabilitado", () => {
    render(<><Select aria-label="Opción" disabled><option>Una</option></Select><Checkbox aria-label="Acepto" disabled /></>);
    expect(screen.getByRole("combobox", { name: "Opción" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Acepto" })).toBeDisabled();
  });

  it("distingue visualmente un campo deshabilitado de uno de solo lectura", () => {
    render(<><TextInput aria-label="Deshabilitado" disabled /><TextInput aria-label="Solo lectura" readOnly /></>);
    expect(screen.getByRole("textbox", { name: "Deshabilitado" })).toHaveClass("disabled:border-dotted");
    expect(screen.getByRole("textbox", { name: "Solo lectura" })).toHaveClass("read-only:border-dashed");
  });

  it("activa el interruptor con el clic de teclado Espacio", () => {
    const change = vi.fn();
    render(<Switch aria-label="Notificaciones" onCheckedChange={change} />);
    const button = screen.getByRole("switch", { name: "Notificaciones" });
    button.focus();
    expect(button).toHaveFocus();
    // Simula la activación nativa que el navegador genera al soltar Espacio.
    fireEvent.keyDown(button, { key: " " });
    fireEvent.keyUp(button, { key: " " });
    fireEvent.click(button, { detail: 0 });
    expect(button).toHaveAttribute("aria-checked", "true");
    expect(change).toHaveBeenCalledWith(true);
  });

  it("nombra el botón de contraseña y cambia su estado", () => {
    render(<Inp label="Clave" type="password" value="abc" onChange={() => {}} autoComplete="current-password" />);
    const input = screen.getByLabelText("Clave");
    const button = screen.getByRole("button", { name: "Mostrar contraseña" });
    expect(input).toHaveAttribute("autocomplete", "current-password");
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(button);
    expect(screen.getByRole("button", { name: "Ocultar contraseña" })).toHaveAttribute("aria-pressed", "true");
    expect(input).toHaveAttribute("type", "text");
  });
});
