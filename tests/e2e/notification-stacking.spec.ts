import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function readStylesheet(path: string, visited = new Set<string>()): string {
  const resolvedPath = resolve(path);
  if (visited.has(resolvedPath)) return "";
  visited.add(resolvedPath);

  const source = readFileSync(resolvedPath, "utf8");
  return source.replace(/@import\s+(?:url\(\s*)?(?:['"]([^'"]+)['"]|([^)'"\s]+))\s*\)?[^;]*;/g, (statement, quoted: string | undefined, unquoted: string | undefined) => {
    const request = quoted ?? unquoted ?? "";
    if (!request.startsWith(".")) return statement;
    return readStylesheet(resolve(dirname(resolvedPath), request), visited);
  });
}

const themeCss = readStylesheet(resolve(repoRoot, "frontend/src/shared/presentation/theme/tokens.css"));
const therapistCss = readStylesheet(resolve(repoRoot, "frontend/src/modules/terapeuta/presentation/therapist.css"));
const dashLayoutSource = readFileSync(resolve(repoRoot, "frontend/src/core/layouts/DashLayout.tsx"), "utf8");
const mobileTopBarSource = readFileSync(resolve(repoRoot, "frontend/src/shared/presentation/components/common/MobileTopBar.tsx"), "utf8");

const fixtureCss = `
  html, body { margin: 0; width: 100%; height: 100%; }
  main { position: relative; width: 400px; height: 360px; overflow: hidden; }
  header { position: relative; display: block; height: 72px; background: white; }
  .notification-center__panel {
    position: absolute;
    top: 50px;
    left: 20px;
    width: 220px;
    height: 170px;
    z-index: 50;
    background: white;
  }
  #page-content {
    position: absolute;
    top: 90px;
    left: 40px;
    width: 180px;
    height: 120px;
    z-index: 50;
    background: #fca5a5;
  }
  @media (max-width: 767px) {
    main { width: 100vw; height: 100dvh; }
    #page-content { position: fixed; inset: 0; width: 100vw; height: 100dvh; }
  }
`;

function fixture(role: "terapeuta" | "padre" | "admin" | "soporte") {
  return `<!doctype html>
    <html><head><meta name="viewport" content="width=device-width, initial-scale=1">
      <style>${themeCss}\n${therapistCss}\n${fixtureCss}</style>
    </head><body>
      <div data-role="${role}">
        <main>
          <header aria-label="Barra superior del terapeuta">
            <div id="notification-panel" class="notification-center__panel"></div>
          </header>
          <div id="page-content">Contenido</div>
        </main>
      </div>
    </body></html>`;
}

async function inspectLayers(page: Page) {
  return page.evaluate(() => {
    const header = document.querySelector("header");
    const panel = document.querySelector<HTMLElement>("#notification-panel");
    if (!header || !panel) throw new Error("No se montó el escenario de capas.");

    const rect = panel.getBoundingClientRect();
    const x = rect.left + Math.min(30, rect.width / 2);
    const y = rect.top + Math.min(30, rect.height / 2);
    return {
      headerZIndex: getComputedStyle(header).zIndex,
      panelZIndex: getComputedStyle(panel).zIndex,
      panelPosition: getComputedStyle(panel).position,
      topElement: document.elementFromPoint(x, y)?.id ?? null,
    };
  });
}

test("therapist notifications stack above content on desktop and mobile without changing other roles", async ({ page }) => {
  const desktopHeaderClass = dashLayoutSource.match(/aria-label="Barra superior del terapeuta"\s+className="([^"]+)"/)?.[1];
  expect(desktopHeaderClass, "the desktop therapist header should remain discoverable").toBeDefined();
  expect(desktopHeaderClass).not.toContain("z-[var(--ak-z-drawer)]");
  expect(mobileTopBarSource).not.toContain("in-data-[role=terapeuta]:z-[var(--ak-z-drawer)]");

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.setContent(fixture("terapeuta"));
  const desktop = await inspectLayers(page);
  expect(desktop.headerZIndex).toBe("auto");
  expect(desktop.panelZIndex).toBe("60");
  expect(desktop.topElement).toBe("notification-panel");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(fixture("terapeuta"));
  const mobile = await inspectLayers(page);
  expect(mobile.headerZIndex).toBe("auto");
  expect(mobile.panelPosition).toBe("fixed");
  expect(mobile.panelZIndex).toBe("60");
  expect(mobile.topElement).toBe("notification-panel");

  for (const role of ["padre", "admin", "soporte"] as const) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.setContent(fixture(role));
    const otherRole = await inspectLayers(page);
    expect(otherRole.headerZIndex, `${role} header should not receive therapist stacking rules`).toBe("auto");
    expect(otherRole.panelZIndex, `${role} should retain the shared panel layer`).toBe("50");
  }
});

test("therapist patient actions reserve a lane beside the visible 44px dock on mobile and tablet", async ({ page }) => {
  const views = [
    '<ol aria-label="Pacientes asignados"><li><button id="clinical-action" style="width:100%">Abrir expediente</button></li></ol>',
    '<div role="tablist" aria-label="Expediente de Paciente ficticio"></div><div role="tabpanel"><ol aria-label="Sesiones del paciente"><li><button id="clinical-action" style="width:100%">Abrir sesión</button><div><button>Ver acciones</button></div></li></ol></div>',
    '<div role="tablist" aria-label="Expediente de Paciente ficticio"></div><div role="tabpanel"><ol aria-label="Reportes guardados"><li><button id="clinical-action" style="width:100%">Abrir reporte</button></li></ol></div>',
  ];
  const mobileStyles = `${themeCss}\n${therapistCss}\nhtml,body{margin:0;width:100%;height:100%}.professional-content{box-sizing:border-box;width:100%;padding:16px}.landing-assistant-dock{position:fixed;right:12px;bottom:16px;display:flex;flex-direction:column;z-index:50}.landing-assistant-dock .landing-dock-control{width:44px;height:44px}`;

  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    for (const view of views) {
      await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${mobileStyles}</style></head><body><div data-role="terapeuta"><main class="professional-content">${view}</main><div class="landing-assistant-dock" id="support-dock"><button class="landing-dock-control" aria-label="Ashi"><span class="landing-dock-ashi"></span></button><a class="landing-dock-control" aria-label="WhatsApp"><span class="landing-dock-whatsapp"></span></a></div></div></body></html>`);
      const dock = page.locator("#support-dock");
      const action = page.locator("#clinical-action");
      await expect(dock).toHaveCSS("display", "flex");
      await expect(dock.locator(".landing-dock-ashi")).toHaveCSS("width", "44px");
      const actionRect = await action.boundingBox();
      const dockRect = await dock.boundingBox();
      expect(actionRect, `patient action should render at ${width}px`).not.toBeNull();
      expect(dockRect, `compact support dock should render at ${width}px`).not.toBeNull();
      expect(actionRect!.x + actionRect!.width).toBeLessThanOrEqual(dockRect!.x);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${mobileStyles}</style></head><body><div data-role="terapeuta"><main class="professional-content">Panel de terapeuta</main><div class="landing-assistant-dock" id="support-dock">Ashi</div></div></body></html>`);
  await expect(page.locator("#support-dock")).toHaveCSS("display", "flex");

  await page.setContent(`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>${mobileStyles}</style></head><body><div data-role="padre"><main class="professional-content"><ol aria-label="Pacientes asignados"><li><button id="clinical-action" style="width:100%">Acción familiar</button></li></ol></main><div class="landing-assistant-dock" id="support-dock">Ashi</div></div></body></html>`);
  await expect(page.locator("#support-dock")).toHaveCSS("display", "flex");
  const familyPadding = await page.locator('ol[aria-label="Pacientes asignados"]').evaluate((element) => getComputedStyle(element).paddingRight);
  expect(familyPadding, "patient-specific spacing must not affect Padre").toBe("0px");
});
