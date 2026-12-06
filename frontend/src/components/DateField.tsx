import { useEffect, useId, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { dateLabel } from "../api";
export function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState(dateLabel(value)),
    [error, setError] = useState(false);
  const native = useRef<HTMLInputElement>(null),
    id = useId();
  useEffect(() => {
    setDraft(dateLabel(value));
    setError(false);
  }, [value]);
  const parse = (text: string) => {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
    if (!match) return null;
    const iso = `${match[3]}-${match[2]}-${match[1]}`;
    const day = new Date(iso + "T12:00:00");
    return !Number.isNaN(day.valueOf()) &&
      day.getFullYear() === Number(match[3]) &&
      day.getMonth() + 1 === Number(match[2]) &&
      day.getDate() === Number(match[1])
      ? iso
      : null;
  };
  return (
    <div className="date-field">
      <span>{label}</span>
      <div className="date-editor">
        <input
          aria-label={label === "Desde" ? "Fecha inicial" : "Fecha final"}
          inputMode="numeric"
          placeholder="DD/MM/AAAA"
          value={draft}
          aria-invalid={error}
          aria-describedby={error ? id : undefined}
          onChange={(e) => {
            setDraft(e.target.value);
            const parsed = parse(e.target.value);
            setError(false);
            if (parsed) onChange(parsed);
          }}
          onBlur={() => setError(!parse(draft))}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setDraft(dateLabel(value));
              setError(false);
            }
          }}
        />
        <button
          type="button"
          className="calendar-button"
          aria-label={"Elegir " + label.toLowerCase() + " en calendario"}
          onClick={() => {
            if (native.current?.showPicker) native.current.showPicker();
            else {
              native.current?.focus();
              native.current?.click();
            }
          }}
        >
          <CalendarDays size={17} />
        </button>
        <input
          ref={native}
          type="date"
          aria-label={"Calendario " + label.toLowerCase()}
          tabIndex={-1}
          className="native-date"
          value={value}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
        />
      </div>
      {error && (
        <span className="date-error" id={id} role="alert">
          Introduce una fecha válida en DD/MM/AAAA.
        </span>
      )}
    </div>
  );
}
