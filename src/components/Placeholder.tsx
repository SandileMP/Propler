export function Placeholder({ children }: { children: React.ReactNode }) {
  return <p className="placeholder">{children}</p>;
}

export function DraftBanner({ children }: { children: React.ReactNode }) {
  return (
    <p className="draft" role="note">
      <strong>Draft. </strong>
      {children}
    </p>
  );
}
