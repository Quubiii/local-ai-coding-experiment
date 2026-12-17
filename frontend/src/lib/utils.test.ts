import { describe, expect, it } from "vitest";
import {
  cn,
  isDueSoon,
  isOverdue,
  parseApiDate,
  toApiDate,
  toDatetimeLocalValue,
} from "@/lib/utils";
import type { Task } from "@/types";

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: "Test",
    description: null,
    status: "pending",
    priority: "medium",
    due_date: null,
    created_at: "2026-01-01T10:00:00",
    updated_at: "2026-01-01T10:00:00",
    ...overrides,
  };
}

describe("cn", () => {
  it("łączy klasy i pomija fałszywe wartości", () => {
    expect(cn("a", false, "b", null, undefined, "c")).toBe("a b c");
  });
});

describe("parseApiDate", () => {
  it("dokleja Z do dat naive UTC z API", () => {
    const date = parseApiDate("2026-12-31T23:59:00");
    expect(date.toISOString()).toBe("2026-12-31T23:59:00.000Z");
  });

  it("nie rusza dat z już podaną strefą", () => {
    expect(parseApiDate("2026-12-31T23:59:00Z").toISOString()).toBe(
      "2026-12-31T23:59:00.000Z",
    );
    expect(parseApiDate("2026-12-31T23:59:00+02:00").toISOString()).toBe(
      "2026-12-31T21:59:00.000Z",
    );
  });
});

describe("toDatetimeLocalValue", () => {
  it("zwraca wartość datetime-local w czasie lokalnym", () => {
    // "2026-06-15T12:30:00Z" -> wartości lokalne tej samej instants.
    const iso = "2026-06-15T12:30:00Z";
    const local = toDatetimeLocalValue(iso);
    expect(new Date(local).getTime()).toBe(new Date(iso).getTime());
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});

describe("toApiDate", () => {
  it("zamienia wartość datetime-local na ISO UTC", () => {
    expect(toApiDate("2026-12-31T23:59")).toMatch(/^2026-12-31T\d{2}:\d{2}:\d{2}\.000Z$/);
  });
});

describe("isOverdue", () => {
  const now = new Date("2026-06-15T12:00:00Z");

  it("zadanie aktywne z terminem w przeszłości jest po terminie", () => {
    const task = makeTask({ due_date: "2026-06-14T12:00:00", status: "pending" });
    expect(isOverdue(task, now)).toBe(true);
  });

  it("zadanie zakończone nigdy nie jest po terminie", () => {
    const task = makeTask({ due_date: "2026-06-14T12:00:00", status: "done" });
    expect(isOverdue(task, now)).toBe(false);
  });

  it("zadanie bez terminu nie jest po terminie", () => {
    expect(isOverdue(makeTask(), now)).toBe(false);
  });

  it("termin w przyszłości nie jest po terminie", () => {
    const task = makeTask({ due_date: "2026-06-16T12:00:00" });
    expect(isOverdue(task, now)).toBe(false);
  });
});

describe("isDueSoon", () => {
  const now = new Date("2026-06-15T12:00:00Z");

  it("termin w ciągu 48 godzin => wkrótce", () => {
    const task = makeTask({ due_date: "2026-06-16T12:00:00" });
    expect(isDueSoon(task, now)).toBe(true);
  });

  it("termin daleki w przyszłości => nie wkrótce", () => {
    const task = makeTask({ due_date: "2026-07-15T12:00:00" });
    expect(isDueSoon(task, now)).toBe(false);
  });

  it("termin po terminie => nie „wkrótce”", () => {
    const task = makeTask({ due_date: "2026-06-14T12:00:00" });
    expect(isDueSoon(task, now)).toBe(false);
  });

  it("zadanie zakończone => nie wkrótce", () => {
    const task = makeTask({ due_date: "2026-06-16T12:00:00", status: "done" });
    expect(isDueSoon(task, now)).toBe(false);
  });
});