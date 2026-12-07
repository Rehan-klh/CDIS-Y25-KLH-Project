package edu.klh.folio.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.klh.folio.model.Book;
import edu.klh.folio.model.CloudOverview;
import edu.klh.folio.model.IssueRequest;
import edu.klh.folio.model.Loan;
import edu.klh.folio.model.Reader;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.springframework.http.HttpStatus.CONFLICT;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import static org.springframework.http.HttpStatus.UNPROCESSABLE_ENTITY;

@Service
public class LibraryService {
    private static final String DEMO_READER_ID = "reader-1001";

    private final ObjectMapper mapper;
    private final Path dataDirectory;

    public LibraryService(ObjectMapper mapper, @Value("${app.data-dir:./data}") String dataDirectory) {
        this.mapper = mapper;
        this.dataDirectory = Path.of(dataDirectory).toAbsolutePath().normalize();
    }

    public synchronized List<Book> books() {
        return readList("books.json", new TypeReference<List<Book>>() { });
    }

    public synchronized List<Loan> loans(String borrowerId) {
        return readList("loans.json", new TypeReference<List<Loan>>() { }).stream()
                .filter(loan -> borrowerId == null || borrowerId.isBlank() || borrowerId.equals(loan.borrowerId()))
                .sorted(Comparator.comparing(Loan::issueDate).reversed())
                .toList();
    }

    public Reader currentReader() {
        return readList("users.json", new TypeReference<List<Reader>>() { }).stream()
                .filter(reader -> DEMO_READER_ID.equals(reader.id()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Demo reader was not found"));
    }

    public synchronized Book createBook(Book book) {
        validateBook(book);
        List<Book> books = books();
        String id = "book-" + UUID.randomUUID().toString().substring(0, 8);
        Book created = book.withId(id);
        books.add(created);
        writeList("books.json", books);
        return created;
    }

    public synchronized Book updateBook(String id, Book update) {
        validateBook(update);
        List<Book> books = books();
        int index = indexOfBook(books, id);
        Book current = books.get(index);
        int borrowedCopies = current.copies() - current.availableCopies();
        if (update.copies() < borrowedCopies) {
            throw new ResponseStatusException(CONFLICT, "Total copies cannot be lower than the number currently borrowed");
        }
        Book saved = new Book(id, update.title(), update.author(), update.genre(), update.description(), update.year(),
                update.rating(), update.copies(), update.copies() - borrowedCopies, update.cover(), update.label());
        books.set(index, saved);
        writeList("books.json", books);
        return saved;
    }

    public synchronized void deleteBook(String id) {
        List<Book> books = books();
        int index = indexOfBook(books, id);
        boolean onLoan = readList("loans.json", new TypeReference<List<Loan>>() { }).stream()
                .anyMatch(loan -> id.equals(loan.bookId()) && "BORROWED".equals(loan.status()));
        if (onLoan) {
            throw new ResponseStatusException(CONFLICT, "Return this book before removing it from the catalog");
        }
        books.remove(index);
        writeList("books.json", books);
    }

    public synchronized Loan issue(IssueRequest request) {
        if (request.bookId() == null || request.bookId().isBlank()
                || request.borrowerId() == null || request.borrowerId().isBlank()
                || request.borrowerName() == null || request.borrowerName().isBlank()) {
            throw new ResponseStatusException(UNPROCESSABLE_ENTITY, "Book and reader details are required");
        }
        List<Book> books = books();
        int bookIndex = indexOfBook(books, request.bookId());
        Book book = books.get(bookIndex);
        if (book.availableCopies() < 1) {
            throw new ResponseStatusException(CONFLICT, "This title is currently checked out");
        }

        LocalDate today = LocalDate.now();
        Loan loan = new Loan(
                "loan-" + UUID.randomUUID().toString().substring(0, 8),
                book.id(),
                book.title(),
                request.borrowerId(),
                request.borrowerName(),
                today.toString(),
                today.plusDays(14).toString(),
                null,
                "BORROWED"
        );
        books.set(bookIndex, new Book(book.id(), book.title(), book.author(), book.genre(), book.description(),
                book.year(), book.rating(), book.copies(), book.availableCopies() - 1, book.cover(), book.label()));
        List<Loan> loans = readList("loans.json", new TypeReference<>() { });
        loans.add(loan);
        writeList("books.json", books);
        writeList("loans.json", loans);
        return loan;
    }

    public synchronized Loan returnBook(String loanId) {
        List<Loan> loans = readList("loans.json", new TypeReference<>() { });
        int loanIndex = -1;
        for (int i = 0; i < loans.size(); i++) {
            if (loanId.equals(loans.get(i).id())) {
                loanIndex = i;
                break;
            }
        }
        if (loanIndex < 0) {
            throw new ResponseStatusException(NOT_FOUND, "Loan record was not found");
        }
        Loan loan = loans.get(loanIndex);
        if (!"BORROWED".equals(loan.status())) {
            throw new ResponseStatusException(CONFLICT, "This book has already been returned");
        }

        List<Book> books = books();
        int bookIndex = indexOfBook(books, loan.bookId());
        Book book = books.get(bookIndex);
        books.set(bookIndex, new Book(book.id(), book.title(), book.author(), book.genre(), book.description(),
                book.year(), book.rating(), book.copies(), Math.min(book.copies(), book.availableCopies() + 1),
                book.cover(), book.label()));
        Loan returned = loan.returned(LocalDate.now().toString());
        loans.set(loanIndex, returned);
        writeList("books.json", books);
        writeList("loans.json", loans);
        return returned;
    }

    public List<Book> recommendations(String readerId) {
        List<Loan> readerLoans = loans(readerId);
        Set<String> previouslyBorrowed = readerLoans.stream()
                .map(Loan::bookId)
                .collect(Collectors.toSet());
        List<String> preferredGenres = readerLoans.stream()
                .map(Loan::bookId)
                .map(id -> books().stream().filter(book -> id.equals(book.id())).findFirst().orElse(null))
                .filter(book -> book != null)
                .map(Book::genre)
                .distinct()
                .toList();
        return books().stream()
                .filter(book -> !previouslyBorrowed.contains(book.id()))
                .filter(book -> book.availableCopies() > 0)
                .sorted(Comparator
                        .comparing((Book book) -> !preferredGenres.contains(book.genre()))
                        .thenComparing(Book::rating, Comparator.reverseOrder()))
                .limit(4)
                .toList();
    }

    public CloudOverview cloudOverview() {
        List<CloudOverview.CloudService> services = readList("aws/services.json", new TypeReference<List<CloudOverview.CloudService>>() { });
        List<CloudOverview.CloudMetric> metrics = readList("aws/cloudwatch-metrics.json", new TypeReference<List<CloudOverview.CloudMetric>>() { });
        List<CloudOverview.CloudLog> logs = readList("aws/cloudwatch-logs.json", new TypeReference<List<CloudOverview.CloudLog>>() { });
        JsonNode architecture = readJson("aws/infrastructure.json");
        List<String> architectureSteps = new ArrayList<>();
        architecture.path("flow").forEach(step -> architectureSteps.add(step.asText()));
        return new CloudOverview(services, metrics, logs, architectureSteps);
    }

    private int indexOfBook(List<Book> books, String id) {
        for (int i = 0; i < books.size(); i++) {
            if (id.equals(books.get(i).id())) return i;
        }
        throw new ResponseStatusException(NOT_FOUND, "Book was not found");
    }

    private void validateBook(Book book) {
        if (book == null || isBlank(book.title()) || isBlank(book.author()) || isBlank(book.genre())) {
            throw new ResponseStatusException(UNPROCESSABLE_ENTITY, "Title, author and category are required");
        }
        if (book.copies() < 0 || book.availableCopies() < 0 || book.availableCopies() > book.copies()) {
            throw new ResponseStatusException(UNPROCESSABLE_ENTITY, "Copy counts must be valid");
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private <T> List<T> readList(String fileName, TypeReference<List<T>> type) {
        try {
            return mapper.readValue(dataDirectory.resolve(fileName).toFile(), type);
        } catch (IOException exception) {
            throw new IllegalStateException("Could not read local demo data: " + fileName, exception);
        }
    }

    private JsonNode readJson(String fileName) {
        try {
            return mapper.readTree(dataDirectory.resolve(fileName).toFile());
        } catch (IOException exception) {
            throw new IllegalStateException("Could not read local demo data: " + fileName, exception);
        }
    }

    private void writeList(String fileName, List<?> values) {
        try {
            Files.createDirectories(dataDirectory);
            mapper.writerWithDefaultPrettyPrinter().writeValue(dataDirectory.resolve(fileName).toFile(), values);
        } catch (IOException exception) {
            throw new IllegalStateException("Could not update local demo data: " + fileName, exception);
        }
    }
}
