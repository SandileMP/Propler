import type { ReactNode } from "react";

function plainText(node: ReactNode): string | null {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) {
    const parts = node.map(plainText);
    if (parts.some((part) => part === null)) return null;
    return parts.join("");
  }
  return null;
}

function headingView(children: ReactNode): { children: ReactNode; stop: boolean } {
  const text = plainText(children);
  if (!text) return { children, stop: true };
  const trimmed = text.trim();
  if (trimmed.endsWith("?") || trimmed.endsWith("!")) return { children, stop: false };
  if (trimmed.endsWith(".")) {
    return {
      children: (
        <>
          {trimmed.slice(0, -1)}
          <span className="heading-period">.</span>
        </>
      ),
      stop: true,
    };
  }
  return { children, stop: true };
}

export function H1({ children, className }: { children: ReactNode; className?: string }) {
  const view = headingView(children);
  const classes = [className, view.stop ? null : "no-stop"].filter(Boolean).join(" ") || undefined;
  return <h1 className={classes}>{view.children}</h1>;
}

export function H2({ children, className }: { children: ReactNode; className?: string }) {
  const view = headingView(children);
  const classes = [className, view.stop ? null : "no-stop"].filter(Boolean).join(" ") || undefined;
  return <h2 className={classes}>{view.children}</h2>;
}
