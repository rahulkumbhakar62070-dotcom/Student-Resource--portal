/* js/dashboard.js — Firebase Firestore + Stitch Dashboard Integration */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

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
const storage = getStorage(app);

// State
const userRole = sessionStorage.getItem("userRole");
const userName = sessionStorage.getItem("userName");
const userID = sessionStorage.getItem("userID");
let allUploads = [];
let currentModalCategory = null;

const CATEGORIES = ['note', 'ebook', 'pyq', 'notice', 'assignment', 'result', 'announcement'];

function generateInitialsAvatar(name) {
    const clean = (name || "U").replace(/^Prof\.\s*/i, "").replace(/\(Admin\)/i, "").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const initials = parts.length >= 2
        ? (parts[0][0] + parts[1][0]).toUpperCase()
        : (clean.slice(0, 2) || "U").toUpperCase();

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <rect width="120" height="120" rx="60" fill="#0B2854"/>
        <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Mulish, Arial, sans-serif" font-size="44" font-weight="700">${initials}</text>
    </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function formatDate(ts) {
    try {
        if (ts && typeof ts.toDate === 'function') {
            return ts.toDate().toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: 'numeric' });
        }
        if (ts) {
            const d = new Date(ts);
            if (!isNaN(d.getTime())) return d.toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: 'numeric' });
        }
    } catch (_) {}
    return "Recent";
}

function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Failed to read file."));
        reader.readAsDataURL(file);
    });
}

function enforceDashboardRole() {
    const path = window.location.pathname.replace(/\\/g, '/').toLowerCase();
    if (path.endsWith('/admin.html') && userRole !== 'admin') {
        window.location.href = `${userRole}.html`;
        return false;
    }
    if (path.endsWith('/teacher.html') && userRole !== 'teacher' && userRole !== 'admin') {
        window.location.href = `${userRole}.html`;
        return false;
    }
    return true;
}

/* --- INIT --- */
window.onload = function() {
    if (sessionStorage.getItem("isLoggedIn") !== "true" || !userRole) {
        window.location.href = "../../login.html";
        return;
    }

    if (!enforceDashboardRole()) return;

    const avatarUrl = generateInitialsAvatar(userName);
    ['profileImg', 'headerAvatarImg', 'bannerAvatarImg'].forEach(id => {
        const img = document.getElementById(id);
        if (img) img.src = avatarUrl;
    });

    const pName = document.getElementById('profileName');
    const pID = document.getElementById('profileID');
    const wName = document.getElementById('welcomeName');
    if (pName) pName.innerText = userName || "User";
    if (wName) wName.innerText = `Welcome back, ${userName || "User"}!`;
    if (pID) pID.innerText = (userRole === 'student' ? "Reg. No: " : "ID: ") + (userID || "");

    const upSelect = document.getElementById('upCategory');
    if (upSelect) {
        const annOpt = upSelect.querySelector('option[value="announcement"]');
        if (annOpt && userRole !== 'admin') {
            annOpt.remove();
        }
    }

    setupSearchLogic();
    setupCategoryListener();
    setupInlineForms();
    setupAdminTableFilter();
    fetchData();
};

/* --- FETCH & RENDER DATA --- */
function fetchData() {
    const q = query(collection(db, "uploads"), orderBy("timestamp", "desc"));

    onSnapshot(q, (snapshot) => {
        allUploads = [];
        snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            data.id = docSnap.id;
            allUploads.push(data);
        });

        updateKPIs();
        const searchTerm = (document.getElementById('universalSearch')?.value || "").trim().toLowerCase();
        renderMiniWindows(searchTerm);
        renderAdminTable(searchTerm);
        renderRecentActivities();

        const viewModal = document.getElementById('viewModal');
        if (viewModal && viewModal.classList.contains('active') && currentModalCategory) {
            window.openModal(currentModalCategory);
        }
    }, (error) => {
        console.error("Error fetching uploads:", error);
        CATEGORIES.forEach(c => {
            const el = document.getElementById(`mini_${c}s`);
            if (el) el.innerHTML = `<p class="empty_text">Unable to load data. Check connection.</p>`;
        });
    });
}

function updateKPIs() {
    const countBy = (cats) => allUploads.filter(i => cats.includes(i.category)).length;
    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
    };
    set('kpiNotesCount', countBy(['note', 'ebook']));
    set('kpiPyqCount', countBy(['pyq']));
    set('kpiAssignCount', countBy(['assignment']));
    set('kpiNoticeCount', countBy(['notice', 'announcement']));
    set('kpiResultCount', countBy(['result']));
    set('kpiTotalUploads', allUploads.length);
}

function renderMiniWindows(searchTerm = "") {
    CATEGORIES.forEach(cat => {
        const miniContainer = document.getElementById(`mini_${cat}s`);
        if (!miniContainer) return;
        miniContainer.innerHTML = '';

        const matches = allUploads.filter(item => {
            if (item.category !== cat) return false;
            if (!searchTerm) return true;
            const hay = `${item.title || ""} ${item.desc || ""} ${item.author || ""}`.toLowerCase();
            return hay.includes(searchTerm);
        });

        if (matches.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'empty_text';
            empty.textContent = searchTerm ? 'No matching items.' : 'No items uploaded yet.';
            miniContainer.appendChild(empty);
            return;
        }

        matches.slice(0, 4).forEach(item => {
            const div = document.createElement('div');
            div.className = 'list_item';
            div.addEventListener('click', () => window.openModal(cat));

            const info = document.createElement('div');
            info.className = 'min-w-0';

            const h4 = document.createElement('h4');
            h4.className = 'truncate';
            h4.textContent = item.title || "Untitled";

            const span = document.createElement('span');
            span.textContent = `${item.author || "Staff"} • ${formatDate(item.timestamp)}`;

            info.appendChild(h4);
            info.appendChild(span);

            const arrow = document.createElement('span');
            arrow.className = 'material-symbols-outlined text-secondary text-title-md shrink-0';
            arrow.textContent = (item.url || item.file_url) ? 'download' : 'chevron_right';

            div.appendChild(info);
            div.appendChild(arrow);
            miniContainer.appendChild(div);
        });
    });
}

function renderRecentActivities() {
    const container = document.getElementById('recentActivitiesFeed');
    if (!container) return;
    container.innerHTML = '';

    if (allUploads.length === 0) {
        container.innerHTML = '<p class="empty_text">No recent activity found.</p>';
        return;
    }

    allUploads.slice(0, 4).forEach(item => {
        const row = document.createElement('div');
        row.className = 'py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-surface/60 px-2 rounded';
        row.addEventListener('click', () => window.openModal(item.category));

        const left = document.createElement('div');
        left.className = 'flex items-center gap-3 min-w-0';

        const iconBox = document.createElement('span');
        iconBox.className = 'w-9 h-9 rounded bg-surface-container-low text-secondary flex items-center justify-center shrink-0';
        const icon = document.createElement('span');
        icon.className = 'material-symbols-outlined text-title-lg';
        icon.textContent = item.category === 'announcement' ? 'campaign' : (item.category === 'assignment' ? 'assignment' : 'description');
        iconBox.appendChild(icon);

        const textDiv = document.createElement('div');
        textDiv.className = 'min-w-0';
        const h3 = document.createElement('h3');
        h3.className = 'font-title text-body-md font-semibold text-on-surface truncate';
        h3.textContent = item.title || 'Untitled';
        const p = document.createElement('p');
        p.className = 'font-mono text-body-sm text-on-surface-variant tabular-nums';
        p.textContent = `${formatDate(item.timestamp)} • ${item.author || 'Staff'}`;

        textDiv.appendChild(h3);
        textDiv.appendChild(p);
        left.appendChild(iconBox);
        left.appendChild(textDiv);

        const badge = document.createElement('span');
        badge.className = 'inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm uppercase shrink-0';
        badge.textContent = item.category || 'item';

        row.appendChild(left);
        row.appendChild(badge);
        container.appendChild(row);
    });
}

function renderAdminTable(searchTerm = "") {
    const tbody = document.getElementById('adminResourceTableBody');
    if (!tbody) return;

    const filterCat = document.getElementById('categoryFilter')?.value || 'all';
    const rows = allUploads.filter(item => {
        if (filterCat !== 'all' && item.category !== filterCat) return false;
        if (!searchTerm) return true;
        return `${item.title || ""} ${item.author || ""} ${item.category || ""}`.toLowerCase().includes(searchTerm);
    });

    tbody.innerHTML = '';
    if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="px-4 py-8 text-center text-on-surface-variant">No matching resources found.</td></tr>`;
        return;
    }

    rows.slice(0, 15).forEach(item => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-surface-container-low/50';

        const tdTitle = document.createElement('td');
        tdTitle.className = 'px-4 py-3 font-body text-body-md text-on-surface font-semibold';
        tdTitle.textContent = item.title || 'Untitled';

        const tdCat = document.createElement('td');
        tdCat.className = 'px-4 py-3';
        const pill = document.createElement('span');
        pill.className = 'inline-flex items-center px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm uppercase';
        pill.textContent = item.category || 'item';
        tdCat.appendChild(pill);

        const tdAuthor = document.createElement('td');
        tdAuthor.className = 'px-4 py-3 font-body text-body-md text-on-surface-variant';
        tdAuthor.textContent = item.author || 'Staff';

        const tdDate = document.createElement('td');
        tdDate.className = 'px-4 py-3 font-mono text-mono-md text-on-surface-variant tabular-nums';
        tdDate.textContent = formatDate(item.timestamp);

        const tdAction = document.createElement('td');
        tdAction.className = 'px-4 py-3 text-right whitespace-nowrap';

        const fileUrl = item.url || item.file_url || '';
        if (fileUrl) {
            const dl = document.createElement('a');
            dl.href = fileUrl;
            dl.className = 'action_btn_dl';
            if (fileUrl.startsWith('data:')) {
                dl.download = (item.title || 'resource').replace(/[^a-z0-9._-]+/gi, '_');
                dl.textContent = 'Download';
            } else {
                dl.target = '_blank';
                dl.rel = 'noopener noreferrer';
                dl.textContent = 'Open';
            }
            tdAction.appendChild(dl);
        }

        if (userRole === 'admin' || (userRole === 'teacher' && item.author === userName)) {
            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'delete_btn';
            del.textContent = 'Delete';
            del.addEventListener('click', () => window.deleteItem(item.id, item.fileRef || '', item.author));
            tdAction.appendChild(del);
        }

        tr.appendChild(tdTitle);
        tr.appendChild(tdCat);
        tr.appendChild(tdAuthor);
        tr.appendChild(tdDate);
        tr.appendChild(tdAction);
        tbody.appendChild(tr);
    });
}

function setupAdminTableFilter() {
    document.getElementById('categoryFilter')?.addEventListener('change', () => {
        const term = (document.getElementById('universalSearch')?.value || "").trim().toLowerCase();
        renderAdminTable(term);
    });
}

/* --- UPLOAD LOGIC --- */
window.openUploadModal = function(preselectedCategory) {
    if (userRole !== 'admin' && userRole !== 'teacher') {
        alert("⛔ Only faculty and admins can upload materials.");
        return;
    }
    const modal = document.getElementById('uploadModal');
    const catSelect = document.getElementById('upCategory');
    if (preselectedCategory && catSelect) {
        const opt = catSelect.querySelector(`option[value="${preselectedCategory}"]`);
        if (opt) {
            catSelect.value = preselectedCategory;
            catSelect.dispatchEvent(new Event('change'));
        }
    }
    if (modal) modal.classList.add('active');
};

async function uploadSelectedFile(file) {
    try {
        const storageRef = ref(storage, `uploads/${Date.now()}_${file.name}`);
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);
        return { url: downloadURL, fileRef: snapshot.ref.fullPath };
    } catch (storageErr) {
        console.warn("Firebase Storage unavailable, using inline fallback:", storageErr);
        if (file.size <= 700 * 1024) {
            const dataUrl = await readFileAsDataURL(file);
            return { url: dataUrl, fileRef: "" };
        }
        throw new Error("Cloud file storage is not enabled for large files (>700 KB). Please paste a Google Drive or external file link instead.");
    }
}

async function handlePublish({ title, category, desc, file, externalUrl, submitBtn, resetFn }) {
    if (userRole !== 'admin' && userRole !== 'teacher') {
        alert("⛔ Unauthorized action.");
        return;
    }
    if (category === 'announcement' && userRole !== 'admin') {
        alert("⛔ Access Denied: Only System Admins can post public announcements.");
        return;
    }

    const originalHTML = submitBtn.innerHTML;
    submitBtn.innerText = "Publishing...";
    submitBtn.disabled = true;

    try {
        let downloadURL = externalUrl || "";
        let fileRefPath = "";

        if (file) {
            const uploaded = await uploadSelectedFile(file);
            downloadURL = uploaded.url;
            fileRefPath = uploaded.fileRef;
        } else if ((category === 'note' || category === 'ebook') && !externalUrl) {
            throw new Error("Please attach a file or paste a Google Drive / PDF link for Notes & E-Books.");
        }

        await addDoc(collection(db, "uploads"), {
            title,
            category,
            desc,
            url: downloadURL,
            fileRef: fileRefPath,
            author: userName,
            timestamp: serverTimestamp()
        });

        alert("✅ Published Successfully!");
        window.closeModal();
        if (resetFn) resetFn();
    } catch (error) {
        console.error(error);
        alert("Error: " + error.message);
    } finally {
        submitBtn.innerHTML = originalHTML;
        submitBtn.disabled = false;
    }
}

document.getElementById('uploadForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]') || e.target.querySelector('button');
    await handlePublish({
        title: document.getElementById('upTitle').value.trim(),
        category: document.getElementById('upCategory').value,
        desc: document.getElementById('upDesc').value.trim(),
        file: document.getElementById('upFile')?.files[0],
        externalUrl: document.getElementById('upFileUrl')?.value.trim() || "",
        submitBtn: btn,
        resetFn: () => {
            e.target.reset();
            document.getElementById('upCategory')?.dispatchEvent(new Event('change'));
        }
    });
});

function setupInlineForms() {
    document.getElementById('inlineUploadForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        await handlePublish({
            title: document.getElementById('inlineUpTitle').value.trim(),
            category: document.getElementById('inlineUpCategory').value,
            desc: document.getElementById('inlineUpDesc').value.trim(),
            file: document.getElementById('inlineUpFile')?.files[0],
            externalUrl: document.getElementById('inlineUpUrl')?.value.trim() || "",
            submitBtn: btn,
            resetFn: () => e.target.reset()
        });
    });

    document.getElementById('inlineNoticeForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        const catEl = document.getElementById('inlineNoticeCategory');
        await handlePublish({
            title: document.getElementById('inlineNoticeTitle').value.trim(),
            category: catEl ? catEl.value : 'notice',
            desc: document.getElementById('inlineNoticeDesc').value.trim(),
            file: null,
            externalUrl: "",
            submitBtn: btn,
            resetFn: () => e.target.reset()
        });
    });
}

/* --- DELETE LOGIC --- */
window.deleteItem = async function(docId, fileRefPath, itemAuthor) {
    const canDelete = userRole === 'admin' || (userRole === 'teacher' && itemAuthor === userName);
    if (!canDelete) {
        alert("⛔ Unauthorized action!");
        return;
    }
    if (!confirm("Delete this item?")) return;

    try {
        await deleteDoc(doc(db, "uploads", docId));
        if (fileRefPath) {
            try {
                await deleteObject(ref(storage, fileRefPath));
            } catch (storageErr) {
                console.warn("Could not remove storage file:", storageErr);
            }
        }
        alert("Deleted successfully.");
    } catch (error) {
        alert("Error: " + error.message);
    }
};

/* --- MODAL VIEW --- */
window.openModal = function(category) {
    currentModalCategory = category;
    const modal = document.getElementById('viewModal');
    const modalTitle = document.getElementById('modalTitle');
    const tableBody = document.getElementById('modalTableBody');
    if (!modal || !tableBody) return;

    if (modalTitle) modalTitle.innerText = category.toUpperCase() + " — Resources";
    modal.classList.add('active');
    tableBody.innerHTML = "";

    const filtered = allUploads.filter(item => item.category === category);
    if (filtered.length === 0) {
        const emptyRow = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 4;
        td.style.textAlign = "center";
        td.style.padding = "24px";
        td.style.color = "#68788F";
        td.textContent = "No items found in this category.";
        emptyRow.appendChild(td);
        tableBody.appendChild(emptyRow);
        return;
    }

    filtered.forEach(item => {
        const row = document.createElement('tr');

        const tdTitle = document.createElement('td');
        const strong = document.createElement('strong');
        strong.textContent = item.title || "Untitled";
        tdTitle.appendChild(strong);
        if (item.desc) {
            tdTitle.appendChild(document.createElement('br'));
            const small = document.createElement('small');
            small.className = 'text-on-surface-variant';
            small.textContent = item.desc;
            tdTitle.appendChild(small);
        }

        const tdAuthor = document.createElement('td');
        tdAuthor.textContent = item.author || "Staff";

        const tdDate = document.createElement('td');
        tdDate.className = 'font-mono tabular-nums';
        tdDate.textContent = formatDate(item.timestamp);

        const tdAction = document.createElement('td');
        const fileUrl = item.url || item.file_url || "";
        if (fileUrl) {
            const link = document.createElement('a');
            link.href = fileUrl;
            link.className = 'action_btn_dl';
            if (fileUrl.startsWith('data:')) {
                link.download = (item.title || 'resource').replace(/[^a-z0-9._-]+/gi, '_');
                link.textContent = 'Download';
            } else {
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.textContent = 'Open / Download';
            }
            tdAction.appendChild(link);
        } else {
            const span = document.createElement('span');
            span.style.cssText = 'color:#68788F; font-size:0.8rem;';
            span.textContent = 'Text Only';
            tdAction.appendChild(span);
        }

        if (userRole === 'admin' || (userRole === 'teacher' && item.author === userName)) {
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'delete_btn';
            delBtn.title = 'Delete';
            delBtn.textContent = 'Delete';
            delBtn.addEventListener('click', () => window.deleteItem(item.id, item.fileRef || "", item.author));
            tdAction.appendChild(delBtn);
        }

        row.appendChild(tdTitle);
        row.appendChild(tdAuthor);
        row.appendChild(tdDate);
        row.appendChild(tdAction);
        tableBody.appendChild(row);
    });
};

window.closeModal = function() {
    currentModalCategory = null;
    document.querySelectorAll('.modal_overlay').forEach(el => el.classList.remove('active'));
};

function setupSearchLogic() {
    const searchInput = document.getElementById('universalSearch');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            const term = e.target.value.trim().toLowerCase();
            renderMiniWindows(term);
            renderAdminTable(term);
        });
    }
}

function setupCategoryListener() {
    const catSelect = document.getElementById('upCategory');
    const fileInput = document.getElementById('upFile');
    if (!catSelect || !fileInput) return;

    const updateLabel = () => {
        const val = catSelect.value;
        const label = fileInput.previousElementSibling;
        if (label) {
            label.innerText = (val === 'note' || val === 'ebook')
                ? "File (PDF/Image — or provide link below)"
                : "File (Optional)";
        }
    };

    catSelect.addEventListener('change', updateLabel);
    updateLabel();
}

window.handleLogout = function() {
    sessionStorage.clear();
    window.location.href = "../../index.html";
};
