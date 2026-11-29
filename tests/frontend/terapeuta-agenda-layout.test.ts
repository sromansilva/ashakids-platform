import { describe, expect, it } from "vitest";
import { calculateAgendaItemPosition, formatAgendaPeriod } from "@/modules/terapeuta/presentation/agenda/agendaLayout";

describe("agenda appointment layout", () => {
  it("positions a 40 minute appointment from its exact start minute", () => {
    expect(calculateAgendaItemPosition("08:40", 40, 8)).toEqual({
      top: 56,
      height: 56,
    });
  });

  it("scales top position and height with the appointment duration", () => {
    expect(calculateAgendaItemPosition("09:10", 20, 8)).toEqual({
      top: 98,
      height: 28,
    });
  });

  it("uses the 40 minute fallback for missing or invalid duration", () => {
    expect(calculateAgendaItemPosition("10:00", undefined, 8)?.height).toBe(56);
    expect(calculateAgendaItemPosition("10:00", 0, 8)?.height).toBe(56);
  });

  it("returns no position for an invalid start time", () => {
    expect(calculateAgendaItemPosition("25:75", 40, 8)).toBeNull();
  });
});

describe("agenda period label", () => {
  it("capitalizes only the first letter when the week stays within one month", () => {
    expect(formatAgendaPeriod([new Date(2026, 10, 2), new Date(2026, 10, 8)])).toBe("Noviembre de 2026");
  });

  it("joins the month names naturally when the week crosses months", () => {
    expect(formatAgendaPeriod([new Date(2026, 10, 30), new Date(2026, 11, 6)])).toBe("Noviembre y diciembre de 2026");
  });

  it("keeps both years when the week crosses the year boundary", () => {
    expect(formatAgendaPeriod([new Date(2026, 11, 28), new Date(2027, 0, 3)])).toBe("Diciembre de 2026 y enero de 2027");
  });
});
