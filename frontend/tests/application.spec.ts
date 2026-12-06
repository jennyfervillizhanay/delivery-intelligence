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
    page.getByRole("heading", { name: "Vista ejecutiva", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Rendimiento por proyecto", { exact: true }),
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
test("todas las rutas, sin errores de ejecución y capturas reales", async ({
  page,
}) => {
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
    await page.screenshot({
      path:
        "../docs/screenshots/" +
        (route === "/" ? "vista-ejecutiva-light" : route.slice(1)) +
        ".png",
      fullPage: true,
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
test("temas persistentes, cinco resoluciones y accesibilidad automática", async ({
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
      page.getByText("Rendimiento por proyecto", { exact: true }),
    ).toBeVisible();
    for (const [width, height] of [
      [1920, 1080],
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
      await page.screenshot({
        path: "../.local/qa/" + theme + "-" + width + ".png",
        fullPage: true,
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
    await page.screenshot({
      path:
        "../docs/screenshots/vista-ejecutiva-" +
        (theme === "Oscuro" ? "dark" : "light") +
        ".png",
      fullPage: true,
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
    await page.screenshot({
      path: "../docs/screenshots/login-" + colorScheme + ".png",
      fullPage: true,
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
  expect(fonts.loaded.some((f) => f.includes("Manrope"))).toBeTruthy();
  expect(fonts.loaded.some((f) => f.includes("IBM Plex Sans"))).toBeTruthy();
  expect(fonts.heading).toContain("Manrope");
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
    [1920, 1080],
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
        await page.screenshot({
          path: `../.local/qa/matrix/${theme}-${width}-${route === "/" ? "executive" : route.slice(1).replaceAll("/", "-")}.png`,
          fullPage: true,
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
      await page.screenshot({
        path: `../.local/qa/zoom/${theme}-${route === "/" ? "executive" : route.slice(1).replaceAll("/", "-")}.png`,
        fullPage: true,
      });
    }
    await context.close();
  });
}
