package edu.klh.folio.model;

public record Book(
        String id,
        String title,
        String author,
        String genre,
        String description,
        int year,
        double rating,
        int copies,
        int availableCopies,
        String cover,
        String label
) {
    public Book withId(String bookId) {
        return new Book(bookId, title, author, genre, description, year, rating, copies, availableCopies, cover, label);
    }
}
