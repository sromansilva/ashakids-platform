# Plan de la Fase 11: Verificación del Acceso Común y Login (Gate G11)

## 1. Visión y Objetivos

La **Fase 11: Verificación del Acceso Común** comprueba la integridad funcional, visual y de accesibilidad de la entrada pública compartida ante cualquier posible efecto secundario derivado de la modernización de los cuatro roles.

### Alcance de Pantallas y Flujos:
1. **Inicio de Sesión (`/login`):**
   - [LoginPage.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/auth/presentation/LoginPage.tsx) y `LoginForm.tsx`.
   - Compatibilidad con gestores de contraseñas, pegado de credenciales y atributos `autocomplete` válidos (`username`, `current-password`).
   - Redirección canónica por rol tras login exitoso:
     - `ADMIN` -> `/admin`
     - `TERAPEUTA` -> `/terapeuta`
     - `PADRE` -> `/padre/welcome`
     - `SOPORTE_TECNICO` -> `/soporte`
2. **Recuperación de Contraseña (`/forgot-password`):**
   - [ForgotPassword.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/auth/presentation/ForgotPassword.tsx).
   - Mensajes neutrales sin revelación de existencia de cuentas (seguridad OWASP).
3. **Creación y Activación de Contraseña (`/crear-contrasena`, `/reset-password`):**
   - [CreatePassword.tsx](file:///C:/Users/sergi/OneDrive/Escritorio/ashakids-platform/frontend/src/modules/auth/presentation/CreatePassword.tsx).
   - Activación mediante enlace temporal con token seguro.
4. **Verificación de Accesibilidad (WCAG 2.2 AA):**
   - Criterio 3.3.8 (Accesibilidad en la autenticación): no bloquear el pegado en campos de contraseña y ofrecer control visible y accesible para alternar visibilidad de contraseña.
   - Contraste mínimo 4.5:1 en textos de error y estados de foco visibles.

---

## 2. Reglas Inviolables y Restricciones Específicas

1. **Intocabilidad de la Lógica de Autenticación:** El endpoint `POST /api/v1/auth/login`, la gestión de cookies seguras `httpOnly` y la validación de tokens JWT en el backend permanecen estrictamente inalterados.
2. **Mensajes de Seguridad:** Ningún mensaje de error debe revelar si un correo electrónico o nombre de usuario existe en la base de datos.
3. **Presupuesto de Líneas:** Todo archivo modificado debe mantenerse `<= 500 líneas` (`check:frontend`).

---

## 3. Criterios de Aceptación (Gate G11)

1. `npm --prefix frontend run check:frontend` aprueba con 0 infracciones.
2. `npm run typecheck` aprueba con 0 errores en frontend y backend.
3. `npm --prefix frontend run test:routing` aprueba el 100% de rutas públicas y protegidas.
4. `npm --prefix frontend run test:components -- access` y `auth` aprueban cleanly.
5. `npm --prefix backend run test` (pruebas de autenticación y sesiones) aprueban cleanly.
6. `npm run build` genera compilación limpia en modo producción.
