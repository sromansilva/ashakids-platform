import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiError } from "@/core/api/client";
import { asistenteService } from "@/shared/infrastructure/asistenteService";
import { AshhiFloat } from "@/shared/presentation/components/assistant/AshhiFloat";

const mockUser = {
  id_usuario: 10,
  email: "familia@example.invalid",
  nombres: "Sofía",
  apellidos: "Pérez",
  codigo_usuario: "P00010",
  rol: "PADRE",
  roles: ["PADRE"],
  activo: true,
};

vi.mock("@/modules/auth/application/useAuth", () => ({
  useAuth: () => ({ user: mockUser }),
}));

vi.mock("@/shared/infrastructure/asistenteService", () => ({
  asistenteService: {
    enviarPregunta: vi.fn(),
  },
}));

describe("AshhiFloatPanel", () => {
  beforeEach(() => {
    vi.mocked(asistenteService.enviarPregunta).mockReset();
    mockUser.nombres = "Sofía";
  });

  it("en modo anónimo (role=null) muestra el CTA a /login, oculta el compositor y chips, y nunca llama a asistenteService", () => {
    mockUser.nombres = "  ";
    render(<AshhiFloat role={null} appearance="landing" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir asistente Ashi" }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(/Inicia sesión con tu cuenta de AshaKids para conversar conmigo/i),
    ).toBeInTheDocument();

    const loginCta = screen.getByRole("link", { name: "Iniciar sesión" });
    expect(loginCta).toHaveAttribute("href", "/login");

    expect(screen.queryByLabelText("Escribe tu pregunta para Ashi")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enviar pregunta" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "¿Qué es AshaKids?" })).not.toBeInTheDocument();
    expect(asistenteService.enviarPregunta).not.toHaveBeenCalled();
  });

  it("muestra cabecera, bienvenida sin datos falsos, enfoca el input y cierra con Escape restaurando el foco", async () => {
    render(<AshhiFloat role="padre" />);

    const launcher = screen.getByRole("button", { name: "Abrir asistente ASHI" });
    fireEvent.click(launcher);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Hola, soy Ashi" })).toBeInTheDocument();
    expect(screen.getByText("Te ayudo a moverte por AshaKids")).toBeInTheDocument();
    expect(
      screen.getByText("Ashi orienta sobre el uso de la plataforma; no da diagnósticos."),
    ).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(/mensajes libres se responden localmente/i);
    expect(screen.getByRole("note")).toHaveTextContent(/Gemini recibe solo consultas generales de temas predefinidos, nunca el texto que escribes/i);
    expect(screen.getByRole("note")).toHaveTextContent(/no compartas nombres.*datos de contacto o identificación ni detalles clínicos/i);
    expect(document.body.textContent).not.toMatch(/Mateo|Ana Ruiz/i);

    const input = screen.getByLabelText("Escribe tu pregunta para Ashi");
    await waitFor(() => expect(input).toHaveFocus());

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Abrir asistente ASHI" })).toHaveFocus());
  });

  it("saluda sin nombre cuando no hay hijo activo ni nombre de usuario", () => {
    mockUser.nombres = "  ";
    render(<AshhiFloat role="padre" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir asistente ASHI" }));
    expect(screen.getByText("¡Hola! ¿En qué te puedo ayudar hoy?")).toBeInTheDocument();
  });

  it("los chips de PADRE envían su pregunta y tema y muestran la respuesta sin insignia automática", async () => {
    vi.mocked(asistenteService.enviarPregunta).mockResolvedValueOnce({
      respuesta: "Puedes agendar desde la sección Agenda y citas.",
      origen: "reglas",
    });

    render(<AshhiFloat role="padre" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir asistente ASHI" }));

    fireEvent.click(screen.getByRole("button", { name: "¿Cómo agendo una cita?" }));

    expect(asistenteService.enviarPregunta).toHaveBeenCalledWith(
      { pregunta: "¿Cómo agendo una cita?", tema: "citas" },
      expect.any(AbortSignal),
    );
    expect(
      (await screen.findAllByText("Puedes agendar desde la sección Agenda y citas."))[0],
    ).toBeInTheDocument();
    expect(screen.queryByText(/Respuesta automática/i)).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Mateo/i);
  });

  it("los chips de TERAPEUTA envían su pregunta y tema correspondientes", async () => {
    vi.mocked(asistenteService.enviarPregunta).mockResolvedValueOnce({
      respuesta: "Abre la vista Reportes para redactar el informe.",
      origen: "ia",
    });

    render(<AshhiFloat role="terapeuta" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir asistente ASHI" }));

    expect(screen.getByRole("button", { name: "¿Cómo inicio una sesión?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "¿Dónde está mi agenda?" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "¿Cómo redacto un reporte?" }));

    expect(asistenteService.enviarPregunta).toHaveBeenCalledWith(
      { pregunta: "¿Cómo redacto un reporte?", tema: "reportes" },
      expect.any(AbortSignal),
    );
    expect(
      (await screen.findAllByText("Abre la vista Reportes para redactar el informe."))[0],
    ).toBeInTheDocument();
  });

  it("permite enviar con Enter, muestra indicador de escritura y maneja error con reintento", async () => {
    let rejectRequest!: (error: Error) => void;
    const pending = new Promise<never>((_, reject) => { rejectRequest = reject; });
    vi.mocked(asistenteService.enviarPregunta)
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce({
        respuesta: "Listo, ahora sí pude responderte.",
        origen: "ia",
      });

    render(<AshhiFloat role="padre" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir asistente ASHI" }));

    const input = screen.getByLabelText("Escribe tu pregunta para Ashi");
    fireEvent.change(input, { target: { value: "¿Dónde veo los pagos?" } });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: false });

    expect(screen.getByRole("status")).toHaveTextContent("Ashi está escribiendo…");
    await act(async () => rejectRequest(new ApiError("Error temporal del servidor.", 500)));
    expect(await screen.findByRole("alert")).toHaveTextContent("Error temporal del servidor.");
    const retryBtn = screen.getByRole("button", { name: "Reintentar" });
    fireEvent.click(retryBtn);

    expect(asistenteService.enviarPregunta).toHaveBeenCalledTimes(2);
    expect(
      (await screen.findAllByText("Listo, ahora sí pude responderte."))[0],
    ).toBeInTheDocument();
    expect(screen.getAllByText("¿Dónde veo los pagos?")).toHaveLength(1);
  });

  it("muestra un mensaje amable ante error 429", async () => {
    vi.mocked(asistenteService.enviarPregunta).mockRejectedValueOnce(
      new ApiError("Has superado el límite de consultas.", 429),
    );

    render(<AshhiFloat role="padre" />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir asistente ASHI" }));

    const input = screen.getByLabelText("Escribe tu pregunta para Ashi");
    fireEvent.change(input, { target: { value: "Hola" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar pregunta" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/Espera un momento/i);
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
  });
});
