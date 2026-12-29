import { istParts } from "@/lib/ist";

export function greetingFor(name: string, date = new Date()) {
  const hour = istParts(date).hour;
  const hello =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 21 ? "Good evening" : "Good night";
  return `${hello}, ${name}`;
}
