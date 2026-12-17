# Changelog & Bug Fixes

This document records all broken features, dead endpoints, UI bugs, and navigation issues identified and resolved across the **KKCEM Student Resource Portal**.

## Summary of Issues Found & Fixed

### 9. Hero Section `background.mp4` Integration
- Placed `assets/images/background.mp4` (`autoplay loop muted playsinline`, full visibility with crisp `from-primary/85 via-primary/60 to-primary/20` gradient overlay) inside the Hero section of [index.html](file:///c:/Users/vikash%20kumbhakar/Desktop/STUDENT%20RESOURCE%20PORTAL3/index.html).
- Kept the clean `#F5F8FF` (`bg-surface`) Stitch light-blue surface across the rest of the site and dashboards for crisp readability.

### 9. Full-Page `background.mp4` Integration
- Added fixed full-viewport `.back-video` (`assets/images/background.mp4`) and translucent Stitch surface `.video_overlay` (`rgba(245, 248, 255, 0.72)` light / `rgba(7, 19, 39, 0.80)` dark, `backdrop-filter: blur(2px)`) in [main.css](file:///c:/Users/vikash%20kumbhakar/Desktop/STUDENT%20RESOURCE%20PORTAL3/css/main.css).
- Wired `background.mp4` across all 12 active pages (`index.html`, `login.html`, `library.html`, `pages/announcements.html`, `pages/scholarship.html`, `pages/about/*.html`, `pages/dashboard/*.html`) with transparent `body` and translucent section banners so the video renders smoothly behind the Stitch cards without hurting readability.

### 8. Official `kkcemdhanbad.ac.in` Institutional Content Integration
- **Home Page (`index.html`)**: Added official AICTE / JUT / ISO 9001:2015 badge, Toll-Free Helpline (`1800-120-6203`), official campus facilities (Computer Center, Smart Classrooms & Library, Housing & Dining, Canteen & Mart, Transport, Health & Safety, Bank & ATM), K. K. Group (Est. 1993) legacy & leadership cards (`Er. Ravi Chaudhary`, `Er. Richee Ravi`, `Dr. Kamlesh Chaurasia`), and statutory links (AICTE Approval, JUT Affiliation, Mandatory Disclosures, Anti-Ragging Squad, Grievance Redressal, Online Registration). Enriched GeniusBot knowledge base with official college data.
- **Academics (`pages/about/academics.html`)**: Added official Vision & Mission and AICTE / JUT approval links.
- **Admissions (`pages/about/admissions.html`)**: Added 2026–27 Online Registration link, official Fee Structure PDF & Prospectus PDF links, Bank A/C Details link, and Admission Incharge (`Dr. Kamlesh Chaurasia`) contact card.
- **Placements (`pages/about/placements.html`)**: Added real Placement Partners (TCS, Capgemini, Ashok Leyland, Volvo, Ford, Paytm, Yazaki, Bajaj Motors, MATE Motherson, Mahle Anand, Mundra Solar, Shree Cement) and Industrial Training Partners (TATA Steel, TATA Motors, SAIL Bokaro, DVC, CIMFR/CSIR, HEC Ranchi, CLW Chittaranjan, IDTR Jamshedpur, Railway Loco Shed Gomoh).
- **Contact (`pages/about/contact.html`)**: Added Toll-Free Helpline `1800-120-6203`, `info@kkcemdhanbad.ac.in`, Quick Inquiry Form, and Anti-Ragging / Grievance Redressal committee cards.

### 7. Stitch "College Campus — KKCEM" UI Redesign (v2.0.0)
- **Design System**: Applied the unified Navy Blue (`#0B2854`), Royal Blue (`#1769D2`), Light Blue Surface (`#F5F8FF`), White Cards (`#FFFFFF`, `#D3E4FE` border), Mulish / Instrument Sans / Spline Sans Mono typography, and Material Symbols icons across all pages via [theme-config.js](file:///c:/Users/vikash%20kumbhakar/Desktop/STUDENT%20RESOURCE%20PORTAL3/js/theme-config.js).
- **Home Page (`index.html`)**: Redesigned with Top Utility Bar (direct Student/Faculty/Admin login links), Sticky Primary Header, Hero section with campus video + navy gradient + Quick Portal Access card, 5-card overlapping stats bar, 6 engineering department cards, Why Choose KKCEM & Digital Library section, **live Firebase Notices feed** + Upcoming Events, Institutional Footer, and restyled GeniusBot AI Assistant.
- **Login (`login.html`, `js/login.js`)**: Redesigned with role badge, 3-tab Student/Faculty/Admin switcher, URL query routing (`?role=student|teacher|admin`), Material Symbol password visibility toggle, and inline `#loginError` banner.
- **Dashboards (`pages/dashboard/*.html`, `js/dashboard.js`, `css/dashboard.css`)**: Redesigned with persistent `w-64` Navy sidebar + mobile slide-over drawer, profile card, live KPI cards, 6-category resource cards (Notes, E-Books, PYQs, Class Notices, Assignments, Results), inline quick-publish forms (`teacher.html`), System Overview donut & live filterable Resource Management table (`admin.html`).
- **Digital Library (`library.html`, `js/library.js`)**: Redesigned to match the Study Resources layout with Filter Sidebar + Live Library Log, horizontal tabs (`Book Availability`, `Lecture Notes 1st–4th Yr`, `Question Bank PYQs`), and Tailwind-styled Issue/Return/Seed controls without Bootstrap CSS conflicts.
- **Public Pages (`pages/announcements.html`, `pages/scholarship.html`, `pages/about/*.html`)**: Unified all pages under the shared Navy/Royal Blue header, Page Hero banner, structured cards, and institutional footer, replacing external unauthenticated Google image URLs with local assets (`assets/images/logo.png`, `assets/images/background.mp4`) and inline SVGs.

### 1. Dead Backend Database (Supabase -> Firebase Restoration)
- **Issue**: `js/dashboard.js` and `pages/announcements.html` pointed to a deleted/unreachable Supabase project (`sbwgualposhuimvdrcst.supabase.co`, failing with `ENOTFOUND`), causing all dashboards (`student.html`, `teacher.html`, `admin.html`) and `pages/announcements.html` to fail loading data, uploading, or deleting. Meanwhile, the Firebase project (`bccl-ems-1826f`) used by `js/library.js` was still live and held all existing `uploads` and `library_books` records.
- **Fix**:
  - Restored `js/dashboard.js` and `pages/announcements.html` to use Firebase Firestore (`bccl-ems-1826f`), unified with `js/library.js`.
  - Added `onSnapshot` error callbacks across `js/dashboard.js`, `js/library.js`, and `pages/announcements.html` so failed connections show clear messages instead of infinite `"Loading..."` spinners.
  - Because the Firebase Storage bucket (`bccl-ems-1826f.firebasestorage.app`) returned `404 Not Found`, added an optional **External / Google Drive Link** field (`#upFileUrl`) in `pages/dashboard/teacher.html` and `pages/dashboard/admin.html`, plus an automatic Base64 data-URL fallback in `js/dashboard.js` for files up to 700 KB.

### 2. Home Page (`index.html`) & Chatbot Fixes
- **Issue**:
  - CSS selector typo `main-footer {` (missing leading `.`) left `<footer class="main-footer">` completely unstyled.
  - Referenced a non-existent `js/chatbot.js` twice (causing 404 errors) and loaded `js/navbar.js` and Font Awesome twice.
  - Contained a misplaced `Back` button (`library-back-btn`) pointing to `index.html` hidden behind the fixed top header, and a dead unstyled `<div class="chat_float">`.
  - The hardcoded Gemini API key returned `403 PERMISSION_DENIED` ("Your API key was reported as leaked"), breaking the chatbot with a raw error message.
- **Fix**:
  - Fixed `.main-footer` selector and layout positioning.
  - Removed `js/chatbot.js` 404 tags, duplicate scripts/stylesheets, misplaced back button, and `.chat_float`.
  - Added a built-in KKCEM knowledge-base responder (`getLocalBotReply`) in `index.html` with optional `localStorage` Gemini API key support and automatic fallback so the chatbot always answers cleanly.
  - Updated `css/main.css` so `.hero_container` uses `min-height: 100vh` with top padding for the fixed header, and added missing `@keyframes fadeIn` and `@keyframes scaleIn`.

### 3. Navigation, Sidebar & Settings (`js/navbar.js`, `css/navbar.css`)
- **Issue**:
  - When logged in on `pages/about/*.html`, clicking the top-right **Dashboard** button navigated to `/pages/about/dashboard/<role>.html` (404).
  - On `/` (`index.html`), `currentPath.split('/').pop()` evaluated to `""`, causing `href.includes("")` to mark every sidebar link as `.active`.
  - `login.html` and `pages/announcements.html` were missing the `Library` link in the sidebar `About` submenu.
  - `openSettings()` was duplicated inline across 7 HTML pages, could spawn multiple overlapping modals, and had a non-functional `"Coming Soon"` Dark Mode row.
  - Bootstrap 5 styles on `library.html` shifted sidebar list/heading spacing.
- **Fix**:
  - Fixed `getDashboardUrl`, `getHomeUrl`, `getLoginUrl`, and exact filename active-link matching in `js/navbar.js`.
  - Updated home hero buttons (`Notes`, `Assignments`) to route straight to the user's dashboard when already logged in.
  - Unified `openSettings()` in `js/navbar.js` (preventing duplicate modals, closing sidebar automatically, and adding a working persistent Dark Mode toggle) and removed redundant inline copies from HTML pages.
  - Added `Library` links to `login.html` and `pages/announcements.html` sidebars, and scoped `.sidebar_header h3`, `.menu_list`, and `.sub_menu` rules in `css/navbar.css`.

### 4. Login Page (`login.html`, `css/login.css`, `js/login.js`)
- **Issue**:
  - Fixed `height: 100vh` on `body` overlapped `.login_card` under the fixed top header on shorter screens.
  - Teacher and Admin logins failed on lowercase/mixed-case usernames.
- **Fix**:
  - Updated `css/login.css` to `min-height: 100vh` with top padding and added inline `#loginError` feedback.
  - Added case-insensitive username lookup (`findCaseInsensitiveKey`) in `js/login.js` while preserving canonical display names, and removed blocking `alert()` on success.

### 5. Dashboards (`pages/dashboard/*.html`, `css/dashboard.css`, `js/dashboard.js`)
- **Issue**:
  - `#profileImg` had an empty `src=""` and was never populated by `js/dashboard.js`, showing a broken image icon on all 3 dashboards.
  - `body` inherited solid `#000` background from `css/main.css` without a video background.
  - `teacher.html` and `admin.html` allowed uploading `assignment`, `result`, and `announcement` items, but none of the dashboards rendered cards to view or manage those categories.
  - Missing role-guard allowed a student to open `admin.html` or `teacher.html` directly.
  - Universal search only checked the top 5 rendered DOM items; `.window_content::after` blocked pointer clicks; `deleteItem` used unescaped inline HTML `onclick` strings.
- **Fix**:
  - Added inline SVG initials avatar generation (`generateInitialsAvatar`) plus default inline SVG `src` placeholders on `#profileImg`.
  - Added `Assignments` and `Results` cards to `student.html`, `teacher.html`, and `admin.html`, plus `Public Announcements` card and `Result / Marksheet` upload option to `admin.html`.
  - Added `enforceDashboardRole()`, safe DOM rendering (`textContent`), full-dataset search across `allUploads`, empty-state messages, `pointer-events: none` on `.window_content::after`, and dark mode styles in `css/dashboard.css`.

### 6. Digital Library (`library.html`, `js/library.js`) & Contact (`pages/about/contact.html`)
- **Issue**:
  - `js/library.js` built `issueBook` / `returnBook` buttons with unescaped inline `onclick` string interpolation (breaking on quotes in titles/names) and could show `"Issued to undefined"`.
  - `library.html` search header and book table overflowed on narrow screens.
  - `pages/about/contact.html` used a placeholder hex Place ID in the Google Maps iframe URL.
- **Fix**:
  - Replaced inline `onclick` strings in `js/library.js` with safe DOM elements and `addEventListener`, added auth/role checks, and handled missing `issuedToName`.
  - Added `flex-wrap` and `table-responsive` in `library.html`.
  - Updated the Google Maps embed URL in `pages/about/contact.html` to a working location query embed.
