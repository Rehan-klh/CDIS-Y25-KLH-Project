export type Book = {
  id: string;
  title: string;
  author: string;
  genre: string;
  description: string;
  year: number;
  rating: number;
  copies: number;
  availableCopies: number;
  cover: string;
  label?: string;
};

export type Loan = {
  id: string;
  bookId: string;
  bookTitle: string;
  borrowerId: string;
  borrowerName: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  status: "BORROWED" | "RETURNED";
};

export type Reader = {
  id: string;
  name: string;
  email: string;
  membership: string;
  joined: string;
};

export type CloudService = {
  id: string;
  name: string;
  group: string;
  status: string;
  description: string;
  mockFile: string;
  icon: string;
};

export type CloudOverview = {
  services: CloudService[];
  metrics: { label: string; value: string; change: string }[];
  logs: { time: string; level: string; message: string }[];
  architecture: string[];
};
