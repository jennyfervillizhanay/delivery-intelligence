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
  let response: Response;
  try {
    response = await fetch("/api" + path, {
      ...options,
      headers,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(
      "Conexión no disponible. Comprueba el servidor y vuelve a intentarlo.",
      0,
    );
  }
  if (!response.ok) {
    const body = await response
      .json()
      .catch(() => ({ detail: "Error de conexión con el servidor." }));
    if (response.status === 401 && !path.startsWith("/auth/"))
      window.dispatchEvent(new Event("delivery-session-expired"));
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
    : (v < 0 ? "−" : "") +
      new Intl.NumberFormat("es-ES", {
        minimumFractionDigits: d,
        maximumFractionDigits: d,
        useGrouping: "always",
      }).format(Math.abs(v));
export const money = (v: number | null | undefined, currency = "EUR") =>
  v == null
    ? "No disponible"
    : (v < 0 ? "−" : "") +
      new Intl.NumberFormat("es-ES", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        useGrouping: "always",
      }).format(Math.abs(v));
export const dateLabel = (v: string | null | undefined) =>
  v
    ? new Date(v + "T12:00:00").toLocaleDateString("es-ES", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Sin datos";
export const timestamp = (v: string | null | undefined) =>
  v
    ? new Date(v).toLocaleString("es-ES", {
        timeZone: "Europe/Madrid",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : "Sin datos";
export async function download(path: string, filename: string) {
  const response = await fetch("/api" + path, { credentials: "same-origin" });
  if (!response.ok) {
    const body = await response
      .json()
      .catch(() => ({ detail: "No se pudo descargar el archivo." }));
    if (response.status === 401)
      window.dispatchEvent(new Event("delivery-session-expired"));
    throw new ApiError(
      typeof body.detail === "string"
        ? body.detail
        : "No se pudo generar el archivo.",
      response.status,
    );
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
