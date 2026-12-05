import { describe, it, expect } from "vitest";
import { number, money, dateLabel } from "./api";
describe("presentación regional y datos ausentes", () => {
  it("distingue nulo de cero", () => {
    expect(number(null)).toBe("No disponible");
    expect(number(0)).toBe("0,00");
  });
  it("formatea fechas sin desplazamiento horario", () => {
    expect(dateLabel("2026-12-28")).toBe("28/12/2026");
  });
  it("conserva importes negativos y moneda", () => {
    expect(money(-1200)).toContain("-");
    expect(money(1200, "USD")).toContain("US$");
  });
});
