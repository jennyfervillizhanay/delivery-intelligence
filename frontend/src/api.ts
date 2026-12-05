let csrf = "";
export const setCsrf = (value: string) => {
  csrf = value;
};
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  if (options.method && options.method !== "GET")
    headers.set("X-CSRF-Token", csrf);
  const response = await fetch("/api" + path, {
    ...options,
    headers,
    credentials: "same-origin",
  });
  if (!response.ok) {
    const body = await response
      .json()
      .catch(() => ({ detail: "Error de conexión con el servidor." }));
    throw new ApiError(
      typeof body.detail === "string"
        ? body.detail
        : "Revisa los campos del formulario.",
      response.status,
    );
  }
  return response.json();
}
export const number = (v: number | null | undefined, d = 2) =>
  v == null
    ? "No disponible"
    : new Intl.NumberFormat("es-ES", {
        minimumFractionDigits: d,
        maximumFractionDigits: d,
      }).format(v);
export const money = (v: number | null | undefined, currency = "EUR") =>
  v == null
    ? "No disponible"
    : new Intl.NumberFormat("es-ES", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
      }).format(v);
export const dateLabel = (v: string | null | undefined) =>
  v ? new Date(v + "T12:00:00").toLocaleDateString("es-ES") : "Sin datos";
