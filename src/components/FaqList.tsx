export function FaqList({ items }: { items: { q: string; a: string; draft?: boolean }[] }) {
  return (
    <div className="stack">
      {items.map((item) => (
        <details key={item.q} className="card">
          <summary>{item.q}</summary>
          <p>{item.a}</p>
          {item.draft ? <p className="draft">Draft: this answer depends on unconfirmed compliance inclusions.</p> : null}
        </details>
      ))}
    </div>
  );
}
