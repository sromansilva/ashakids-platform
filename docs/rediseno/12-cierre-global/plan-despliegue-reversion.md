# Plan de Despliegue, Promoción y Reversión (12.5)

- **Programa:** Rediseño Integral de AshaKids (Fases 0 a 12 · Gate G12)
- **Rama de origen:** `feat/rediseno-cierre-global`
- **Ramas de destino:** `dev` (integración y staging) y `main` (producción)
- **Responsable:** Sergio Román

---

## 1. Estrategia de Ramas y Promoción (Git Flow)

Siguiendo la Regla 3 de `AGENTS.md` y la política de CI/CD del proyecto:

1. **Integración en `dev`**:
   - Se crea un Pull Request desde `feat/rediseno-cierre-global` hacia `dev`.
   - Título del PR: `V201_Cierre_Global_Rediseno_G12`
   - El pipeline automatizado de CI/CD ejecutará:
     - `npm --prefix frontend run check:frontend`
     - `npm run typecheck`
     - `npm --prefix frontend run test:routing`
     - `npm --prefix frontend run test:components`
     - `npm run build`
   - Requiere aprobación del responsable antes del merge (squash o merge commit según política).

2. **Promoción a Producción (`main`)**:
   - Una vez validado en el entorno de staging/desarrollo sobre `dev`, se genera un Pull Request de `dev` a `main`.
   - Se etiqueta el release en Git (ej. `v2.0.0-rediseno` o `V201`).

---

## 2. Procedimiento de Compilación y Despliegue

### 2.1 Compilación de Artefactos de Frontend
```bash
# Limpiar dependencias y caché
npm --prefix frontend run build
```
- La compilación genera el directorio optimizado `frontend/dist/` (archivos JS, CSS con Tailwind v4 inlined y assets estáticos con hashing de contenido para caché).

### 2.2 Despliegue en Servidor Web (Caddy / Nginx)
- En el servidor de producción (AWS EC2 / VPS):
  ```bash
  # Actualizar repositorio en dev o main
  git pull origin main

  # Compilar frontend
  cd frontend && npm install --production=false && npm run build

  # Recargar servidor web Caddy (cero downtime)
  sudo caddy reload --config /etc/caddy/Caddyfile
  ```

---

## 3. Plan de Contingencia y Reversión Inmediata (Rollback)

Si se detecta cualquier anomalía crítica imprevista tras el despliegue en producción:

### 3.1 Reversión a Nivel de Git
1. Identificar el commit estable anterior a la integración del rediseño en `main` (ej. commit de base `a376e62` o el último release estable).
2. Ejecutar rollback mediante revert commit o apuntar la rama de release al hash seguro:
   ```bash
   git revert -m 1 <merge-commit-hash>
   git push origin main
   ```

### 3.2 Reversión Rápida de Artefactos (Cero Downtime)
- El servidor conserva un enlace simbólico al despliegue previo (`/var/www/ashakids-previous`):
  ```bash
  ln -sfn /var/www/ashakids-previous /var/www/ashakids-current
  sudo caddy reload
  ```
- Tiempo estimado de reversión: **< 30 segundos**.

---

## 4. Verificaciones Post-Despliegue (Smoke Tests en Vivo)

Tras el despliegue, el equipo debe verificar en la URL pública:
1. Carga limpia de `/login` sin errores de consola.
2. Inicio de sesión con una cuenta de cada uno de los 4 roles y verificación visual del color de acento:
   - Terapeuta: Verde Hoja `#21654D`
   - Administración: Azul Petróleo `#19596A`
   - Familia: Violeta `#6B46FE`
   - Soporte: Cobre `#864320`
3. Navegación fluida y apertura de un modal (`BookingDialog` o detalle de ticket).
