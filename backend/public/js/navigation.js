// Smart Resume Ranker - Shared Collapsible Sidebar & Navigation System
(function () {
  const SIDEBAR_STATE_KEY = 'srr_sidebar_collapsed';
  const SUBMENU_STATE_KEY = 'srr_sidebar_submenus';

  const NAV_SECTIONS = [
    {
      id: 'overview',
      title: null,
      items: [
        { href: 'dashboard.html', key: 'dashboard', icon: '📊', label: 'Dashboard' }
      ]
    },
    {
      id: 'resume-tools',
      title: 'Resume Tools',
      items: [
        { href: 'resume.html', key: 'resume', icon: '📄', label: 'Upload & ATS Score' },
        { href: 'resume-builder.html', key: 'resume-builder', icon: '🛠️', label: 'Resume Builder' }
      ]
    },
    {
      id: 'skills-growth',
      title: 'Skills & Growth',
      items: [
        { href: 'skill-gap.html', key: 'skill-gap', icon: '🎯', label: 'Skill Gap Analysis' },
        { href: 'roadmap.html', key: 'roadmap', icon: '🗺️', label: 'Learning Roadmap' }
      ]
    },
    {
      id: 'application-suite',
      title: 'Application Suite',
      items: [
        { href: 'cover-letter.html', key: 'cover-letter', icon: '✉️', label: 'Cover Letter' },
        { href: 'recruiter-outreach.html', key: 'recruiter-outreach', icon: '🤝', label: 'Recruiter Outreach' },
        { href: 'mock-interview.html', key: 'mock-interview', icon: '🎙️', label: 'Mock Interview' }
      ]
    },
    {
      id: 'career-opportunities',
      title: 'Career Opportunities',
      items: [
        { href: 'job-explorer.html', key: 'job-explorer', icon: '💼', label: 'Job Explorer' }
      ]
    },
    {
      id: 'account',
      title: 'Account',
      items: [
        { href: 'profile.html', key: 'profile', icon: '👤', label: 'Profile' },
        { href: 'settings.html', key: 'settings', icon: '⚙️', label: 'Settings' }
      ]
    }
  ];

  const CHEVRON_DOWN_SVG = `<svg class="nav-section-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
  const COLLAPSE_TOGGLE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>`;

  function isDesktopCollapsed() {
    return window.innerWidth > 1024 && document.documentElement.classList.contains('sidebar-collapsed');
  }

  function getSavedSubmenuState() {
    try {
      return JSON.parse(localStorage.getItem(SUBMENU_STATE_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  }

  function saveSubmenuState(state) {
    try {
      localStorage.setItem(SUBMENU_STATE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function getUserSummary() {
    let user = {};
    try {
      user = JSON.parse(localStorage.getItem('srr_user') || '{}') || {};
    } catch (e) {}
    const displayName = user.fullName || user.name || 'User Profile';
    const displayEmail = user.email || 'user@example.com';
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .map(n => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'SR';
    return { displayName, displayEmail, initials };
  }

  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderSidebarNavigation() {
    const sidebarContainer = document.getElementById('sidebar-container');
    if (!sidebarContainer) return;

    const rawPath = window.location.pathname.split('/').pop() || 'dashboard';
    const currentPath = rawPath.replace('.html', '').toLowerCase();
    const savedCollapsed = localStorage.getItem(SIDEBAR_STATE_KEY) === 'true';
    const submenuState = getSavedSubmenuState();
    const { displayName, displayEmail, initials } = getUserSummary();

    document.documentElement.classList.toggle('sidebar-collapsed', savedCollapsed);

    const sectionsHtml = NAV_SECTIONS.map(section => {
      const hasActiveChild = section.items.some(item => item.key === currentPath);
      const isSectionCollapsed = !hasActiveChild && submenuState[section.id] === true;

      const itemsHtml = section.items.map(item => {
        const isActive = currentPath === item.key;
        const tooltipLabel = section.title ? `${item.label}` : item.label;
        return `
          <a href="${item.href}"
             class="nav-item ${isActive ? 'active' : ''}"
             data-nav-key="${item.key}"
             data-tooltip="${escapeAttr(tooltipLabel)}"
             data-section-id="${section.id}"
             aria-label="${escapeAttr(item.label)}"
             ${isActive ? 'aria-current="page"' : ''}>
            <span class="nav-icon" aria-hidden="true">${item.icon}</span>
            <span class="nav-label">${escapeAttr(item.label)}</span>
          </a>
        `;
      }).join('');

      if (!section.title) {
        return `<div class="nav-group">${itemsHtml}</div>`;
      }

      return `
        <div class="nav-group ${isSectionCollapsed ? 'submenu-collapsed' : ''}" data-group-id="${section.id}">
          <button type="button"
                  class="nav-section-toggle"
                  data-section-toggle="${section.id}"
                  aria-expanded="${!isSectionCollapsed}"
                  aria-controls="nav-group-${section.id}">
            <span>${escapeAttr(section.title)}</span>
            ${CHEVRON_DOWN_SVG}
          </button>
          <div class="nav-group-items" id="nav-group-${section.id}">
            ${itemsHtml}
          </div>
        </div>
      `;
    }).join('');

    sidebarContainer.innerHTML = `
      <aside class="sidebar" id="app-sidebar" aria-label="Primary navigation">
        <div class="sidebar-header">
          <a href="dashboard.html" class="brand-logo" title="Smart Resume Ranker">
            <div class="brand-icon">SR</div>
            <span class="brand-name">SMART RESUME</span>
          </a>
          <button type="button"
                  class="sidebar-toggle-btn"
                  id="btn-sidebar-collapse"
                  aria-label="${savedCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}"
                  aria-expanded="${!savedCollapsed}"
                  title="${savedCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}">
            ${COLLAPSE_TOGGLE_SVG}
          </button>
          <button type="button"
                  class="mobile-drawer-close"
                  id="btn-mobile-drawer-close"
                  aria-label="Close navigation menu">
            ✕
          </button>
        </div>

        <nav class="sidebar-nav" id="sidebar-nav">
          ${sectionsHtml}
        </nav>

        <div class="sidebar-footer">
          <button type="button"
                  class="user-quick-profile"
                  id="btn-sidebar-account-menu"
                  aria-haspopup="menu"
                  aria-expanded="false"
                  aria-label="Account menu for ${escapeAttr(displayName)}"
                  data-tooltip="${escapeAttr(displayName)}">
            <div class="user-avatar-mini">${escapeAttr(initials)}</div>
            <div class="user-info-text">
              <div class="user-name-title">${escapeAttr(displayName)}</div>
              <div class="user-email-subtitle">${escapeAttr(displayEmail)}</div>
            </div>
            <svg class="sidebar-footer-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </div>
      </aside>
      <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
    `;

    ensureFloatingElements();
    setupSidebarEvents(currentPath, displayName, displayEmail);
  }

  function ensureFloatingElements() {
    if (!document.getElementById('sidebar-floating-tooltip')) {
      const tip = document.createElement('div');
      tip.id = 'sidebar-floating-tooltip';
      tip.className = 'sidebar-floating-tooltip';
      tip.setAttribute('role', 'tooltip');
      document.body.appendChild(tip);
    }

    if (!document.getElementById('sidebar-floating-popover')) {
      const pop = document.createElement('div');
      pop.id = 'sidebar-floating-popover';
      pop.className = 'sidebar-floating-popover';
      pop.setAttribute('role', 'menu');
      document.body.appendChild(pop);
    }
  }

  function showTooltipFor(el) {
    if (!isDesktopCollapsed()) return;
    const popover = document.getElementById('sidebar-floating-popover');
    if (popover && popover.classList.contains('visible') && el.id === 'btn-sidebar-account-menu') {
      return;
    }

    const label = el.getAttribute('data-tooltip');
    const tip = document.getElementById('sidebar-floating-tooltip');
    if (!label || !tip) return;

    const rect = el.getBoundingClientRect();
    const sidebarRect = document.getElementById('app-sidebar')?.getBoundingClientRect();
    const leftEdge = sidebarRect ? sidebarRect.right + 10 : rect.right + 14;
    tip.textContent = label;
    tip.style.left = `${leftEdge}px`;
    tip.style.top = `${rect.top + rect.height / 2}px`;
    tip.style.transform = 'translateY(-50%)';
    tip.classList.add('visible');
  }

  function hideTooltip() {
    const tip = document.getElementById('sidebar-floating-tooltip');
    if (tip) {
      tip.classList.remove('visible');
    }
  }

  function toggleAccountPopover(triggerBtn, currentPath, displayName, displayEmail, forceOpen) {
    const pop = document.getElementById('sidebar-floating-popover');
    if (!pop) return;

    const willOpen = typeof forceOpen === 'boolean' ? forceOpen : !pop.classList.contains('visible');
    if (!willOpen) {
      pop.classList.remove('visible');
      triggerBtn.setAttribute('aria-expanded', 'false');
      return;
    }

    hideTooltip();

    pop.innerHTML = `
      <div class="sidebar-popover-header">
        <div class="sidebar-popover-title">${escapeAttr(displayName)}</div>
        <div class="sidebar-popover-subtitle">${escapeAttr(displayEmail)}</div>
      </div>
      <a href="profile.html" class="sidebar-popover-link ${currentPath === 'profile' ? 'active' : ''}" role="menuitem">
        <span>👤</span><span>My Profile</span>
      </a>
      <a href="settings.html" class="sidebar-popover-link ${currentPath === 'settings' ? 'active' : ''}" role="menuitem">
        <span>⚙️</span><span>Settings</span>
      </a>
      <button type="button" class="sidebar-popover-link danger" id="btn-popover-logout" role="menuitem">
        <span>🚪</span><span>Sign Out</span>
      </button>
    `;

    pop.classList.add('visible');
    triggerBtn.setAttribute('aria-expanded', 'true');

    const rect = triggerBtn.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const sidebarWidth = document.getElementById('app-sidebar')?.getBoundingClientRect().width || 72;

    if (window.innerWidth > 1024) {
      const leftPos = isDesktopCollapsed() ? sidebarWidth + 10 : rect.right + 10;
      const maxTop = window.innerHeight - popRect.height - 12;
      const topPos = Math.max(12, Math.min(rect.bottom - popRect.height, maxTop));
      pop.style.left = `${leftPos}px`;
      pop.style.top = `${topPos}px`;
    } else {
      pop.style.left = '16px';
      pop.style.top = `${Math.max(12, rect.top - popRect.height - 8)}px`;
    }

    const logoutBtn = document.getElementById('btn-popover-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        if (typeof window.handleLogout === 'function') {
          window.handleLogout();
        } else {
          localStorage.removeItem('srr_auth_token');
          localStorage.removeItem('srr_user');
          localStorage.removeItem('srr_profile_completed');
          sessionStorage.clear();
          window.location.href = 'index.html';
        }
      });
    }
  }

  function closeMobileDrawer() {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (sidebar) sidebar.classList.remove('open');
    if (backdrop) backdrop.classList.remove('active');
  }

  function setupSidebarEvents(currentPath, displayName, displayEmail) {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const mobileToggleBtn = document.getElementById('btn-mobile-nav');
    const mobileCloseBtn = document.getElementById('btn-mobile-drawer-close');
    const collapseBtn = document.getElementById('btn-sidebar-collapse');
    const accountBtn = document.getElementById('btn-sidebar-account-menu');
    const sidebarNav = document.getElementById('sidebar-nav');

    // Desktop collapse / expand toggle
    if (collapseBtn) {
      collapseBtn.addEventListener('click', () => {
        const nextCollapsed = !document.documentElement.classList.contains('sidebar-collapsed');
        document.documentElement.classList.toggle('sidebar-collapsed', nextCollapsed);
        try {
          localStorage.setItem(SIDEBAR_STATE_KEY, String(nextCollapsed));
        } catch (e) {}

        collapseBtn.setAttribute('aria-expanded', String(!nextCollapsed));
        collapseBtn.setAttribute('aria-label', nextCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
        collapseBtn.setAttribute('title', nextCollapsed ? 'Expand sidebar' : 'Collapse sidebar');
        hideTooltip();

        const pop = document.getElementById('sidebar-floating-popover');
        if (pop) pop.classList.remove('visible');
        if (accountBtn) accountBtn.setAttribute('aria-expanded', 'false');

        window.dispatchEvent(new CustomEvent('sidebarStateChange', { detail: { collapsed: nextCollapsed } }));
      });
    }

    // Expanded mode submenu group toggles
    document.querySelectorAll('.nav-section-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const groupId = btn.getAttribute('data-section-toggle');
        const groupEl = btn.closest('.nav-group');
        if (!groupEl || !groupId) return;

        const isNowCollapsed = groupEl.classList.toggle('submenu-collapsed');
        btn.setAttribute('aria-expanded', String(!isNowCollapsed));

        const state = getSavedSubmenuState();
        state[groupId] = isNowCollapsed;
        saveSubmenuState(state);
      });
    });

    // Collapsed mode hover/focus tooltips on nav items
    document.querySelectorAll('.sidebar-nav .nav-item, #btn-sidebar-account-menu').forEach(el => {
      el.addEventListener('mouseenter', () => showTooltipFor(el));
      el.addEventListener('mouseleave', hideTooltip);
      el.addEventListener('focus', () => showTooltipFor(el));
      el.addEventListener('blur', hideTooltip);
    });

    if (sidebarNav) {
      sidebarNav.addEventListener('scroll', hideTooltip, { passive: true });
    }

    // Account submenu popover (available in both collapsed & expanded states)
    if (accountBtn) {
      accountBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleAccountPopover(accountBtn, currentPath, displayName, displayEmail);
      });
    }

    // Close popover when clicking outside or pressing Escape
    document.addEventListener('click', (e) => {
      const pop = document.getElementById('sidebar-floating-popover');
      if (pop && pop.classList.contains('visible')) {
        if (!pop.contains(e.target) && (!accountBtn || !accountBtn.contains(e.target))) {
          pop.classList.remove('visible');
          if (accountBtn) accountBtn.setAttribute('aria-expanded', 'false');
        }
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        hideTooltip();
        const pop = document.getElementById('sidebar-floating-popover');
        if (pop && pop.classList.contains('visible')) {
          pop.classList.remove('visible');
          if (accountBtn) accountBtn.setAttribute('aria-expanded', 'false');
        }
        closeMobileDrawer();
      }
    });

    // Mobile drawer controls
    if (mobileToggleBtn && sidebar && backdrop) {
      mobileToggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        backdrop.classList.toggle('active');
      });
    }

    if (mobileCloseBtn) {
      mobileCloseBtn.addEventListener('click', closeMobileDrawer);
    }

    if (backdrop) {
      backdrop.addEventListener('click', closeMobileDrawer);
    }

    document.querySelectorAll('.sidebar-nav .nav-item').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 1024) {
          closeMobileDrawer();
        }
      });
    });

    window.addEventListener('resize', () => {
      hideTooltip();
      if (window.innerWidth > 1024) {
        closeMobileDrawer();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderSidebarNavigation();
  });

  window.renderSidebarNavigation = renderSidebarNavigation;
})();
