import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { EmptyState, ErrorState, Skeleton, SkeletonList } from "@/shared/presentation/components/common/StateViews";
import { Notice } from "@/shared/presentation/components/common/Notice";
import { StatTile } from "@/shared/presentation/components/common/StatTile";

describe("moléculas de estado", () => {
  it("presenta un estado vacío con acción e ilustración decorativa", () => {
    render(<EmptyState title="No hay citas" description="Programa una cita para empezar." illustration="/illustrations/ashi-folder.png" action={<button>Programar cita</button>} compact />);
    expect(screen.getByRole("heading", { name: "No hay citas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Programar cita" })).toBeInTheDocument();
    expect(screen.getByAltText("")).toHaveAttribute("src", "/illustrations/ashi-folder.png");
  });
  it("anuncia el error, permite reintentar y deshabilita durante el reintento", () => {
    const retry = vi.fn();
    const { rerender } = render(<ErrorState title="No se pudieron cargar las citas" onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("No se pudieron cargar las citas");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(retry).toHaveBeenCalledOnce();
    rerender(<ErrorState title="No se pudieron cargar las citas" onRetry={retry} retrying />);
    expect(screen.getByRole("button", { name: "Reintentando…" })).toBeDisabled();
  });
  it("oculta los esqueletos y anuncia la carga de la lista", () => {
    const { container } = render(<><Skeleton variant="block" width={80} height={20} /><SkeletonList count={2} label="Cargando citas…" /></>);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando citas…");
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(7);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveStyle({ width: "80px", height: "20px" });
  });
  it.each(["success", "info", "neutral"] as const)("anuncia %s como estado", tone => {
    render(<Notice tone={tone} variant="inline">Cambios guardados</Notice>);
    expect(screen.getByRole("status")).toHaveTextContent("Cambios guardados");
  });
  it.each(["warning", "danger"] as const)("anuncia %s como alerta", tone => {
    render(<Notice tone={tone} variant="banner">Revisa los datos</Notice>);
    expect(screen.getByRole("alert")).toHaveTextContent("Revisa los datos");
  });
  it("cierra el aviso mediante un botón con nombre", () => {
    const dismiss = vi.fn();
    render(<Notice tone="info" variant="inline" onDismiss={dismiss}>Aviso</Notice>);
    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    expect(dismiss).toHaveBeenCalledOnce();
  });
  it("ofrece un enlace y un botón con el indicador completo como nombre", () => {
    const click = vi.fn();
    render(<><StatTile label="Citas de hoy" value={3} hint="Pendientes" href="/agenda" /><StatTile label="Reportes" value={2} onClick={click} /></>);
    expect(screen.getByRole("link", { name: "Citas de hoy 3 Pendientes" })).toHaveAttribute("href", "/agenda");
    fireEvent.click(screen.getByRole("button", { name: "Reportes 2" }));
    expect(click).toHaveBeenCalledOnce();
  });
});
