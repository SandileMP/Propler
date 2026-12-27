const steps = [
  ["eligibility", "1. Eligibility"],
  ["name", "2. Name"],
  ["directors", "3. Directors"],
  ["kyc", "4. KYC"],
  ["company", "5. Company"],
  ["consent", "6. Consent"],
  ["checkout", "7. Checkout"],
  ["tracking", "8. Tracking"],
] as const;

export function WizardNav({ id, current }: { id: string; current: string }) {
  return (
    <ol className="steps">
      {steps.map(([step, label]) => (
        <li key={step} className={step === current ? "current" : undefined}>
          <a href={`/app/register/${id}/${step}`}>{label}</a>
        </li>
      ))}
    </ol>
  );
}
