# Guía de Patrones de Diseño del Sistema AshaKids · Rol Terapeuta (Fase 7 · §10)

**Versión:** 1.1  
**Autor:** Antigravity  
**Fecha:** 29 de noviembre de 2026

---

## 1. Principios del Sistema de Diseño

El sistema de diseño de AshaKids busca equilibrar la calidez lúdica e infantil requerida para los pacientes con la precisión clínica, sobriedad y eficiencia profesional requerida por terapeutas, especialistas y administradores.

### 1.1 Distribución Cromática del Terapeuta
- **Acento Principal:** Verde hoja oficial `#21654D` (`--ak-accent`). Evoca calma, crecimiento y rehabilitación.
- **Hover de Acento:** `#184D3B` (`--ak-accent-hover`).
- **Fondo Suave de Acento:** `#E8F3EE` (`--ak-accent-soft`). Usado para chips, insignias y estados seleccionados.
- **Borde de Acento:** `#86BFA8` (`--ak-accent-border`).
- **Superficie de Tarjetas:** `#FFFFFF` (`--ak-surface-card`) con bordes sutiles `#E8E5F4` (`--ak-border-subtle`).
- **Texto Primario:** `#1C1135` (`--ak-text-primary`). Alto contraste para legibilidad clínica.
- **Texto Secundario:** `#615274` (`--ak-text-muted`).

---

## 2. Componentes Base y Buenas Prácticas

### 2.1 Botones (`Btn.tsx`)
- **Variante Primaria (`variant="primary"`):** En el contexto de Terapeuta, se estiliza automáticamente con fondo verde hoja `#21654D`, texto blanco y sombra sutil. Reservar para la acción principal de la pantalla (ej. "Iniciar sesión", "Publicar reporte").
- **Variante Secundaria / Outline (`variant="outline"`):** Fondo blanco o transparente con borde sutil. Para acciones no destructivas de soporte.
- **Regla:** Máximo una acción primaria prominente por vista principal.

### 2.2 Insignias de Estado (`StatusBadge.tsx`)
- Usar siempre tonos semánticos estándar:
  - `tone="success"`: Estados activos, confirmados o en curso.
  - `tone="warning"`: Estados pendientes de revisión, citas por comenzar o consentimientos en espera.
  - `tone="danger"`: Inasistencias, cancelaciones o errores clínicos.
  - `tone="neutral"`: Estados informativos o sin plan publicado.
- Toda insignia debe combinar icono y texto descriptivo; nunca comunicar estado solo por color.

### 2.3 Avisos Contextuales (`Notice.tsx`)
- Para directrices del flujo de trabajo clínico, advertencias legales de consentimiento o notas sobre transcripción automática.
- Mantener la etiqueta legal obligatoria intacta: *«Indicador de apoyo · sin validación clínica»*.

---

## 3. Qué Hacer y Qué NO Hacer (Do's & Don'ts)

| Práctica | Permitido (Do) | Prohibido (Don't) |
| :--- | :--- | :--- |
| **Colores** | Usar clases con prefijo `ak-` o variables CSS semánticas. | Hardcodear códigos hexadecimales o usar clases de Tailwind como `bg-purple-600` en Terapeuta. |
| **Aislamiento** | Contener estilos dentro de `[data-role="terapeuta"]`. | Aplicar clases globales o redefinir estilos en `:root` que afecten a PADRE o ADMIN. |
| **Espaciado** | Usar múltiplos de 4 (p-4, p-6, gap-3, gap-5). | Usar márgenes arbitrarios o desalineados. |
| **Accesibilidad**| Incluir siempre anillo de foco visible (`focus-visible:outline-ak-focus`) y tamaños táctiles ≥ 44 px. | Ocultar contornos de foco con `outline-none` sin proveer anillo alternativo. |
| **Modo Vacío** | Incluir ilustración o mensaje claro explicando cómo poblar la lista y un botón directo. | Dejar pantallas en blanco o mostrar solo tablas vacías sin orientación. |

---

## 4. Guía para Extender al Siguiente Rol (Fase 8: Administración)

Para implementar el rediseño en el rol **ADMIN**:
1. Definir la paleta de acento del rol: **Azul Petróleo** (`#1E3A5F` / `#0F243E`).
2. Crear `admin-tokens.css` anclado bajo `[data-role="admin"]`.
3. Reutilizar componentes comunes probados: `Btn`, `StatusBadge`, `Dialog`, `Notice`, `Tabs`.
4. Priorizar la densidad de información en tablas de auditoría, gestión de cuentas y solicitudes.
