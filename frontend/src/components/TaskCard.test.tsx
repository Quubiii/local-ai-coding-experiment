import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TaskCard } from "@/components/TaskCard";
import type { Task } from "@/types";

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 7,
    title: "Przygotować raport kwartalny",
    description: null,
    status: "pending",
    priority: "high",
    due_date: null,
    created_at: "2026-06-01T10:00:00",
    updated_at: "2026-06-01T10:00:00",
    ...overrides,
  };
}

describe("TaskCard", () => {
  it("wyświetla tytuł zadania i etykietę priorytetu", () => {
    render(<TaskCard task={makeTask()} />);

    expect(screen.getByText("Przygotować raport kwartalny")).toBeInTheDocument();
    expect(screen.getByText("Wysoki")).toBeInTheDocument();
  });

  it("bez `draggable` nie pozwala przeciągać karty", () => {
    const { container } = render(<TaskCard task={makeTask()} />);
    expect(container.querySelector('[draggable="true"]')).toBeNull();
  });

  it("z `draggable` ustawia draggable=true i data-task-id", () => {
    const { container } = render(
      <TaskCard task={makeTask()} draggable onDragStart={vi.fn()} />,
    );
    const card = container.querySelector("article");
    expect(card).toHaveAttribute("draggable", "true");
    expect(card).toHaveAttribute("data-task-id", "7");
  });

  it("pokazuje chip terminu tylko, gdy due_date jest ustawiony", () => {
    const { unmount } = render(<TaskCard task={makeTask({ due_date: null })} />);
    expect(screen.queryByText(/\d{4}/)).toBeNull();

    unmount();
    render(
      <TaskCard
        task={makeTask({ due_date: "2026-06-15T12:00:00" })}
      />,
    );
    expect(screen.getByText(/2026/)).toBeInTheDocument();
  });

  it("przyciski akcji wywołują onEdit/onDelete z zadanym zadaniem", async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const user = userEvent.setup();

    render(<TaskCard task={makeTask()} onEdit={onEdit} onDelete={onDelete} />);

    await user.click(screen.getByRole("button", { name: /edytuj/i }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit.mock.calls[0][0].id).toBe(7);

    await user.click(screen.getByRole("button", { name: /usuń/i }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});