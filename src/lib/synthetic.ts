/** Synthetic South African ID numbers for development only. Never seed real identity numbers. */
export function syntheticSaId(sequence: number): string {
  const body = `900101${String(5000 + (sequence % 4000)).padStart(4, "0")}08`;
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    let digit = Number(body[i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  const check = (10 - (sum % 10)) % 10;
  return `${body}${check}`;
}

export function maskId(value: string): string {
  if (value.length < 4) return "••••";
  return `••••${value.slice(-4)}`;
}
