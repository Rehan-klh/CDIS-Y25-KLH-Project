package edu.klh.folio.model;

public record Loan(
        String id,
        String bookId,
        String bookTitle,
        String borrowerId,
        String borrowerName,
        String issueDate,
        String dueDate,
        String returnDate,
        String status
) {
    public Loan returned(String date) {
        return new Loan(id, bookId, bookTitle, borrowerId, borrowerName, issueDate, dueDate, date, "RETURNED");
    }
}
