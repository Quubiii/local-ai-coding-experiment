import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Sprzątanie DOM po każdym teście (render + unmount).
afterEach(() => {
  cleanup();
});