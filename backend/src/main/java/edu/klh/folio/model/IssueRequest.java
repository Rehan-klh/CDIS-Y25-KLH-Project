package edu.klh.folio.model;

public record IssueRequest(String bookId, String borrowerId, String borrowerName) {
}
