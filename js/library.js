/* js/library.js — Firebase Digital Library + Stitch UI Integration */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, doc, updateDoc, serverTimestamp, writeBatch } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCm__tUZQ306quXAW6vbN7PsGGtYuttLik",
  authDomain: "bccl-ems-1826f.firebaseapp.com",
  projectId: "bccl-ems-1826f",
  storageBucket: "bccl-ems-1826f.firebasestorage.app",
  messagingSenderId: "863769805844",
  appId: "1:863769805844:web:cb2fb02b61c9d0c46e9301"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// State
const isLoggedIn = sessionStorage.getItem("isLoggedIn") === "true";
const userRole = isLoggedIn ? sessionStorage.getItem("userRole") : null;
const userName = isLoggedIn ? sessionStorage.getItem("userName") : null;
const userID = isLoggedIn ? sessionStorage.getItem("userID") : null;

const initialBooks = [
    { cat: "Common", title: "Higher Engineering Mathematics", author: "B.S. Grewal" },
    { cat: "CSE", title: "Let Us C", author: "Yashavant Kanetkar" },
    { cat: "CSE", title: "Introduction to Algorithms (CLRS)", author: "Cormen, Leiserson, Rivest" },
    { cat: "CSE", title: "Fundamentals of Data Structures", author: "Ellis Horowitz & Sartaj Sahni" },
    { cat: "CSE", title: "Operating System Concepts", author: "Abraham Silberschatz & Galvin" },
    { cat: "CSE", title: "Database System Concepts", author: "Henry F. Korth & S. Sudarshan" },
    { cat: "CSE", title: "Data Communications and Networking", author: "Behrouz A. Forouzan" },
    { cat: "CSE", title: "Digital Logic & Computer Design", author: "M. Morris Mano" },
    { cat: "CSE", title: "Computer System Architecture", author: "M. Morris Mano" },
    { cat: "CSE", title: "Introduction to Automata Theory", author: "Hopcroft & Ullman" },
    { cat: "CSE", title: "Software Engineering", author: "Roger S. Pressman" },
    { cat: "CSE", title: "Discrete Mathematics & Applications", author: "Kenneth H. Rosen" },
    { cat: "EE", title: "Engineering Circuit Analysis", author: "Hayt, Kemmerly & Durbin" },
    { cat: "EE", title: "Electrical Machinery", author: "P.S. Bimbhra" },
    { cat: "EE", title: "Modern Power System Analysis", author: "D.P. Kothari & I.J. Nagrath" },
    { cat: "EE", title: "Control Systems Engineering", author: "I.J. Nagrath & M. Gopal" },
    { cat: "EE", title: "Electronic Devices and Circuit Theory", author: "Robert L. Boylestad" },
    { cat: "EE", title: "Signals and Systems", author: "Alan V. Oppenheim" },
    { cat: "EE", title: "Power Electronics", author: "P.S. Bimbhra" },
    { cat: "EE", title: "Engineering Electromagnetics", author: "William H. Hayt" },
    { cat: "EE", title: "Modern Digital Electronics", author: "R.P. Jain" },
    { cat: "EE", title: "Electrical Measurements", author: "A.K. Sawhney" }
];

window.onload = function() {
    const msg = document.getElementById('welcomeMsg');
    if (!isLoggedIn) {
        if (msg) msg.innerHTML = `Please <a href="login.html" class="underline font-semibold text-primary">sign in</a> to issue books from the library.`;
    } else {
        if (msg) msg.innerText = `Signed in as ${userName} (${userRole})`;
        if (userRole === 'admin' || userRole === 'teacher') {
            const btn = document.getElementById('seedBtn');
            if (btn) btn.style.display = 'inline-flex';
        }
    }

    fetchBooks();
    fetchLibraryNotices();
};

window.seedDatabase = async function() {
    if (userRole !== 'admin' && userRole !== 'teacher') {
        alert("⛔ Only faculty or admins can initialize the library database.");
        return;
    }
    if (!confirm("⚠️ This will upload 22 books to the database. Do this only ONCE. Proceed?")) return;

    const batch = writeBatch(db);
    initialBooks.forEach(book => {
        const docRef = doc(collection(db, "library_books"));
        batch.set(docRef, {
            ...book,
            status: "available",
            issuedTo: null,
            issuedDate: null,
            timestamp: serverTimestamp()
        });
    });

    try {
        await batch.commit();
        alert("✅ Database populated successfully!");
        document.getElementById('seedBtn').style.display = 'none';
    } catch (e) {
        alert("Error: " + e.message);
    }
};

function fetchBooks() {
    const q = query(collection(db, "library_books"), orderBy("cat", "asc"));

    onSnapshot(q, (snapshot) => {
        const tbody = document.getElementById('bookTableBody');
        if (!tbody) return;

        if (snapshot.empty) {
            tbody.innerHTML = `<tr><td colspan="5" class="px-4 py-8 text-center text-on-surface-variant">No books found in database.</td></tr>`;
            return;
        }

        tbody.innerHTML = "";

        snapshot.forEach(docSnap => {
            const b = docSnap.data();
            const id = docSnap.id;
            const borrowerName = b.issuedToName || "Unknown";

            const tr = document.createElement('tr');
            tr.className = 'hover:bg-surface-container-low/50';
            tr.dataset.cat = b.cat || '';

            const tdCat = document.createElement('td');
            tdCat.className = 'px-4 py-3';
            const catSpan = document.createElement('span');
            catSpan.className = 'inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container-low text-primary font-label text-label-sm';
            catSpan.textContent = b.cat || "General";
            tdCat.appendChild(catSpan);

            const tdTitle = document.createElement('td');
            tdTitle.className = 'px-4 py-3 font-body text-body-md font-semibold text-on-surface';
            tdTitle.textContent = b.title || "Untitled";

            const tdAuthor = document.createElement('td');
            tdAuthor.className = 'px-4 py-3 font-body text-body-md text-on-surface-variant';
            tdAuthor.textContent = b.author || "-";

            const tdStatus = document.createElement('td');
            tdStatus.className = 'px-4 py-3';
            const badge = document.createElement('span');
            if (b.status === "issued") {
                badge.className = 'inline-flex items-center px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-label-sm';
                badge.title = `Issued to ${borrowerName}`;
                badge.textContent = 'Issued';
            } else {
                badge.className = 'inline-flex items-center px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm';
                badge.textContent = 'Available';
            }
            tdStatus.appendChild(badge);

            const tdAction = document.createElement('td');
            tdAction.className = 'px-4 py-3 text-right';

            if (b.status === "issued") {
                if (userRole === 'teacher' || userRole === 'admin') {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'px-3 py-1.5 rounded bg-warning-container text-on-warning-container hover:opacity-90 font-label text-label-sm cursor-pointer';
                    btn.textContent = 'Return';
                    btn.addEventListener('click', () => window.returnBook(id, b.title || "Book", borrowerName));
                    tdAction.appendChild(btn);
                } else {
                    const span = document.createElement('span');
                    span.className = 'font-body text-body-sm text-outline';
                    span.textContent = 'Checked Out';
                    tdAction.appendChild(span);
                }
            } else {
                if (isLoggedIn && userRole) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'px-3 py-1.5 rounded bg-secondary text-on-secondary hover:bg-primary font-label text-label-sm transition-colors cursor-pointer';
                    btn.textContent = 'Issue';
                    btn.addEventListener('click', () => window.issueBook(id, b.title || "Book"));
                    tdAction.appendChild(btn);
                } else {
                    const span = document.createElement('span');
                    span.className = 'font-body text-body-sm text-outline';
                    span.textContent = 'Login to Issue';
                    tdAction.appendChild(span);
                }
            }

            tr.appendChild(tdCat);
            tr.appendChild(tdTitle);
            tr.appendChild(tdAuthor);
            tr.appendChild(tdStatus);
            tr.appendChild(tdAction);
            tbody.appendChild(tr);
        });

        window.filterBooks();
    }, (error) => {
        console.error("Error loading books:", error);
        const tbody = document.getElementById('bookTableBody');
        if (tbody) {
            tbody.innerHTML = `<tr><td colspan="5" class="px-4 py-8 text-center text-error">Failed to load library database. Please check your connection.</td></tr>`;
        }
    });
}

function fetchLibraryNotices() {
    const q = query(collection(db, "uploads"), orderBy("timestamp", "desc"));

    onSnapshot(q, (snapshot) => {
        const container = document.getElementById('noticeContainer');
        if (!container) return;
        container.innerHTML = "";

        let count = 0;
        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            if (data.category === 'library_notice') {
                count++;
                const time = (data.timestamp && typeof data.timestamp.toDate === 'function')
                    ? data.timestamp.toDate().toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: 'numeric' })
                    : 'Just now';

                const noticeDiv = document.createElement('div');
                noticeDiv.className = 'p-3 rounded bg-surface border border-outline-variant flex flex-col gap-1';

                const h5 = document.createElement('h5');
                h5.className = 'font-title text-body-md font-semibold text-on-surface';
                h5.textContent = data.title || "Library Notice";

                const small = document.createElement('small');
                small.className = 'font-mono text-body-sm text-outline';
                small.textContent = time;

                const p = document.createElement('p');
                p.className = 'font-body text-body-sm text-on-surface-variant';
                p.textContent = data.desc || "";

                noticeDiv.appendChild(h5);
                noticeDiv.appendChild(small);
                noticeDiv.appendChild(p);
                container.appendChild(noticeDiv);
            }
        });

        if (count === 0) container.innerHTML = "<p class='text-body-sm text-on-surface-variant text-center py-4'>No recent activity.</p>";
    }, (error) => {
        console.error("Error loading library notices:", error);
        const container = document.getElementById('noticeContainer');
        if (container) {
            container.innerHTML = "<p class='text-body-sm text-error text-center py-4'>Unable to load library notices.</p>";
        }
    });
}

window.issueBook = async function(bookId, bookTitle) {
    if (!isLoggedIn || !userRole) {
        alert("Please log in first to issue a book.");
        return;
    }
    if (!confirm(`Confirm issue for "${bookTitle}"?`)) return;

    try {
        const bookRef = doc(db, "library_books", bookId);
        await updateDoc(bookRef, {
            status: "issued",
            issuedTo: userID,
            issuedToName: userName,
            issuedDate: serverTimestamp()
        });
        alert("✅ Book Issued Successfully!");
    } catch (e) {
        alert("Error: " + e.message);
    }
};

window.returnBook = async function(bookId, bookTitle, studentName) {
    if (userRole !== 'teacher' && userRole !== 'admin') {
        alert("⛔ Only faculty or admins can mark a book as returned.");
        return;
    }
    if (!confirm(`Mark "${bookTitle}" as returned by ${studentName}?`)) return;

    try {
        const bookRef = doc(db, "library_books", bookId);
        await updateDoc(bookRef, {
            status: "available",
            issuedTo: null,
            issuedToName: null,
            issuedDate: null
        });

        await addDoc(collection(db, "uploads"), {
            title: "📖 Book Returned",
            category: "library_notice",
            desc: `"${bookTitle}" was returned by ${studentName}.`,
            author: "System",
            timestamp: serverTimestamp()
        });

        alert("✅ Book Returned & Logged!");
    } catch (e) {
        alert("Error: " + e.message);
    }
};

window.filterBooks = function() {
    const searchEl = document.getElementById('bookSearch');
    const term = searchEl ? searchEl.value.toLowerCase() : '';
    const selectedCat = document.querySelector('input[name="bookCat"]:checked')?.value || 'all';
    const rows = document.querySelectorAll('#bookTableBody tr');

    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        const cat = row.dataset.cat || '';
        const matchSearch = !term || text.includes(term);
        const matchCat = selectedCat === 'all' || cat === selectedCat;
        row.style.display = (matchSearch && matchCat) ? '' : 'none';
    });
};

window.resetBookFilters = function() {
    const searchEl = document.getElementById('bookSearch');
    if (searchEl) searchEl.value = '';
    const allRadio = document.querySelector('input[name="bookCat"][value="all"]');
    if (allRadio) allRadio.checked = true;
    window.filterBooks();
};

window.switchLibTab = function(tabName, clickedBtn) {
    document.querySelectorAll('.lib-tab').forEach(btn => {
        const active = btn === clickedBtn;
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.classList.toggle('border-secondary', active);
        btn.classList.toggle('text-secondary', active);
        btn.classList.toggle('border-transparent', !active);
        btn.classList.toggle('text-on-surface-variant', !active);
    });

    ['books', 'notes', 'pyqs'].forEach(id => {
        const panel = document.getElementById(`panel-${id}`);
        if (!panel) return;
        if (id === tabName) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
    });
};
