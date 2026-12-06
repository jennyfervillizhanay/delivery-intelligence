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
