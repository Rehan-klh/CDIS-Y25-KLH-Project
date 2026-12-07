package edu.klh.folio.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import edu.klh.folio.model.IssueRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class LibraryServiceTest {
    @TempDir
    Path dataDirectory;

    private LibraryService library;

    @BeforeEach
    void setUp() throws IOException {
        copy("books.json");
        copy("users.json");
        copy("loans.json");
        library = new LibraryService(new ObjectMapper(), dataDirectory.toString());
    }

    @Test
    void issuingAndReturningBookRestoresAvailability() {
        assertEquals(3, library.books().stream().filter(book -> "book-001".equals(book.id())).findFirst().orElseThrow().availableCopies());

        var loan = library.issue(new IssueRequest("book-001", "reader-1001", "Maya Chen"));
        assertEquals(2, library.books().stream().filter(book -> "book-001".equals(book.id())).findFirst().orElseThrow().availableCopies());

        library.returnBook(loan.id());
        assertEquals(3, library.books().stream().filter(book -> "book-001".equals(book.id())).findFirst().orElseThrow().availableCopies());
        assertEquals("RETURNED", library.loans("reader-1001").stream()
                .filter(item -> loan.id().equals(item.id())).findFirst().orElseThrow().status());
    }

    @Test
    void recommendationsExcludeTitlesAlreadyBorrowedByReader() {
        var recommendations = library.recommendations("reader-1001");

        assertFalse(recommendations.stream().anyMatch(book -> "book-001".equals(book.id())));
        assertEquals("Educated", recommendations.get(0).title());
    }

    private void copy(String fileName) throws IOException {
        Path source = Path.of("data", fileName);
        Files.copy(source, dataDirectory.resolve(fileName));
    }
}
