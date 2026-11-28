/**
 * Teleshop — Main Application Logic (Pure Vanilla JavaScript)
 */
(function () {
  const CFG = window.TELESHOP_CONFIG || { USD_TO_UZS: 12800, ITEMS_PER_PAGE: 24 };
  const TRANSLATIONS = window.TELESHOP_TRANSLATIONS || {};
  const PRODUCTS = window.TELESHOP_PRODUCTS || [];

  const STORAGE_KEYS = {
    THEME: 'teleshop_theme',
    LANG: 'teleshop_lang',
    CART: 'teleshop_cart',
    USERS: 'teleshop_users',
    CURRENT_USER: 'teleshop_current_user',
  };

  // Application State
  const state = {
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || 'light',
    lang: localStorage.getItem(STORAGE_KEYS.LANG) || 'uz',
    search: '',
    brand: 'all',
    category: 'all',
    priceRange: 'all',
    sort: 'featured',
    page: 1,
    cardQuantities: {}, // { [productId]: number }
    cart: loadJson(STORAGE_KEYS.CART, []),
    currentUser: loadJson(STORAGE_KEYS.CURRENT_USER, null),
    activeModalProductId: null,
    modalQty: 1,
  };

  // DOM References
  const dom = {
    html: document.documentElement,
    toastContainer: document.getElementById('toast-container'),
    langSelect: document.getElementById('lang-select'),
    themeToggle: document.getElementById('theme-toggle'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    mobileSearchInput: document.getElementById('mobile-search-input'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    mobileDrawer: document.getElementById('mobile-drawer'),
    brandPills: document.getElementById('brand-pills'),
    categoryFilter: document.getElementById('category-filter'),
    priceFilter: document.getElementById('price-filter'),
    sortSelect: document.getElementById('sort-select'),
    productGrid: document.getElementById('product-grid'),
    emptyState: document.getElementById('empty-state'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    catalogCountLabel: document.getElementById('catalog-count-label'),
    pagination: document.getElementById('pagination'),
    statModels: document.getElementById('stat-models'),
    heroFeaturedImg: document.getElementById('hero-featured-img'),
    heroQuickAdd: document.getElementById('hero-quick-add'),
    heroDealsBtn: document.getElementById('hero-deals-btn'),
    filterDealsBtn: document.getElementById('filter-deals-btn'),
    filterNewBtn: document.getElementById('filter-new-btn'),
    filterAllBtn: document.getElementById('filter-all-btn'),
    openCartFromContact: document.getElementById('open-cart-from-contact'),
    // Cart Drawer
    cartBtn: document.getElementById('cart-btn'),
    cartBadge: document.getElementById('cart-badge'),
    cartBackdrop: document.getElementById('cart-backdrop'),
    cartDrawer: document.getElementById('cart-drawer'),
    closeCartBtn: document.getElementById('close-cart-btn'),
    drawerCountPill: document.getElementById('drawer-count-pill'),
    cartItemsContainer: document.getElementById('cart-items-container'),
    cartTotalQty: document.getElementById('cart-total-qty'),
    cartTotalUsd: document.getElementById('cart-total-usd'),
    cartTotalUzs: document.getElementById('cart-total-uzs'),
    checkoutForm: document.getElementById('checkout-form'),
    orderName: document.getElementById('order-name'),
    orderPhone: document.getElementById('order-phone'),
    orderAddress: document.getElementById('order-address'),
    submitOrderBtn: document.getElementById('submit-order-btn'),
    clearCartBtn: document.getElementById('clear-cart-btn'),
    // Auth Modal
    authBtn: document.getElementById('auth-btn'),
    authBtnLabel: document.getElementById('auth-btn-label'),
    authModalBackdrop: document.getElementById('auth-modal-backdrop'),
    authModalTitle: document.getElementById('auth-modal-title'),
    closeAuthModal: document.getElementById('close-auth-modal'),
    authFormsView: document.getElementById('auth-forms-view'),
    authProfileView: document.getElementById('auth-profile-view'),
    registerForm: document.getElementById('register-form'),
    loginForm: document.getElementById('login-form'),
    regName: document.getElementById('reg-name'),
    regPhone: document.getElementById('reg-phone'),
    regEmail: document.getElementById('reg-email'),
    regAddress: document.getElementById('reg-address'),
    regPassword: document.getElementById('reg-password'),
    loginPhone: document.getElementById('login-phone'),
    loginPassword: document.getElementById('login-password'),
    profileAvatar: document.getElementById('profile-avatar'),
    profileName: document.getElementById('profile-name'),
    profilePhone: document.getElementById('profile-phone'),
    profileEmail: document.getElementById('profile-email'),
    profileAddress: document.getElementById('profile-address'),
    logoutBtn: document.getElementById('logout-btn'),
    // Product Quick Modal
    pmBackdrop: document.getElementById('product-modal-backdrop'),
    closePmModal: document.getElementById('close-product-modal'),
    pmTitle: document.getElementById('pm-title'),
    pmImg: document.getElementById('pm-img'),
    pmBadges: document.getElementById('pm-badges'),
    pmBrand: document.getElementById('pm-brand'),
    pmDesc: document.getElementById('pm-desc'),
    pmSpecs: document.getElementById('pm-specs'),
    pmPriceUsd: document.getElementById('pm-price-usd'),
    pmPriceUzs: document.getElementById('pm-price-uzs'),
    pmQtyMinus: document.getElementById('pm-qty-minus'),
    pmQtyVal: document.getElementById('pm-qty-val'),
    pmQtyPlus: document.getElementById('pm-qty-plus'),
    pmAddBtn: document.getElementById('pm-add-btn'),
    footerYear: document.getElementById('footer-year'),
  };

  // ============================================================
  // Helpers
  // ============================================================
  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }

  function t(key, vars = {}) {
    const dict = TRANSLATIONS[state.lang] || TRANSLATIONS.uz || {};
    let str = dict[key] || (TRANSLATIONS.uz && TRANSLATIONS.uz[key]) || key;
    Object.keys(vars).forEach((k) => {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), vars[k]);
    });
    return str;
  }

  function formatUsd(amount) {
    return '$' + Number(amount).toLocaleString('en-US');
  }

  function formatUzs(usd) {
    const uzs = Math.round(usd * (CFG.USD_TO_UZS || 12800));
    return uzs.toLocaleString('ru-RU') + ' ' + t('currencyUzs');
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text || '');
    return div.innerHTML;
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? '✅' : type === 'error' ? '⚠️' : 'ℹ️';
    toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = '0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function attachImageFallback(imgEl, product) {
    imgEl.onerror = function () {
      if (this.dataset.fallbackApplied) return;
      this.dataset.fallbackApplied = '1';
      this.src = window.getPhoneFallbackSvg(product);
    };
  }

  // ============================================================
  // Theme & Language
  // ============================================================
  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    dom.html.setAttribute('data-theme', state.theme);
    localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
  }

  function applyLanguage(lang) {
    state.lang = TRANSLATIONS[lang] ? lang : 'uz';
    dom.html.setAttribute('lang', state.lang);
    dom.langSelect.value = state.lang;
    localStorage.setItem(STORAGE_KEYS.LANG, state.lang);

    document.title = t('pageTitle');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    renderBrandPills();
    renderProducts();
    renderCart();
    updateAuthUI();
    if (state.activeModalProductId) {
      const p = PRODUCTS.find((item) => item.id === state.activeModalProductId);
      if (p) populateProductModal(p);
    }
  }

  // ============================================================
  // Filtering & Sorting
  // ============================================================
  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();

    let list = PRODUCTS.filter((p) => {
      if (state.brand !== 'all' && p.brand !== state.brand) return false;

      if (state.category === 'deals' && !p.isDeal) return false;
      else if (state.category === 'new' && !p.isNew) return false;
      else if (
        state.category !== 'all' &&
        state.category !== 'deals' &&
        state.category !== 'new' &&
        p.category !== state.category
      ) {
        return false;
      }

      if (state.priceRange === '0-350' && p.price > 350) return false;
      if (state.priceRange === '350-700' && (p.price < 350 || p.price > 700)) return false;
      if (state.priceRange === '700-1100' && (p.price < 700 || p.price > 1100)) return false;
      if (state.priceRange === '1100+' && p.price < 1100) return false;

      if (q) {
        const hay = `${p.name} ${p.brand} ${p.chip} ${p.screen} ${p.camera} ${p.color} ${p.storage}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (state.sort === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (state.sort === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (state.sort === 'name-asc') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }

  function renderBrandPills() {
    const brands = ['all', ...Array.from(new Set(PRODUCTS.map((p) => p.brand)))];
    dom.brandPills.innerHTML = '';

    brands.forEach((brand) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `brand-pill${state.brand === brand ? ' active' : ''}`;
      btn.textContent = brand === 'all' ? t('allBrands') : brand;
      btn.addEventListener('click', () => {
        state.brand = brand;
        state.page = 1;
        renderBrandPills();
        renderProducts();
      });
      dom.brandPills.appendChild(btn);
    });
  }

  // ============================================================
  // Catalog Rendering & Pagination
  // ============================================================
  function getCardQty(id) {
    return Math.max(1, state.cardQuantities[id] || 1);
  }

  function renderProducts() {
    const filtered = getFilteredProducts();
    const perPage = CFG.ITEMS_PER_PAGE || 24;
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * perPage;
    const endIdx = Math.min(startIdx + perPage, total);
    const pageItems = filtered.slice(startIdx, endIdx);

    if (total === 0) {
      dom.catalogCountLabel.textContent = t('showingZero');
      dom.productGrid.innerHTML = '';
      dom.emptyState.classList.remove('hidden');
      dom.pagination.innerHTML = '';
      return;
    }

    dom.emptyState.classList.add('hidden');
    dom.catalogCountLabel.textContent = t('showingCount', {
      from: startIdx + 1,
      to: endIdx,
      total,
    });

    const frag = document.createDocumentFragment();

    pageItems.forEach((p) => {
      const qty = getCardQty(p.id);
      const card = document.createElement('article');
      card.className = 'product-card';

      const statusBadge = p.isDeal
        ? `<span class="badge badge-deal">${escapeHtml(t('badgeDeal'))}</span>`
        : p.isNew
          ? `<span class="badge badge-new">${escapeHtml(t('badgeNew'))}</span>`
          : '<span></span>';

      card.innerHTML = `
        <div class="card-media" data-open-modal="${p.id}">
          <div class="card-badges">
            <span class="card-brand-chip">${escapeHtml(p.brand)}</span>
            ${statusBadge}
          </div>
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" referrerpolicy="no-referrer" />
        </div>
        <div class="card-body">
          <h3 class="card-title" data-open-modal="${p.id}">${escapeHtml(p.name)}</h3>
          <p class="card-desc">${escapeHtml(p.screen)} • ${escapeHtml(p.chip)} • ${escapeHtml(p.camera)}</p>
          <div class="card-price-row">
            <div>
              <div class="card-price-main">
                <span class="card-price">${formatUsd(p.price)}</span>
                ${p.oldPrice ? `<span class="card-old-price">${formatUsd(p.oldPrice)}</span>` : ''}
              </div>
              <div class="card-price-uzs">${formatUzs(p.price)}</div>
            </div>
          </div>
          <div class="card-actions">
            <div class="qty-control">
              <button type="button" class="qty-btn" data-qty-minus="${p.id}" aria-label="Decrease">−</button>
              <span class="qty-val" id="qty-val-${p.id}">${qty}</span>
              <button type="button" class="qty-btn" data-qty-plus="${p.id}" aria-label="Increase">+</button>
            </div>
            <button type="button" class="btn btn-primary card-add-btn" data-add-cart="${p.id}">
              ${escapeHtml(t('addToCart'))}
            </button>
          </div>
        </div>
      `;

      const img = card.querySelector('.card-media img');
      attachImageFallback(img, p);

      card.querySelectorAll('[data-open-modal]').forEach((el) => {
        el.addEventListener('click', () => openProductModal(p.id));
      });

      card.querySelector(`[data-qty-minus="${p.id}"]`).addEventListener('click', () => {
        const next = Math.max(1, getCardQty(p.id) - 1);
        state.cardQuantities[p.id] = next;
        const valEl = card.querySelector(`#qty-val-${p.id}`);
        if (valEl) valEl.textContent = next;
      });

      card.querySelector(`[data-qty-plus="${p.id}"]`).addEventListener('click', () => {
        const next = getCardQty(p.id) + 1;
        state.cardQuantities[p.id] = next;
        const valEl = card.querySelector(`#qty-val-${p.id}`);
        if (valEl) valEl.textContent = next;
      });

      card.querySelector(`[data-add-cart="${p.id}"]`).addEventListener('click', () => {
        addToCart(p.id, getCardQty(p.id));
      });

      frag.appendChild(card);
    });

    dom.productGrid.innerHTML = '';
    dom.productGrid.appendChild(frag);
    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    dom.pagination.innerHTML = '';
    if (totalPages <= 1) return;

    const addBtn = (label, pageNum, disabled = false, active = false) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `page-btn${active ? ' active' : ''}`;
      btn.textContent = label;
      btn.disabled = disabled;
      if (!disabled && !active) {
        btn.addEventListener('click', () => {
          state.page = pageNum;
          renderProducts();
          document.getElementById('catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
      dom.pagination.appendChild(btn);
    };

    addBtn(t('prevPage'), state.page - 1, state.page === 1);

    const pages = new Set([1, totalPages]);
    for (let i = state.page - 2; i <= state.page + 2; i++) {
      if (i >= 1 && i <= totalPages) pages.add(i);
    }

    const sorted = Array.from(pages).sort((a, b) => a - b);
    let prev = 0;
    sorted.forEach((p) => {
      if (p - prev > 1) {
        const span = document.createElement('span');
        span.textContent = '…';
        span.style.padding = '0 6px';
        span.style.color = 'var(--text-muted)';
        dom.pagination.appendChild(span);
      }
      addBtn(String(p), p, false, p === state.page);
      prev = p;
    });

    addBtn(t('nextPage'), state.page + 1, state.page === totalPages);
  }

  // ============================================================
  // Product Quick Detail Modal
  // ============================================================
  function openProductModal(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    state.activeModalProductId = productId;
    state.modalQty = getCardQty(productId);
    populateProductModal(product);

    dom.pmBackdrop.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function populateProductModal(p) {
    dom.pmTitle.textContent = p.name;
    dom.pmImg.removeAttribute('data-fallback-applied');
    dom.pmImg.src = p.image;
    dom.pmImg.alt = p.name;
    attachImageFallback(dom.pmImg, p);

    dom.pmBadges.innerHTML = `
      ${p.isNew ? `<span class="badge badge-new">${escapeHtml(t('badgeNew'))}</span>` : ''}
      ${p.isDeal ? `<span class="badge badge-deal">${escapeHtml(t('badgeDeal'))}</span>` : ''}
    `;

    dom.pmBrand.textContent = `${p.brand} • ${p.storage} • ${p.color}`;
    dom.pmDesc.textContent = `${p.screen} — ${p.chip} — ${p.camera} — ${p.battery}`;

    dom.pmSpecs.innerHTML = `
      <div class="pm-spec-chip"><strong>${escapeHtml(t('specScreen'))}</strong>${escapeHtml(p.screen)}</div>
      <div class="pm-spec-chip"><strong>${escapeHtml(t('specChip'))}</strong>${escapeHtml(p.chip)}</div>
      <div class="pm-spec-chip"><strong>${escapeHtml(t('specCamera'))}</strong>${escapeHtml(p.camera)}</div>
      <div class="pm-spec-chip"><strong>${escapeHtml(t('specBattery'))}</strong>${escapeHtml(p.battery)}</div>
      <div class="pm-spec-chip"><strong>${escapeHtml(t('specStorage'))}</strong>${escapeHtml(p.storage)}</div>
      <div class="pm-spec-chip"><strong>${escapeHtml(t('specColor'))}</strong>${escapeHtml(p.color)}</div>
    `;

    dom.pmPriceUsd.textContent = formatUsd(p.price);
    dom.pmPriceUzs.textContent = formatUzs(p.price);
    dom.pmQtyVal.textContent = state.modalQty;
  }

  function closeProductModal() {
    dom.pmBackdrop.classList.add('hidden');
    state.activeModalProductId = null;
    document.body.style.overflow = '';
  }

  // ============================================================
  // Cart Management
  // ============================================================
  function addToCart(productId, qty = 1) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    const cleanQty = Math.max(1, Number(qty) || 1);
    const existing = state.cart.find((item) => item.id === productId);
    if (existing) {
      existing.qty += cleanQty;
    } else {
      state.cart.push({ id: productId, qty: cleanQty });
    }

    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
    showToast(t('toastAdded', { name: product.name, qty: cleanQty }), 'success');
  }

  function updateCartItemQty(productId, delta) {
    const item = state.cart.find((c) => c.id === productId);
    if (!item) return;

    const next = item.qty + delta;
    if (next <= 0) {
      state.cart = state.cart.filter((c) => c.id !== productId);
    } else {
      item.qty = next;
    }

    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
  }

  function removeCartItem(productId) {
    state.cart = state.cart.filter((c) => c.id !== productId);
    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
  }

  function clearCart(silent = false) {
    state.cart = [];
    saveJson(STORAGE_KEYS.CART, state.cart);
    renderCart();
    if (!silent) showToast(t('toastCartCleared'), 'info');
  }

  function getCartDetails() {
    let totalQty = 0;
    let totalUsd = 0;
    const items = [];

    state.cart.forEach((entry) => {
      const p = PRODUCTS.find((prod) => prod.id === entry.id);
      if (!p) return;
      const qty = Math.max(1, entry.qty);
      totalQty += qty;
      totalUsd += p.price * qty;
      items.push({ product: p, qty, subtotalUsd: p.price * qty });
    });

    return { items, totalQty, totalUsd };
  }

  function renderCart() {
    const { items, totalQty, totalUsd } = getCartDetails();

    dom.cartBadge.textContent = totalQty;
    dom.drawerCountPill.textContent = totalQty;
    dom.cartTotalQty.textContent = totalQty;
    dom.cartTotalUsd.textContent = formatUsd(totalUsd);
    dom.cartTotalUzs.textContent = formatUzs(totalUsd);

    if (items.length === 0) {
      dom.cartItemsContainer.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-ico">🛒</div>
          <h3>${escapeHtml(t('cartEmptyTitle'))}</h3>
          <p>${escapeHtml(t('cartEmptyDesc'))}</p>
        </div>
      `;
      return;
    }

    dom.cartItemsContainer.innerHTML = '';
    items.forEach(({ product, qty, subtotalUsd }) => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" referrerpolicy="no-referrer" />
        <div class="cart-item-info">
          <div class="cart-item-title" title="${escapeHtml(product.name)}">${escapeHtml(product.name)}</div>
          <div class="cart-item-price">${formatUsd(product.price)} &times; ${qty} = <strong>${formatUsd(subtotalUsd)}</strong></div>
          <div class="cart-item-controls">
            <div class="qty-control">
              <button type="button" class="qty-btn" data-cart-minus="${product.id}">−</button>
              <span class="qty-val">${qty}</span>
              <button type="button" class="qty-btn" data-cart-plus="${product.id}">+</button>
            </div>
            <button type="button" class="cart-remove-btn" data-cart-remove="${product.id}">${escapeHtml(t('removeBtn'))}</button>
          </div>
        </div>
      `;

      attachImageFallback(row.querySelector('img'), product);

      row.querySelector(`[data-cart-minus="${product.id}"]`).addEventListener('click', () => updateCartItemQty(product.id, -1));
      row.querySelector(`[data-cart-plus="${product.id}"]`).addEventListener('click', () => updateCartItemQty(product.id, 1));
      row.querySelector(`[data-cart-remove="${product.id}"]`).addEventListener('click', () => removeCartItem(product.id));

      dom.cartItemsContainer.appendChild(row);
    });
  }

  function openCartDrawer() {
    prefillCheckoutFromUser();
    dom.cartBackdrop.classList.remove('hidden');
    dom.cartDrawer.classList.add('open');
    dom.cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    dom.cartDrawer.classList.remove('open');
    dom.cartBackdrop.classList.add('hidden');
    dom.cartDrawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // ============================================================
  // Authentication / User Profile (localStorage)
  // ============================================================
  function prefillCheckoutFromUser() {
    if (!state.currentUser) return;
    if (!dom.orderName.value) dom.orderName.value = state.currentUser.name || '';
    if (!dom.orderPhone.value) dom.orderPhone.value = state.currentUser.phone || '';
    if (!dom.orderAddress.value) dom.orderAddress.value = state.currentUser.address || '';
  }

  function updateAuthUI() {
    if (state.currentUser) {
      dom.authBtn.classList.add('logged-in');
      dom.authBtnLabel.textContent = state.currentUser.name.split(' ')[0];
      dom.authModalTitle.textContent = t('profileTitle');
      dom.authFormsView.classList.add('hidden');
      dom.authProfileView.classList.remove('hidden');

      dom.profileAvatar.textContent = (state.currentUser.name || 'U')[0].toUpperCase();
      dom.profileName.textContent = state.currentUser.name;
      dom.profilePhone.textContent = state.currentUser.phone || '';
      dom.profileEmail.textContent = state.currentUser.email || '';
      dom.profileAddress.textContent = state.currentUser.address || '';
      prefillCheckoutFromUser();
    } else {
      dom.authBtn.classList.remove('logged-in');
      dom.authBtnLabel.textContent = t('navRegister');
      dom.authModalTitle.textContent = t('authTitle');
      dom.authFormsView.classList.remove('hidden');
      dom.authProfileView.classList.add('hidden');
    }
  }

  function openAuthModal() {
    updateAuthUI();
    dom.authModalBackdrop.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeAuthModal() {
    dom.authModalBackdrop.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // ============================================================
  // Telegram Order Submission (Serverless + Optional Static Test)
  // ============================================================
  function buildTelegramText(order) {
    const lines = [
      `🛍 <b>YANGI BUYURTMA #${order.orderId} — Teleshop</b>`,
      `🌐 Til / Language: <b>${order.lang.toUpperCase()}</b>`,
      ``,
      `👤 <b>Mijoz:</b> ${escapeHtml(order.customer.name)}`,
      `📞 <b>Telefon:</b> ${escapeHtml(order.customer.phone)}`,
      `📍 <b>Manzil / Izoh:</b> ${escapeHtml(order.customer.address || 'Kiritilmagan')}`,
      ``,
      `📱 <b>Tanlangan telefonlar:</b>`,
    ];

    order.items.forEach((item, idx) => {
      lines.push(
        `${idx + 1}. ${escapeHtml(item.name)} — <b>${item.qty} dona</b> × ${formatUsd(item.price)} = <b>${formatUsd(item.subtotalUsd)}</b>`
      );
    });

    lines.push(``);
    lines.push(`📦 <b>Jami soni:</b> ${order.totalQty} dona`);
    lines.push(`💰 <b>Umumiy summa:</b> ${formatUsd(order.totalUsd)} (${formatUzs(order.totalUsd)})`);
    return lines.join('\n');
  }

  async function sendOrderToEndpoints(payload) {
    const endpoints =
      CFG.ORDER_ENDPOINT && CFG.ORDER_ENDPOINT !== 'auto'
        ? [CFG.ORDER_ENDPOINT]
        : ['/api/order', '/.netlify/functions/order'];

    // Skip relative serverless fetch when opened directly from local file://
    if (window.location.protocol !== 'file:') {
      for (const url of endpoints) {
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            return { ok: true, mode: 'serverless' };
          }
          if (res.status === 404 || res.status === 405) {
            continue;
          }
          const errData = await res.json().catch(() => ({}));
          if (errData && errData.error && !String(errData.error).includes('not configured')) {
            throw new Error(errData.error);
          }
        } catch (err) {
          if (err && err.name !== 'TypeError' && !String(err.message).includes('Failed to fetch')) {
            throw err;
          }
        }
      }
    }

    // Optional Direct Telegram Fallback for pure static local testing
    const direct = CFG.DIRECT_TELEGRAM_TEST;
    if (direct && direct.enabled && direct.BOT_TOKEN && direct.CHAT_ID) {
      const tgUrl = `https://api.telegram.org/bot${direct.BOT_TOKEN}/sendMessage`;
      const res = await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: direct.CHAT_ID,
          text: buildTelegramText(payload),
          parse_mode: 'HTML',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.description || 'Telegram API error');
      }
      return { ok: true, mode: 'direct' };
    }

    return { ok: true, mode: 'demo' };
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    const { items, totalQty, totalUsd } = getCartDetails();

    if (items.length === 0) {
      showToast(t('toastValidationCart'), 'error');
      return;
    }

    const name = dom.orderName.value.trim();
    const phone = dom.orderPhone.value.trim();
    const address = dom.orderAddress.value.trim();

    if (!name || !phone) {
      showToast(t('toastValidationOrder'), 'error');
      return;
    }

    const orderId = 'TS-' + String(Date.now()).slice(-6);
    const payload = {
      orderId,
      lang: state.lang,
      customer: { name, phone, address },
      items: items.map(({ product, qty, subtotalUsd }) => ({
        id: product.id,
        name: product.name,
        price: product.price,
        qty,
        subtotalUsd,
      })),
      totalQty,
      totalUsd,
      totalUzs: Math.round(totalUsd * (CFG.USD_TO_UZS || 12800)),
      createdAt: new Date().toISOString(),
    };

    const btnSpan = dom.submitOrderBtn.querySelector('span');
    dom.submitOrderBtn.disabled = true;
    if (btnSpan) btnSpan.textContent = t('sendingOrderBtn');

    try {
      const result = await sendOrderToEndpoints(payload);
      clearCart(true);
      closeCartDrawer();
      if (result.mode === 'demo') {
        showToast(t('toastOrderNoConfig', { id: orderId }), 'info');
      } else {
        showToast(t('toastOrderSuccess', { id: orderId }), 'success');
      }
    } catch (err) {
      showToast(t('toastOrderError', { err: err.message || 'Network error' }), 'error');
    } finally {
      dom.submitOrderBtn.disabled = false;
      if (btnSpan) btnSpan.textContent = t('placeOrderBtn');
    }
  }

  // ============================================================
  // Event Binding & Initialization
  // ============================================================
  function bindEvents() {
    // Theme toggle
    dom.themeToggle.addEventListener('click', () => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      showToast(t(next === 'dark' ? 'themeSwitchedDark' : 'themeSwitchedLight'), 'info');
    });

    // Language select
    dom.langSelect.addEventListener('change', (e) => {
      applyLanguage(e.target.value);
    });

    // Search (desktop + mobile)
    const handleSearch = (value) => {
      state.search = value;
      state.page = 1;
      dom.searchInput.value = value;
      dom.mobileSearchInput.value = value;
      dom.searchClear.classList.toggle('hidden', !value);
      renderProducts();
    };

    dom.searchInput.addEventListener('input', (e) => handleSearch(e.target.value));
    dom.mobileSearchInput.addEventListener('input', (e) => handleSearch(e.target.value));
    dom.searchClear.addEventListener('click', () => handleSearch(''));

    // Mobile drawer toggle
    dom.mobileMenuBtn.addEventListener('click', () => {
      dom.mobileDrawer.classList.toggle('hidden');
    });

    document.querySelectorAll('.mobile-nav-link, .nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        dom.mobileDrawer.classList.add('hidden');
        const target = link.getAttribute('data-nav');
        document.querySelectorAll('.nav-link').forEach((n) => n.classList.remove('active'));
        document.querySelectorAll(`.nav-link[data-nav="${target}"]`).forEach((n) => n.classList.add('active'));

        if (target === 'deals') {
          state.category = 'deals';
          dom.categoryFilter.value = 'deals';
          state.page = 1;
          renderProducts();
        }
      });
    });

    // Filters & Sorting
    dom.categoryFilter.addEventListener('change', (e) => {
      state.category = e.target.value;
      state.page = 1;
      renderProducts();
    });

    dom.priceFilter.addEventListener('change', (e) => {
      state.priceRange = e.target.value;
      state.page = 1;
      renderProducts();
    });

    dom.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      state.page = 1;
      renderProducts();
    });

    const resetAllFilters = () => {
      state.search = '';
      state.brand = 'all';
      state.category = 'all';
      state.priceRange = 'all';
      state.sort = 'featured';
      state.page = 1;
      dom.searchInput.value = '';
      dom.mobileSearchInput.value = '';
      dom.searchClear.classList.add('hidden');
      dom.categoryFilter.value = 'all';
      dom.priceFilter.value = 'all';
      dom.sortSelect.value = 'featured';
      renderBrandPills();
      renderProducts();
    };

    dom.resetFiltersBtn.addEventListener('click', resetAllFilters);

    // Quick deal / new filter buttons
    const jumpToCategory = (cat) => {
      state.category = cat;
      dom.categoryFilter.value = cat;
      state.page = 1;
      renderProducts();
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    };

    dom.heroDealsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      jumpToCategory('deals');
    });
    dom.filterDealsBtn.addEventListener('click', () => jumpToCategory('deals'));
    dom.filterNewBtn.addEventListener('click', () => jumpToCategory('new'));
    dom.filterAllBtn.addEventListener('click', () => jumpToCategory('all'));

    // Hero featured phone quick add & fallback
    if (PRODUCTS.length > 0) {
      attachImageFallback(dom.heroFeaturedImg, PRODUCTS[0]);
      dom.heroQuickAdd.addEventListener('click', () => addToCart(PRODUCTS[0].id, 1));
    }

    // Cart drawer
    dom.cartBtn.addEventListener('click', openCartDrawer);
    dom.openCartFromContact.addEventListener('click', openCartDrawer);
    dom.closeCartBtn.addEventListener('click', closeCartDrawer);
    dom.cartBackdrop.addEventListener('click', closeCartDrawer);
    dom.clearCartBtn.addEventListener('click', () => clearCart(false));
    dom.checkoutForm.addEventListener('submit', handleCheckoutSubmit);

    // Auth modal
    dom.authBtn.addEventListener('click', openAuthModal);
    dom.closeAuthModal.addEventListener('click', closeAuthModal);
    dom.authModalBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.authModalBackdrop) closeAuthModal();
    });

    document.querySelectorAll('.auth-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-tab');
        document.querySelectorAll('.auth-tab').forEach((tBtn) => tBtn.classList.remove('active'));
        tab.classList.add('active');
        dom.registerForm.classList.toggle('hidden', target !== 'register');
        dom.loginForm.classList.toggle('hidden', target !== 'login');
      });
    });

    dom.registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = dom.regName.value.trim();
      const phone = dom.regPhone.value.trim();
      const email = dom.regEmail.value.trim();
      const address = dom.regAddress.value.trim();
      const password = dom.regPassword.value;

      if (!name || !phone || password.length < 4) return;

      const users = loadJson(STORAGE_KEYS.USERS, []);
      const userObj = { name, phone, email, address, password };
      const existingIdx = users.findIndex((u) => u.phone === phone);
      if (existingIdx >= 0) users[existingIdx] = userObj;
      else users.push(userObj);

      saveJson(STORAGE_KEYS.USERS, users);
      state.currentUser = userObj;
      saveJson(STORAGE_KEYS.CURRENT_USER, userObj);
      updateAuthUI();
      closeAuthModal();
      showToast(t('toastRegistered', { name }), 'success');
    });

    dom.loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const phone = dom.loginPhone.value.trim();
      const password = dom.loginPassword.value;
      const users = loadJson(STORAGE_KEYS.USERS, []);
      const found = users.find((u) => u.phone === phone && u.password === password);

      if (!found) {
        showToast(t('toastInvalidLogin'), 'error');
        return;
      }

      state.currentUser = found;
      saveJson(STORAGE_KEYS.CURRENT_USER, found);
      updateAuthUI();
      closeAuthModal();
      showToast(t('toastLoggedIn', { name: found.name }), 'success');
    });

    dom.logoutBtn.addEventListener('click', () => {
      state.currentUser = null;
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      updateAuthUI();
      closeAuthModal();
      showToast(t('toastLoggedOut'), 'info');
    });

    // Product detail modal
    dom.closePmModal.addEventListener('click', closeProductModal);
    dom.pmBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.pmBackdrop) closeProductModal();
    });
    dom.pmQtyMinus.addEventListener('click', () => {
      state.modalQty = Math.max(1, state.modalQty - 1);
      dom.pmQtyVal.textContent = state.modalQty;
    });
    dom.pmQtyPlus.addEventListener('click', () => {
      state.modalQty += 1;
      dom.pmQtyVal.textContent = state.modalQty;
    });
    dom.pmAddBtn.addEventListener('click', () => {
      if (state.activeModalProductId) {
        addToCart(state.activeModalProductId, state.modalQty);
        closeProductModal();
      }
    });

    // Escape key closes open overlays
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCartDrawer();
        closeAuthModal();
        closeProductModal();
      }
    });
  }

  function init() {
    if (dom.statModels) dom.statModels.textContent = `${PRODUCTS.length}+`;
    if (dom.footerYear) dom.footerYear.textContent = String(new Date().getFullYear());
    applyTheme(state.theme);
    bindEvents();
    applyLanguage(state.lang);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
