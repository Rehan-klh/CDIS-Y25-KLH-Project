package edu.klh.folio.controller;

import edu.klh.folio.model.Book;
import edu.klh.folio.model.CloudOverview;
import edu.klh.folio.model.IssueRequest;
import edu.klh.folio.model.Loan;
import edu.klh.folio.model.Reader;
import edu.klh.folio.service.LibraryService;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.util.List;

@RestController
@RequestMapping("/api")
public class LibraryController {
    private final LibraryService library;

    public LibraryController(LibraryService library) {
        this.library = library;
    }

    @GetMapping("/books")
    public List<Book> books() {
        return library.books();
    }

    @PostMapping("/books")
    @ResponseStatus(HttpStatus.CREATED)
    public Book createBook(@RequestBody Book book) {
        return library.createBook(book);
    }

    @PutMapping("/books/{id}")
    public Book updateBook(@PathVariable String id, @RequestBody Book book) {
        return library.updateBook(id, book);
    }

    @DeleteMapping("/books/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBook(@PathVariable String id) {
        library.deleteBook(id);
    }

    @GetMapping("/loans")
    public List<Loan> loans(@RequestParam(required = false) String borrowerId) {
        return library.loans(borrowerId);
    }

    @PostMapping("/loans/issue")
    @ResponseStatus(HttpStatus.CREATED)
    public Loan issue(@RequestBody IssueRequest request) {
        return library.issue(request);
    }

    @PostMapping("/loans/{id}/return")
    public Loan returnBook(@PathVariable String id) {
        return library.returnBook(id);
    }

    @GetMapping("/recommendations")
    public List<Book> recommendations(@RequestParam(defaultValue = "reader-1001") String readerId) {
        return library.recommendations(readerId);
    }

    @GetMapping("/reader")
    public Reader reader() {
        return library.currentReader();
    }

    @GetMapping("/cloud/overview")
    public CloudOverview cloudOverview() {
        return library.cloudOverview();
    }
}
