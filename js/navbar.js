/* js/navbar.js — Unified Navigation, Auth Redirects, Sidebars & Settings */

function getPathBase() {
    const path = window.location.pathname.replace(/\\/g, '/');
    if (path.includes('/pages/dashboard/') || path.includes('/pages/about/')) {
        return '../../';
    }
    if (path.includes('/pages/')) {
        return '../';
    }
    return '';
}

function getDashboardUrl(userRole) {
    const base = getPathBase();
    if (!userRole) return `${base}login.html`;
    const path = window.location.pathname.replace(/\\/g, '/');
    if (path.includes('/pages/dashboard/')) {
        return `${userRole}.html`;
    }
    return `${base}pages/dashboard/${userRole}.html`;
}

function getHomeUrl() {
    return `${getPathBase()}index.html`;
}

function getLoginUrl() {
    return `${getPathBase()}login.html`;
}

function applySavedTheme() {
    const isDark = localStorage.getItem('portalDarkMode') === 'true';
    document.documentElement.classList.toggle('dark', isDark);
    document.body.classList.toggle('dark-mode', isDark);
}

function toggleDarkMode(checkbox) {
    const enabled = checkbox.checked;
    localStorage.setItem('portalDarkMode', enabled ? 'true' : 'false');
    document.documentElement.classList.toggle('dark', enabled);
    document.body.classList.toggle('dark-mode', enabled);
    if (checkbox.nextElementSibling) {
        checkbox.nextElementSibling.textContent = enabled ? 'On' : 'Off';
    }
}

function openSidebarDrawer() {
    const sidebar = document.getElementById('portal-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (sidebar) sidebar.classList.remove('-translate-x-full');
    if (backdrop) backdrop.removeAttribute('hidden');
}

function closeSidebarDrawer() {
    const sidebar = document.getElementById('portal-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (sidebar) sidebar.classList.add('-translate-x-full');
    if (backdrop) backdrop.setAttribute('hidden', '');
}

function toggleSidebar() {
    const sidebar = document.getElementById('portal-sidebar');
    if (!sidebar) return;
    if (sidebar.classList.contains('-translate-x-full')) {
        openSidebarDrawer();
    } else {
        closeSidebarDrawer();
    }
}

function closeSidebar() {
    closeSidebarDrawer();
}

function openSettings() {
    closeSidebarDrawer();

    const existing = document.getElementById('globalSettingsModal');
    if (existing) existing.remove();

    const isLoggedIn = sessionStorage.getItem('isLoggedIn') === 'true';
    const isDark = localStorage.getItem('portalDarkMode') === 'true';
    const userName = sessionStorage.getItem('userName') || 'Guest';
    const userRole = sessionStorage.getItem('userRole') || '';

    const overlay = document.createElement('div');
    overlay.id = 'globalSettingsModal';
    overlay.className = 'fixed inset-0 z-[70] bg-primary/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4';
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.remove();
    });

    const card = document.createElement('div');
    card.className = 'w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-xl scale-in';

    let html = `
      <div class="flex items-center justify-between border-b border-outline-variant pb-3 mb-4">
        <div class="flex items-center gap-2">
          <span class="material-symbols-outlined text-secondary">settings</span>
          <h3 class="font-headline text-title-lg text-primary">Portal Settings</h3>
        </div>
        <button type="button" id="closeSettingsX" aria-label="Close settings" class="p-1 rounded text-outline hover:text-on-surface cursor-pointer">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
      <div class="flex flex-col gap-3 text-body-md">
        <div class="flex items-center justify-between py-2 border-b border-outline-variant/60">
          <span class="text-on-surface-variant">Account Status</span>
          <span class="font-semibold text-on-surface">${isLoggedIn ? `${userName} (${userRole})` : 'Public Guest'}</span>
        </div>
        <div class="flex items-center justify-between py-2 border-b border-outline-variant/60">
          <span class="text-on-surface-variant">Theme (Dark Mode)</span>
          <label class="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" id="darkModeSwitch" ${isDark ? 'checked' : ''} class="rounded text-secondary focus:ring-secondary cursor-pointer">
            <span class="font-label text-label-md text-on-surface">${isDark ? 'On' : 'Off'}</span>
          </label>
        </div>
        <div class="flex items-center justify-between py-2">
          <span class="text-on-surface-variant">Portal Version</span>
          <span class="font-mono text-mono-md text-outline">v2.0.0 • KKCEM</span>
        </div>
      </div>
      <div class="mt-5 flex flex-col gap-2">
    `;

    if (isLoggedIn) {
        html += `<button type="button" id="settingsLogoutBtn" class="w-full py-2.5 px-4 rounded bg-error-container text-on-error-container hover:opacity-90 font-label text-label-lg inline-flex items-center justify-center gap-2 cursor-pointer"><span class="material-symbols-outlined text-title-md">logout</span> Logout</button>`;
    }

    html += `<button type="button" id="settingsCloseBtn" class="w-full py-2.5 px-4 rounded border border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low font-label text-label-lg cursor-pointer">Close</button></div>`;

    card.innerHTML = html;
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    card.querySelector('#closeSettingsX')?.addEventListener('click', () => overlay.remove());
    card.querySelector('#settingsCloseBtn')?.addEventListener('click', () => overlay.remove());
    card.querySelector('#darkModeSwitch')?.addEventListener('change', (e) => toggleDarkMode(e.target));
    card.querySelector('#settingsLogoutBtn')?.addEventListener('click', () => {
        sessionStorage.clear();
        window.location.href = getHomeUrl();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    applySavedTheme();

    // Mobile public nav drawer
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileNav = document.getElementById('mobile-nav');
    if (mobileBtn && mobileNav) {
        mobileBtn.addEventListener('click', () => {
            const isOpen = !mobileNav.hasAttribute('hidden');
            if (isOpen) {
                mobileNav.setAttribute('hidden', '');
                mobileBtn.setAttribute('aria-expanded', 'false');
            } else {
                mobileNav.removeAttribute('hidden');
                mobileBtn.setAttribute('aria-expanded', 'true');
            }
        });
    }

    // Portal sidebar drawer bindings
    document.getElementById('open-sidebar-btn')?.addEventListener('click', openSidebarDrawer);
    document.getElementById('close-sidebar-btn')?.addEventListener('click', closeSidebarDrawer);
    document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebarDrawer);

    // Highlight active public nav link
    const currentPath = window.location.pathname.replace(/\\/g, '/');
    let currentFile = currentPath.split('/').pop();
    if (!currentFile) currentFile = 'index.html';

    document.querySelectorAll('.public-nav-link').forEach((link) => {
        const href = link.getAttribute('href') || '';
        const hrefFile = href.split('/').pop().split('#')[0];
        const isActive = hrefFile && hrefFile === currentFile && !href.includes('#');
        if (isActive) {
            link.classList.add('bg-primary', 'text-on-primary');
            link.classList.remove('text-on-surface', 'hover:bg-surface-container-low');
        }
    });

    // Auth Check: change Login button to Dashboard button when logged in
    const isLoggedIn = sessionStorage.getItem('isLoggedIn') === 'true';
    const userRole = sessionStorage.getItem('userRole');
    const navBtn = document.querySelector('.nav_login_btn');

    if (navBtn && isLoggedIn && userRole) {
        const dashUrl = getDashboardUrl(userRole);
        navBtn.innerHTML = `<span class="material-symbols-outlined text-title-md" aria-hidden="true">dashboard</span><span>Dashboard</span>`;
        navBtn.href = dashUrl;
        navBtn.onclick = (e) => {
            e.preventDefault();
            if (!currentPath.includes('/pages/dashboard/')) {
                window.location.href = dashUrl;
            }
        };

        document.querySelectorAll('.hero_portal_link').forEach((el) => {
            el.href = dashUrl;
        });
    }
});

window.toggleSidebar = toggleSidebar;
window.closeSidebar = closeSidebar;
window.openSettings = openSettings;
window.toggleDarkMode = toggleDarkMode;
window.getDashboardUrl = getDashboardUrl;
window.getHomeUrl = getHomeUrl;
window.getLoginUrl = getLoginUrl;
