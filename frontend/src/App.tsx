import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  CircleHelp,
  Cloud,
  Database,
  Grid2X2,
  Heart,
  LibraryBig,
  ListFilter,
  LoaderCircle,
  Menu,
  Network,
  Plus,
  Route,
  Scaling,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { api } from "./api";
import type { Book, CloudOverview, Loan, Reader } from "./types";

type Page = "discover" | "shelf" | "cloud" | "admin";
type Notice = { tone: "success" | "error"; text: string };

const categories = ["All books", "Fiction", "Personal growth", "Science fiction", "Memoir", "Design", "Nature", "Creativity"];

const cloudIcons = {
  server: Server,
  scaling: Scaling,
  route: Route,
  network: Network,
  database: Database,
  bucket: BookMarked,
  activity: Activity,
};

function App() {
  const [page, setPage] = useState<Page>("discover");
  const [books, setBooks] = useState<Book[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [recommendations, setRecommendations] = useState<Book[]>([]);
  const [cloud, setCloud] = useState<CloudOverview | null>(null);
  const [reader, setReader] = useState<Reader | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyBook, setBusyBook] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All books");
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState({ title: "", author: "", genre: "Fiction", year: "2025", copies: "2" });

  const refresh = useCallback(async () => {
    const activeReader = await api.reader();
    const [nextBooks, nextLoans, nextRecommendations, nextCloud] = await Promise.all([
      api.books(),
      api.loans(activeReader.id),
      api.recommendations(activeReader.id),
      api.cloud(),
    ]);
    setReader(activeReader);
    setBooks(nextBooks);
    setLoans(nextLoans);
    setRecommendations(nextRecommendations);
    setCloud(nextCloud);
  }, []);

  useEffect(() => {
    refresh()
      .catch((error: unknown) => setNotice({ tone: "error", text: errorMessage(error) }))
      .finally(() => setLoading(false));
  }, [refresh]);

  const filteredBooks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return books.filter((book) => {
      const matchesCategory = category === "All books" || book.genre === category;
      const matchesQuery =
        !normalizedQuery ||
        `${book.title} ${book.author} ${book.genre}`.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [books, category, query]);

  const activeLoans = loans.filter((loan) => loan.status === "BORROWED");
  const completedLoans = loans.filter((loan) => loan.status === "RETURNED");

  async function handleIssue(book: Book) {
    if (!reader) return;
    setBusyBook(book.id);
    setNotice(null);
    try {
      await api.issue(book.id, reader.id, reader.name);
      setSelectedBook(null);
      await refresh();
      setNotice({ tone: "success", text: `“${book.title}” is on your shelf. Enjoy reading!` });
    } catch (error) {
      setNotice({ tone: "error", text: errorMessage(error) });
    } finally {
      setBusyBook(null);
    }
  }

  async function handleReturn(loan: Loan) {
    setBusyBook(loan.id);
    setNotice(null);
    try {
      await api.returnBook(loan.id);
      await refresh();
      setNotice({ tone: "success", text: `“${loan.bookTitle}” has been returned.` });
    } catch (error) {
      setNotice({ tone: "error", text: errorMessage(error) });
    } finally {
      setBusyBook(null);
    }
  }

  async function handleAdminSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const copies = Number(adminForm.copies);
    const year = Number(adminForm.year);
    if (!adminForm.title.trim() || !adminForm.author.trim() || !Number.isInteger(copies) || copies < 0) {
      setNotice({ tone: "error", text: "Enter a title, author, and a valid copy count." });
      return;
    }
    const existing = books.find((book) => book.id === editingId);
    const book: Omit<Book, "id"> = {
      title: adminForm.title.trim(),
      author: adminForm.author.trim(),
      genre: adminForm.genre,
      description: existing?.description ?? "A new addition to the Folio collection. Open the details to learn more.",
      year: Number.isInteger(year) ? year : new Date().getFullYear(),
      rating: existing?.rating ?? 4.5,
      copies,
      availableCopies: existing ? Math.min(existing.availableCopies, copies) : copies,
      cover: existing?.cover ?? "new-arrival",
      label: existing?.label ?? "New arrival",
    };

    try {
      if (existing) {
        await api.updateBook({ ...book, id: existing.id });
        setNotice({ tone: "success", text: "Catalog record updated." });
      } else {
        await api.createBook(book);
        setNotice({ tone: "success", text: "Book added to the catalog." });
      }
      setEditingId(null);
      setAdminForm({ title: "", author: "", genre: "Fiction", year: String(new Date().getFullYear()), copies: "2" });
      await refresh();
    } catch (error) {
      setNotice({ tone: "error", text: errorMessage(error) });
    }
  }

  function startEditing(book: Book) {
    setEditingId(book.id);
    setAdminForm({
      title: book.title,
      author: book.author,
      genre: book.genre,
      year: String(book.year),
      copies: String(book.copies),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(book: Book) {
    setNotice(null);
    try {
      await api.deleteBook(book.id);
      setNotice({ tone: "success", text: `“${book.title}” was removed from the catalog.` });
      if (editingId === book.id) {
        setEditingId(null);
        setAdminForm({ title: "", author: "", genre: "Fiction", year: String(new Date().getFullYear()), copies: "2" });
      }
      await refresh();
    } catch (error) {
      setNotice({ tone: "error", text: errorMessage(error) });
    }
  }

  function navigate(nextPage: Page) {
    setPage(nextPage);
    setMobileMenuOpen(false);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-mark"><LibraryBig size={25} /></div>
        <LoaderCircle className="spin" size={20} />
        <span>Opening your library…</span>
      </div>
    );
  }

  const readerInitials = reader?.name.split(" ").map((part) => part[0]).join("") ?? "MC";

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => navigate("discover")} aria-label="Folio home">
          <span className="brand-mark"><LibraryBig size={21} strokeWidth={2.2} /></span>
          <span className="brand-copy"><strong>folio</strong><small>YOUR DIGITAL LIBRARY</small></span>
        </button>
        <button className="mobile-menu-button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle navigation">
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`main-nav ${mobileMenuOpen ? "is-open" : ""}`} aria-label="Main navigation">
          <button className={page === "discover" ? "nav-link active" : "nav-link"} onClick={() => navigate("discover")}>Discover</button>
          <button className={page === "shelf" ? "nav-link active" : "nav-link"} onClick={() => navigate("shelf")}>
            My shelf <span className="nav-count">{activeLoans.length}</span>
          </button>
          <button className={page === "cloud" ? "nav-link active" : "nav-link"} onClick={() => navigate("cloud")}>Cloud demo</button>
          <button className={page === "admin" ? "nav-link active" : "nav-link"} onClick={() => navigate("admin")}>Admin</button>
        </nav>
        <button className="profile-button" onClick={() => navigate("shelf")} aria-label={`Open ${reader?.name ?? "reader"}'s shelf`}>
          <span className="avatar">{readerInitials}</span>
          <span className="profile-name">{reader?.name ?? "Reader"}</span>
          <ChevronDown size={15} />
        </button>
      </header>

      <main className="page-wrap">
        {notice && (
          <div className={`notice ${notice.tone}`} role="status">
            {notice.tone === "success" ? <Check size={17} /> : <CircleHelp size={17} />}
            <span>{notice.text}</span>
            <button onClick={() => setNotice(null)} aria-label="Dismiss message"><X size={16} /></button>
          </div>
        )}
        {page === "discover" && (
          <DiscoverPage
            books={filteredBooks}
            totalBooks={books.length}
            query={query}
            category={category}
            activeLoans={activeLoans}
            recommendations={recommendations}
            cloud={cloud}
            busyBook={busyBook}
            onQueryChange={setQuery}
            onCategoryChange={setCategory}
            onBookSelect={setSelectedBook}
            onIssue={handleIssue}
            onShelf={() => navigate("shelf")}
            onCloud={() => navigate("cloud")}
          />
        )}
        {page === "shelf" && (
          <ShelfPage
            reader={reader}
            activeLoans={activeLoans}
            completedLoans={completedLoans}
            busyBook={busyBook}
            onReturn={handleReturn}
            onDiscover={() => navigate("discover")}
          />
        )}
        {page === "cloud" && <CloudPage cloud={cloud} />}
        {page === "admin" && (
          <AdminPage
            books={books}
            editingId={editingId}
            form={adminForm}
            onFormChange={setAdminForm}
            onSubmit={handleAdminSubmit}
            onEdit={startEditing}
            onDelete={handleDelete}
            onCancel={() => {
              setEditingId(null);
              setAdminForm({ title: "", author: "", genre: "Fiction", year: String(new Date().getFullYear()), copies: "2" });
            }}
          />
        )}
      </main>

      <footer className="footer">
        <div className="footer-brand"><span className="brand-mark small"><LibraryBig size={17} /></span><strong>folio</strong></div>
        <span>A little more room for a good story.</span>
        <span className="demo-caption"><span className="status-dot" /> Local demo · No AWS connection</span>
      </footer>

      {selectedBook && (
        <BookDialog
          book={selectedBook}
          busy={busyBook === selectedBook.id}
          onClose={() => setSelectedBook(null)}
          onIssue={() => handleIssue(selectedBook)}
        />
      )}
    </div>
  );
}

function DiscoverPage(props: {
  books: Book[];
  totalBooks: number;
  query: string;
  category: string;
  activeLoans: Loan[];
  recommendations: Book[];
  cloud: CloudOverview | null;
  busyBook: string | null;
  onQueryChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onBookSelect: (book: Book) => void;
  onIssue: (book: Book) => void;
  onShelf: () => void;
  onCloud: () => void;
}) {
  const spotlight = props.recommendations[0] ?? props.books[0];
  const firstLoan = props.activeLoans[0];
  const firstLoanBook = firstLoan
    ? props.books.find((book) => book.id === firstLoan.bookId) ?? previewBook(firstLoan)
    : null;
  return (
    <>
      <section className="welcome-panel">
        <div className="welcome-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> A quieter corner of the internet</div>
          <h1>Find a story<br />that <em>stays</em> with you.</h1>
          <p>Thoughtful reads, ready when you are. Explore the shelves and let your next favorite find you.</p>
          <button className="button button-amber" onClick={() => document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" })}>
            Explore the collection <ArrowRight size={16} />
          </button>
          <div className="reader-note">
            <div className="reader-faces"><span>J</span><span>A</span><span>M</span><span>+</span></div>
            <span><strong>Readers are finding their next read</strong><small>One good book at a time</small></span>
          </div>
        </div>
        <div className="welcome-art" aria-label="A featured book illustration">
          <div className="art-sun" />
          <div className="art-stem stem-one" /><div className="art-stem stem-two" />
          <div className="art-leaf leaf-one" /><div className="art-leaf leaf-two" />
          <div className="art-book">
            <span className="art-book-kicker">A FOLIO PICK</span>
            <span className="art-book-title">The art<br />of slowing<br />down</span>
            <span className="art-book-rule" />
            <span className="art-book-author">A COLLECTION FOR CURIOUS MINDS</span>
          </div>
          <div className="art-stamp"><Sparkles size={14} /><span>MADE FOR<br />YOUR NEXT<br />CHAPTER</span></div>
          <div className="art-caption">a good story<br />is always in season</div>
        </div>
        <div className="hero-bottom-note"><span>01</span><span className="hero-note-line" /><span>YOUR PERSONAL LIBRARY</span></div>
      </section>

      <section className="stats-row" aria-label="Library at a glance">
        <div className="stat-item"><span className="stat-icon blue"><BookOpen size={18} /></span><div><strong>{props.totalBooks}</strong><span>curated titles</span></div></div>
        <div className="stat-item"><span className="stat-icon amber"><Bookmark size={18} /></span><div><strong>{props.activeLoans.length}</strong><span>on your shelf</span></div></div>
        <div className="stat-item"><span className="stat-icon green"><Sparkles size={18} /></span><div><strong>Just for you</strong><span>personalized picks</span></div></div>
        <div className="stat-aside"><span className="status-dot" /> A welcoming space to read at your own pace</div>
      </section>

      <section className="collection-section" id="collection">
        <div className="section-heading">
          <div><div className="section-kicker">THE FOLIO COLLECTION</div><h2>Make room for a new read.</h2><p>Hand-picked books for wherever your curiosity takes you.</p></div>
          <div className="search-box">
            <Search size={17} />
            <input value={props.query} onChange={(event) => props.onQueryChange(event.target.value)} placeholder="Search title, author, or topic" aria-label="Search books" />
            <kbd>⌘ K</kbd>
          </div>
        </div>
        <div className="collection-tools">
          <div className="category-list" role="group" aria-label="Filter by category">
            {categories.map((item) => (
              <button key={item} className={props.category === item ? "category-chip active" : "category-chip"} onClick={() => props.onCategoryChange(item)}>
                {item}
              </button>
            ))}
          </div>
          <span className="result-count"><ListFilter size={15} /> {props.books.length} titles</span>
        </div>
        {props.books.length ? (
          <div className="book-grid">
            {props.books.map((book, index) => (
              <BookCard
                key={book.id}
                book={book}
                index={index}
                busy={props.busyBook === book.id}
                onSelect={() => props.onBookSelect(book)}
                onIssue={() => props.onIssue(book)}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state"><Search size={25} /><strong>No books found</strong><span>Try a different title, author, or category.</span><button className="button button-outline" onClick={() => { props.onQueryChange(""); props.onCategoryChange("All books"); }}>Clear filters</button></div>
        )}
      </section>

      <section className="lower-panels">
        <div className="recommend-panel">
          <div className="panel-icon"><Heart size={17} /></div>
          <div className="section-kicker">A LITTLE NUDGE</div>
          <h3>Your next chapter<br />might be here.</h3>
          <p>Recommendations are shaped by the categories and titles you explore—never by an algorithm you can't see.</p>
          {spotlight && <button className="text-button" onClick={() => props.onBookSelect(spotlight)}>Meet your pick <ArrowRight size={15} /></button>}
          <div className="recommend-spark">✳</div>
        </div>
        <div className="reading-panel">
          <div className="reading-panel-top"><span className="section-kicker">ON YOUR SHELF</span><button className="text-button" onClick={props.onShelf}>View shelf <ArrowRight size={15} /></button></div>
          {firstLoan && firstLoanBook ? (
            <div className="shelf-preview">
              <BookCover book={firstLoanBook} compact />
              <div><strong>{firstLoan.bookTitle}</strong><span>Due {formatDate(firstLoan.dueDate)}</span><div className="reading-progress"><span /></div><small>A few more pages to go</small></div>
              <span className="shelf-bookmark"><Bookmark size={19} fill="currentColor" /></span>
            </div>
          ) : (
            <div className="shelf-empty"><BookOpen size={22} /><span>Your shelf is ready for its first story.</span></div>
          )}
          <div className="reading-note"><span className="quote-mark">“</span><span>There is no friend as loyal as a book.</span><small>— Ernest Hemingway</small></div>
        </div>
        <button className="cloud-peek" onClick={props.onCloud}>
          <span className="cloud-peek-icon"><Cloud size={18} /></span>
          <span><strong>Curious about the cloud?</strong><small>Take a look behind the shelves.</small></span>
          <ArrowRight size={17} />
          <span className="cloud-peek-status"><i /> {props.cloud?.services.length ?? 7} demo services · simulated</span>
        </button>
      </section>
    </>
  );
}

function BookCard({ book, index, busy, onSelect, onIssue }: {
  book: Book;
  index: number;
  busy: boolean;
  onSelect: () => void;
  onIssue: () => void;
}) {
  return (
    <article className={`book-card card-${index % 4}`}>
      <button className="cover-button" onClick={onSelect} aria-label={`View ${book.title}`}>
        <BookCover book={book} />
        {book.label && <span className="cover-label">{book.label}</span>}
        <span className="cover-open"><ArrowRight size={15} /></span>
      </button>
      <div className="book-details">
        <div className="book-meta"><span>{book.genre}</span><span className="rating"><Star size={12} fill="currentColor" /> {book.rating.toFixed(1)}</span></div>
        <button className="book-title" onClick={onSelect}>{book.title}</button>
        <span className="book-author">by {book.author}</span>
        <div className="book-card-bottom">
          <span className={book.availableCopies > 0 ? "availability" : "availability unavailable"}><i />{book.availableCopies > 0 ? `${book.availableCopies} available` : "All borrowed"}</span>
          <button className="issue-icon-button" onClick={onIssue} disabled={busy || book.availableCopies < 1} aria-label={`Borrow ${book.title}`}>
            {busy ? <LoaderCircle size={16} className="spin" /> : <Plus size={17} />}
          </button>
        </div>
      </div>
    </article>
  );
}

function BookCover({ book, compact = false }: { book: Book; compact?: boolean }) {
  const coverClass = `book-cover cover-${book.cover || "default"}${compact ? " compact" : ""}`;
  return (
    <div className={coverClass}>
      <span className="cover-topline">FOLIO <i>EDITION</i></span>
      <span className="cover-orbit" />
      <span className="cover-title">{book.title}</span>
      <span className="cover-decoration" />
      <span className="cover-author">{book.author}</span>
    </div>
  );
}

function ShelfPage({ reader, activeLoans, completedLoans, busyBook, onReturn, onDiscover }: {
  reader: Reader | null;
  activeLoans: Loan[];
  completedLoans: Loan[];
  busyBook: string | null;
  onReturn: (loan: Loan) => void;
  onDiscover: () => void;
}) {
  return (
    <section className="interior-page">
      <div className="interior-heading">
        <div><div className="section-kicker">YOUR READING SPACE</div><h1>A shelf of your own.</h1><p>Welcome back, {reader?.name.split(" ")[0] ?? "reader"}. Here’s where your stories are.</p></div>
        <div className="reader-card"><div className="avatar large">{reader?.name.split(" ").map((part) => part[0]).join("") ?? "MC"}</div><div><strong>{reader?.name ?? "Reader"}</strong><span>{reader?.membership ?? "Folio reader"}</span></div><BookMarked size={22} /></div>
      </div>
      <div className="shelf-summary">
        <div><span className="summary-number">{activeLoans.length.toString().padStart(2, "0")}</span><span>currently reading</span></div>
        <div><span className="summary-number">{completedLoans.length.toString().padStart(2, "0")}</span><span>stories finished</span></div>
        <div><span className="summary-number">{activeLoans.length ? "14" : "—"}</span><span>days per loan</span></div>
        <div className="summary-note"><Sparkles size={17} /><span>Every book you return makes room for a new one.</span></div>
      </div>

      <div className="shelf-section-title"><div><div className="section-kicker">CURRENTLY ON LOAN</div><h2>Your reading list</h2></div><span>{activeLoans.length} {activeLoans.length === 1 ? "book" : "books"}</span></div>
      {activeLoans.length ? (
        <div className="loan-grid">
          {activeLoans.map((loan) => {
            const due = new Date(`${loan.dueDate}T00:00:00`);
            const isOverdue = due < new Date(new Date().toDateString());
            return (
              <article className="loan-card" key={loan.id}>
                <BookCover book={previewBook(loan)} />
                <div className="loan-content">
                  <span className="section-kicker">A GOOD ONE TO KEEP CLOSE</span>
                  <h3>{loan.bookTitle}</h3>
                  <p>Borrowed {formatDate(loan.issueDate)}</p>
                  <span className={isOverdue ? "due-badge overdue" : "due-badge"}>{isOverdue ? "Return overdue" : `Return by ${formatDate(loan.dueDate)}`}</span>
                  <button className="button button-primary return-button" disabled={busyBook === loan.id} onClick={() => onReturn(loan)}>
                    {busyBook === loan.id ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />} Return book
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state shelf-empty-state"><BookOpen size={28} /><strong>Your next story is waiting.</strong><span>Choose a book from the collection to begin.</span><button className="button button-primary" onClick={onDiscover}>Browse the collection <ArrowRight size={16} /></button></div>
      )}

      <div className="shelf-section-title history-title"><div><div className="section-kicker">THE STORIES THAT STAY</div><h2>Reading history</h2></div><span>{completedLoans.length} returned</span></div>
      {completedLoans.length ? (
        <div className="history-list">
          {completedLoans.map((loan) => (
            <div className="history-row" key={loan.id}>
              <span className="history-check"><Check size={14} /></span>
              <div><strong>{loan.bookTitle}</strong><span>Returned {formatDate(loan.returnDate ?? loan.dueDate)}</span></div>
              <span className="history-status">Finished</span>
            </div>
          ))}
        </div>
      ) : <p className="muted-copy">Your finished reads will find a home here.</p>}
    </section>
  );
}

function CloudPage({ cloud }: { cloud: CloudOverview | null }) {
  if (!cloud) return <div className="empty-state"><Cloud size={24} /><strong>Cloud demo data is unavailable.</strong><span>Check that the local API is running.</span></div>;
  return (
    <section className="interior-page cloud-page">
      <div className="cloud-heading">
        <div>
          <div className="section-kicker">THE SHELVES, BEHIND THE SCENES</div>
          <h1>A little cloud, <em>made visible.</em></h1>
          <p>This project’s AWS architecture, represented with local demo data. No cloud account or AWS calls are involved.</p>
        </div>
        <div className="cloud-demo-badge"><span className="cloud-pulse" /><div><strong>DEMO ENVIRONMENT</strong><small>All services are simulated</small></div></div>
      </div>

      <div className="cloud-metrics">
        {cloud.metrics.map((metric, index) => (
          <article className="metric-card" key={metric.label}>
            <span className="section-kicker">{metric.label}</span>
            <strong>{metric.value}</strong>
            <span className={`metric-change ${index === 2 ? "down" : ""}`}>{index === 2 ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}{metric.change === "sample" ? "illustrative sample" : metric.change}</span>
            <div className={`metric-sparkline spark-${index}`}><i /><i /><i /><i /><i /><i /><i /></div>
          </article>
        ))}
      </div>

      <div className="cloud-content-grid">
        <div className="cloud-services-panel">
          <div className="panel-heading"><div><div className="section-kicker">REFERENCE ARCHITECTURE</div><h2>Seven services, one library.</h2></div><span className="simulated-tag"><i /> SIMULATED</span></div>
          <div className="cloud-service-list">
            {cloud.services.map((service) => {
              const Icon = cloudIcons[service.icon as keyof typeof cloudIcons] ?? Cloud;
              return (
                <article className="cloud-service" key={service.id}>
                  <span className={`service-icon service-${service.group.toLowerCase()}`}><Icon size={18} /></span>
                  <div className="service-info"><div><strong>{service.name}</strong><span>{service.group}</span></div><p>{service.description}</p><small>Mock: <code>{service.mockFile}</code></small></div>
                  <span className={`service-status ${service.status === "Simulated" ? "status-simulated" : "status-json"}`}>{service.status}</span>
                </article>
              );
            })}
          </div>
        </div>

        <aside className="cloud-side-column">
          <div className="architecture-card">
            <div className="section-kicker">HOW A REQUEST FLOWS</div>
            <h3>From reader to story.</h3>
            <div className="flow-list">
              {cloud.architecture.map((step, index) => <div className="flow-step" key={step}><span>{String(index + 1).padStart(2, "0")}</span><strong>{step}</strong>{index < cloud.architecture.length - 1 && <i />}</div>)}
            </div>
            <div className="architecture-note"><ShieldCheck size={16} /><span>Private data tier shown as a design reference, not a deployed network.</span></div>
          </div>
          <div className="logs-card">
            <div className="logs-heading"><div><div className="section-kicker">SAMPLE ACTIVITY</div><h3>Recent events</h3></div><Activity size={17} /></div>
            {cloud.logs.map((log, index) => <div className="log-row" key={`${log.time}-${index}`}><span className="log-time">{log.time}</span><span className={`log-level ${log.level.toLowerCase()}`}>{log.level}</span><span>{log.message}</span></div>)}
          </div>
        </aside>
      </div>
      <div className="cloud-footnote"><CircleHelp size={16} /><span>IAM, Internet Gateway, and Security Groups appear in the report’s architecture notes. They’re represented as reference configuration only—not as separate live services.</span></div>
    </section>
  );
}

function AdminPage(props: {
  books: Book[];
  editingId: string | null;
  form: { title: string; author: string; genre: string; year: string; copies: string };
  onFormChange: (form: { title: string; author: string; genre: string; year: string; copies: string }) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onEdit: (book: Book) => void;
  onDelete: (book: Book) => void;
  onCancel: () => void;
}) {
  const genres = ["Fiction", "Personal growth", "Science fiction", "Memoir", "Design", "Nature", "Creativity"];
  return (
    <section className="interior-page admin-page">
      <div className="interior-heading">
        <div><div className="section-kicker">THE READING ROOM, MANAGED</div><h1>Keep the shelves in order.</h1><p>Add, update, and remove titles from the local demo catalog.</p></div>
        <div className="admin-note"><ShieldCheck size={19} /><span>Demo admin tools<br /><small>Changes are stored in local JSON files.</small></span></div>
      </div>
      <div className="admin-layout">
        <form className="admin-form" onSubmit={props.onSubmit}>
          <div className="section-kicker">{props.editingId ? "UPDATE A TITLE" : "ADD TO THE COLLECTION"}</div>
          <h2>{props.editingId ? "Edit book details" : "A new story belongs here."}</h2>
          <label>Book title<input required value={props.form.title} onChange={(event) => props.onFormChange({ ...props.form, title: event.target.value })} placeholder="e.g. The Book of Delights" /></label>
          <label>Author<input required value={props.form.author} onChange={(event) => props.onFormChange({ ...props.form, author: event.target.value })} placeholder="Author name" /></label>
          <div className="form-row">
            <label>Category<select value={props.form.genre} onChange={(event) => props.onFormChange({ ...props.form, genre: event.target.value })}>{genres.map((genre) => <option key={genre}>{genre}</option>)}</select></label>
            <label>Year<input type="number" min="0" max="2100" value={props.form.year} onChange={(event) => props.onFormChange({ ...props.form, year: event.target.value })} /></label>
          </div>
          <label>Total copies<input type="number" min="0" value={props.form.copies} onChange={(event) => props.onFormChange({ ...props.form, copies: event.target.value })} /></label>
          <div className="admin-form-actions">
            <button type="submit" className="button button-primary">{props.editingId ? <Check size={15} /> : <Plus size={16} />}{props.editingId ? "Save changes" : "Add book"}</button>
            {props.editingId && <button type="button" className="button button-outline" onClick={props.onCancel}>Cancel</button>}
          </div>
        </form>
        <div className="admin-catalog">
          <div className="admin-list-heading"><div><div className="section-kicker">CURRENT CATALOG</div><h2>{props.books.length} titles</h2></div><Grid2X2 size={20} /></div>
          {props.books.map((book) => (
            <div className="admin-book-row" key={book.id}>
              <BookCover book={book} compact />
              <div className="admin-book-info"><strong>{book.title}</strong><span>{book.author} · {book.genre}</span><small>{book.availableCopies} of {book.copies} available</small></div>
              <button className="icon-action" onClick={() => props.onEdit(book)} aria-label={`Edit ${book.title}`}>Edit</button>
              <button className="icon-action danger-action" onClick={() => props.onDelete(book)} aria-label={`Remove ${book.title}`}><X size={15} /></button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function BookDialog({ book, busy, onClose, onIssue }: { book: Book; busy: boolean; onClose: () => void; onIssue: () => void }) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="book-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="modal-close" onClick={onClose} aria-label="Close book details"><X size={19} /></button>
        <BookCover book={book} />
        <div className="modal-book-copy">
          <div className="book-meta"><span>{book.genre}</span><span className="rating"><Star size={12} fill="currentColor" /> {book.rating.toFixed(1)}</span></div>
          <h2 id="modal-title">{book.title}</h2>
          <span className="book-author">by {book.author} · {book.year}</span>
          <p>{book.description}</p>
          <span className={book.availableCopies > 0 ? "availability" : "availability unavailable"}><i />{book.availableCopies > 0 ? `${book.availableCopies} of ${book.copies} copies available` : "All copies are currently borrowed"}</span>
          <button className="button button-amber modal-issue" onClick={onIssue} disabled={busy || book.availableCopies < 1}>
            {busy ? <LoaderCircle size={16} className="spin" /> : <BookOpen size={16} />}
            {busy ? "Adding to your shelf…" : "Borrow this book"}
          </button>
          <small className="modal-footnote">14-day loan · Return anytime from My shelf</small>
        </div>
      </section>
    </div>
  );
}

function previewBook(loan: Loan): Book {
  return {
    id: loan.bookId, title: loan.bookTitle, author: loan.borrowerName, genre: "From your shelf",
    description: "", year: 2025, rating: 4.8, copies: 1, availableCopies: 0,
    cover: loan.bookId === "book-001" ? "midnight" : loan.bookId === "book-002" ? "habits" : "hmart",
  };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default App;
