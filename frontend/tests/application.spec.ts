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
  await expect(page.locator(".filter-chips")).toContainText("Datos");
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
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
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
  await page.getByRole("button", { name: "Descargar PDF" }).click();
  expect((await download).suggestedFilename()).toBe(
    "delivery-intelligence.pdf",
  );
});

test("vistas guardadas y búsqueda por teclado", async ({ page }) => {
  await login(page);
  await page.goto("/configuracion");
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
  await expect(page.locator(".filter-chips")).toContainText("Tecnología");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/configuracion");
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
