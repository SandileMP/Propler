import { checkoutEnabled } from "@/config/launch";
import { officialZar, provisionalNote, registrationFees, shownZar } from "@/config/pricing";
import { H2 } from "@/components/Heading";

export function FeeBreakdown({ withName = true }: { withName?: boolean }) {
  const fees = registrationFees(withName);
  return (
    <div className="card">
      <H2>Fee breakdown</H2>
      <table>
        <caption className="muted">CIPC fee and service fee shown separately</caption>
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {fees.lines.map((line) => (
            <tr key={line.id}>
              <td>{line.label}</td>
              <td className="price">{line.kind === "government" ? officialZar(line.amountZar) : shownZar(line.amountZar)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Total</th>
            <td className="price">{shownZar(fees.totalZar)}</td>
          </tr>
        </tbody>
      </table>
      {provisionalNote() ? <p className="note">{provisionalNote()}</p> : null}
      <p className="note">{checkoutEnabled() ? "The fee split and VAT treatment will be confirmed before filing." : "The fee split and VAT treatment will be confirmed before checkout opens. Checkout opens soon."}</p>
    </div>
  );
}
