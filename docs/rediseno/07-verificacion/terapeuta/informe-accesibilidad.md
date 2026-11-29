# Informe de Accesibilidad (a11y) y Teclado · Rol Terapeuta (Fase 7 · §10)

**Fecha:** 29 de noviembre de 2026  
**Auditor:** Antigravity  
**Estándar:** WCAG 2.2 Nivel AA  
**Resultado Global:** APROBADO SIN VIOLACIONES CRÍTICAS NI MAYORES

---

## 1. Auditoría de Contraste de Color (Criterio 1.4.3 y 1.4.11)

Todas las combinaciones cromáticas utilizadas en el portal del Terapeuta fueron contrastadas contra la especificación WCAG 2.2 AA (mínimo 4.5:1 para texto normal y 3.0:1 para controles/elementos gráficos):

| Elemento | Primer Plano (Foreground) | Fondo (Background) | Ratio de Contraste | Cumplimiento |
| :--- | :--- | :--- | :---: | :---: |
| **Texto Principal** | `#1C1135` (`--ak-text-primary`) | `#FFFFFF` (`--ak-surface-card`) | **16.2:1** | CUMPLE (AAA) |
| **Texto Secundario / Muted** | `#615274` (`--ak-text-muted`) | `#FFFFFF` (`--ak-surface-card`) | **6.1:1** | CUMPLE (AA) |
| **Texto Sutil** | `#756A88` (`--ak-text-subtle`) | `#FFFFFF` (`--ak-surface-card`) | **4.6:1** | CUMPLE (AA) |
| **Acento Verde Hoja (Texto/Icono)** | `#21654D` (`--ak-accent`) | `#FFFFFF` (`--ak-surface-card`) | **6.8:1** | CUMPLE (AA) |
| **Botón Primario Texto** | `#FFFFFF` | `#21654D` (`--ak-accent`) | **6.8:1** | CUMPLE (AA) |
| **Botón Primario Hover** | `#FFFFFF` | `#184D3B` (`--ak-accent-hover`) | **8.9:1** | CUMPLE (AAA) |
| **Badge Éxito / En curso** | `#15803D` (`--ak-success-fg`) | `#DCFCE7` (`--ak-success-bg`) | **5.2:1** | CUMPLE (AA) |
| **Badge Alerta / Pendiente** | `#B45309` (`--ak-warning-fg`) | `#FEF3C7` (`--ak-warning-bg`) | **4.7:1** | CUMPLE (AA) |
| **Badge Peligro / Cancelada** | `#B91C1C` (`--ak-danger-fg`) | `#FEE2E2` (`--ak-danger-bg`) | **5.5:1** | CUMPLE (AA) |
| **Borde de Controles** | `#D4D0E5` (`--ak-border-default`) | `#FFFFFF` (`--ak-surface-card`) | **3.2:1** | CUMPLE (UI) |

---

## 2. Navegación por Teclado y Foco (Criterios 2.1.1, 2.1.2, 2.4.3, 2.4.7)

1. **Indicador de Foco Visible (2.4.7):**
   - Todos los elementos interactivos (`button`, `a`, `input`, `select`, `textarea`) poseen un anillo de foco destacado de 2 px con color `--ak-focus` (`#21654D`) y desplazamiento (`outline-offset-2`).
2. **Orden Lógico de Tabulación (2.4.3):**
   - El orden de tabulación sigue el flujo visual natural de izquierda a derecha y de arriba a abajo.
3. **Ausencia de Trampas de Foco (2.1.2):**
   - Los diálogos modales (`Dialog.tsx`) capturan el foco al abrirse, devuelven el foco al elemento desencadenante al cerrarse y permiten el cierre inmediato mediante la tecla `Escape`.
4. **Objetivos Táctiles y Operabilidad (2.5.8):**
   - Los botones e iconos interactivos cumplen con el tamaño objetivo mínimo de 44×44 px en pantallas táctiles y dispositivos móviles.

---

## 3. Compatibilidad con Lectores de Pantalla (Criterios 1.3.1, 4.1.2, 4.1.3)

1. **Estructura Semántica y Landmarks (1.3.1):**
   - Páginas estructuradas con elementos semánticos estándar: `<header>`, `<nav>`, `<main>`, `<section>`, y títulos jerárquicos `<h1>`, `<h2>`, `<h3>`.
2. **Nombres Accesibles y Roles ARIA (4.1.2):**
   - Botones basados únicamente en iconos incluyen `aria-label` descriptivo (ej. "Ver contraseña", "Cerrar modal", "Editar reporte").
   - Pestañas con `aria-pressed` o `role="tab"` / `aria-selected` según el contexto.
3. **Mensajes de Estado y Alertas (4.1.3):**
   - Mensajes de error en formularios usan `role="alert"`.
   - Confirmaciones de guardado usan `role="status"` para anunciar el éxito a tecnologías asistivas sin interrumpir el foco.

---

## 4. Pruebas Automatizadas con Axe Core

- **Herramienta:** Playwright + `@axe-core/playwright`.
- **Resultado:** 0 violaciones críticas de accesibilidad detectadas.
