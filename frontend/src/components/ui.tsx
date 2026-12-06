import { Info, X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"panel " + className}>
      <div className="panel-heading">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function InfoTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false),
    [position, setPosition] = useState<{
      left: number;
      top?: number;
      bottom?: number;
    }>({ left: 12, top: 12 });
  const [portalTarget, setPortalTarget] = useState<HTMLElement>(
    () => document.body,
  );
  const button = useRef<HTMLButtonElement>(null),
    id = useId();
  const show = () => {
    const r = button.current?.getBoundingClientRect();
    if (!r) return;
    setPortalTarget(button.current?.closest("dialog") || document.body);
    const width = Math.min(300, innerWidth - 24);
    setPosition({
      left: Math.max(12, Math.min(innerWidth - width - 12, r.left - 110)),
      ...(innerHeight - r.bottom < 140
        ? { bottom: innerHeight - r.top + 8 }
        : { top: r.bottom + 8 }),
    });
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <span className="info-tip">
      <button
        ref={button}
        type="button"
        aria-label={text}
        aria-describedby={open ? id : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onFocus={show}
        onBlur={() => setOpen(false)}
        onMouseEnter={show}
        onMouseLeave={() => setOpen(false)}
      >
        <Info size={16} />
      </button>
      {open &&
        createPortal(
          <span
            className="tooltip-overlay"
            style={position}
            role="tooltip"
            id={id}
          >
            {text}
          </span>,
          portalTarget,
        )}
    </span>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={"modal " + (wide ? "wide " : "") + (drawer ? "drawer" : "")}
      aria-labelledby={titleId}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-heading">
        <h2 id={titleId}>{title}</h2>
        <button className="icon-button" onClick={onClose} aria-label="Cerrar">
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Status({ value }: { value: string }) {
  return (
    <span
      className={
        "status " +
        (value === "En riesgo" || value === "Crítico"
          ? "risk"
          : value === "Con desviación" ||
              value === "En vigilancia" ||
              value === "Desactualizada"
            ? "warn"
            : value === "Saludable" || value === "Conexión verificada"
              ? "good"
              : "neutral")
      }
    >
      {value}
    </span>
  );
}
