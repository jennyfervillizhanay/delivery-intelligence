import { Save, Trash2, UserRound } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { api } from "../api";
import { Panel } from "../components/ui";
import type { User } from "../types";
export function ProfilePage({
  user,
  onUpdate,
  notify,
}: {
  user: User;
  onUpdate: (u: User) => void;
  notify: (s: string) => void;
}) {
  const [firstName, setFirstName] = useState(user.first_name || ""),
    [lastName, setLastName] = useState(user.last_name || "");
  const [name, setName] = useState(user.name);
  const [title, setTitle] = useState(user.title);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      onUpdate(
        await api<User>("/profile", {
          method: "PATCH",
          body: JSON.stringify({
            name,
            title,
            first_name: firstName,
            last_name: lastName,
          }),
        }),
      );
      notify("Perfil guardado");
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="settings-layout">
      <Panel title="Información personal">
        <div className="profile-photo">
          {user.photo ? (
            <img src={user.photo} alt="Fotografía de perfil" />
          ) : (
            <UserRound size={36} />
          )}
          <label className="button">
            Cambiar fotografía
            <input
              className="sr-only"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const form = new FormData();
                form.append("file", f);
                try {
                  onUpdate(
                    await api<User>("/profile/photo", {
                      method: "POST",
                      body: form,
                    }),
                  );
                  notify("Fotografía guardada");
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            />
          </label>
          {user.photo && (
            <button
              className="icon-button"
              aria-label="Eliminar fotografía"
              onClick={async () =>
                onUpdate(
                  await api<User>("/profile/photo", { method: "DELETE" }),
                )
              }
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
        <form onSubmit={save} className="form-stack">
          <div className="two-columns">
            <label>
              Nombre
              <input
                value={firstName}
                maxLength={80}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </label>
            <label>
              Apellidos
              <input
                value={lastName}
                maxLength={100}
                onChange={(e) => setLastName(e.target.value)}
              />
            </label>
          </div>
          <label>
            Nombre visible
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={100}
            />
          </label>
          <label>
            Cargo
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </label>
          <label>
            Correo
            <input readOnly value={user.email} />
          </label>
          <div className="two-columns">
            <label>
              Departamento
              <input readOnly value={user.department} />
            </label>
            <label>
              Rol
              <input readOnly value={user.role} />
            </label>
          </div>
          <button className="button primary">
            <Save size={16} />
            Guardar perfil
          </button>
        </form>
      </Panel>
      <Panel title="Seguridad de la cuenta">
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await api("/profile/password", {
                method: "POST",
                body: JSON.stringify({ current, new: password }),
              });
              setCurrent("");
              setPassword("");
              notify("Contraseña cambiada. Las otras sesiones se han cerrado.");
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            Contraseña actual
            <input
              type="password"
              autoComplete="current-password"
              required
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>
          <label>
            Nueva contraseña
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={14}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <p className="small muted">
            Al menos 14 caracteres. No compartas tus credenciales.
          </p>
          <button className="button" disabled={busy}>
            Cambiar contraseña
          </button>
        </form>
      </Panel>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
