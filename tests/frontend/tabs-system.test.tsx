import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { TabPanel, Tabs } from "@/shared/presentation/components/common/Tabs";

const items = [
  { value: "uno", label: "Resumen", count: 3 },
  { value: "dos", label: "Deshabilitada", disabled: true },
  { value: "tres", label: "Reportes" },
];

function Example({ orientation = "horizontal" }: { orientation?: "horizontal" | "vertical" }) {
  return <Tabs items={items} ariaLabel="Expediente" orientation={orientation}>
    <TabPanel value="uno">Contenido resumen</TabPanel>
    <TabPanel value="dos">Contenido deshabilitado</TabPanel>
    <TabPanel value="tres">Contenido reportes</TabPanel>
  </Tabs>;
}

describe("Tabs del sistema", () => {
  it("vincula roles, identificadores y contador accesible", () => {
    render(<Example />);
    expect(screen.getByRole("tablist", { name: "Expediente" })).toHaveAttribute("aria-orientation", "horizontal");
    const tab = screen.getByRole("tab", { name: "Resumen (3 pendientes)" });
    const panel = screen.getByRole("tabpanel", { name: "Resumen (3 pendientes)" });
    expect(tab).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAttribute("aria-labelledby", tab.id);
    expect(tab).toHaveAttribute("aria-selected", "true");
    expect(tab).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Deshabilitada" })).toBeDisabled();
  });

  it("recorre las habilitadas, salta la deshabilitada y usa Inicio y Fin", () => {
    render(<Example />);
    const first = screen.getByRole("tab", { name: /Resumen/ });
    const last = screen.getByRole("tab", { name: "Reportes" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(last).toHaveFocus();
    expect(last).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Contenido reportes");
    fireEvent.keyDown(last, { key: "Home" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: "End" });
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: "ArrowLeft" });
    expect(first).toHaveFocus();
  });

  it("admite flechas verticales y activación mediante teclado", () => {
    const change = vi.fn();
    render(<Tabs items={items} ariaLabel="Vertical" orientation="vertical" onValueChange={change} />);
    const first = screen.getByRole("tab", { name: /Resumen/ });
    const last = screen.getByRole("tab", { name: "Reportes" });
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: "ArrowUp" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: "Enter" });
    fireEvent.keyDown(first, { key: " " });
    expect(change).toHaveBeenCalledWith("uno");
  });

  it("respeta el valor controlado y comunica la selección", () => {
    const change = vi.fn();
    function Controlled() {
      const [value, setValue] = useState("tres");
      return <Tabs items={items} ariaLabel="Controlado" value={value} onValueChange={(next) => { change(next); setValue(next); }} />;
    }
    render(<Controlled />);
    const first = screen.getByRole("tab", { name: /Resumen/ });
    expect(screen.getByRole("tab", { name: "Reportes" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(first);
    expect(change).toHaveBeenCalledWith("uno");
    expect(first).toHaveAttribute("aria-selected", "true");
  });

  it("acepta selección inicial no controlada y variantes con tokens", () => {
    render(<Tabs items={items} ariaLabel="Vista" defaultValue="tres" variant="segmented" size="sm" fullWidth />);
    const tab = screen.getByRole("tab", { name: "Reportes" });
    expect(tab).toHaveAttribute("aria-selected", "true");
    expect(tab).toHaveClass("h-11", "sm:h-10", "flex-1", "font-bold");
    expect(screen.getByRole("tablist")).toHaveClass("bg-[var(--ak-surface-sunken)]");
    fireEvent.click(screen.getByRole("tab", { name: /Resumen/ }));
    expect(tab).toHaveAttribute("aria-selected", "false");
  });
});
