export default function UnsupportedPage() {
  return (
    <div className="wrap">
      <h1>This registration needs a different route</h1>
      <p>v1 supports a standard private company, adult directors with South African IDs, and individual shareholders. Foreign directors, non-profit companies, corporate shareholders and custom MOIs are not handled in this wizard.</p>
      <p><a href="/contact">Contact support</a></p>
    </div>
  );
}
