import { describe, expect, it, vi } from "vitest";
import { apiClient, ApiError } from "@/core/api/client";
import { asistenteService } from "@/shared/infrastructure/asistenteService";

describe("asistenteService", () => {
  it("envía solo { pregunta, tema } al endpoint /asistente/mensajes", async () => {
    const postSpy = vi
      .spyOn(apiClient, "post")
      .mockResolvedValueOnce({ respuesta: "Ve a Agenda.", origen: "reglas" });

    const payload = {
      pregunta: "¿Cómo agendo una cita?",
      tema: "citas" as const,
      extra: "no-debe-enviarse",
    };

    const res = await asistenteService.enviarPregunta(
      payload as Parameters<typeof asistenteService.enviarPregunta>[0],
    );

    expect(res).toEqual({ respuesta: "Ve a Agenda.", origen: "reglas" });
    expect(postSpy).toHaveBeenCalledTimes(1);
    const [endpoint, sentBody] = postSpy.mock.calls[0];
    expect(endpoint).toBe("/asistente/mensajes");
    expect(sentBody).toEqual({
      pregunta: "¿Cómo agendo una cita?",
      tema: "citas",
    });
    expect(Object.keys(sentBody as Record<string, unknown>)).toEqual(["pregunta", "tema"]);
  });

  it("omite tema cuando no se proporciona", async () => {
    const postSpy = vi
      .spyOn(apiClient, "post")
      .mockResolvedValueOnce({ respuesta: "Puedo ayudarte.", origen: "ia" });

    await asistenteService.enviarPregunta({ pregunta: "Hola Ashi" });

    const [, sentBody] = postSpy.mock.calls[0];
    expect(sentBody).toEqual({ pregunta: "Hola Ashi" });
    expect(Object.keys(sentBody as Record<string, unknown>)).toEqual(["pregunta"]);
  });

  it("propaga errores HTTP como ApiError (429)", async () => {
    vi.spyOn(apiClient, "post").mockRejectedValueOnce(
      new ApiError("Demasiadas consultas.", 429),
    );

    await expect(
      asistenteService.enviarPregunta({ pregunta: "Consulta", tema: "general" }),
    ).rejects.toMatchObject({
      status: 429,
      message: "Demasiadas consultas.",
    });
  });
});
