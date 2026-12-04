import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthContext } from "@/modules/auth/application/AuthContext";
import type { User } from "@/modules/auth/domain/auth";
import { authService } from "@/modules/auth/infrastructure/authService";
import { InactivitySessionGuard } from "@/modules/auth/presentation/InactivitySessionGuard";

vi.mock("@/modules/auth/infrastructure/authService", () => ({
  authService: {
    getCurrentUser: vi.fn().mockResolvedValue({}),
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

const testUser: User = {
  id_usuario: 1,
  codigo_usuario: "familia1",
  nombres: "Familia",
  apellidos: "Prueba",
  email: "familia@example.invalid",
  rol: "PADRE",
  roles: ["PADRE"],
  activo: true,
};

function renderGuard(logoutMock = vi.fn().mockResolvedValue(undefined)) {
  return {
    logoutMock,
    ...render(
      <MemoryRouter initialEntries={["/padre/welcome"]}>
        <AuthContext.Provider
          value={{
            user: testUser,
            role: "PADRE",
            isAuthenticated: true,
            isLoading: false,
            login: vi.fn(),
            logout: logoutMock,
            refreshUser: vi.fn(),
          }}
        >
          <InactivitySessionGuard />
          <Routes>
            <Route
              path="/padre/welcome"
              element={
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                >
                  Juego ASHA
                </button>
              }
            />
            <Route path="/login" element={<div>Pantalla Login</div>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    ),
  };
}

describe("InactivitySessionGuard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T10:00:00.000Z"));
    vi.clearAllMocks();
    window.localStorage.removeItem("ashakids:dev-timeout-sec");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("throttles keep-alive pings to at most once per 4-minute window on real game interaction", () => {
    const { logoutMock } = renderGuard();
    const gameButton = screen.getByRole("button", { name: "Juego ASHA" });

    // Interacción temprana (antes de 4 min): no debe disparar ping todavía
    act(() => {
      vi.advanceTimersByTime(2 * 60 * 1000);
      fireEvent.pointerDown(gameButton);
      fireEvent.keyDown(gameButton, { key: "ArrowRight" });
      fireEvent.touchStart(gameButton);
    });
    expect(authService.getCurrentUser).not.toHaveBeenCalled();

    // Al superar la ventana de 4 minutos, múltiples eventos en ráfaga (incluso con stopPropagation)
    // disparan como máximo un único ping
    act(() => {
      vi.advanceTimersByTime(2 * 60 * 1000 + 1000);
      fireEvent.pointerDown(gameButton);
      fireEvent.keyDown(gameButton, { key: "Space" });
      fireEvent.touchStart(gameButton);
    });
    expect(authService.getCurrentUser).toHaveBeenCalledTimes(1);

    // Más interacciones dentro de la misma nueva ventana de 4 min no disparan otro ping
    act(() => {
      vi.advanceTimersByTime(3 * 60 * 1000);
      fireEvent.pointerDown(gameButton);
    });
    expect(authService.getCurrentUser).toHaveBeenCalledTimes(1);

    // Al cruzar la segunda ventana de 4 min con interacción real, dispara el segundo ping
    act(() => {
      vi.advanceTimersByTime(60 * 1000 + 1000);
      fireEvent.keyDown(gameButton, { key: "Enter" });
    });
    expect(authService.getCurrentUser).toHaveBeenCalledTimes(2);

    // La sesión sigue activa y no expiró durante >8 minutos de juego activo
    expect(screen.queryByText("¿Sigues ahí?")).not.toBeInTheDocument();
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it("does not send pings when there is no interaction and expires at 5 minutes as before", async () => {
    const { logoutMock } = renderGuard();

    // Sin interacción durante 4 minutos: aparece el modal de advertencia y no hay pings
    act(() => {
      vi.advanceTimersByTime(4 * 60 * 1000);
    });
    expect(authService.getCurrentUser).not.toHaveBeenCalled();
    expect(screen.getByText("¿Sigues ahí?")).toBeInTheDocument();
    expect(logoutMock).not.toHaveBeenCalled();

    // Al llegar a los 5 minutos de inactividad: cierra sesión y redirige a /login
    await act(async () => {
      vi.advanceTimersByTime(60 * 1000);
      await Promise.resolve();
    });
    expect(authService.getCurrentUser).not.toHaveBeenCalled();
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Pantalla Login")).toBeInTheDocument();
  });

  it("does not send keep-alive pings when the tab is hidden", () => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    renderGuard();
    const gameButton = screen.getByRole("button", { name: "Juego ASHA" });

    act(() => {
      vi.advanceTimersByTime(4 * 60 * 1000 + 1000);
      fireEvent.pointerDown(gameButton);
      fireEvent.keyDown(gameButton, { key: "Space" });
    });

    expect(authService.getCurrentUser).not.toHaveBeenCalled();
  });
});
