import type { Book, CloudOverview, Loan, Reader } from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  books: () => request<Book[]>("/books"),
  reader: () => request<Reader>("/reader"),
  loans: (borrowerId: string) => request<Loan[]>(`/loans?borrowerId=${encodeURIComponent(borrowerId)}`),
  recommendations: (readerId: string) => request<Book[]>(`/recommendations?readerId=${encodeURIComponent(readerId)}`),
  cloud: () => request<CloudOverview>("/cloud/overview"),
  issue: (bookId: string, borrowerId: string, borrowerName: string) =>
    request<Loan>("/loans/issue", {
      method: "POST",
      body: JSON.stringify({ bookId, borrowerId, borrowerName }),
    }),
  returnBook: (loanId: string) =>
    request<Loan>(`/loans/${encodeURIComponent(loanId)}/return`, { method: "POST" }),
  createBook: (book: Omit<Book, "id">) =>
    request<Book>("/books", { method: "POST", body: JSON.stringify(book) }),
  updateBook: (book: Book) =>
    request<Book>(`/books/${encodeURIComponent(book.id)}`, { method: "PUT", body: JSON.stringify(book) }),
  deleteBook: (bookId: string) =>
    request<void>(`/books/${encodeURIComponent(bookId)}`, { method: "DELETE" }),
};
