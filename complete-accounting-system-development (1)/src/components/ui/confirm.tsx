"use client";

/**
 * In-app replacement for window.confirm / window.alert.
 * Native browser dialogs are blocked inside sandboxed iframes (previews),
 * which silently cancelled every delete action. These render a real DOM
 * dialog instead and return a Promise, so `await confirmDialog(...)` works
 * exactly like the old `window.confirm(...)`.
 */

const STYLES = {
  overlay: [
    "fixed", "inset-0", "z-[9999]", "flex", "items-center", "justify-center",
    "p-4", "bg-slate-900/60", "backdrop-blur-sm",
  ].join(" "),
  card: [
    "bg-white", "rounded-2xl", "shadow-2xl", "max-w-sm", "w-full", "p-6",
    "text-right", "font-sans",
  ].join(" "),
  title: "text-base font-extrabold text-slate-900",
  message: "text-xs text-slate-600 mt-2 leading-6 break-words",
  iconWrap: "w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3",
  actions: "flex gap-2 mt-6",
  btnBase: "flex-1 py-2.5 rounded-xl font-bold text-xs transition",
};

function createButton(label: string, variant: "primary" | "muted", onClick: () => void) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  btn.className =
    variant === "primary"
      ? `${STYLES.btnBase} bg-rose-600 hover:bg-rose-700 text-white`
      : `${STYLES.btnBase} bg-slate-100 hover:bg-slate-200 text-slate-700`;
  btn.addEventListener("click", onClick);
  return btn;
}

function buildDialog(opts: {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone: "danger" | "info";
}) {
  const overlay = document.createElement("div");
  overlay.className = STYLES.overlay;
  // Inline fallbacks so the dialog is always visible/clickable.
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "9999",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
    backgroundColor: "rgba(15,23,42,0.6)",
    direction: "rtl",
  } satisfies Partial<CSSStyleDeclaration> as CSSStyleDeclaration);

  const card = document.createElement("div");
  card.className = STYLES.card;
  Object.assign(card.style, {
    backgroundColor: "#ffffff",
    borderRadius: "16px",
    maxWidth: "380px",
    width: "100%",
    padding: "24px",
    textAlign: "right",
    boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
    fontFamily: "'Tajawal', system-ui, sans-serif",
  } satisfies Partial<CSSStyleDeclaration> as CSSStyleDeclaration);

  const iconWrap = document.createElement("div");
  iconWrap.className =
    opts.tone === "danger"
      ? `${STYLES.iconWrap} bg-rose-50 text-rose-600`
      : `${STYLES.iconWrap} bg-blue-50 text-blue-600`;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.style.width = "26px";
  svg.style.height = "26px";

  const paths =
    opts.tone === "danger"
      ? '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
      : '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>';
  svg.innerHTML = paths;
  iconWrap.appendChild(svg);

  const title = document.createElement("h3");
  title.className = STYLES.title;
  title.textContent = opts.title;

  const message = document.createElement("p");
  message.className = STYLES.message;
  message.textContent = opts.message;

  const actions = document.createElement("div");
  actions.className = STYLES.actions;

  card.appendChild(iconWrap);
  card.appendChild(title);
  card.appendChild(message);
  card.appendChild(actions);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  // Allow ESC to dismiss
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close(false);
  };
  document.addEventListener("keydown", onKey);

  // Entry animation
  card.animate(
    [
      { transform: "scale(0.94) translateY(8px)", opacity: "0" },
      { transform: "scale(1) translateY(0)", opacity: "1" },
    ],
    { duration: 160, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }
  );

  function close(result: boolean) {
    document.removeEventListener("keydown", onKey);
    overlay.remove();
    cleanup?.();
    resolveRef(result);
  }

  let cleanup: (() => void) | null = null;
  let resolveRef: (value: boolean) => void = () => {};

  // Click outside dismisses (confirm dialogs only cancel)
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close(false);
  });

  const done = new Promise<boolean>((resolve) => {
    resolveRef = resolve;

    if (opts.cancelLabel) {
      actions.appendChild(createButton(opts.cancelLabel, "muted", () => close(false)));
      actions.appendChild(createButton(opts.confirmLabel || "تأكيد", "primary", () => close(true)));
    } else {
      const single = createButton(opts.confirmLabel || "حسناً", "primary", () => close(true));
      single.classList.add("w-full");
      actions.appendChild(single);
    }
  });

  cleanup = () => {};
  return done;
}

export function confirmDialog(
  message: string,
  title = "تأكيد عملية الحذف"
): Promise<boolean> {
  return buildDialog({
    title,
    message,
    confirmLabel: "نعم، احذف",
    cancelLabel: "إلغاء",
    tone: "danger",
  });
}

export function showAlert(message: string, title = "تنبيه"): Promise<boolean> {
  return buildDialog({ title, message, tone: "info" });
}
