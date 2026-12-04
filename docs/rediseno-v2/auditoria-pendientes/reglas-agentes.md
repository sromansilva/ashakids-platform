# Reglas comunes para agentes (fases 3 y 4)

1. Lee `AGENTS.md`, `docs/rediseno-v2/sistema.md` y, si tocas UI, `C:\Users\sergi\.claude\skills\frontend-design\SKILL.md` completo antes de escribir código.
2. Contexto de hallazgos: `docs/rediseno-v2/auditoria-pendientes/A2-pendientes-tecnicos.md` y `A3-mejoras-ux.md`.
3. Solo tokens del sistema (`text-ink`, `bg-surface`, `border-line`, `violet/orange/teal`, `ok/warn/danger`); nada de hex fijos, sombras grises (`shadow-sm`, `rgba(0,0,0,…)`) ni degradados decorativos. Fredoka para títulos, Nunito para texto; sin mayúsculas sostenidas.
4. Usa `Btn`, `Crd`, `Bdg`, `Inp`, `StateView` y `Modal` de `frontend/src/shared/presentation/components/common/`. No recrees botones ni tarjetas a mano.
5. Objetivos táctiles de 44 px como mínimo; responsive en 375, 768 y 1440 px; `prefers-reduced-motion` respetado.
6. Toca SOLO los archivos de tu lista. Si necesitas otro, dilo en el informe en lugar de editarlo.
7. No cambies contratos de API, rutas ni `data-testid`. Si una prueba existente depende de un texto que cambias, actualízala sin quitar cobertura y explícalo.
8. Archivos de menos de 500 líneas. Español con tildes correctas (UTF-8, sin «?»).
9. Nunca uses `backend/.env` ni la base remota. Sin commits ni push.
10. Si puedes correr Node: `npm run typecheck`, `npm --prefix frontend run check:frontend`, `npm --prefix frontend run test:components` (en PowerShell usa `npm.cmd`). Si no puedes, dilo.
11. Informe final: archivos tocados, qué cambiaste, qué pruebas corriste y su resultado, dudas.
