import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "@/modules/auth/application/AuthContext";
import { RouteAccess } from "@/core/router/RouteAccess";
import { CreatePassword } from "@/modules/auth/presentation/Auth/CreatePassword";
import { AccountActivation } from "@/modules/auth/presentation/AccountActivation";
import { authService } from "@/modules/auth/infrastructure/authService";
import { adminService } from "@/modules/admin/infrastructure/adminService";
import { ApiError } from "@/core/api/client";
import { FamilyChildrenFields } from "@/modules/admin/presentation/FamilyChildrenFields";
import type { User } from "@/modules/auth/domain/auth";
import { useState } from "react";
import type { RegistroHijo } from "@/modules/auth/domain/auth";

const user: User = { id_usuario: 10, email: "family@example.com", nombres: "Familia", apellidos: "Prueba", codigo_usuario: "P00010", rol: "PADRE", roles: ["PADRE"], activo: true, password_change_required: true };
function withSession(element: React.ReactNode, path = "/padre") {
  const refreshUser = vi.fn().mockResolvedValue(undefined);
  render(<MemoryRouter initialEntries={[path]}><AuthContext.Provider value={{ user, role: user.rol, isAuthenticated: true, isLoading: false, login: vi.fn(), logout: vi.fn(), refreshUser }}>{element}</AuthContext.Provider></MemoryRouter>);
  return refreshUser;
}
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each(["/padre", "/padre/reportes", "/session/active", "/admin", "/"])("bloquea acceso directo %s antes de activar", path => {
  withSession(<RouteAccess><p>Contenido privado</p></RouteAccess>, path);
  expect(screen.getByRole("heading", { name: "Crea tu contraseña personal" })).toBeInTheDocument();
  expect(screen.queryByText("Contenido privado")).not.toBeInTheDocument();
});

it("valida confirmación, conserva entradas ante rechazo y no pide DNI", async () => {
  window.history.replaceState(null, "", "/crear-contrasena#token=synthetic");
  const activate = vi.spyOn(authService, "createPassword").mockRejectedValue(new ApiError("Enlace vencido", 400));
  render(<MemoryRouter><CreatePassword /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText("Nueva contraseña"), { target: { value: "Nueva-Clave-Sintetica" } });
  fireEvent.change(screen.getByLabelText("Repite la contraseña"), { target: { value: "Otra-Clave-Sintetica" } });
  fireEvent.click(screen.getByRole("button", { name: "Crear mi contraseña" }));
  expect(screen.getByRole("alert")).toHaveTextContent("no coinciden");
  expect(activate).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Repite la contraseña"), { target: { value: "Nueva-Clave-Sintetica" } });
  fireEvent.click(screen.getByRole("button", { name: "Crear mi contraseña" }));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Enlace vencido"));
  expect(screen.getByRole("link", { name: "Solicitar enlace de recuperación" })).toHaveAttribute("href", "/forgot-password");
  expect(screen.getByLabelText("Nueva contraseña")).toHaveValue("Nueva-Clave-Sintetica");
  expect(window.location.hash).toBe("");
});

it("crea contraseña con enlace y ofrece iniciar sesión", async () => {
  window.history.replaceState(null, "", "/crear-contrasena#token=synthetic");
  const activate = vi.spyOn(authService, "createPassword").mockResolvedValue({ message: "Contraseña creada", success: true });
  render(<MemoryRouter><CreatePassword /></MemoryRouter>);
  for (const name of ["Nueva contraseña", "Repite la contraseña"]) {
    fireEvent.change(screen.getByLabelText(name), { target: { value: "Nueva-Clave-Sintetica" } });
  }
  fireEvent.click(screen.getByRole("button", { name: "Crear mi contraseña" }));
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Contraseña creada"));
  expect(activate).toHaveBeenCalledWith("synthetic", "Nueva-Clave-Sintetica");
  expect(screen.queryByLabelText("Nueva contraseña")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ir al inicio de sesión" })).toHaveAttribute("href", "/login");
});

it("permite pedir enlace sin tener una sesión", async () => {
  window.history.replaceState(null, "", "/crear-contrasena");
  const resend = vi.spyOn(authService, "resendActivation").mockResolvedValue({ message: "Si está pendiente, recibirás un enlace", success: true });
  render(<MemoryRouter><CreatePassword /></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "Solicita un enlace para continuar" })).toBeInTheDocument();
  expect(screen.getByText(/Abre el enlace seguro de activación que recibiste por correo/)).toBeInTheDocument();
  expect(screen.queryByText(/Elige una contraseña personal/)).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Nueva contraseña")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Solicitar enlace de recuperación" })).toHaveAttribute("href", "/forgot-password");
  fireEvent.change(screen.getByLabelText("Código de usuario"), { target: { value: "P00010" } });
  fireEvent.click(screen.getByRole("button", { name: "Reenviar activación" }));
  await waitFor(() => expect(resend).toHaveBeenCalledWith("P00010"));
});

it("envía padre e hijos juntos y no envía DNI ni contraseña", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "Registrada" }), { status: 201, headers: { "content-type": "application/json" } }));
  vi.stubGlobal("fetch", fetch);
  await adminService.registrarFamilia({ nombres: "Familia", apellidos: "Prueba", email: "family@example.com", password: "12345678", hijos: [{ nombres_paciente: "Ana", apellidos_paciente: "Prueba", fecha_nacimiento: "2020-01-01", sexo: "Femenino" }] });
  const [url, options] = fetch.mock.calls[0]!;
  expect(url).toContain("/admin/familias");
  const payload = JSON.parse(options.body);
  expect(payload.dni).toBeUndefined();
  expect(payload.hijos).toHaveLength(1);
  expect(payload.password).toBeUndefined();
});

it("permite añadir un segundo hijo sin contador independiente", () => {
  const change = vi.fn();
  render(<FamilyChildrenFields children={[{ nombres_paciente: "Ana", apellidos_paciente: "Prueba", fecha_nacimiento: "2020-01-01", sexo: "Femenino" }]} onChange={change} disabled={false} />);
  fireEvent.click(screen.getByRole("button", { name: "Añadir otro hijo" }));
  expect(change.mock.calls[0]![0]).toHaveLength(2);
  expect(screen.getByLabelText("Nombres del niño *")).toHaveValue("Ana");
});

it("conserva la fecha introducida al añadir otro hijo", () => {
  function Fields() {
    const [children, setChildren] = useState<RegistroHijo[]>([{ nombres_paciente: "Ana", apellidos_paciente: "Prueba", fecha_nacimiento: "", sexo: "Femenino" }]);
    return <FamilyChildrenFields children={children} onChange={setChildren} disabled={false} />;
  }
  render(<Fields />);
  fireEvent.input(screen.getByLabelText("Fecha de nacimiento *"), { target: { value: "2020-05-06" } });
  fireEvent.click(screen.getByRole("button", { name: "Añadir otro hijo" }));
  expect(screen.getAllByLabelText("Fecha de nacimiento *")[0]).toHaveValue("2020-05-06");
});
