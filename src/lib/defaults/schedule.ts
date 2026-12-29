import { weekdayIndex } from "@/lib/ist";

export type StudySlot = { hour: number; minute: number };

/** Free windows in IST. Sleep is not imposed. Hospital emergencies are exceptions. */
export function studyWindows(isoDate: string): { medicine: StudySlot; critical: StudySlot } {
  const day = weekdayIndex(isoDate); // 0 Sun
  if (day === 1 || day === 2) {
    return { medicine: { hour: 13, minute: 0 }, critical: { hour: 16, minute: 30 } };
  }
  if (day >= 3 && day <= 5) {
    return { medicine: { hour: 15, minute: 30 }, critical: { hour: 17, minute: 30 } };
  }
  if (day === 6) {
    return { medicine: { hour: 12, minute: 0 }, critical: { hour: 13, minute: 0 } };
  }
  return { medicine: { hour: 9, minute: 0 }, critical: { hour: 11, minute: 0 } };
}

export function sadhanaSlot(): StudySlot {
  return { hour: 12, minute: 45 };
}

export function istDue(isoDate: string, hour: number, minute: number): Date {
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return new Date(`${isoDate}T${hh}:${mm}:00+05:30`);
}
