import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const password =
  process.env.DELIVERY_PASSWORD ||
  readFileSync(resolve("../.env"), "utf8").match(
    /^BOOTSTRAP_PASSWORD=(.+)$/m,
  )?.[1] ||
  "";
// Delivery captures are an explicit, separate step after visual approval.
async function capture(
  page: import("@playwright/test").Page,
  options: Parameters<import("@playwright/test").Page["screenshot"]>[0],
) {
  if (process.env.DELIVERY_CAPTURE_SCREENSHOTS === "1")
    await page.screenshot(options);
}
async function login(page: import("@playwright/test").Page) {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Iniciar sesión" }),
  ).toBeVisible();
  if (await page.getByRole("button", { name: "Iniciar sesión" }).isVisible()) {
    await page.getByLabel("Correo electrónico").fill("admin@delivery.local");
    await page.getByLabel("Contraseña", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
  }
  await expect(
    page.getByRole("heading", { name: "Visión general", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Estado del portafolio", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
test("login, filtros, búsqueda y tabla analítica", async ({ page }) => {
  await login(page);
  await page.getByLabel("Filtrar por departamento").selectOption("Datos");
  await expect(page.locator(".filter-chips")).toContainText(
    "Departamento: Datos",
  );
  await page.getByRole("button", { name: "Restablecer" }).click();
  await page
    .getByRole("button", { name: "Buscar proyectos, indicadores o informes…" })
    .click();
  await page.getByLabel("Búsqueda global").fill("Atlas");
  await page
    .getByRole("button", { name: "Atlas · Migración cloud Proyecto" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Atlas · Migración cloud", exact: true }),
  ).toBeVisible();
  await page.goto("/portafolio");
  await page.getByLabel("Buscar en el portafolio").fill("Nexo");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("Nexo");
});
test("todas las rutas, sin errores de ejecución", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await login(page);
  for (const route of [
    "/",
    "/portafolio",
    "/proyectos",
    "/indicadores",
    "/analisis-financiero",
    "/analisis-operativo",
    "/tendencias",
    "/fuentes",
    "/importaciones",
    "/calidad",
    "/integraciones",
    "/informes",
    "/perfil",
    "/configuracion",
    "/alertas",
  ]) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator(".skeleton")).toHaveCount(0);
    await expect(
      page.locator(".empty").filter({ hasText: /Cargando|Preparando/ }),
    ).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    await capture(page, {
      path:
        "../docs/screenshots/" +
        (route === "/" ? "vista-ejecutiva-light" : route.slice(1)) +
        ".png",
      fullPage: false,
    });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBeTruthy();
  }
  expect(errors).toEqual([]);
});
test("temas persistentes, seis resoluciones y accesibilidad automática", async ({
  page,
}) => {
  await login(page);
  for (const theme of ["Oscuro", "Claro"]) {
    await page.goto("/configuracion");
    await page.getByRole("button", { name: "Apariencia", exact: true }).click();
    await page.getByRole("button", { name: theme, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      theme === "Oscuro" ? "dark" : "light",
    );
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      theme === "Oscuro" ? "dark" : "light",
    );
    await page.goto("/");
    await expect(
      page.getByText("Estado del portafolio", { exact: true }),
    ).toBeVisible();
    for (const [width, height] of [
      [1920, 1200],
      [1440, 900],
      [1280, 800],
      [1024, 800],
      [768, 1024],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBeTruthy();
      await capture(page, {
        path: "../.local/qa/" + theme + "-" + width + ".png",
        fullPage: false,
      });
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBeTruthy();
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await capture(page, {
      path:
        "../docs/screenshots/vista-ejecutiva-" +
        (theme === "Oscuro" ? "dark" : "light") +
        ".png",
      fullPage: false,
    });
    const a11y = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      a11y.violations.map((v) => ({
        id: v.id,
        help: v.help,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
});
test("importación guiada sin confirmar y descarga de informe", async ({
  page,
}) => {
  await login(page);
  await page.goto("/importaciones");
  await page.getByLabel("Seleccionar archivo de importación").setInputFiles({
    name: "invalid-schema.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "project_id,date,bac,pv,ev,ac,currency\nNO-EXISTE,2026-12-29,100,50,45,40,EUR",
    ),
  });
  await page.getByRole("button", { name: "Previsualizar archivo" }).click();
  await page.getByRole("button", { name: "Validar datos" }).click();
  await expect(page.getByText("El proyecto no existe.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirmar 0 registros" }),
  ).toBeDisabled();
  await page.goto("/informes");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Generar y descargar" }).click();
  expect((await download).suggestedFilename()).toBe("delivery-executive.pdf");
});

test("vistas guardadas y búsqueda por teclado", async ({ page }) => {
  await login(page);
  await page.goto("/configuracion");
  await page
    .getByRole("button", { name: "Vistas guardadas", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Vistas guardadas", exact: true }),
  ).toBeVisible();
  const existingViews = page.getByLabel(
    "Eliminar vista Revisión de tecnología",
    { exact: true },
  );
  for (let count = await existingViews.count(); count > 0; count--) {
    await existingViews.first().click();
    await expect(existingViews).toHaveCount(count - 1);
  }
  await page.goto("/");
  await page.getByLabel("Filtrar por departamento").selectOption("Tecnología");
  await page.getByLabel("Guardar vista").click();
  await page.getByLabel("Nombre de la vista").fill("Revisión de tecnología");
  await page.getByRole("button", { name: "Guardar filtros actuales" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: /Filtros/ }).click();
  await page
    .getByLabel("Vistas guardadas", { exact: true })
    .selectOption({ label: "Revisión de tecnología" });
  await page.getByRole("button", { name: "Aplicar y cerrar" }).click();
  await expect(page.locator(".filter-chips")).toContainText("Tecnología");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/configuracion");
  await page
    .getByRole("button", { name: "Vistas guardadas", exact: true })
    .click();
  await page.getByLabel("Eliminar vista Revisión de tecnología").click();
  await expect(
    page.getByLabel("Eliminar vista Revisión de tecnología"),
  ).toHaveCount(0);
});

test("login en ambos temas y navegación móvil", async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Iniciar sesión" }),
    ).toBeVisible();
    await capture(page, {
      path: "../docs/screenshots/login-" + colorScheme + ".png",
      fullPage: false,
    });
  }
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Abrir navegación").click();
  await page.getByRole("link", { name: "Configuración", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Configuración", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".mobile-open")).toHaveCount(0);
});

test("contratos analíticos, tipografía real y controles prioritarios", async ({
  page,
}) => {
  await login(page);
  const fonts = await page.evaluate(() => ({
    loaded: Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => f.family),
    heading: getComputedStyle(document.querySelector("h1")!).fontFamily,
    body: getComputedStyle(document.body).fontFamily,
  }));
  expect(fonts.loaded.some((f) => f.includes("IBM Plex Sans"))).toBeTruthy();
  expect(fonts.heading).toContain("IBM Plex Sans");
  expect(fonts.body).toContain("IBM Plex Sans");
  await page.goto("/portafolio");
  await expect(page.locator("tbody tr")).toHaveCount(8);
  await expect(page.locator("tbody")).toContainText("120.000,00");
  await page.getByLabel("Ver columnas siguientes").click();
  await expect
    .poll(() =>
      page.locator(".analytic-table-scroll").evaluate((e) => e.scrollLeft),
    )
    .toBeGreaterThan(0);
  await page.getByLabel("Ver columnas anteriores").click();
  await page.getByLabel("Acciones de Atlas · Migración cloud").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Estado");
  const atlas = (
    await (await page.request.get("/api/dashboard?project=DI-001")).json()
  ).projects[0];
  const exactAmount = new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: "always",
  });
  for (const key of ["bac", "pv", "ev", "ac"]) {
    await expect(page.getByRole("dialog")).toContainText(
      exactAmount.format(atlas[key]),
    );
  }

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/analisis-operativo");
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  await page
    .getByText("Consultar entregas por proyecto", { exact: true })
    .click();
  const deliveries = page.getByRole("region", {
    name: "Entregas por proyecto",
    exact: true,
  });
  await expect(deliveries.locator("tbody tr").first()).toContainText(
    String(atlas.completed),
  );
  await expect(deliveries.locator("tbody tr").first()).toContainText(
    String(atlas.ontime),
  );
  await page.goto("/calidad");
  await expect(
    page.getByRole("heading", { name: "Registros analíticos disponibles" }),
  ).toBeVisible();
  await expect(page.locator(".quality-scopes")).toContainText("100,0 %");
  await page.goto("/configuracion");
  await expect(page.locator(".reference")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Notificaciones", exact: true })
    .click();
  await expect(
    page.getByLabel(
      "Mostrar el indicador de alertas pendientes en la cabecera",
    ),
  ).toBeVisible();
  await page.goto("/fuentes");
  await expect(
    page.getByRole("heading", { name: "Registro de fuentes" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Inspeccionar", exact: true })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toContainText("Registros");
  await page.keyboard.press("Escape");
  await page.goto("/informes");
  await page.getByLabel("Tipo de informe").selectOption("financial");
  await expect(
    page.getByRole("heading", { name: "Previsualización · Financiero" }),
  ).toBeVisible();
  await page.getByLabel("Formato de exportación").selectOption("xlsx");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Generar y descargar" }).click();
  expect((await download).suggestedFilename()).toBe("delivery-financial.xlsx");
  await expect(page.locator("tbody").last()).toContainText("Financiero");
});

const auditRoutes = [
  "/",
  "/portafolio",
  "/proyectos",
  "/proyectos/DI-001",
  "/indicadores",
  "/analisis-financiero",
  "/analisis-operativo",
  "/tendencias",
  "/fuentes",
  "/importaciones",
  "/calidad",
  "/integraciones",
  "/informes",
  "/perfil",
  "/configuracion",
  "/alertas",
];
for (const theme of ["Claro", "Oscuro"]) {
  for (const [width, height] of [
    [1920, 1200],
    [1440, 900],
    [1280, 800],
    [1024, 800],
    [768, 1024],
    [390, 844],
  ]) {
    test(`matriz completa ${theme} ${width}px`, async ({ page }) => {
      test.setTimeout(180000);
      await login(page);
      await page.goto("/configuracion");
      await page
        .getByRole("button", { name: "Apariencia", exact: true })
        .click();
      await page.getByRole("button", { name: theme, exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        theme === "Claro" ? "light" : "dark",
      );
      await page.setViewportSize({ width, height });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (message) => {
        if (message.type() === "error")
          errors.push("Consola: " + message.text());
      });
      page.on("response", (response) => {
        if (response.status() >= 400 && !response.url().endsWith("/auth/me"))
          errors.push(`Red ${response.status()}: ${response.url()}`);
      });
      for (const route of auditRoutes) {
        await page.goto(route);
        await expect(page.locator("main h1")).toBeVisible();
        await expect(page.locator(".skeleton")).toHaveCount(0);
        await expect(
          page.locator(".empty").filter({ hasText: /Cargando|Preparando/ }),
        ).toHaveCount(0);
        await page.evaluate(() => document.fonts.ready);
        await expect
          .poll(() =>
            page.evaluate(
              () => document.documentElement.scrollWidth <= window.innerWidth,
            ),
          )
          .toBeTruthy();
        if (width === 1440 || width === 390) {
          const result = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(
            result.violations.map((v) => ({
              route,
              id: v.id,
              nodes: v.nodes.map((n) => n.target),
            })),
          ).toEqual([]);
        }
        await capture(page, {
          path: `../.local/qa/matrix/${theme}-${width}-${route === "/" ? "executive" : route.slice(1).replaceAll("/", "-")}.png`,
          fullPage: false,
        });
      }
      expect(errors).toEqual([]);
    });
  }
  test(`reflujo equivalente a ampliación del 200 % ${theme}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "es-ES",
    });
    const page = await context.newPage();
    test.setTimeout(120000);
    await login(page);
    await page.goto("/configuracion");
    await page.getByRole("button", { name: "Apariencia", exact: true }).click();
    await page.getByRole("button", { name: theme, exact: true }).click();
    await page.setViewportSize({ width: 720, height: 450 });
    for (const route of auditRoutes) {
      await page.goto(route);
      await expect(page.locator("main h1")).toBeVisible();
      await expect(
        page.locator(".empty").filter({ hasText: /Cargando|Preparando/ }),
      ).toHaveCount(0);

      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBeTruthy();
      await capture(page, {
        path: `../.local/qa/zoom/${theme}-${route === "/" ? "executive" : route.slice(1).replaceAll("/", "-")}.png`,
        fullPage: false,
      });
    }
    await context.close();
  });
}

test("identidad DI, navegación por teclado, retroceso y navegación contraída", async ({
  page,
}) => {
  await login(page);
  for (const asset of [
    "symbol-light.svg",
    "symbol-dark.svg",
    "symbol-mono.svg",
    "logo-light.svg",
    "logo-dark.svg",
    "logo-mono.svg",
    "favicon.svg",
    "app-icon.svg",
  ]) {
    const response = await page.request.get("/brand/" + asset);
    expect(response.ok()).toBeTruthy();
    const svg = await response.text();
    expect(svg).toContain("<path");
    expect(svg).not.toContain("<polygon");
  }
  await page.getByRole("link", { name: "Portafolio", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/portafolio$/);
  await page.getByRole("link", { name: "Proyectos", exact: true }).click();
  await expect(page).toHaveURL(/\/proyectos$/);
  await page.goBack();
  await expect(
    page.getByRole("link", { name: "Portafolio", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByLabel("Contraer navegación", { exact: true }).click();
  await expect(page.locator(".app")).toHaveClass(/collapsed/);
  await page.reload();
  await expect(page.locator(".app")).toHaveClass(/collapsed/);
  await page.getByLabel("Expandir navegación", { exact: true }).click();
  await expect(page.locator(".app")).not.toHaveClass(/collapsed/);
  await page.goto("/");
  await page.getByRole("button", { name: /^Filtros/ }).click();
  const programs = page.getByLabel("Filtrar por portafolio o programa");
  const selectedProgram = (await programs
    .locator("option")
    .nth(1)
    .textContent())!;
  const [filteredResponse] = await Promise.all([
    page.waitForResponse(
      (r) =>
        r.url().includes("/api/dashboard?") &&
        new URL(r.url()).searchParams.get("program") === selectedProgram,
    ),
    programs.selectOption({ index: 1 }),
  ]);
  expect(filteredResponse.ok()).toBeTruthy();
  const filtered = await filteredResponse.json();
  expect(filtered.projects.length).toBeGreaterThan(0);
  expect(
    filtered.projects.every(
      (p: { program: string }) => p.program === selectedProgram,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Aplicar y cerrar" }).click();
  await expect(page.locator(".filter-chips")).toContainText("Programa:");
  await page.getByRole("button", { name: "Restablecer", exact: true }).click();
  await page
    .getByRole("link", { name: "Exportar informe", exact: true })
    .click();
  await expect(page).toHaveURL(/\/informes$/);
  await expect(page.getByLabel("Tipo de informe")).toBeVisible();
});

test("tema sistema y proporciones de la navegación persistente", async ({
  page,
}) => {
  await login(page);
  await page.goto("/configuracion");
  await page.getByRole("button", { name: "Apariencia", exact: true }).click();
  await page.getByRole("button", { name: "Sistema", exact: true }).click();
  for (const scheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
    await page.reload();
    await page.getByRole("button", { name: "Apariencia", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Sistema", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
  }
  await page.goto("/");
  for (const width of [1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const collapsed of [true, false]) {
      await page
        .getByLabel(collapsed ? "Contraer navegación" : "Expandir navegación", {
          exact: true,
        })
        .click();
      await expect(page.locator(".app")).toHaveClass(
        collapsed ? /collapsed/ : /^(?!.*collapsed)/,
      );
      await page.reload();
      const sidebar = await page.locator(".sidebar").boundingBox();
      expect(sidebar!.width).toBe(collapsed ? 80 : width === 1440 ? 232 : 248);
      const icon = await page
        .getByRole("link", { name: "Visión general", exact: true })
        .locator("svg")
        .boundingBox();
      expect(icon!.width).toBe(20);
      expect(icon!.x).toBeGreaterThanOrEqual(0);
      expect(icon!.x + icon!.width).toBeLessThan(sidebar!.width);
      const label = page
        .getByRole("link", { name: "Visión general", exact: true })
        .locator("span");
      if (collapsed) await expect(label).toBeHidden();
      else await expect(label).toBeVisible();
    }
  }
});

test("aviso sintético compacto también al seleccionar un corte histórico", async ({
  page,
}) => {
  await login(page);
  await page.getByLabel("Fecha final", { exact: true }).fill("31/03/2026");
  await page.getByLabel("Fecha final", { exact: true }).press("Tab");
  const note = page.getByRole("note", {
    name: "Procedencia y fecha de los datos",
  });
  await expect(page.locator(".reference")).toContainText("28/03/2026");
  await expect(note).toContainText("Datos sintéticos");
  await expect(note).not.toContainText("posterior a hoy");
  const data = await (
    await page.request.get("/api/dashboard?end=2026-03-31")
  ).json();
  const [year, month, day] = data.current_date.split("-");
  await expect(note).toContainText(`${day}/${month}/${year}`);
  expect((await note.boundingBox())!.height).toBeLessThanOrEqual(34);
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await note.boundingBox())!.height).toBeLessThanOrEqual(84);
  await expect(page.locator(".overview-kpi").first()).toBeVisible();
});

test("la exportación detecta una sesión caducada y vuelve al acceso", async ({
  page,
}) => {
  await login(page);
  await page.goto("/informes");
  await page.route("**/api/reports/pdf?**", (route) =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Sesión caducada" }),
    }),
  );
  await page.getByRole("button", { name: "Generar y descargar" }).click();
  await expect(
    page.getByRole("button", { name: "Iniciar sesión" }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText("La sesión ha caducado");
});

test("los campos de formulario conservan un borde perceptible en ambos temas", async ({
  page,
}) => {
  await login(page);
  for (const [label, theme] of [
    ["Claro", "light"],
    ["Oscuro", "dark"],
  ]) {
    await page.goto("/configuracion");
    await page.getByRole("button", { name: "Apariencia", exact: true }).click();
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await page.goto("/perfil");
    const ratios = await page
      .locator('.form-stack input:not([type="file"])')
      .first()
      .evaluate((element) => {
        const rgb = (value: string) => {
          if (value.startsWith("#")) {
            let hex = value.slice(1);
            if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
            return hex.match(/../g)!.map((c) => parseInt(c, 16));
          }
          return value
            .match(/[\d.]+/g)!
            .slice(0, 3)
            .map(Number);
        };
        const luminance = (value: string) =>
          rgb(value)
            .map((v) => v / 255)
            .map((v) =>
              v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            )
            .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
        const border = luminance(getComputedStyle(element).borderColor);
        const root = getComputedStyle(document.documentElement);
        return ["--surface", "--surface-alt", "--bg"].map((name) => {
          const background = luminance(root.getPropertyValue(name).trim());
          return (
            (Math.max(border, background) + 0.05) /
            (Math.min(border, background) + 0.05)
          );
        });
      });
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(3);

    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(audit.violations).toEqual([]);
  }
});

test("un corte importado no oculta los entregables sintéticos ni se etiqueta como simulado", async ({
  page,
}) => {
  await login(page);
  const me = await (await page.request.get("/api/auth/me")).json();
  const headers = { "X-CSRF-Token": me.csrf };
  const inspected = await page.request.post("/api/imports/validate", {
    headers,
    multipart: {
      file: {
        name: "qa-provenance.csv",
        mimeType: "text/csv",
        buffer: Buffer.from(
          "project_id,date,bac,pv,ev,ac,currency\nDI-001,2027-01-28,120000,110000,109000,103000,EUR\n",
        ),
      },
    },
  });
  expect(inspected.ok()).toBeTruthy();
  const batch = await inspected.json();
  expect(batch.valid).toBe(1);
  const confirmed = await page.request.post(
    `/api/imports/${batch.id}/confirm`,
    { headers },
  );
  expect(confirmed.ok()).toBeTruthy();
  await page.getByLabel("Filtrar por proyecto").selectOption("DI-001");
  await page.getByLabel("Fecha final", { exact: true }).fill("31/01/2027");
  await page.getByLabel("Fecha final", { exact: true }).press("Tab");
  await expect(page.locator(".reference")).toContainText("28/01/2027");
  await expect(page.locator(".reference")).toContainText("Corte analítico");
  await expect(
    page.getByRole("note", { name: "Procedencia y fecha de los datos" }),
  ).toContainText("Datos sintéticos");
});
