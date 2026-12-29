export function inr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function hoursLabel(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  return `${rounded} h`;
}

export function workdaysLabel(hours: number, hoursPerDay = 8): string {
  const days = hours / hoursPerDay;
  const rounded = Math.round(days * 100) / 100;
  return `${rounded} workdays`;
}
