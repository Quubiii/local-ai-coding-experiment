import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiClient, buildQuery } from "@/api/client";

function mockFetch(implementation: (...args: Parameters<typeof fetch>) => Promise<Response>) {
  const fn = vi.fn(implementation);
  vi.stubGlobal("fetch", fn);
  return fn;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("buildQuery", () => {
  it("pomija puste wartości (undefined, null, pusty string)", () => {
    const query = buildQuery({ a: 1, b: undefined, c: null, d: "", e: "x" });
    expect(query).toContain("a=1");
    expect(query).toContain("e=x");
    expect(query).not.toContain("b=");
    expect(query).not.toContain("c=");
    expect(query).not.toContain("d=");
  });

  it("zwraca pusty string przy braku parametrów", () => {
    expect(buildQuery({})).toBe("");
  });

  it("koduje wartości specjalne", () => {
    expect(buildQuery({ title_contains: "raport kwartalny" })).toContain(
      "title_contains=raport+kwartalny",
    );
  });
});

describe("apiClient", () => {
  it("zwraca sparsowany JSON przy sukcesie", async () => {
    const data = { total: 1, items: [{ id: 1 }] };
    mockFetch(async () => jsonResponse(data));

    await expect(apiClient.get("/tasks")).resolves.toEqual(data);
  });

  it("wysyła żądanie POST z ciałem JSON i nagłówkiem Content-Type", async () => {
    const fetchMock = mockFetch(async () => jsonResponse({ id: 1 }, 201));

    await apiClient.post("/tasks", { title: "X" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/tasks");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ title: "X" }));
    expect(init.headers).toMatchObject({ "Content-Type": "application/json" });
  });

  it("rzuca ApiError ze szczegółami z ciała odpowiedzi (detail)", async () => {
    mockFetch(async () => jsonResponse({ detail: "Task not found" }, 404));

    const error = await apiClient.get("/tasks/999").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
    expect((error as ApiError).message).toBe("Task not found");
  });

  it("rzuca ApiError z domyślnym komunikatem, gdy odpowiedź nie jest JSON", async () => {
    mockFetch(async () => new Response("oops", { status: 500 }));

    const error = await apiClient.get("/tasks").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(500);
    expect((error as ApiError).message).toBe("Błąd HTTP 500");
  });

  it("status 0 oznacza brak połączenia z serwerem", async () => {
    mockFetch(async () => {
      throw new TypeError("Failed to fetch");
    });

    const error = await apiClient.get("/health").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(0);
    expect((error as ApiError).message).toMatch(/serwer/i);
  });

  it("odpowiedź 204 (DELETE) resolves do undefined bez parsowania ciała", async () => {
    mockFetch(async () => new Response(null, { status: 204 }));

    await expect(apiClient.delete("/tasks/1")).resolves.toBeUndefined();
  });
});