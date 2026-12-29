import { describe, expect, it } from "vitest";
import { parseBrainDump, splitBrainDump, validateParsedTodos } from "@/lib/engines/todo-parser";

const SAMPLE =
  "today I need to call the bank, visit the pharmacy near the hospital, pay the credit card bill and finish the ICU notes by 5";

describe("fallback brain-dump parser", () => {
  it("splits Kenil's sample sentence into four items", () => {
    const parts = splitBrainDump(SAMPLE);
    expect(parts).toHaveLength(4);
  });

  it("detects call, visit, pay, and timed work items", () => {
    const items = parseBrainDump(SAMPLE, new Date("2026-12-29T10:00:00+05:30"));
    expect(items.map((i) => i.type)).toEqual(["call", "visit", "pay", "work"]);
    expect(items[0].title.toLowerCase()).toContain("bank");
    expect(items[1].title.toLowerCase()).toContain("pharmacy");
    expect(items[2].payLink).toBe(true);
    expect(items[3].dueHint?.toLowerCase()).toContain("by 5");
    expect(items[3].dueAt).toContain("T17:00:00+05:30");
    expect(items.every((i) => i.commitment === false)).toBe(true);
  });

  it("parses tomorrow and 3pm", () => {
    const items = parseBrainDump("study critical care at 3pm and call mum tomorrow", new Date("2026-12-29T10:00:00+05:30"));
    expect(items[0].type).toBe("study");
    expect(items[0].dueAt).toContain("T15:00:00+05:30");
    expect(items[1].dueAt?.startsWith("2026-12-30")).toBe(true);
  });

  it("rejects invalid AI JSON and accepts a valid structured list", () => {
    expect(validateParsedTodos({ title: "nope" })).toBeNull();
    const ok = validateParsedTodos([
      { title: "Call the bank", type: "call", domain: "communication", priority: "normal" },
    ]);
    expect(ok?.[0].title).toBe("Call the bank");
  });
});
