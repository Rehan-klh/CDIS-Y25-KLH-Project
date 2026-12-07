// Runtime validation coverage for the library API client.
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("library API client", () => {
  it("issues a book using the reader details and returns the created loan", async () => {
    const loan = {
      id: "loan-test",
      bookId: "book-001",
      bookTitle: "The Midnight Library",
      borrowerId: "reader-1001",
      borrowerName: "Maya Chen",
      issueDate: "2026-12-07",
      dueDate: "2026-12-21",
      returnDate: null,
      status: "BORROWED" as const,
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(loan), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(api.issue("book-001", "reader-1001", "Maya Chen")).resolves.toEqual(loan);
    expect(fetchMock).toHaveBeenCalledWith("/api/loans/issue", {
      method: "POST",
      body: JSON.stringify({ bookId: "book-001", borrowerId: "reader-1001", borrowerName: "Maya Chen" }),
      headers: { "Content-Type": "application/json" },
    });
  });

  it("surfaces API errors instead of treating failed requests as success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: "This title is currently checked out" }), {
      status: 409,
      headers: { "Content-Type": "application/json" },
    })));

    await expect(api.books()).rejects.toThrow("This title is currently checked out");
  });
});
