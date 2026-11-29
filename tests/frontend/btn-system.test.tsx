import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Btn } from "@/shared/presentation/components/common/Btn";

describe("Btn del sistema", () => {
  const variants = {
    primary: ["bg-violet-700", "in-data-[role=terapeuta]:bg-ak-accent"],
    secondary: ["bg-violet-100", "in-data-[role=terapeuta]:bg-ak-accent-soft"],
    ghost: ["text-[#7C6F9A]", "in-data-[role=terapeuta]:text-ak-text-2"],
    outline: ["border-[#E8E5F4]", "in-data-[role=terapeuta]:border-ak-border-strong"],
    cta: ["bg-orange-500", "in-data-[role=terapeuta]:bg-ak-accent"],
    danger: ["bg-red-50", "in-data-[role=terapeuta]:bg-ak-danger-bg"],
  } as const;
  it.each(Object.entries(variants))("mantiene clases de %s y añade las de Terapeuta", (variant, classes) => {
    render(<div data-role="terapeuta"><Btn variant={variant as keyof typeof variants}>Guardar</Btn></div>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toHaveClass(...classes);
    expect(button).toHaveClass("rounded-2xl", "in-data-[role=terapeuta]:rounded-ak-control", "in-data-[role=terapeuta]:disabled:text-ak-text-disabled", "in-data-[role=terapeuta]:disabled:bg-ak-surface-sunken");
  });
  it("mantiene el texto y ancho durante la carga y bloquea la acción", () => {
    const click = vi.fn();
    const { rerender } = render(<Btn onClick={click}>Guardar</Btn>);
    const button = screen.getByRole("button", { name: "Guardar" });
    rerender(<Btn onClick={click} loading>Guardar</Btn>);
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.querySelector("svg")).toHaveClass("motion-safe:animate-spin");
    expect(button.querySelector("svg")).not.toHaveClass("absolute");
    expect(button).toHaveTextContent("Guardar");
    fireEvent.click(button);
    expect(click).not.toHaveBeenCalled();
  });
  it("ofrece nombre accesible a un botón solo de icono", () => {
    render(<Btn iconOnly aria-label="Cerrar" leadingIcon={<span>Cruz</span>} />);
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveClass("!h-10", "!w-10");
    expect(screen.getByText("Cruz").parentElement).toHaveAttribute("aria-hidden", "true");
  });
  it("avisa en desarrollo si falta el nombre de un botón solo de icono", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Btn iconOnly />);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
  it("conserva los tamaños y permite activar mediante teclado", () => {
    const click = vi.fn();
    render(<Btn size="sm" onClick={click}>Abrir</Btn>);
    const button = screen.getByRole("button", { name: "Abrir" });
    expect(button).toHaveClass("text-xs", "px-3.5", "in-data-[role=terapeuta]:min-h-8", "in-data-[role=terapeuta]:text-ak-small");
    button.focus();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    expect(click).toHaveBeenCalledOnce();
  });
});
