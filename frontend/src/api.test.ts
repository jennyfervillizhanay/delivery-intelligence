import { describe, expect, it } from "vitest";
import { dateLabel, money, number } from "./api";
describe("presentación regional y datos ausentes", () => {
  it("distingue nulo de cero", () => {
    expect(number(null)).toBe("No disponible");
    expect(number(0)).toBe("0,00");
  });
  it("formatea fechas sin desplazamiento horario", () => {
    expect(dateLabel("2026-12-28")).toBe("28/12/2026");
  });
  it("conserva importes negativos y moneda", () => {
    expect(money(-7311)).toMatch(/−7\.311,00\s€/);
    expect(money(1200, "USD")).toContain("US$");
    expect(money(120000)).toMatch(/120\.000,00\s€/);
    expect(number(78, 1)).toBe("78,0");
  });
});

describe("sesión caducada durante una exportación", () => {
  it("notifica la caducidad también al descargar", async () => {
    const { vi } = await import("vitest");
    const { download, ApiError } = await import("./api");
    const events = new EventTarget();
    const expired = vi.fn();
    events.addEventListener("delivery-session-expired", expired);
    vi.stubGlobal("window", events);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Sesión caducada" }), {
          status: 401,
        }),
      ),
    );
    try {
      await expect(download("/reports/pdf", "qa.pdf")).rejects.toBeInstanceOf(
        ApiError,
      );
      expect(expired).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("redondeo decimal de presentación", () => {
  it("mantiene el mismo criterio en los límites usados por los informes", () => {
    expect(number(1.005)).toBe("1,01");
    expect(number(2.675)).toBe("2,68");
    expect(number(-1.005)).toBe("−1,01");
  });
});
