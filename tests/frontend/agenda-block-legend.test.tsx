import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AgendaDayList } from "@/modules/terapeuta/presentation/agenda/AgendaDayList";

describe("therapist agenda block legend", () => {
  it("explains the hatched lock marker in day and mobile list views", () => {
    const day = new Date(2026, 10, 29);

    render(
      <AgendaDayList
        days={[day]}
        selectedDate={day}
        appointments={[]}
        rawAppointments={[]}
        now={day}
        weekMode
        onSelectDate={() => undefined}
        onOpenAppointment={() => undefined}
        onOpenSchedules={() => undefined}
      />,
    );

    const legend = screen.getByRole("group", { name: "Leyenda de bloqueos" });
    expect(legend).toHaveTextContent("Bloqueado: franja rayada con candado; horario no disponible.");
    expect(legend.querySelector("svg")).toBeInTheDocument();
    expect(legend.querySelector("span[style]")).toHaveStyle({
      backgroundImage: expect.stringContaining("repeating-linear-gradient"),
    });
  });

  it("reserves a mobile side gutter so the fixed dock cannot cover the legend text", () => {
    const day = new Date(2026, 10, 29);

    render(
      <AgendaDayList
        days={[day]}
        selectedDate={day}
        appointments={[]}
        rawAppointments={[]}
        now={day}
        weekMode
        onSelectDate={() => undefined}
        onOpenAppointment={() => undefined}
        onOpenSchedules={() => undefined}
      />,
    );

    expect(screen.getByRole("group", { name: "Leyenda de bloqueos" })).toHaveClass("pr-20", "lg:px-3");
  });

  it("renders a current or future API-shaped block as a labeled locked interval", () => {
    const day = new Date(2026, 10, 29);

    render(
      <AgendaDayList
        days={[day]}
        selectedDate={day}
        appointments={[]}
        rawAppointments={[]}
        availability={{
          turnos: [],
          bloqueos: [{ inicio: "2026-11-29T14:00:00.000Z", fin: "2026-11-29T15:00:00.000Z" }],
        }}
        now={day}
        onSelectDate={() => undefined}
        onOpenAppointment={() => undefined}
        onOpenSchedules={() => undefined}
      />,
    );

    const block = screen.getByRole("group", { name: "Bloqueado de 09:00 a 10:00" });
    expect(block).toHaveTextContent("Bloqueado");
    expect(block).toHaveTextContent("09:00 a 10:00");
    expect(block.querySelector("svg")).toBeInTheDocument();
    expect(block).toHaveStyle({ backgroundImage: expect.stringContaining("repeating-linear-gradient") });
  });
});
