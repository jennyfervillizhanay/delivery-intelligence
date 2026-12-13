import { Eye, EyeOff } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { api, setCsrf } from "../api";
import type { User } from "../types";
export function Login({ onLogin }: { onLogin: (u: User) => void }) {
  const [email, setEmail] = useState("admin@delivery.local");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api<{ user: User; csrf: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setCsrf(result.csrf);
      onLogin(result.user);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <div className="login-ambient" />
      <div className="login-form">
        <div className="login-brand">
          <img
            className="brand-symbol-light"
            src="/brand/symbol-light.svg"
            alt=""
          />
          <img
            className="brand-symbol-dark"
            src="/brand/symbol-dark.svg"
            alt=""
          />
          <h1>Delivery Intelligence</h1>
        </div>
        <h2>Accede a tu espacio</h2>
        <p className="muted">Introduce tus credenciales para continuar.</p>
        <form className="form-stack" onSubmit={submit}>
          <label>
            Correo electrónico
            <input
              autoComplete="username"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Contraseña
            <div className="password-field">
              <input
                autoComplete="current-password"
                type={show ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="icon-button"
                onClick={() => setShow(!show)}
                aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary" disabled={busy}>
            {busy ? "Verificando…" : "Iniciar sesión"}
          </button>
        </form>
        <p className="login-foot">Instalación local · Acceso protegido</p>
      </div>
    </main>
  );
}
