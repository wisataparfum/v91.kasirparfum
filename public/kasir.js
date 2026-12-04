
// ============================================================================
// WISATA PARFUM POS — STATE UTAMA & HYDRATION DATA LENGKAP
// ============================================================================
let appState = {
  currentUser: null, // Wajib login di awal untuk membuka dashboard & menu
  users: [],
  settings: {
    theme: 'light',
    stockMode: 'WITH_STOCK', // 'WITH_STOCK' atau 'NO_STOCK'
    appName: 'Wisata Parfum POS',
    storeName: 'WISATA PARFUM',
    storeAddress: 'Jl. Raya Cipayung, Jakarta Timur • Telp/WA: 085692009910',
    bestSellers: 'PRE-00023,PRE-00172,PRE-00087',
    receiptFooter: 'Terima kasih telah berbelanja di Wisata Parfum.\nGaransi wangi tahan lama & kualitas bibit terbaik.\nWA Order: 085692009910 • Email: wisataparfum10@gmail.com',
    waPhone: '085692009910',
    waGreeting: 'Halo Kak *{pelanggan}*, terima kasih telah berbelanja di *{nama_aplikasi}* 🌸',
    waTemplate: '{sapaan}\n\n*NOTA DIGITAL PEMBELIAN PARFUM*\n• *No. Nota:* {no_nota}\n• *Tanggal:* {tanggal}\n• *Dilayani Oleh:* {kasir}\n\n*RINCIAN PESANAN:*\n{rincian_item}\n\n• *Subtotal:* {subtotal}\n• *Diskon:* {diskon}\n• *TOTAL BAYAR:* *{total}*\n• *Metode Bayar:* {metode}\n• *Kembalian:* {kembalian}\n\n{penutup}\n_Hotline WA: 085692009910 | Email: wisataparfum10@gmail.com_',
    waClosing: 'Simpan nota digital ini sebagai bukti garansi kepuasan pelanggan Wisata Parfum. Ditunggu kunjungan berikutnya ya Kak! 🙏✨',
    emailSender: 'wisataparfum10@gmail.com',
    emailSenderName: 'Wisata Parfum',
    integration: {
      emailLoggedIn: false,
      emailAuthMode: 'APP_PASSWORD',
      emailPasskey: '',
      emailQuota: 500,
      waLinked: false,
      waDeviceName: 'Kasir Web Wisata Parfum (085692009910)',
      waSessionId: '',
      waGatewayUrl: '',
      waGatewayToken: '',
      autoSendEmailOnSave: false,
      autoSendWaOnSave: false,
      autoCcOwnerEmail: true
    },
    autoDispatchLogs: [],
    emailSubject: 'Nota Digital Pembelian {no_nota} - Wisata Parfum',
    emailTemplate: 'Yth. Bapak/Ibu {pelanggan},\n\nTerima kasih atas kepercayaan Anda berbelanja di WISATA PARFUM.\nBerikut adalah rincian Nota Digital transaksi Anda:\n\n--------------------------------------------\nNOMOR NOTA : {no_nota}\nTANGGAL    : {tanggal}\nKASIR/SALES: {kasir}\nMETODE     : {metode}\n--------------------------------------------\nRINCIAN PRODUK & VARIAN:\n{rincian_item}\n--------------------------------------------\nSUBTOTAL   : {subtotal}\nDISKON     : {diskon}\nTOTAL BAYAR: {total}\nKEMBALIAN  : {kembalian}\n--------------------------------------------\n\nSalam Harum & Elegan,\nManajemen WISATA PARFUM\nWhatsApp Resmi : 085692009910\nEmail Resmi    : wisataparfum10@gmail.com'
  },
  products: [],
  priceVariants: [],
  privacyData: [],
  customers: [],
  suppliers: [],
  salesStaff: [],
  transactions: [],
  archives: [],
  paymentGatewayLogs: [],
  operationalExpenses: [],
  receivables: [],
  dailyClosings: [],
  activityLogs: []
};

let posCart = [];
let posProductVariantSelection = {};
let lastSavedTransactionId = null;
let pendingConfirmCallback = null;
let currentCrudContext = null;
let parsedImportData = null;
let summaryChart1 = null;
let summaryChart2 = null;
let activePdfColumns = [];
let deferredPwaPrompt = null;
let authToken = '';
let hasActiveSession = false;
let checkoutPending = false;
let lastCheckout = null;

const initialState = structuredClone(appState);

function initMasterData() {
  try { localStorage.removeItem('v91_kasirparfum_master_state_v2'); } catch (_) {}
  try { sessionStorage.removeItem('v91_kasirparfum_jwt_token'); } catch (_) {}
  try { appState.settings.theme = localStorage.getItem('kasir-theme') || 'light'; } catch (_) {}
}

function saveState() {
  try { localStorage.setItem('kasir-theme', appState.settings.theme); } catch (_) {}
}

function addActivityLog(aksi, kodeProduk, detail) {
  const nowStr = formatDateTimeNow();
  const uname = appState.currentUser ? appState.currentUser.username : 'GUEST';
  const nextId = ("LOG-" + (String(appState.activityLogs.length + 1).padStart(4, '0')));
  appState.activityLogs.unshift({
    id: nextId,
    waktu: nowStr,
    username: uname,
    aksi,
    kodeProduk: kodeProduk || '-',
    detail
  });
  saveState();
}

// ============================================================================
// TEMA PROFESIONAL & MODE MALAM + PWA MANIFEST DINAMIS
// ============================================================================
function applyTheme(themeName) {
  const t = (themeName === 'dark') ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', t);
  appState.settings.theme = t;
  document.querySelectorAll('.theme-chip-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('data-theme-btn') === t);
  });
  const hdrSel = document.getElementById('headerThemeSelect');
  if (hdrSel) hdrSel.value = t;
  const setSel = document.getElementById('setDefaultTheme');
  if (setSel) setSel.value = t;
  const metaColor = document.getElementById('metaThemeColor');
  if (metaColor) {
    metaColor.setAttribute('content', '#09090B');
  }
  saveState();
}

function detectClientDeviceOs() {
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'Android';
  if (/iPad|iPhone|iPod/.test(ua)) return 'iOS / iPadOS';
  if (/Win/.test(ua)) return 'Windows PC';
  if (/Mac/.test(ua)) return 'macOS';
  return 'Perangkat Desktop / Mobile';
}

function setupPwaInstallability() {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPwaPrompt = event;
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(console.warn);
}

function openInstallPwaModal() {
  document.getElementById('installPwaModal').classList.add('open');
}

async function triggerNativePwaInstall() {
  const status = document.getElementById('directInstallStatusBox');
  if (deferredPwaPrompt) {
    const prompt = deferredPwaPrompt;
    deferredPwaPrompt = null;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    status.textContent = outcome === 'accepted' ? 'Permintaan instalasi diterima.' : 'Instalasi dibatalkan.';
  } else {
    status.textContent = /iPad|iPhone|iPod/.test(navigator.userAgent)
      ? 'Di Safari, buka Bagikan lalu pilih Tambahkan ke Layar Utama.'
      : 'Buka menu browser, lalu pilih Instal aplikasi atau Tambahkan ke Layar Utama.';
  }
  status.style.display = 'block';
}

// ============================================================================
// UTILITAS FORMAT RUPIAH, TANGGAL & GAMBAR BOTOL SVG OTOMATIS
// ============================================================================
function formatRp(num) {
  const n = Number(num) || 0;
  return 'Rp ' + n.toLocaleString('id-ID');
}

function formatDateTimeNow() {
  const d = new Date();
  const pad = function(x) { return String(x).padStart(2, '0'); };
  return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

function getTodayCompactStr() {
  const d = new Date();
  const pad = function(x) { return String(x).padStart(2, '0'); };
  return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
}

function getDailyTrxCountToday() {
  const todayPrefix = formatDateTimeNow().slice(0, 10);
  let cnt = 0;
  (appState.transactions || []).forEach(function(t) {
    if (String(t.waktu || '').indexOf(todayPrefix) === 0) cnt++;
  });
  return cnt;
}

function makePerfumeSvgDataUri(kode, kat) {
  const bg = kat === 'CLASSIC' ? '#E5EEF9' : (kat === 'LAUNDRY' ? '#E3F3EC' : '#FBF4E2');
  const fg = kat === 'CLASSIC' ? '#1D4ED8' : (kat === 'LAUNDRY' ? '#059669' : '#B48216');
  const short = (kode || 'WP').slice(0, 7);
  const svg = ("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"80\" height=\"80\" viewBox=\"0 0 80 80\"><rect width=\"80\" height=\"80\" rx=\"14\" fill=\"" + (bg) + "\"/><rect x=\"31\" y=\"12\" width=\"18\" height=\"8\" rx=\"3\" fill=\"#D4A437\"/><rect x=\"22\" y=\"22\" width=\"36\" height=\"44\" rx=\"9\" fill=\"#FFFFFF\" stroke=\"" + (fg) + "\" stroke-width=\"2.5\"/><text x=\"40\" y=\"47\" text-anchor=\"middle\" fill=\"" + (fg) + "\" font-family=\"sans-serif\" font-weight=\"800\" font-size=\"10\">" + (short) + "</text></svg>");
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

function showToast(msg) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 3400);
}

// ============================================================================
// SISTEM KEAMANAN WAJIB LOGIN AWAL & HAK AKSES 3-TINGKAT (PEMILIK / ADMIN / KASIR)
// ============================================================================
function isOwnerLoggedIn() {
  return Boolean(appState.currentUser && (appState.currentUser.role === 'Pemilik' || appState.currentUser.role === 'Administrator'));
}

function isAdminLoggedIn() {
  return Boolean(appState.currentUser && appState.currentUser.role === 'Admin');
}

function isAdminOrOwner() {
  return isOwnerLoggedIn() || isAdminLoggedIn();
}

function updateRoleUI() {
  const gateScreen = document.getElementById('authGateScreen');
  const appShell = document.getElementById('appProtectedShell');

  // WAJIB LOGIN DI AWAL: Jika belum login, sembunyikan seluruh dashboard dan menu
  if (!appState.currentUser) {
    gateScreen.style.display = 'flex';
    appShell.style.display = 'none';
    return;
  }

  gateScreen.style.display = 'none';
  appShell.style.display = 'block';

  const ownerUnlocked = isOwnerLoggedIn();
  const adminUnlocked = isAdminOrOwner();
  const text = document.getElementById('activeUserText');
  text.textContent = ownerUnlocked
    ? ("👑 Pemilik: " + (appState.currentUser.namaLengkap))
    : isAdminLoggedIn()
    ? ("🛠️ Admin: " + (appState.currentUser.namaLengkap))
    : ("🧑‍💼 Kasir: " + (appState.currentUser.namaLengkap));

  const stockBadge = document.getElementById('hdrStockModeBadge');
  if (stockBadge) {
    stockBadge.textContent = appState.settings.stockMode === 'NO_STOCK' ? '♾️ TANPA STOK' : '📦 STOK AKTIF';
  }

  const hdrTitleEl = document.getElementById('hdrBrandTitle');
  const hdrSubEl = document.getElementById('hdrBrandSub');
  const appTitle = appState.settings.appName || 'Wisata Parfum POS';
  const storeLabel = appState.settings.storeName || 'WISATA PARFUM';
  if (hdrTitleEl) hdrTitleEl.textContent = appTitle;
  if (hdrSubEl) {
    hdrSubEl.textContent = storeLabel + ' • WA: ' + (appState.settings.waPhone || '085692009910') + ' • Email: ' + (appState.settings.emailSender || 'wisataparfum10@gmail.com');
  }
  document.title = appTitle + ' — Sistem Kasir & Inventaris Parfum';

  const setCount = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setCount('navCountProd', (appState.products || []).length);
  setCount('countTrxActive', (appState.transactions || []).length);
  setCount('countTrxArchive', (appState.archives || []).length);
  updateHeldSalesBadge();
  setCount('countExpensesBadge', (appState.operationalExpenses || []).length);
  setCount('countReceivablesBadge', (appState.receivables || []).filter(r => (Number(r.sisaPiutang) || 0) > 0).length);
  setCount('countManualPayBadge', (appState.paymentGatewayLogs || []).length);
  setCount('countCustomersBadge', (appState.customers || []).length);
  setCount('countSalesBadge', (appState.salesStaff || []).length);
  setCount('countVariantsBadge', (appState.priceVariants || []).length);
  setCount('countSuppliersBadge', (appState.suppliers || []).length);

  // HAK AKSES 3-TINGKAT:
  // .owner-nav-item / .owner-only-el -> Khusus Pemilik (Formula/HPP, Pemasok, Email/WA, Pengaturan Toko, Pengguna & Log)
  // .admin-nav-item / .admin-only-el -> Admin & Pemilik (Kelola Produk, Stok Massal, Arsip, Excel, Verifikasi QRIS, Sinkron Cloud)
  document.querySelectorAll('.owner-nav-item').forEach(el => {
    el.style.display = ownerUnlocked ? '' : 'none';
  });
  document.querySelectorAll('.owner-only-el').forEach(el => {
    el.style.display = ownerUnlocked ? '' : 'none';
  });
  document.querySelectorAll('.admin-nav-item').forEach(el => {
    el.style.display = adminUnlocked ? '' : 'none';
  });
  document.querySelectorAll('.admin-only-el').forEach(el => {
    el.style.display = adminUnlocked ? '' : 'none';
  });

  // Redirect otomatis jika tab aktif di luar wewenang role
  const ownerOnlyTabs = ['privacy', 'settings', 'waemail', 'access'];
  const adminOnlyTabs = ['excel', 'paygateway'];
  if (!ownerUnlocked && ownerOnlyTabs.includes(currentActiveTab)) {
    switchTab('pos');
  } else if (!adminUnlocked && adminOnlyTabs.includes(currentActiveTab)) {
    switchTab('pos');
  }

  // Lazy Render: hanya render menu & sub-menu yang sedang aktif agar aplikasi jauh lebih ringan
  renderCurrentActiveSectionOnly();
}

function computeLocalCheckHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function completeUserLoginSession(userObj) {
  document.getElementById('gateErrorMsg').style.display = 'none';
  document.getElementById('gateUsernameInput').value = '';
  document.getElementById('gatePasswordInput').value = '';
  appState.currentUser = {
    username: userObj.username,
    role: userObj.role,
    namaLengkap: userObj.namaLengkap
  };
  addActivityLog('USER_LOGIN', '-', userObj.role + ' (' + userObj.namaLengkap + ') berhasil login');
  updateRoleUI();
  switchTab(isAdminOrOwner() ? 'summary' : 'pos');
  showToast('Selamat datang, ' + userObj.namaLengkap + ' (' + userObj.role + ')');
}

function handleLoginSubmit(e) {
  if (e && e.preventDefault) e.preventDefault();
  const u = (document.getElementById('gateUsernameInput').value || '').trim().toLowerCase();
  const p = (document.getElementById('gatePasswordInput').value || '').trim();
  const errEl = document.getElementById('gateErrorMsg');

  errEl.textContent = 'Username atau password/PIN tidak valid.';
  errEl.style.display = 'none';
  showToast('Memverifikasi akun…');
  callGasBackend('authenticateUserV91', { username: u, password: p }, function(res) {
    if (res && res.status === 'success' && res.user) {
      hasActiveSession = true;
      if (res.token) setV91AuthToken(res.token);
      initGasCloudBootstrap(function(loaded) {
        if (loaded) completeUserLoginSession(res.user);
        else {
          hasActiveSession = false;
          setV91AuthToken('');
          errEl.textContent = 'Data toko gagal dimuat. Periksa koneksi dan coba kembali.';
          errEl.style.display = 'block';
        }
      });
    } else {
      errEl.textContent = res?.message || 'Login gagal.';
      errEl.style.display = 'block';
    }
  }, function() {
    errEl.textContent = 'Server kasir tidak dapat dihubungi.';
    errEl.style.display = 'block';
  });
  return false;
}

function handleLogout() {
  openConfirmModal(
    'Konfirmasi Keluar & Kunci Aplikasi',
    'Yakin ingin keluar dari sesi saat ini? Aplikasi akan langsung dikunci kembali ke layar Login utama.',
    () => {
      if (typeof waLiveCaptureStream !== 'undefined' && waLiveCaptureStream) {
        try { waLiveCaptureStream.getTracks().forEach(function(t) { t.stop(); }); } catch (e) {}
        waLiveCaptureStream = null;
      }
      addActivityLog('USER_LOGOUT', '-', ("Pengguna keluar dari sesi aktif"));
      hasActiveSession = false;
      setV91AuthToken('');
      try { sessionStorage.removeItem('kasir-active-tab'); } catch (_) {}
      fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
        .catch(function() {})
        .finally(function() {
          window.location.reload();
        });
    }
  );
}

// ============================================================================
// MODAL KONFIRMASI UNIVERSAL ("YAKIN LANJUTKAN / BATAL")
// ============================================================================
function openConfirmModal(title, message, onConfirm) {
  document.getElementById('confirmModalTitle').textContent = title;
  document.getElementById('confirmModalMessage').textContent = message;
  pendingConfirmCallback = onConfirm;
  const btn = document.getElementById('btnConfirmProceed');
  btn.onclick = () => {
    const cb = pendingConfirmCallback;
    pendingConfirmCallback = null;
    closeModal('confirmActionModal');
    if (typeof cb === 'function') cb();
  };
  document.getElementById('confirmActionModal').classList.add('open');
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('open');
}

// ============================================================================
// SETTING MASSAL STOK (DENGAN STOK ATAU TANPA STOK)
// ============================================================================
function openBulkStockModal() {
  if (!isAdminOrOwner()) {
    showToast('Hanya Admin atau Pemilik yang dapat mengubah pengaturan massal stok.');
    return;
  }
  document.getElementById('bulkStockModeSelect').value = appState.settings.stockMode || 'WITH_STOCK';
  document.getElementById('bulkStockActionType').value = 'NONE';
  document.getElementById('bulkStockModal').classList.add('open');
}

function executeBulkStockUpdate() {
  if (!isAdminOrOwner()) return;
  const newMode = document.getElementById('bulkStockModeSelect').value;
  const targetCat = document.getElementById('bulkStockTargetCat').value;
  const actionType = document.getElementById('bulkStockActionType').value;
  const valMl = Math.max(0, Number(document.getElementById('bulkStockValueInput').value) || 0);

  const modeText = newMode === 'NO_STOCK' ? 'Mode Tanpa Stok (Bebas Stok)' : 'Mode Dengan Stok (Potong Stok Otomatis)';

  openConfirmModal(
    'Konfirmasi Setting Massal Stok',
    ("Yakin ingin menerapkan \"" + (modeText) + "\" dan pembaruan stok massal pada kategori \"" + (targetCat) + "\"?"),
    () => {
      appState.settings.stockMode = newMode;
      let count = 0;
      if (actionType !== 'NONE') {
        appState.products.forEach(p => {
          if (targetCat === 'ALL' || p.kategori === targetCat) {
            if (actionType === 'SET') p.stokMl = valMl;
            else if (actionType === 'ADD') p.stokMl = (Number(p.stokMl) || 0) + valMl;
            count++;
          }
        });
      }
      saveState();
      showToast('⏳ Menyimpan pengaturan stok ke Supabase...');
      callGasBackend('updateBulkStockV91', { stockMode: newMode, targetCategory: targetCat, actionType: actionType, valueMl: valMl, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' }, function(res) {
        if (res && res.status === 'success') {
          addActivityLog('BULK_STOCK_SETTING', targetCat, ("Setting stok massal: " + (modeText) + " (" + (count) + " produk diperbarui)"));
          closeModal('bulkStockModal');
          updateRoleUI();
          loadSettingsToForm();
          initGasCloudBootstrap();
          showToast(("Setting massal stok berhasil diterapkan (" + (modeText) + ")!"));
        } else {
          showToast('⚠️ ' + ((res && res.message) || 'Gagal menerapkan pengaturan stok massal.'));
          initGasCloudBootstrap();
        }
      }, function() {
        showToast('⚠️ Koneksi terputus saat menyimpan pengaturan stok.');
        initGasCloudBootstrap();
      });
    }
  );
}

// ============================================================================
// NAVIGASI SIDEBAR SAMPING, TAB & SUBTAB
// ============================================================================
let currentActiveTab = 'pos';

const PAGE_TAB_TITLES = {
  summary: 'Dashboard & Laporan',
  pos: 'Kasir (POS)',
  finance: 'Keuangan & Tutup Buku',
  products: 'Produk & Harga',
  crm: 'Pelanggan & Tim',
  privacy: 'Formula, HPP & Pemasok',
  paygateway: 'QRIS & Pembayaran',
  waemail: 'Email & WhatsApp',
  excel: 'Ekspor & Impor Excel',
  settings: 'Pengaturan Toko',
  access: 'Pengguna & Log'
};

function toggleAppSidebar() {
  const shell = document.getElementById('appProtectedShell');
  if (!shell) return;
  if (window.innerWidth <= 960) {
    shell.classList.toggle('mobile-sidebar-open');
  } else {
    const collapsed = shell.classList.toggle('sidebar-collapsed');
    try { localStorage.setItem('kasir-sidebar-collapsed', collapsed ? '1' : '0'); } catch (_) {}
  }
}

function closeMobileSidebar() {
  const shell = document.getElementById('appProtectedShell');
  if (shell) shell.classList.remove('mobile-sidebar-open');
}

function restoreSidebarState() {
  const shell = document.getElementById('appProtectedShell');
  if (!shell) return;
  try {
    if (window.innerWidth > 960 && localStorage.getItem('kasir-sidebar-collapsed') === '1') {
      shell.classList.add('sidebar-collapsed');
    }
  } catch (_) {}
}

function switchTab(tabId) {
  const ownerOnlyTabs = ['privacy', 'settings', 'waemail', 'access'];
  const adminOrOwnerTabs = ['ownerhub', 'paygateway', 'excel'];
  if (ownerOnlyTabs.indexOf(tabId) !== -1 && !isOwnerLoggedIn()) {
    showToast('Menu ini khusus untuk akses Pemilik.');
    return;
  }
  if (adminOrOwnerTabs.indexOf(tabId) !== -1 && !isAdminOrOwner()) {
    showToast('Menu ini khusus untuk akses Admin atau Pemilik.');
    return;
  }

  // Jika user klik "Panel Manajemen/Pemilik" (ownerhub) dari mobile bottom nav
  let targetSection = tabId === 'ownerhub' ? (isOwnerLoggedIn() ? 'privacy' : 'paygateway') : tabId;
  const isOwnerHubChild = ['privacy', 'paygateway', 'waemail', 'excel', 'settings', 'access'].indexOf(targetSection) !== -1;

  currentActiveTab = targetSection;
  try { sessionStorage.setItem('kasir-active-tab', targetSection); } catch (_) {}
  const activeTopNavKey = isOwnerHubChild ? 'ownerhub' : targetSection;

  document.querySelectorAll('.sidebar-nav-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === targetSection);
  });
  document.querySelectorAll('.nav-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === activeTopNavKey);
  });
  document.querySelectorAll('.mob-nav-item').forEach(function(btn) {
    btn.classList.toggle('active', btn.getAttribute('data-mob-tab') === activeTopNavKey);
  });
  document.querySelectorAll('.page-section').forEach(function(sec) {
    sec.classList.toggle('active', sec.id === ('sec-' + targetSection));
  });

  const topbarTitle = document.getElementById('topbarPageTitle');
  if (topbarTitle) {
    topbarTitle.textContent = PAGE_TAB_TITLES[targetSection] || 'Wisata Parfum POS';
  }

  closeMobileSidebar();

  // Tampilkan sub-menu bar Panel Manajemen/Pemilik hanya di mobile
  const hubBar = document.getElementById('ownerHubSubmenuBar');
  if (hubBar) {
    hubBar.style.display = (isOwnerHubChild && isAdminOrOwner() && window.innerWidth <= 960) ? 'flex' : 'none';
    const hubMap = {
      privacy: 'hubBtnPrivacy',
      paygateway: 'hubBtnPaygateway',
      waemail: 'hubBtnWaemail',
      excel: 'hubBtnExcel',
      settings: 'hubBtnSettings',
      access: 'hubBtnAccess'
    };
    Object.keys(hubMap).forEach(function(k) {
      const b = document.getElementById(hubMap[k]);
      if (b) b.className = (k === targetSection) ? 'btn btn-primary btn-sm' : 'btn btn-sm';
    });
  }

  // Tampilkan floating cart bar di mobile hanya saat di halaman POS
  const mobFab = document.getElementById('mobileCartFab');
  if (mobFab) {
    mobFab.style.visibility = targetSection === 'pos' ? 'visible' : 'hidden';
  }

  renderCurrentActiveSectionOnly();
}

function isElVisible(id) {
  const el = document.getElementById(id);
  return !!(el && el.style.display !== 'none');
}

function renderCurrentActiveSectionOnly() {
  const sec = currentActiveTab || 'pos';
  if (sec === 'pos') {
    if (isElVisible('posSubHeld')) renderHeldSalesTable();
    else if (isElVisible('posSubHistory')) renderTransactionHistoryTable();
    else if (isElVisible('posSubArchive')) renderArchiveTable();
    else renderPosCatalog();
  } else if (sec === 'finance') {
    renderFinanceModuleAll();
  } else if (sec === 'products') {
    if (isElVisible('prodSubVariants')) renderVariantsTable();
    else renderProductsTable();
  } else if (sec === 'privacy') {
    if (isElVisible('privSubVarCost')) renderPrivVarCostTable();
    else if (isElVisible('privSubSuppliers')) renderSuppliersTable();
    else renderPrivacyTable();
  } else if (sec === 'crm') {
    if (isElVisible('crmSubSales')) renderSalesTable();
    else renderCustomersTable();
  } else if (sec === 'summary') {
    renderSummaryDashboard();
  } else if (sec === 'paygateway') {
    renderPaymentGatewayModule();
  } else if (sec === 'waemail') {
    renderWaEmailIntegrationPanel();
  } else if (sec === 'settings') {
    loadSettingsToForm();
  } else if (sec === 'access') {
    renderUsersAndLogs();
  }
}

function switchPosSubtab(sub) {
  document.getElementById('posSubInput').style.display = sub === 'input' ? 'block' : 'none';
  const heldPanel = document.getElementById('posSubHeld');
  if (heldPanel) heldPanel.style.display = sub === 'held' ? 'block' : 'none';
  document.getElementById('posSubHistory').style.display = sub === 'history' ? 'block' : 'none';
  document.getElementById('posSubArchive').style.display = sub === 'archive' ? 'block' : 'none';

  document.getElementById('subPosInputBtn').className = sub === 'input' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  const heldBtn = document.getElementById('subPosHeldBtn');
  if (heldBtn) heldBtn.className = sub === 'held' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  document.getElementById('subPosHistoryBtn').className = sub === 'history' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  document.getElementById('subPosArchiveBtn').className = sub === 'archive' ? 'btn btn-primary btn-sm' : 'btn btn-sm';

  if (sub === 'held') renderHeldSalesTable();
  if (sub === 'history') renderTransactionHistoryTable();
  if (sub === 'archive') renderArchiveTable();
}

// ============================================================================
// FITUR NOTA TERTUNDA (HOLD SALES / ANTREAN KASIR)
// ============================================================================
const HELD_SALES_STORAGE_KEY = 'wp_pos_held_sales_v1';

function getHeldSalesList() {
  try {
    const raw = localStorage.getItem(HELD_SALES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveHeldSalesList(list) {
  try {
    localStorage.setItem(HELD_SALES_STORAGE_KEY, JSON.stringify(list || []));
  } catch (_) {}
  updateHeldSalesBadge();
}

function updateHeldSalesBadge() {
  const el = document.getElementById('countHeldSales');
  if (el) el.textContent = String(getHeldSalesList().length);
}

function holdCurrentPosSale() {
  if (!posCart || posCart.length === 0) {
    showToast('Keranjang masih kosong. Tambahkan parfum terlebih dahulu untuk menahan nota.');
    return;
  }

  const custSel = document.getElementById('posCustomerSelect');
  const salesSel = document.getElementById('posSalesSelect');
  const paySel = document.getElementById('posPayMethod');
  const discEl = document.getElementById('posDiscountInput');
  const noteEl = document.getElementById('posNoteInput');

  const kodePelanggan = custSel ? custSel.value : 'UMUM';
  const custObj = (appState.customers || []).find(function(c) { return c.kode === kodePelanggan; });
  const namaPelanggan = custObj ? custObj.nama : 'Pelanggan Umum';

  const kodeSales = salesSel ? salesSel.value : '';
  const salesObj = (appState.salesStaff || []).find(function(s) { return s.kode === kodeSales; });
  const namaSales = salesObj ? salesObj.nama : ((appState.currentUser && appState.currentUser.namaLengkap) || 'Kasir');

  const subtotal = posCart.reduce(function(acc, it) { return acc + (Number(it.subtotal) || 0); }, 0);
  const diskon = Math.max(0, Number(discEl ? discEl.value : 0) || 0);
  const totalTagihan = Math.max(0, subtotal - diskon);

  const list = getHeldSalesList();
  const nextNum = list.reduce(function(mx, h) {
    const m = String(h.id || '').match(/(\d+)$/);
    return Math.max(mx, m ? Number(m[1]) : 0);
  }, 0) + 1;
  const holdId = 'HOLD-' + String(nextNum).padStart(3, '0');

  const entry = {
    id: holdId,
    waktu: formatDateTimeNow(),
    kodePelanggan: kodePelanggan,
    namaPelanggan: namaPelanggan,
    kodeSales: kodeSales,
    namaSales: namaSales,
    metodeBayar: paySel ? paySel.value : 'Tunai',
    diskon: diskon,
    catatan: (noteEl ? noteEl.value : '').trim(),
    totalTagihan: totalTagihan,
    kasir: (appState.currentUser && appState.currentUser.namaLengkap) || 'Kasir',
    items: JSON.parse(JSON.stringify(posCart))
  };

  list.unshift(entry);
  saveHeldSalesList(list);

  posCart = [];
  if (discEl) discEl.value = 0;
  if (noteEl) noteEl.value = '';
  const cashEl = document.getElementById('posCashReceived');
  if (cashEl) cashEl.value = 0;
  recalcPosCart();
  renderHeldSalesTable();

  addActivityLog('HOLD_SALE', holdId, 'Menahan nota sementara untuk ' + namaPelanggan + ' (' + formatRp(totalTagihan) + ')');
  showToast('⏸️ Nota ditahan sebagai ' + holdId + ' (' + namaPelanggan + '). Tersimpan di tab Nota Tertunda.');
}

function renderHeldSalesTable() {
  updateHeldSalesBadge();
  const tbody = document.getElementById('heldSalesTbody');
  if (!tbody) return;
  const list = getHeldSalesList();
  if (list.length === 0) {
    tbody.innerHTML = sanitizeKasirMarkup(
      '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:24px;">Tidak ada nota tertunda saat ini. Gunakan tombol <strong>⏸️ Tahan Nota</strong> di Meja Kasir untuk menyimpan transaksi sementara.</td></tr>'
    );
    return;
  }

  tbody.innerHTML = sanitizeKasirMarkup(list.map(function(h) {
    const itemsSummary = (h.items || []).map(function(it) {
      return it.namaProduk + ' (' + it.namaVarian + ' x' + it.qty + ')';
    }).join(', ');
    return '<tr>' +
      '<td class="mono" style="font-weight:800;">' + h.id + '</td>' +
      '<td class="mono" style="font-size:11.5px;">' + h.waktu + '</td>' +
      '<td><strong>' + h.namaPelanggan + '</strong></td>' +
      '<td>' + h.namaSales + '<br><span style="font-size:10.5px;color:var(--text-muted);">Kasir: ' + (h.kasir || '-') + '</span></td>' +
      '<td style="max-width:260px;">' + itemsSummary + '</td>' +
      '<td>' + (h.catatan || '-') + '</td>' +
      '<td class="mono" style="font-weight:800;">' + formatRp(h.totalTagihan) + '</td>' +
      '<td><div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="resumeHeldSale(\'' + h.id + '\')">▶️ Lanjutkan</button>' +
        '<button type="button" class="btn btn-danger btn-sm" onclick="deleteHeldSale(\'' + h.id + '\')">🗑️</button>' +
      '</div></td>' +
    '</tr>';
  }).join(''));
}

function _applyHeldSaleToCart(holdId) {
  const list = getHeldSalesList();
  const idx = list.findIndex(function(h) { return h.id === holdId; });
  if (idx < 0) {
    showToast('Nota tertunda tidak ditemukan.');
    return;
  }
  const h = list[idx];
  posCart = JSON.parse(JSON.stringify(h.items || []));

  const custSel = document.getElementById('posCustomerSelect');
  if (custSel && h.kodePelanggan) custSel.value = h.kodePelanggan;
  const salesSel = document.getElementById('posSalesSelect');
  if (salesSel && h.kodeSales) salesSel.value = h.kodeSales;
  const paySel = document.getElementById('posPayMethod');
  if (paySel && h.metodeBayar) paySel.value = h.metodeBayar;
  const discEl = document.getElementById('posDiscountInput');
  if (discEl) discEl.value = Number(h.diskon) || 0;
  const noteEl = document.getElementById('posNoteInput');
  if (noteEl) noteEl.value = h.catatan || '';

  list.splice(idx, 1);
  saveHeldSalesList(list);

  onPosCustomerChange();
  onPosPayMethodChange();
  recalcPosCart();
  switchPosSubtab('input');
  showToast('▶️ Nota tertunda ' + holdId + ' (' + h.namaPelanggan + ') dipanggil kembali ke Meja Kasir.');
}

function resumeHeldSale(holdId) {
  if (posCart && posCart.length > 0) {
    openConfirmModal(
      'Lanjutkan Nota Tertunda ' + holdId,
      'Keranjang Meja Kasir saat ini masih berisi item. Yakin ingin mengganti keranjang aktif dengan nota tertunda "' + holdId + '"?',
      function() { _applyHeldSaleToCart(holdId); }
    );
  } else {
    _applyHeldSaleToCart(holdId);
  }
}

function deleteHeldSale(holdId) {
  openConfirmModal(
    'Hapus Nota Tertunda',
    'Yakin ingin menghapus nota tertunda "' + holdId + '" dari daftar antrean?',
    function() {
      const list = getHeldSalesList().filter(function(h) { return h.id !== holdId; });
      saveHeldSalesList(list);
      renderHeldSalesTable();
      showToast('Nota tertunda ' + holdId + ' berhasil dihapus.');
    }
  );
}

function switchProdSubtab(sub) {
  document.getElementById('prodSubMaster').style.display = sub === 'master' ? 'block' : 'none';
  document.getElementById('prodSubVariants').style.display = sub === 'variants' ? 'block' : 'none';
  document.getElementById('subProdMasterBtn').className = sub === 'master' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  document.getElementById('subProdVariantsBtn').className = sub === 'variants' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  if (sub === 'variants') renderVariantsTable();
  else renderProductsTable();
}

function switchCrmSubtab(sub) {
  document.getElementById('crmSubCustomers').style.display = sub === 'customers' ? 'block' : 'none';
  document.getElementById('crmSubSales').style.display = sub === 'sales' ? 'block' : 'none';
  document.getElementById('subCrmCustBtn').className = sub === 'customers' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  document.getElementById('subCrmSalesBtn').className = sub === 'sales' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  if (sub === 'sales') renderSalesTable();
  else renderCustomersTable();
}

function switchPrivacySubtab(sub) {
  document.getElementById('privSubFormula').style.display = sub === 'formula' ? 'block' : 'none';
  document.getElementById('privSubVarCost').style.display = sub === 'varcost' ? 'block' : 'none';
  document.getElementById('privSubSuppliers').style.display = sub === 'suppliers' ? 'block' : 'none';

  document.getElementById('subPrivFormulaBtn').className = sub === 'formula' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  document.getElementById('subPrivVarCostBtn').className = sub === 'varcost' ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  document.getElementById('subPrivSuppliersBtn').className = sub === 'suppliers' ? 'btn btn-primary btn-sm' : 'btn btn-sm';

  if (sub === 'formula') renderPrivacyTable();
  if (sub === 'varcost') renderPrivVarCostTable();
  if (sub === 'suppliers') renderSuppliersTable();
}

function scrollToCartPanel() {
  const el = document.getElementById('posCartPanelCard');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

// ============================================================================
// MENU 1: POS KASIR & KATALOG VARIAN PER PRODUK (MENDUKUNG MODE TANPA STOK)
// ============================================================================
function getVariantsForProductCategory(kategori) {
  const kat = (kategori || 'CLASSIC').toUpperCase();
  const list = appState.priceVariants.filter(v => v.kategori.toUpperCase() === kat && v.status !== 'NONAKTIF');
  return list.sort((a, b) => (a.urutan || 1) - (b.urutan || 1));
}

function renderPosCatalog() {
  const q = (document.getElementById('posSearchInput').value || '').trim().toLowerCase();
  const cat = document.getElementById('posCatFilter').value;
  const gen = document.getElementById('posGenderFilter').value;
  const isNoStock = appState.settings.stockMode === 'NO_STOCK';

  const filtered = appState.products.filter(p => {
    if (cat !== 'ALL' && p.kategori !== cat) return false;
    if (gen !== 'ALL' && p.gender !== gen) return false;
    if (q) {
      const hay = ("" + (p.kode) + " " + (p.nama) + " " + (p.notesDominan) + " " + (p.topNotes) + " " + (p.middleNotes) + " " + (p.baseNotes)).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  document.getElementById('posShowingCount').textContent = ("" + (filtered.length) + " Produk");
  document.getElementById('navCountProd').textContent = appState.products.length;

  const grid = document.getElementById('posCatalogGrid');
  const slice = paginateArray('posCatalog', filtered, 12, 'posCatalogPagination', 'renderPosCatalog');
  if (slice.length === 0) {
    grid.innerHTML = sanitizeKasirMarkup(
      '<div class="empty-state-box"><strong>Parfum tidak ditemukan</strong>Coba ubah kata kunci pencarian, kategori, atau filter gender.</div>'
    );
    return;
  }
  grid.innerHTML = sanitizeKasirMarkup(slice.map(p => {
    const variants = getVariantsForProductCategory(p.kategori);
    const selectedVarId = posProductVariantSelection[p.kode] || (variants[2] ? variants[2].id : (variants[0] ? variants[0].id : ''));
    const fallbackSvg = makePerfumeSvgDataUri(p.kode, p.kategori);
    const imgSrc = p.image || fallbackSvg;
    const badgeClass = p.kategori === 'CLASSIC' ? 'badge-cls' : (p.kategori === 'LAUNDRY' ? 'badge-lau' : 'badge-pre');

    const optionsHtml = variants.map(v =>
      ("<option value=\"" + (v.id) + "\" " + (v.id === selectedVarId ? 'selected' : '') + ">" + (v.nama) + " — " + (formatRp(v.harga)) + "</option>")
    ).join('');

    const stokVal = Number(p.stokMl) || 0;
    const minStok = Number(p.minStokMl) || 100;
    const stockClass = stokVal <= 0 ? 'stock-empty' : (stokVal <= minStok ? 'stock-low' : 'stock-ok');
    const stockDisplay = isNoStock
      ? '<span class="stock-pill stock-ok">♾️ Bebas Stok</span>'
      : ('<span class="stock-pill ' + stockClass + '">Stok: <strong class="mono">' + stokVal + ' ml</strong></span>');

    return ("\n      <div class=\"prod-card\">\n        <div class=\"prod-card-top\">\n          <img src=\"" + (imgSrc) + "\" alt=\"" + (p.nama) + "\" class=\"prod-thumb\" onerror=\"this.onerror=null;this.src='" + (fallbackSvg) + "';\">\n          <div class=\"prod-meta\">\n            <div class=\"prod-code-row\">\n              <span class=\"badge " + (badgeClass) + " mono\">" + (p.kode) + "</span>\n              <span class=\"badge badge-gender\">" + (p.gender) + "</span>\n            </div>\n            <div class=\"prod-name\" title=\"" + (p.nama) + "\">" + (p.nama) + "</div>\n            <div class=\"prod-notes\" title=\"" + (p.notesDominan) + "\">" + (p.notesDominan) + "</div>\n          </div>\n        </div>\n        <div style=\"font-size:11px;color:var(--text-secondary);display:flex;justify-content:space-between;align-items:center;\">\n          " + (stockDisplay) + "\n          <span>Rak: <strong class=\"mono\">" + (p.lokasiRak) + "</strong></span>\n        </div>\n        <select class=\"select\" style=\"font-size:11.5px;padding:5px 7px;min-height:33px;\" onchange=\"posProductVariantSelection['" + (p.kode) + "']=this.value\" id=\"posVarSel_" + (p.kode.replace(/\s+/g,'_')) + "\">\n          " + (optionsHtml) + "\n        </select>\n        <div style=\"display:flex;gap:6px;\">\n          <input type=\"number\" id=\"posQty_" + (p.kode.replace(/\s+/g,'_')) + "\" class=\"input mono\" value=\"1\" min=\"1\" max=\"500\" style=\"width:68px;padding:5px 7px;min-height:33px;font-size:12px;\" title=\"Jumlah Paket atau Jumlah ml\">\n          <button type=\"button\" class=\"btn btn-primary btn-sm\" style=\"flex:1;\" onclick=\"addProductToPosCart('" + (p.kode) + "')\">\n            + Tambah\n          </button>\n        </div>\n      </div>\n    ");
  }).join(''));
}

function populatePosDropdowns() {
  filterPosCustomerDropdown();
  const salesSel = document.getElementById('posSalesSelect');
  const trxSalesFilter = document.getElementById('trxFilterSales');
  const sumSalesFilter = document.getElementById('sumSalesFilter');

  const salesHtml = appState.salesStaff.map(s => ("<option value=\"" + (s.kode) + "\">" + (s.nama) + " (" + (s.kode) + ")</option>")).join('');
  if (salesSel) salesSel.innerHTML = sanitizeKasirMarkup(salesHtml);
  if (trxSalesFilter) trxSalesFilter.innerHTML = sanitizeKasirMarkup(("<option value=\"ALL\">Semua Sales / Kasir</option>") + salesHtml);
  if (sumSalesFilter) sumSalesFilter.innerHTML = sanitizeKasirMarkup(("<option value=\"ALL\">Semua Sales / Kasir</option>") + salesHtml);
}

function filterPosCustomerDropdown() {
  const q = (document.getElementById('posCustomerSearch').value || '').trim().toLowerCase();
  const sel = document.getElementById('posCustomerSelect');
  if (!sel) return;
  const currentVal = sel.value;

  const matched = appState.customers.filter(c => {
    if (!q) return true;
    return ("" + (c.kode) + " " + (c.nama) + " " + (c.telepon) + " " + (c.email)).toLowerCase().includes(q);
  }).slice(0, 120);

  let html = ("<option value=\"UMUM\">-- Pelanggan Umum (Walk-in Tanpa Member) --</option>");
  html += matched.map(c => ("<option value=\"" + (c.kode) + "\">" + (c.kode) + " • " + (c.nama) + " (" + (c.telepon) + ")</option>")).join('');
  sel.innerHTML = sanitizeKasirMarkup(html);
  if (currentVal && (currentVal === 'UMUM' || matched.some(c => c.kode === currentVal))) {
    sel.value = currentVal;
  } else if (q && matched.length > 0) {
    sel.value = matched[0].kode;
  }
  onPosCustomerChange();
}

function onPosCustomerChange() {
  const val = document.getElementById('posCustomerSelect').value;
  const infoEl = document.getElementById('posSelectedCustInfo');
  if (val === 'UMUM' || !val) {
    infoEl.innerHTML = (sanitizeKasirMarkup("👤 <strong>Pelanggan Umum</strong> • Pilih pelanggan terdaftar untuk integrasi otomatis WhatsApp & Email."));
    return;
  }
  const c = appState.customers.find(x => x.kode === val);
  if (c) {
    infoEl.innerHTML = (sanitizeKasirMarkup("👤 <strong>" + (c.nama) + "</strong> (<span class=\"mono\">" + (c.kode) + "</span>)<br>📱 WA: <span class=\"mono\">" + (c.telepon) + "</span> • ✉️ Email: <span class=\"mono\">" + (c.email) + "</span>"));
  }
}

function addProductToPosCart(kodeProduk) {
  const prod = appState.products.find(p => p.kode === kodeProduk);
  if (!prod) return;
  const safeId = kodeProduk.replace(/\s+/g, '_');
  const selEl = document.getElementById(("posVarSel_" + (safeId)));
  const qtyEl = document.getElementById(("posQty_" + (safeId)));

  const variants = getVariantsForProductCategory(prod.kategori);
  const varId = selEl ? selEl.value : (variants[0] ? variants[0].id : '');
  const chosenVar = appState.priceVariants.find(v => v.id === varId) || variants[0];
  if (!chosenVar) {
    showToast('Varian harga tidak ditemukan untuk produk ini');
    return;
  }

  const qtyInput = Math.max(1, parseInt(qtyEl ? qtyEl.value : '1', 10) || 1);
  const reqMl = qtyInput * (chosenVar.volumeMl || 1);

  if (appState.settings.stockMode === 'WITH_STOCK' && prod.stokMl < reqMl) {
    showToast(("Stok " + (prod.nama) + " tidak mencukupi (Tersisa " + (prod.stokMl) + " ml). Ubah ke Mode Tanpa Stok jika ingin lanjut."));
    return;
  }

  const existingIdx = posCart.findIndex(item => item.kodeProduk === prod.kode && item.idVarian === chosenVar.id);
  if (existingIdx >= 0) {
    posCart[existingIdx].qty += qtyInput;
    posCart[existingIdx].volumeMl = posCart[existingIdx].qty * (chosenVar.volumeMl || 1);
    posCart[existingIdx].subtotal = posCart[existingIdx].qty * chosenVar.harga;
  } else {
    posCart.push({
      kodeProduk: prod.kode,
      namaProduk: prod.nama,
      kategori: prod.kategori,
      idVarian: chosenVar.id,
      namaVarian: chosenVar.nama,
      tipeHitung: chosenVar.tipe,
      qty: qtyInput,
      unitMl: chosenVar.volumeMl || 1,
      volumeMl: reqMl,
      hargaSatuan: chosenVar.harga,
      hargaModal: chosenVar.hargaModal || Math.round(chosenVar.harga * 0.42),
      subtotal: qtyInput * chosenVar.harga
    });
  }

  recalcPosCart(true);
  showToast(("Ditambahkan: " + (prod.nama) + " (" + (chosenVar.nama) + ")"));
}

function updateCartItemQty(index, deltaOrVal, isDirect) {
  if (!posCart[index]) return;
  const newQty = isDirect ? parseInt(deltaOrVal, 10) : (posCart[index].qty + deltaOrVal);
  if (newQty <= 0 || isNaN(newQty)) {
    posCart.splice(index, 1);
  } else {
    posCart[index].qty = newQty;
    posCart[index].volumeMl = newQty * posCart[index].unitMl;
    posCart[index].subtotal = newQty * posCart[index].hargaSatuan;
  }
  recalcPosCart(true);
}

function confirmClearCart() {
  if (posCart.length === 0) {
    showToast('Keranjang kasir sudah kosong.');
    return;
  }
  openConfirmModal(
    'Konfirmasi Batal & Kosongkan Keranjang',
    'Yakin ingin membatalkan input penjualan saat ini dan mengosongkan seluruh item di keranjang kasir?',
    () => {
      posCart = [];
      document.getElementById('posDiscountInput').value = 0;
      document.getElementById('posCashReceived').value = 0;
      document.getElementById('posNoteInput').value = '';
      recalcPosCart();
      showToast('Keranjang kasir berhasil dikosongkan.');
    }
  );
}

function setQuickCash(amount) {
  const sub = posCart.reduce((acc, it) => acc + it.subtotal, 0);
  const disc = Math.max(0, Number(document.getElementById('posDiscountInput').value) || 0);
  const grand = Math.max(0, sub - disc);
  const cashInput = document.getElementById('posCashReceived');
  cashInput.value = amount === 'EXACT' ? grand : amount;
  recalcPosCart();
}

function recalcPosCart(autoMatchCash) {
  const listEl = document.getElementById('posCartList');
  if (posCart.length === 0) {
    listEl.innerHTML = (sanitizeKasirMarkup("<div style=\"text-align:center;color:var(--text-muted);padding:24px 8px;font-size:12px;\">Keranjang masih kosong. Pilih produk & varian di katalog sebelah kiri.</div>"));
  } else {
    listEl.innerHTML = sanitizeKasirMarkup(posCart.map((item, idx) => ("\n      <div style=\"display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dashed var(--border-color);\">\n        <div style=\"min-width:0;flex:1;\">\n          <div style=\"font-weight:800;font-size:12px;color:var(--text-main);\">" + (item.namaProduk) + " <span class=\"mono\" style=\"color:var(--primary);font-size:10.5px;\">(" + (item.kodeProduk) + ")</span></div>\n          <div style=\"font-size:11px;color:var(--text-muted);\">" + (item.namaVarian) + " • " + (formatRp(item.hargaSatuan)) + " × " + (item.qty) + " (" + (item.volumeMl) + " ml)</div>\n        </div>\n        <div style=\"display:flex;align-items:center;gap:4px;\">\n          <button type=\"button\" class=\"btn btn-sm\" onclick=\"updateCartItemQty(" + (idx) + ", -1, false)\">-</button>\n          <span class=\"mono\" style=\"font-weight:700;min-width:24px;text-align:center;\">" + (item.qty) + "</span>\n          <button type=\"button\" class=\"btn btn-sm\" onclick=\"updateCartItemQty(" + (idx) + ", 1, false)\">+</button>\n          <div class=\"mono\" style=\"font-weight:800;font-size:12px;min-width:78px;text-align:right;\">" + (formatRp(item.subtotal)) + "</div>\n        </div>\n      </div>\n    ")).join(''));
  }

  const totalItems = posCart.reduce((s, i) => s + i.qty, 0);
  const totalMl = posCart.reduce((s, i) => s + i.volumeMl, 0);
  const subtotal = posCart.reduce((s, i) => s + i.subtotal, 0);
  const discount = Math.min(subtotal, Math.max(0, Number(document.getElementById('posDiscountInput').value) || 0));
  const grandTotal = Math.max(0, subtotal - discount);

  const cashEl = document.getElementById('posCashReceived');
  const payMethod = document.getElementById('posPayMethod').value;
  if (payMethod !== 'Tunai' && payMethod !== 'Piutang') {
    cashEl.value = grandTotal;
  } else if (autoMatchCash && payMethod === 'Tunai') {
    cashEl.value = grandTotal;
  }
  const cashReceived = Math.max(0, Number(cashEl.value) || 0);
  const isPiutang = payMethod === 'Piutang';
  const changeOrDue = isPiutang ? Math.max(0, grandTotal - cashReceived) : Math.max(0, cashReceived - grandTotal);

  document.getElementById('posTotalItems').textContent = totalItems;
  document.getElementById('posTotalMl').textContent = totalMl;
  document.getElementById('posSubtotalText').textContent = formatRp(subtotal);
  document.getElementById('posDiscountText').textContent = '- ' + formatRp(discount);
  document.getElementById('posGrandTotalText').textContent = formatRp(grandTotal);
  const chgLbl = document.getElementById('posChangeLabel');
  const chgText = document.getElementById('posChangeText');
  if (chgLbl) chgLbl.textContent = isPiutang ? 'Sisa Piutang:' : 'Kembalian:';
  if (chgText) {
    chgText.textContent = formatRp(changeOrDue);
    chgText.style.color = isPiutang && changeOrDue > 0 ? '#D97706' : '#10B981';
  }

  const mobCount = document.getElementById('mobCartCount');
  const mobTotal = document.getElementById('mobCartTotal');
  if (mobCount) mobCount.textContent = totalItems;
  if (mobTotal) mobTotal.textContent = ("" + (formatRp(grandTotal)) + " →");

  const nextNo = "INV-" + getTodayCompactStr() + "-" + String(getDailyTrxCountToday() + 1).padStart(3, "0");
  document.getElementById('posDraftInvoiceNo').textContent = ("No. Nota: " + (nextNo));
}

function openPreSaveCheckoutPanel() {
  if (posCart.length === 0) {
    showToast('Pilih minimal 1 produk ke keranjang sebelum menyimpan transaksi!');
    return;
  }
  ensurePaymentGatewayDefaults();
  const subtotal = posCart.reduce(function(s, i) { return s + i.subtotal; }, 0);
  const discount = Math.min(subtotal, Math.max(0, Number(document.getElementById('posDiscountInput').value) || 0));
  const grandTotal = Math.max(0, subtotal - discount);
  const cashReceived = Math.max(0, Number(document.getElementById('posCashReceived').value) || 0);

  const chosenMethodCheck = document.getElementById('posPayMethod').value;
  if (chosenMethodCheck !== 'Piutang' && cashReceived < grandTotal) {
    showToast('Nominal pembayaran kurang dari Total Tagihan! Pilih metode "Piutang / Tempo" jika pelanggan bayar DP / nanti.');
    return;
  }

  const custCode = document.getElementById('posCustomerSelect').value;
  const custObj = appState.customers.find(function(c) { return c.kode === custCode; });
  const custLabel = custObj ? (custObj.nama + ' (' + custObj.kode + ' • WA: ' + custObj.telepon + ')') : 'Pelanggan Umum (Walk-In)';
  const salesCode = document.getElementById('posSalesSelect').value;
  const salesObj = appState.salesStaff.find(function(s) { return s.kode === salesCode; });
  const payMethod = document.getElementById('posPayMethod').value;
  const pgRefVal = (document.getElementById('posPgRefInput') && document.getElementById('posPgRefInput').value.trim()) || generateNextPgRefCode(payMethod);

  const itemsHtml = posCart.map(function(it) {
    return '<tr>' +
      '<td><strong>' + it.namaProduk + '</strong><br><span style="font-size:11px;color:var(--text-muted);">' + it.kodeProduk + ' • ' + it.namaVarian + '</span></td>' +
      '<td class="mono">' + it.qty + ' (' + it.volumeMl + ' ml)</td>' +
      '<td class="mono">' + formatRp(it.hargaSatuan) + '</td>' +
      '<td class="mono" style="text-align:right;font-weight:700;">' + formatRp(it.subtotal) + '</td>' +
    '</tr>';
  }).join('');

  let pgPreviewHtml = '';
  if (payMethod !== 'Tunai') {
    const pgCfg = appState.settings.paymentGateway;
    pgPreviewHtml = '<div style="background:var(--bg-soft-accent);border:1.5px solid var(--primary);border-radius:10px;padding:10px;margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
      '<div>' +
        '<div style="font-weight:800;font-size:12.5px;color:var(--primary);">Pembayaran manual (' + payMethod + ')</div>' +
        '<div class="mono" style="font-size:11px;color:var(--text-secondary);">Merchant: ' + pgCfg.merchantName + ' • NMID: ' + pgCfg.nmid + '</div>' +
        '<div class="mono" style="font-size:11px;color:var(--text-main);font-weight:700;">Kode Ref / RRN: ' + pgRefVal + ' • Menunggu verifikasi</div>' +
      '</div>' +
      '<button type="button" class="btn btn-gold btn-sm" onclick="openPosQrisGatewayModal()">📲 Lihat QRIS</button>' +
    '</div>';
  }

  document.getElementById('preSaveCheckoutBody').innerHTML =
    sanitizeKasirMarkup('<div style="background:var(--bg-soft-accent);border:1px solid var(--border-strong);border-radius:8px;padding:10px;margin-bottom:10px;font-size:12.5px;">' +
      '<div><strong>Pelanggan:</strong> ' + custLabel + '</div>' +
      '<div><strong>Sales / Kasir:</strong> ' + (salesObj ? salesObj.nama : 'Kasir Utama') + ' • <strong>Metode Bayar:</strong> ' + payMethod + '</div>' +
    '</div>' +
    '<div class="table-wrap" style="margin-bottom:10px;">' +
      '<table class="data-table">' +
        '<thead><tr><th>Produk &amp; Varian</th><th>Qty / Ml</th><th>Harga</th><th style="text-align:right;">Subtotal</th></tr></thead>' +
        '<tbody>' + itemsHtml + '</tbody>' +
      '</table>' +
    '</div>' +
    '<div style="background:var(--bg-subtle);border:1px solid var(--border-strong);border-radius:8px;padding:10px;font-size:13px;">' +
      '<div style="display:flex;justify-content:space-between;"><span>Subtotal:</span><strong class="mono">' + formatRp(subtotal) + '</strong></div>' +
      '<div style="display:flex;justify-content:space-between;color:var(--accent);"><span>Diskon:</span><strong class="mono">- ' + formatRp(discount) + '</strong></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:15px;margin-top:4px;padding-top:4px;border-top:1px dashed var(--border-strong);"><span>TOTAL SIMPAN:</span><strong class="mono">' + formatRp(grandTotal) + '</strong></div>' +
      '<div style="display:flex;justify-content:space-between;"><span>Dibayar (' + payMethod + '):</span><strong class="mono">' + formatRp(cashReceived) + '</strong></div>' +
      (payMethod === 'Piutang'
        ? '<div style="display:flex;justify-content:space-between;color:#D97706;"><span>Sisa Piutang:</span><strong class="mono">' + formatRp(Math.max(0, grandTotal - cashReceived)) + '</strong></div>'
        : '<div style="display:flex;justify-content:space-between;color:#10B981;"><span>Kembalian:</span><strong class="mono">' + formatRp(Math.max(0, cashReceived - grandTotal)) + '</strong></div>') +
    '</div>' + pgPreviewHtml);

  document.getElementById('preSaveCheckoutModal').classList.add('open');
}

async function executeSaveTransaction() {
  if (checkoutPending || !posCart.length) return;
  closeModal('preSaveCheckoutModal');
  const nextNo = "INV-" + getTodayCompactStr() + "-" + String(getDailyTrxCountToday() + 1).padStart(3, "0");
  const nowStr = formatDateTimeNow();

  const custCode = document.getElementById('posCustomerSelect').value;
  const custObj = appState.customers.find(c => c.kode === custCode);
  const salesCode = document.getElementById('posSalesSelect').value;
  const salesObj = appState.salesStaff.find(s => s.kode === salesCode) || appState.salesStaff[0];
  const payMethod = document.getElementById('posPayMethod').value;

  const subtotal = posCart.reduce((s, i) => s + i.subtotal, 0);
  const discount = Math.min(subtotal, Math.max(0, Number(document.getElementById('posDiscountInput').value) || 0));
  const grandTotal = Math.max(0, subtotal - discount);
  const rawCashInput = Math.max(0, Number(document.getElementById('posCashReceived').value) || 0);
  const cashReceived = payMethod === 'Piutang' ? Math.min(grandTotal, rawCashInput) : Math.max(grandTotal, rawCashInput || grandTotal);
  const change = payMethod === 'Piutang' ? 0 : Math.max(0, cashReceived - grandTotal);

  const totalQty = posCart.reduce((s, i) => s + i.qty, 0);
  const totalMl = posCart.reduce((s, i) => s + i.volumeMl, 0);
  const totalModal = posCart.reduce((s, i) => s + (i.hargaModal * i.qty), 0);
  const labaKotor = grandTotal - totalModal;

  ensurePaymentGatewayDefaults();
  const pgCfg = appState.settings.paymentGateway;
  const nextPgId = 'PG-' + getTodayCompactStr() + '-' + String((appState.paymentGatewayLogs ? appState.paymentGatewayLogs.length : 0) + 1).padStart(4, '0');
  const pgRefInputEl = document.getElementById('posPgRefInput');
  const pgRefNo = (pgRefInputEl && pgRefInputEl.value.trim()) ? pgRefInputEl.value.trim() : generateNextPgRefCode(payMethod);
  const isNonCash = payMethod !== 'Tunai';
  const mdrFee = isNonCash ? Math.round(grandTotal * ((Number(pgCfg.mdrPct) || 0) / 100)) : 0;
  const netSettlement = grandTotal - mdrFee;
  const pgProviderName = payMethod === 'QRIS'
    ? ('QRIS Dinamis ' + pgCfg.merchantName)
    : (payMethod === 'Transfer Bank' ? 'Virtual Account / Transfer Bank' : (payMethod === 'E-Wallet' ? 'E-Wallet (' + pgCfg.ewalletAccount + ')' : (payMethod === 'EDC / Debit' ? 'EDC / Kartu Debit' : 'Kasir POS Tunai')));

  const newTrx = {
    noNota: nextNo,
    waktu: nowStr,
    kodePelanggan: custObj ? custObj.kode : 'UMUM',
    namaPelanggan: custObj ? custObj.nama : 'Pelanggan Umum',
    teleponPelanggan: custObj ? custObj.telepon : '',
    emailPelanggan: custObj ? custObj.email : '',
    kodeSales: salesObj ? salesObj.kode : 'SLS-001',
    namaSales: salesObj ? salesObj.nama : 'Kasir Wisata Parfum',
    metodeBayar: payMethod,
    items: JSON.parse(JSON.stringify(posCart)),
    totalQty: totalQty,
    totalMl: totalMl,
    subtotal: subtotal,
    diskon: discount,
    totalBayar: grandTotal,
    uangDiterima: cashReceived,
    kembalian: change,
    totalModal: totalModal,
    labaKotor: labaKotor,
    catatan: document.getElementById('posNoteInput').value.trim() || '-',
    pgId: nextPgId,
    pgStatus: 'SETTLED',
    pgRefNo: pgRefNo,
    pgProvider: pgProviderName,
    pgMdrFee: mdrFee,
    pgNetAmount: netSettlement
  };

  const dueIso = document.getElementById('posPiutangDueDate')?.value || '';
  const jatuhTempo = dueIso ? dueIso.split('-').reverse().join('/') : '';
  const request = { ...newTrx, jatuhTempo };
  const fingerprint = JSON.stringify(request, (key, value) =>
    ['waktu', 'noNota', 'pgId', 'pgRefNo'].includes(key) ? undefined : value
  );
  if (!lastCheckout || lastCheckout.fingerprint !== fingerprint) {
    lastCheckout = { fingerprint, requestId: crypto.randomUUID() };
  }
  checkoutPending = true;
  const posSection = document.getElementById('sec-pos') || document.getElementById('posPayMethod').closest('section');
  if (posSection) posSection.inert = true;
  const res = await new Promise(resolve => {
    callGasBackend('savePosTransactionV91', { ...request, requestId: lastCheckout.requestId },
      resolve, () => resolve(null));
  });
  checkoutPending = false;
  if (posSection) posSection.inert = false;
  if (!res || res.status !== 'success' || !res.noNota) {
    showToast(res?.message || 'Koneksi terputus. Coba simpan kembali keranjang yang sama.');
    return;
  }
  lastCheckout = null;
  Object.assign(newTrx, { noNota: res.noNota, waktu: res.waktu, pgId: res.pgId, pgStatus: res.pgStatus });
  // Hanya potong stok jika Mode Dengan Stok aktif
  if (appState.settings.stockMode !== 'NO_STOCK') {
    newTrx.items.forEach(item => {
      const p = appState.products.find(x => x.kode === item.kodeProduk);
      if (p) {
        p.stokMl = Math.max(0, (Number(p.stokMl) || 0) - (Number(item.volumeMl) || 0));
      }
    });
  }

  appState.transactions.unshift(newTrx);
  lastSavedTransactionId = newTrx.noNota;
  if (pgRefInputEl) pgRefInputEl.value = '';
  initGasCloudBootstrap();
  addActivityLog('POS_SALE_SAVED', newTrx.noNota, ("Transaksi baru disimpan: " + (newTrx.noNota) + " (" + (formatRp(newTrx.totalBayar)) + ")"));

  posCart = [];
  document.getElementById('posDiscountInput').value = 0;
  document.getElementById('posCashReceived').value = 0;
  document.getElementById('posNoteInput').value = '';
  recalcPosCart();
  renderPosCatalog();
  renderTransactionHistoryTable();

  document.getElementById('btnPosPrintAfterSave').disabled = false;
  document.getElementById('btnPosShareAfterSave').disabled = false;
  document.getElementById('posLastSavedNotice').innerHTML = (sanitizeKasirMarkup("✅ Transaksi <strong>" + (newTrx.noNota) + "</strong> tersimpan! Silakan klik <strong>Cetak Struk 58mm</strong> atau <strong>Share WA & Email</strong>."));

  if (newTrx.pgStatus === 'SETTLED') runAutoDispatchForTransaction(newTrx);
  openPostSaveReceiptModal(newTrx.noNota);
  if (typeof Thermal !== 'undefined' && Thermal.getPrefs().autoPrint) {
    setTimeout(function() { printThermal58mmNow(newTrx.noNota); }, 250);
  }
}

// ============================================================================
// CETAK STRUK THERMAL 58MM & SHARE NOTA DIGITAL (WHATSAPP & EMAIL)
// ============================================================================
function buildReceipt58mmHtml(trx) {
  const s = appState.settings;
  const itemsLines = (trx.items || []).map(it => ("\n    <div style=\"margin-bottom:4px;\">\n      <div class=\"rc-bold\">" + (it.namaProduk) + "</div>\n      <div class=\"rc-row\">\n        <span>" + (it.namaVarian) + " x" + (it.qty) + "</span>\n        <span>" + (formatRp(it.subtotal)) + "</span>\n      </div>\n    </div>\n  ")).join('');

  return ("\n    <div class=\"rc-center\">\n      <div class=\"rc-bold\" style=\"font-size:13px;letter-spacing:0.04em;\">" + (s.storeName || 'WISATA PARFUM') + "</div>\n      <div style=\"font-size:9.5px;\">" + (s.storeAddress) + "</div>\n      <div style=\"font-size:9.5px;\">WA: " + (s.waPhone) + "</div>\n      <div style=\"font-size:9.5px;\">" + (s.emailSender) + "</div>\n    </div>\n    <div class=\"rc-divider\"></div>\n    <div class=\"rc-row\"><span>Nota:</span><span class=\"rc-bold\">" + (trx.noNota) + "</span></div>\n    <div class=\"rc-row\"><span>Tgl :</span><span>" + (trx.waktu) + "</span></div>\n    <div class=\"rc-row\"><span>Plg :</span><span>" + (trx.namaPelanggan) + "</span></div>\n    <div class=\"rc-row\"><span>Ksr :</span><span>" + (trx.namaSales) + "</span></div>\n    <div class=\"rc-divider\"></div>\n    " + (itemsLines) + "\n    <div class=\"rc-divider\"></div>\n    <div class=\"rc-row\"><span>Subtotal (" + (trx.totalQty) + " item)</span><span>" + (formatRp(trx.subtotal)) + "</span></div>\n    <div class=\"rc-row\"><span>Diskon</span><span>-" + (formatRp(trx.diskon)) + "</span></div>\n    <div class=\"rc-row rc-bold\" style=\"font-size:12px;margin-top:2px;\"><span>TOTAL</span><span>" + (formatRp(trx.totalBayar)) + "</span></div>\n    <div class=\"rc-row\"><span>Bayar (" + (trx.metodeBayar) + ")</span><span>" + (formatRp(trx.uangDiterima)) + "</span></div>\n    <div class=\"rc-row\"><span>Ref / Status:</span><span>" + ((trx.pgId || '-') + ' / ' + (trx.pgStatus || '-')) + "</span></div>\n    <div class=\"rc-row\"><span>Kembali</span><span>" + (formatRp(trx.kembalian)) + "</span></div>\n    <div class=\"rc-divider\"></div>\n    <div class=\"rc-center\" style=\"font-size:9.5px;white-space:pre-line;\">" + (s.receiptFooter) + "</div>\n  ");
}

function formatDigitalNotaText(templateStr, trx) {
  const s = appState.settings;
  const rincian = (trx.items || []).map((it, idx) =>
    ("" + (idx + 1) + ". " + (it.namaProduk) + " [" + (it.kodeProduk) + "] - " + (it.namaVarian) + " x" + (it.qty) + " (" + (it.volumeMl) + "ml) = " + (formatRp(it.subtotal)))
  ).join('\n');

  const sapaanFilled = (s.waGreeting || '')
    .replace(/\{pelanggan\}/g, trx.namaPelanggan)
    .replace(/\{nama_aplikasi\}/g, s.appName);

  return (templateStr || '')
    .replace(/\{sapaan\}/g, sapaanFilled)
    .replace(/\{no_nota\}/g, trx.noNota)
    .replace(/\{tanggal\}/g, trx.waktu)
    .replace(/\{pelanggan\}/g, trx.namaPelanggan)
    .replace(/\{kasir\}/g, trx.namaSales)
    .replace(/\{rincian_item\}/g, rincian)
    .replace(/\{subtotal\}/g, formatRp(trx.subtotal))
    .replace(/\{diskon\}/g, formatRp(trx.diskon))
    .replace(/\{total\}/g, formatRp(trx.totalBayar))
    .replace(/\{metode\}/g, trx.metodeBayar)
    .replace(/\{kembalian\}/g, formatRp(trx.kembalian))
    .replace(/\{penutup\}/g, s.waClosing || '');
}

function openPostSaveReceiptModal(noNota) {
  const allTrx = [...appState.transactions, ...appState.archives];
  const trx = allTrx.find(t => t.noNota === noNota);
  if (!trx) {
    showToast('Belum ada transaksi untuk dicetak.');
    return;
  }
  lastSavedTransactionId = trx.noNota;

  document.getElementById('postSaveSubHeader').textContent = ("No. Nota: " + (trx.noNota) + " • Pelanggan: " + (trx.namaPelanggan) + " • Total: " + (formatRp(trx.totalBayar)));
  document.getElementById('receipt58mmPreviewContainer').innerHTML = sanitizeKasirMarkup(buildReceipt58mmHtml(trx));

  document.getElementById('shareWaTargetPhone').value = trx.teleponPelanggan || appState.settings.waPhone;
  document.getElementById('shareWaMessageBox').value = formatDigitalNotaText(appState.settings.waTemplate, trx);

  document.getElementById('shareEmailTargetAddr').value = trx.emailPelanggan || '';
  document.getElementById('shareEmailSubjectBox').value = (appState.settings.emailSubject || '').replace(/\{no_nota\}/g, trx.noNota);
  document.getElementById('shareEmailBodyBox').value = formatDigitalNotaText(appState.settings.emailTemplate, trx);

  document.getElementById('postSaveReceiptModal').classList.add('open');
}

function printThroughDriver(paper, content) {
  document.getElementById('dynamicPrintPageRule').textContent = '@media print { @page { margin: 0; } }';
  const printRoot = document.getElementById('printAreaRoot');
  printRoot.innerHTML = sanitizeKasirMarkup('<div class="receipt-58mm-print ' +
    (paper === 80 ? 'receipt-80mm-print' : '') + '">' + content + '</div>');
  window.print();
}

function openPrinterSetupModal() {
  const banner = document.getElementById('printerCapabilityBanner');
  if (banner) {
    const hasBt = Boolean(navigator.bluetooth);
    const hasSer = Boolean(navigator.serial || navigator.usb);
    if (window.isSecureContext && (hasBt || hasSer)) {
      banner.textContent = 'Mode HTTPS Langsung Terdeteksi: Siap menghubungkan printer Bluetooth 58mm atau USB/COM tanpa popup berulang.';
    } else if (window.isSecureContext) {
      banner.textContent = 'Mode HTTPS Aktif: Gunakan mode Otomatis / RawBT (Android) atau Dialog Print Sistem (Desktop) untuk mencetak 58mm.';
    } else {
      banner.textContent = 'Gunakan koneksi HTTPS (Chrome/Edge) untuk pairing langsung Bluetooth/USB, atau gunakan Cetak Cepat OS / RawBT.';
    }
  }
  if (typeof Thermal !== 'undefined') Thermal.syncUI();
  const modal = document.getElementById('printerSetupModal');
  if (modal) modal.classList.add('open');
}

async function connectBluetoothPrinter() {
  try {
    const ok = await Thermal.connectBluetooth();
    if (ok) {
      const info = Thermal.getConnectionInfo();
      showToast('✅ Printer Bluetooth terhubung: ' + (info ? info.name : '58mm'));
    }
  } catch (err) {
    if (err && err.name === 'NotFoundError') {
      showToast('Pemilihan perangkat Bluetooth dibatalkan.');
    } else {
      showToast('⚠️ ' + ((err && err.message) || 'Gagal menghubungkan printer Bluetooth.'));
    }
  }
}

async function connectUsbPrinter() {
  try {
    const ok = await Thermal.connectUsbOrSerial();
    if (ok) {
      const info = Thermal.getConnectionInfo();
      showToast('✅ Printer USB/COM terhubung: ' + (info ? info.name : '58mm'));
    }
  } catch (err) {
    if (err && err.name === 'NotFoundError') {
      showToast('Pemilihan port USB/COM dibatalkan.');
    } else {
      showToast('⚠️ ' + ((err && err.message) || 'Gagal menghubungkan printer USB/COM.'));
    }
  }
}

function disconnectThermalPrinter() {
  Thermal.disconnect();
  showToast('Koneksi printer thermal diputuskan.');
}

function selectPrinterMode(mode) {
  Thermal.savePrefs({ mode: mode });
}

function updatePrinterPref() {
  const baudSel = document.getElementById('printerBaudSelect');
  const feedSel = document.getElementById('printerFeedSelect');
  const autoChk = document.getElementById('chkAutoPrintAfterSave');
  Thermal.savePrefs({
    baudRate: baudSel ? Number(baudSel.value) || 9600 : 9600,
    feedLines: feedSel ? Number(feedSel.value) || 3 : 3,
    autoPrint: autoChk ? Boolean(autoChk.checked) : false
  });
}

async function testThermalPrinter() {
  const s = appState.settings || {};
  const sampleText = [
    String(s.storeName || 'WISATA PARFUM').toUpperCase(),
    'UJI CETAK PRINTER 58MM',
    '--------------------------------',
    'Status  : Koneksi OK',
    'Lebar   : 58mm (32 Kolom)',
    'Waktu   : ' + formatDateTimeNow(),
    '--------------------------------',
    'Terima kasih!'
  ].join('\n');
  try {
    const res = await Thermal.print(sampleText, function(paper) {
      printThroughDriver(paper, '<div class="rc-center"><strong>' + (s.storeName || 'WISATA PARFUM') + '</strong><br>UJI CETAK STRUK 58MM<br>' + formatDateTimeNow() + '</div>');
    });
    if (res && (res.method === 'bluetooth' || res.method === 'usb')) {
      showToast('✅ Tes cetak dikirim langsung ke printer 58mm!');
    }
  } catch (err) {
    showToast('⚠️ ' + ((err && err.message) || 'Tes cetak gagal.'));
  }
}

async function printThermal58mmNow(targetNoNota) {
  const notaId = targetNoNota || lastSavedTransactionId;
  const trx = [...appState.transactions, ...appState.archives].find(t => t.noNota === notaId);
  if (!trx) {
    showToast('Belum ada transaksi untuk dicetak.');
    return;
  }
  lastSavedTransactionId = trx.noNota;
  const escText = Thermal.formatReceiptText(trx, appState.settings);
  try {
    const res = await Thermal.print(escText, function(paper) {
      printThroughDriver(paper, buildReceipt58mmHtml(trx));
    });
    if (res && (res.method === 'bluetooth' || res.method === 'usb')) {
      showToast('🖨️ Struk ' + trx.noNota + ' dicetak langsung ke printer 58mm!');
    }
  } catch (err) {
    showToast('⚠️ ' + ((err && err.message) || 'Gagal mencetak struk 58mm.'));
  }
}

function directPrintLast58mm() {
  if (!lastSavedTransactionId) {
    showToast('Belum ada transaksi yang tersimpan untuk dicetak.');
    return;
  }
  printThermal58mmNow(lastSavedTransactionId);
}

function normalizeWaPhoneV91(rawPhone) {
  let phone = String(rawPhone || '').replace(/\D/g, '');
  if (phone.indexOf('0') === 0) phone = '62' + phone.slice(1);
  else if (phone.indexOf('8') === 0) phone = '62' + phone;
  return phone;
}

function sendDigitalReceiptWhatsApp() {
  ensureIntegrationDefaults();
  const integ = appState.settings.integration;
  let phone = normalizeWaPhoneV91(document.getElementById('shareWaTargetPhone').value || '');
  if (!phone || phone.length < 9) {
    showToast('⚠️ Nomor WhatsApp pelanggan tidak valid! Isi nomor WA yang benar (contoh: 0812xxxx).');
    return;
  }
  const msg = document.getElementById('shareWaMessageBox').value || '';
  const nota = lastSavedTransactionId || '-';

  if (integ.waGatewayUrl) {
    showToast('⏳ Mengirim nota WhatsApp otomatis ke ' + phone + '...');
    callGasBackend('sendWhatsAppAutoV91', {
      phone: phone,
      message: msg,
      gatewayUrl: integ.waGatewayUrl,
      gatewayToken: integ.waGatewayToken || '',
      noNota: nota
    }, function(res) {
      if (res && res.status === 'success') {
        appendAutoDispatchLog(nota, 'Pelanggan', 'WhatsApp Gateway', phone, 'TERKIRIM OTOMATIS');
        showToast('✅ Nota WhatsApp berhasil dikirim ke ' + phone + '!');
      } else {
        const errMsg = (res && res.message) ? res.message : 'Gagal kirim via Gateway';
        appendAutoDispatchLog(nota, 'Pelanggan', 'WhatsApp Gateway', phone, 'GAGAL: ' + errMsg);
        showToast('⚠️ ' + errMsg + ' — Membuka WhatsApp manual...');
        dispatchViaOfficialWaWeb(phone, msg);
      }
    }, function() {
      dispatchViaOfficialWaWeb(phone, msg);
    });
    return;
  }

  addActivityLog('SHARE_WA_RECEIPT', nota, 'Kirim nota digital WA ke ' + phone);
  appendAutoDispatchLog(nota, 'Pelanggan', 'WhatsApp', phone, 'DIBUKA DI WHATSAPP');
  dispatchViaOfficialWaWeb(phone, msg);
  showToast('💬 Membuka chat WhatsApp dengan nota siap kirim ke ' + phone + '...');
}

function sendDigitalReceiptEmail(mode) {
  const target = (document.getElementById('shareEmailTargetAddr').value || '').trim();
  if (!target || target.indexOf('@') === -1) {
    showToast('⚠️ Alamat email pelanggan belum diisi atau tidak valid!');
    return;
  }
  const subject = document.getElementById('shareEmailSubjectBox').value || 'Nota Digital Wisata Parfum';
  const body = document.getElementById('shareEmailBodyBox').value || '';
  const nota = lastSavedTransactionId || '-';

  const openFallbackClient = function() {
    if (mode === 'GMAIL') {
      const gmailUrl = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(target) + '&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    } else {
      const mailtoUrl = 'mailto:' + encodeURIComponent(target) + '?cc=' + encodeURIComponent(appState.settings.emailSender) + '&subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      const aLink = document.createElement('a');
      aLink.href = mailtoUrl;
      aLink.target = '_blank';
      aLink.rel = 'noopener noreferrer';
      document.body.appendChild(aLink);
      aLink.click();
      document.body.removeChild(aLink);
    }
  };

  if (mode === 'GMAIL') {
    openFallbackClient();
    showToast('🌐 Membuka Gmail Web untuk kirim nota ke ' + target + '...');
    return;
  }

  showToast('⏳ Mengirim email nota digital otomatis ke ' + target + '...');
  callGasBackend('sendDigitalReceiptEmailV91', {
    to: target,
    cc: (appState.settings.integration && appState.settings.integration.autoCcOwnerEmail) ? appState.settings.emailSender : '',
    replyTo: appState.settings.emailSender || 'wisataparfum10@gmail.com',
    senderName: appState.settings.emailSenderName || 'Wisata Parfum',
    subject: subject,
    body: body,
    noNota: nota
  }, function(res) {
    if (res && res.status === 'success') {
      addActivityLog('SHARE_EMAIL_RECEIPT', nota, 'Kirim nota digital Email otomatis ke ' + target);
      appendAutoDispatchLog(nota, 'Pelanggan', 'Email Otomatis', target, 'TERKIRIM OTOMATIS');
      showToast('✅ Nota digital berhasil dikirim otomatis ke email ' + target + '!');
    } else {
      const errMsg = (res && res.message) ? res.message : 'SMTP belum dikonfigurasi';
      appendAutoDispatchLog(nota, 'Pelanggan', 'Email Otomatis', target, 'FALLBACK CLIENT');
      showToast('ℹ️ ' + errMsg + ' — Membuka aplikasi email perangkat...');
      openFallbackClient();
    }
  }, function() {
    openFallbackClient();
  });
}

function copyTextFromEl(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  navigator.clipboard.writeText(el.value).then(() => {
    showToast('Teks nota digital berhasil disalin ke clipboard!');
  }).catch(() => {
    el.select();
    document.execCommand('copy');
    showToast('Teks nota digital berhasil disalin!');
  });
}

// ============================================================================
// RIWAYAT TRANSAKSI & SISTEM PENGARSIPAN DATABASE BARU
// ============================================================================
function renderTransactionHistoryTable() {
  document.getElementById('countTrxActive').textContent = appState.transactions.length;
  document.getElementById('countTrxArchive').textContent = appState.archives.length;

  const q = (document.getElementById('trxFilterSearch').value || '').trim().toLowerCase();
  const method = document.getElementById('trxFilterMethod').value;
  const sales = document.getElementById('trxFilterSales').value;
  const fDate = document.getElementById('trxFilterDate') ? document.getElementById('trxFilterDate').value : '';
  const fDateEnd = document.getElementById('trxFilterDateEnd') ? document.getElementById('trxFilterDateEnd').value : '';
  const fMonth = document.getElementById('trxFilterMonth') ? document.getElementById('trxFilterMonth').value : 'ALL';
  const fYear = document.getElementById('trxFilterYear') ? document.getElementById('trxFilterYear').value : 'ALL';
  const owner = isAdminOrOwner();

  const filtered = appState.transactions.filter(function(t) {
    if (method !== 'ALL' && t.metodeBayar !== method) return false;
    if (sales !== 'ALL' && t.kodeSales !== sales) return false;
    if (!matchesDateMonthYearFilter(t.waktu, fDate, fMonth, fYear, fDateEnd)) return false;
    if (q) {
      const itemsStr = (t.items || []).map(function(i) { return i.kodeProduk + ' ' + i.namaProduk + ' ' + i.namaVarian; }).join(' ');
      const hay = (t.noNota + ' ' + (t.pgId || '') + ' ' + (t.pgRefNo || '') + ' ' + t.waktu + ' ' + t.namaPelanggan + ' ' + t.namaSales + ' ' + itemsStr).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const tbody = document.getElementById('trxHistoryTbody');
  let sumMl = 0, sumDisc = 0, sumTotal = 0;

  const pagedTrx = paginateArray('trx', filtered, 15, 'trxPagination', 'renderTransactionHistoryTable');
  tbody.innerHTML = sanitizeKasirMarkup(pagedTrx.map(function(t) {
    sumMl += Number(t.totalMl) || 0;
    sumDisc += Number(t.diskon) || 0;
    sumTotal += Number(t.totalBayar) || 0;

    const itemsSummary = (t.items || []).map(i => ("" + (i.namaProduk) + " (" + (i.namaVarian) + " x" + (i.qty) + ")")).join(', ');
    const ownerActions = owner ? ("\n      <button type=\"button\" class=\"btn btn-sm\" onclick=\"openEditTransactionModal('" + (t.noNota) + "')\">✏️</button>\n      <button type=\"button\" class=\"btn btn-danger btn-sm\" onclick=\"deleteTransactionRecord('" + (t.noNota) + "', false)\">🗑️</button>\n    ") : '';

    return ("\n      <tr>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (t.noNota) + "</td>\n        <td class=\"mono\">" + (t.waktu) + "</td>\n        <td><strong>" + (t.namaPelanggan) + "</strong><br><span style=\"font-size:11px;color:var(--text-muted);\">" + (t.teleponPelanggan || '-') + "</span></td>\n        <td>" + (t.namaSales) + "</td>\n        <td style=\"max-width:260px;\">" + (itemsSummary) + "</td>\n        <td class=\"mono\">" + (t.totalMl) + " ml</td>\n        <td><span class=\"badge badge-cls\">" + (t.metodeBayar) + "</span><br><span class=\"mono\" style=\"font-size:10px;color:var(--primary);\">" + (t.pgId || 'PG-SETTLED') + "</span></td>\n        <td class=\"mono\">" + (formatRp(t.diskon)) + "</td>\n        <td class=\"mono\" style=\"font-weight:800;\">" + (formatRp(t.totalBayar)) + "</td>\n        <td>\n          <div style=\"display:flex;gap:4px;flex-wrap:wrap;\">\n            <button type=\"button\" class=\"btn btn-gold btn-sm\" onclick=\"openPostSaveReceiptModal('" + (t.noNota) + "')\">🖨️ Struk & Share</button>\n            " + (ownerActions) + "\n          </div>\n        </td>\n      </tr>\n    ");
  }).join(''));

  document.getElementById('trxHistoryTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"5\">GRAND TOTAL (" + (filtered.length) + " Transaksi Aktif)</td>\n      <td class=\"mono\">" + (sumMl.toLocaleString('id-ID')) + " ml</td>\n      <td>-</td>\n      <td class=\"mono\">" + (formatRp(sumDisc)) + "</td>\n      <td class=\"mono\">" + (formatRp(sumTotal)) + "</td>\n      <td></td>\n    </tr>\n  "));
}

function openArchiveDatabaseModal() {
  if (!isAdminOrOwner()) {
    showToast('Pengarsipan database hanya dapat dilakukan oleh Admin atau Pemilik!');
    return;
  }
  document.getElementById('archiveDatabaseModal').classList.add('open');
}

function executeArchiveDatabase() {
  if (!isAdminOrOwner()) return;
  if (appState.transactions.length === 0) {
    closeModal('archiveDatabaseModal');
    showToast('Tidak ada transaksi aktif untuk diarsipkan.');
    return;
  }

  const label = document.getElementById('archivePeriodLabel').value.trim() || 'Arsip Periode Berjalan';
  const dlOpt = document.getElementById('archiveDownloadOption').value;
  const batchKode = ("ARSIP-" + (new Date().getTime().toString().slice(-6)));
  const nowStr = formatDateTimeNow();

  openConfirmModal(
    'Konfirmasi Pengarsipan & Buat Database Baru',
    ("Yakin ingin mengarsipkan " + (appState.transactions.length) + " transaksi aktif ke dalam batch \"" + (batchKode) + " (" + (label) + ")\" dan membuka buku transaksi baru? Data lama tetap aman dan dapat dilihat di tab Data Arsip Lama."),
    () => {
      if (dlOpt === 'YES') {
        exportExcelDatabase('ALL_MASTER');
      }
      showToast('⏳ Mengarsipkan transaksi ke Supabase...');
      callGasBackend('archiveTransactionsV91', { periodLabel: label }, function(res) {
        if (res && res.status === 'success') {
          closeModal('archiveDatabaseModal');
          initGasCloudBootstrap(function() {
            renderTransactionHistoryTable();
            renderArchiveTable();
            switchPosSubtab('archive');
          });
          showToast('Berhasil! ' + (res.movedCount || 0) + ' transaksi diarsipkan (' + (res.batchCode || label) + '). Buku transaksi baru siap digunakan.');
        } else {
          showToast('⚠️ ' + ((res && res.message) || 'Gagal mengarsipkan transaksi.'));
        }
      }, function() {
        showToast('⚠️ Koneksi terputus saat mengarsipkan transaksi.');
      });
    }
  );
}

function renderArchiveTable() {
  document.getElementById('countTrxArchive').textContent = appState.archives.length;
  const batchSel = document.getElementById('archiveBatchSelect');
  const currentBatch = batchSel ? batchSel.value : 'ALL';
  const batches = Array.from(new Set(appState.archives.map(a => ("" + (a.batchKode) + "|" + (a.batchLabel)))));

  if (batchSel) {
    batchSel.innerHTML = sanitizeKasirMarkup(("<option value=\"ALL\">Semua Batch Arsip Lama (" + (appState.archives.length) + " Nota)</option>") +
      batches.map(b => {
        const [code, lbl] = b.split('|');
        return ("<option value=\"" + (code) + "\" " + (code === currentBatch ? 'selected' : '') + ">" + (code) + " — " + (lbl) + "</option>");
      }).join(''));
  }

  const q = (document.getElementById('archiveSearchInput').value || '').trim().toLowerCase();
  const fDate = document.getElementById('arcFilterDate') ? document.getElementById('arcFilterDate').value : '';
  const fDateEnd = document.getElementById('arcFilterDateEnd') ? document.getElementById('arcFilterDateEnd').value : '';
  const fMonth = document.getElementById('arcFilterMonth') ? document.getElementById('arcFilterMonth').value : 'ALL';
  const fYear = document.getElementById('arcFilterYear') ? document.getElementById('arcFilterYear').value : 'ALL';
  const owner = isAdminOrOwner();

  const filtered = appState.archives.filter(function(a) {
    if (currentBatch !== 'ALL' && a.batchKode !== currentBatch) return false;
    if (!matchesDateMonthYearFilter(a.waktu, fDate, fMonth, fYear, fDateEnd)) return false;
    if (q) {
      const itemsStr = (a.items || []).map(function(i) { return i.namaProduk + ' ' + i.namaVarian; }).join(' ');
      if (!(a.batchKode + ' ' + a.batchLabel + ' ' + a.noNota + ' ' + a.namaPelanggan + ' ' + itemsStr).toLowerCase().includes(q)) return false;
    }
    return true;
  });

  let sumTotal = 0;
  const pagedArc = paginateArray('arc', filtered, 15, 'arcPagination', 'renderArchiveTable');
  document.getElementById('archiveHistoryTbody').innerHTML = sanitizeKasirMarkup(pagedArc.map(function(a) {
    sumTotal += Number(a.totalBayar) || 0;
    const itemsSummary = (a.items || []).map(i => ("" + (i.namaProduk) + " (" + (i.namaVarian) + " x" + (i.qty) + ")")).join(', ');
    const delBtn = owner ? ("<button type=\"button\" class=\"btn btn-danger btn-sm\" onclick=\"deleteTransactionRecord('" + (a.noNota) + "', true)\">🗑️</button>") : '';
    return ("\n      <tr>\n        <td><span class=\"badge badge-gender mono\">" + (a.batchKode) + "</span><br><span style=\"font-size:10.5px;color:var(--text-muted);\">" + (a.batchLabel) + "</span></td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (a.noNota) + "</td>\n        <td class=\"mono\">" + (a.waktu) + "</td>\n        <td>" + (a.namaPelanggan) + "</td>\n        <td>" + (a.namaSales) + "</td>\n        <td>" + (itemsSummary) + "</td>\n        <td>" + (a.metodeBayar) + "</td>\n        <td class=\"mono\" style=\"font-weight:800;\">" + (formatRp(a.totalBayar)) + "</td>\n        <td>\n          <div style=\"display:flex;gap:4px;\">\n            <button type=\"button\" class=\"btn btn-gold btn-sm\" onclick=\"openPostSaveReceiptModal('" + (a.noNota) + "')\">🖨️ Lihat Nota</button>\n            " + (delBtn) + "\n          </div>\n        </td>\n      </tr>\n    ");
  }).join(''));

  document.getElementById('archiveHistoryTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"7\">GRAND TOTAL DATA ARSIP TERFILTER (" + (filtered.length) + " Nota)</td>\n      <td class=\"mono\">" + (formatRp(sumTotal)) + "</td>\n      <td></td>\n    </tr>\n  "));
}

// ============================================================================
// MENU 2: DATABASE MASTER PRODUK & VARIAN HARGA JUAL (TANPA HARGA MODAL)
// ============================================================================
function getFilteredProducts() {
  const q = (document.getElementById('prodTableSearch').value || '').trim().toLowerCase();
  const col = document.getElementById('prodSearchColumn').value;
  const cat = document.getElementById('prodTableCat').value;
  const gen = document.getElementById('prodTableGender').value;

  return appState.products.filter(p => {
    if (cat !== 'ALL' && p.kategori !== cat) return false;
    if (gen !== 'ALL' && p.gender !== gen) return false;
    if (q) {
      if (col === 'kode') return p.kode.toLowerCase().includes(q);
      if (col === 'nama') return p.nama.toLowerCase().includes(q);
      if (col === 'notesDominan') return p.notesDominan.toLowerCase().includes(q);
      if (col === 'topNotes') return ("" + (p.topNotes) + " " + (p.middleNotes) + " " + (p.baseNotes)).toLowerCase().includes(q);
      if (col === 'lokasiRak') return (p.lokasiRak || '').toLowerCase().includes(q);
      return ("" + (p.kode) + " " + (p.nama) + " " + (p.notesDominan) + " " + (p.topNotes) + " " + (p.middleNotes) + " " + (p.baseNotes) + " " + (p.tahun) + " " + (p.lokasiRak)).toLowerCase().includes(q);
    }
    return true;
  });
}

function renderProductsTable() {
  const filtered = getFilteredProducts();
  const pageSz = Math.min(50, Math.max(10, parseInt(document.getElementById('prodPageSize').value || '20', 10) || 20));
  const rows = paginateArray('products', filtered, pageSz > 50 ? 20 : pageSz, 'prodPagination', 'renderProductsTable');
  const owner = isAdminOrOwner();
  const isNoStock = appState.settings.stockMode === 'NO_STOCK';

  let totalStokMl = 0;
  filtered.forEach(p => {
    totalStokMl += Number(p.stokMl) || 0;
  });

  const tbody = document.getElementById('productsTbody');
  tbody.innerHTML = sanitizeKasirMarkup(rows.map((p, i) => {
    const vars = getVariantsForProductCategory(p.kategori);
    const fallbackSvg = makePerfumeSvgDataUri(p.kode, p.kategori);
    const imgSrc = p.image || fallbackSvg;
    const badgeClass = p.kategori === 'CLASSIC' ? 'badge-cls' : (p.kategori === 'LAUNDRY' ? 'badge-lau' : 'badge-pre');
    const refLink = p.link ? ("<a href=\"" + (p.link) + "\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"color:var(--primary);font-weight:700;text-decoration:none;\">🔗 Link (" + (p.tahun) + ")</a>") : ("<span class=\"mono\">" + (p.tahun) + "</span>");
    const stokText = isNoStock ? ("<span class=\"badge badge-lau\">♾️ Tanpa Stok</span>") : ("<span class=\"mono\" style=\"font-weight:700;\">" + (p.stokMl.toLocaleString('id-ID')) + " ml</span>");
    const actionCell = owner ? ("\n      <td>\n        <div style=\"display:flex;gap:4px;\">\n          <button type=\"button\" class=\"btn btn-sm\" onclick=\"openProductModal('" + (p.kode) + "')\">✏️</button>\n          <button type=\"button\" class=\"btn btn-danger btn-sm\" onclick=\"deleteProductRecord('" + (p.kode) + "')\">🗑️</button>\n        </div>\n      </td>\n    ") : '';

    const ketSnippet = p.keterangan ? (p.keterangan.length > 58 ? p.keterangan.slice(0, 58) + '...' : p.keterangan) : '';
    const ketHtml = ketSnippet ? '<br><span style="font-size:10.5px;color:var(--text-muted);">' + ketSnippet + '</span>' : '';

    return ("\n      <tr>\n        <td class=\"mono\">" + (i + 1) + "</td>\n        <td><img src=\"" + (imgSrc) + "\" alt=\"" + (p.nama) + "\" style=\"width:36px;height:36px;border-radius:6px;object-fit:cover;border:1px solid var(--border-strong);\" onerror=\"this.onerror=null;this.src='" + (fallbackSvg) + "';\"></td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (p.kode) + "</td>\n        <td><strong>" + (p.nama) + "</strong>" + ketHtml + "</td>\n        <td><span class=\"badge " + (badgeClass) + "\">" + (p.kategori) + "</span><br><span style=\"font-size:10.5px;color:var(--text-muted);\">" + (vars.length) + " Varian Ukuran</span></td>\n        <td>" + (p.gender) + "</td>\n        <td style=\"max-width:270px;\">\n          <div style=\"font-weight:700;font-size:11.5px;color:var(--primary);\">" + (p.notesDominan) + "</div>\n          <div style=\"font-size:10.5px;color:var(--text-secondary);\"><strong>Top:</strong> " + (p.topNotes) + " | <strong>Mid:</strong> " + (p.middleNotes) + " | <strong>Base:</strong> " + (p.baseNotes) + "</div>\n        </td>\n        <td class=\"mono\">" + (p.lokasiRak) + "</td>\n        <td>" + (stokText) + "</td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (formatRp(p.hargaDasar)) + "</td>\n        <td>" + (refLink) + "</td>\n        " + (actionCell) + "\n      </tr>\n    ");
  }).join(''));

  document.getElementById('productsTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"8\">GRAND TOTAL (" + (filtered.length) + " Produk Terfilter dari " + (appState.products.length) + " Master Produk)</td>\n      <td class=\"mono\">" + (isNoStock ? 'Mode Tanpa Stok' : totalStokMl.toLocaleString('id-ID') + ' ml') + "</td>\n      <td colspan=\"" + (owner ? 3 : 2) + "\"></td>\n    </tr>\n  "));
}

function renderVariantsTable() {
  document.getElementById('countVariantsBadge').textContent = appState.priceVariants.length;
  const q = (document.getElementById('varSearchInput').value || '').trim().toLowerCase();
  const cat = document.getElementById('varCatFilter').value;
  const owner = isAdminOrOwner();

  const filtered = appState.priceVariants.filter(v => {
    if (cat !== 'ALL' && v.kategori !== cat) return false;
    if (q && !("" + (v.id) + " " + (v.nama) + " " + (v.kategori) + " " + (v.keterangan)).toLowerCase().includes(q)) return false;
    return true;
  });

  let sumHarga = 0;
  const pagedVar = paginateArray('variants', filtered, 15, 'varPagination', 'renderVariantsTable');
  document.getElementById('variantsTbody').innerHTML = sanitizeKasirMarkup(pagedVar.map(function(v) {
    sumHarga += Number(v.harga) || 0;
    const actionCell = owner ? ("\n      <td>\n        <div style=\"display:flex;gap:4px;\">\n          <button type=\"button\" class=\"btn btn-sm\" onclick=\"openVariantModal('" + (v.id) + "')\">✏️</button>\n          <button type=\"button\" class=\"btn btn-danger btn-sm\" onclick=\"deleteVariantRecord('" + (v.id) + "')\">🗑️</button>\n        </div>\n      </td>\n    ") : '';

    return ("\n      <tr>\n        <td class=\"mono\">" + (v.urutan) + "</td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (v.id) + "</td>\n        <td><span class=\"badge badge-pre\">" + (v.kategori) + "</span></td>\n        <td><strong>" + (v.nama) + "</strong></td>\n        <td>" + (v.grade || '-') + "</td>\n        <td class=\"mono\">" + (v.volumeMl || 1) + " ml</td>\n        <td class=\"mono\">" + (v.tipe) + "</td>\n        <td class=\"mono\" style=\"font-weight:800;\">" + (formatRp(v.harga)) + "</td>\n        <td><span class=\"badge badge-lau\">" + (v.status) + "</span></td>\n        <td>" + (v.keterangan) + "</td>\n        " + (actionCell) + "\n      </tr>\n    ");
  }).join(''));

  document.getElementById('variantsTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"7\">GRAND TOTAL VARIAN HARGA JUAL (" + (filtered.length) + " Varian)</td>\n      <td class=\"mono\">" + (formatRp(sumHarga)) + "</td>\n      <td colspan=\"" + (owner ? 3 : 2) + "\"></td>\n    </tr>\n  "));
}

// ============================================================================
// MENU DATA PRIVACY, HARGA MODAL (HPP), & PEMASOK RAHASIA (KHUSUS PEMILIK)
// ============================================================================
function renderPrivacyTable() {
  if (!isOwnerLoggedIn()) return;
  const brandSel = document.getElementById('privBrandFilter');
  const currentBrand = brandSel ? brandSel.value : 'ALL';
  const brands = Array.from(new Set(appState.privacyData.map(d => d.brandPabrikan))).sort();
  if (brandSel) {
    brandSel.innerHTML = sanitizeKasirMarkup(("<option value=\"ALL\">Semua Pabrikan Bibit (" + (brands.length) + " Pabrikan)</option>") +
      brands.map(b => ("<option value=\"" + (b) + "\" " + (b === currentBrand ? 'selected' : '') + ">" + (b) + "</option>")).join(''));
  }

  const q = (document.getElementById('privSearchInput').value || '').trim().toLowerCase();
  const cat = document.getElementById('privCatFilter').value;

  const filtered = appState.privacyData.filter(d => {
    if (currentBrand !== 'ALL' && d.brandPabrikan !== currentBrand) return false;
    if (cat !== 'ALL' && d.kategori !== cat) return false;
    if (q && !("" + (d.kodeProduk) + " " + (d.brandPabrikan) + " " + (d.varianBibit) + " " + (d.inspiredBy) + " " + (d.pemasok) + " " + (d.lokasiRak)).toLowerCase().includes(q)) return false;
    return true;
  });

  let sumModalUnit = 0, sumTotalModalStock = 0, sumStok = 0;
  const pagedPriv = paginateArray('privacy', filtered, 20, 'privPagination', 'renderPrivacyTable');
  document.getElementById('privacyTbody').innerHTML = sanitizeKasirMarkup(pagedPriv.map(function(d, idx) {
    const prod = appState.products.find(p => p.kode === d.kodeProduk);
    const hargaJualMl = prod ? (Number(prod.hargaDasar) || 2500) : 2500;
    const stokMl = prod ? (Number(prod.stokMl) || 0) : 0;
    const modalMl = Number(d.hargaModalMl) || 0;
    const marginMl = hargaJualMl - modalMl;
    const nilaiModalStok = stokMl * modalMl;

    sumModalUnit += modalMl;
    sumStok += stokMl;
    sumTotalModalStock += nilaiModalStok;

    return ("\n      <tr>\n        <td class=\"mono\">" + (idx + 1) + "</td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (d.kodeProduk) + "</td>\n        <td><span class=\"badge badge-gender\">" + (d.brandPabrikan) + "</span></td>\n        <td class=\"mono\" style=\"font-weight:700;color:var(--primary);\">" + (d.varianBibit) + "</td>\n        <td><strong>" + (d.inspiredBy) + "</strong></td>\n        <td style=\"font-size:11px;\">VIP: " + (d.rasioVIP) + "<br>VVIP: " + (d.rasioVVIP) + "</td>\n        <td class=\"mono\" style=\"font-weight:800;color:#EF4444;\">" + (formatRp(modalMl)) + "/ml</td>\n        <td class=\"mono\">" + (formatRp(hargaJualMl)) + "/ml</td>\n        <td class=\"mono\" style=\"color:#10B981;font-weight:700;\">+" + (formatRp(marginMl)) + "/ml</td>\n        <td class=\"mono\">" + (stokMl.toLocaleString('id-ID')) + " ml</td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (formatRp(nilaiModalStok)) + "</td>\n        <td>" + (d.pemasok) + "</td>\n        <td>\n          <div style=\"display:flex;gap:4px;\">\n            <button type=\"button\" class=\"btn btn-sm\" onclick=\"openPrivacyModal('" + (d.kodeProduk) + "')\">✏️</button>\n            <button type=\"button\" class=\"btn btn-danger btn-sm\" onclick=\"deletePrivacyRecord('" + (d.kodeProduk) + "')\">🗑️</button>\n          </div>\n        </td>\n      </tr>\n    ");
  }).join(''));

  const avgModal = filtered.length > 0 ? Math.round(sumModalUnit / filtered.length) : 0;
  document.getElementById('privacyTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"6\">GRAND TOTAL DATA PRIVACY & MODAL (" + (filtered.length) + " Formula Bibit)</td>\n      <td class=\"mono\">Avg: " + (formatRp(avgModal)) + "/ml</td>\n      <td>-</td>\n      <td>-</td>\n      <td class=\"mono\">" + (sumStok.toLocaleString('id-ID')) + " ml</td>\n      <td class=\"mono\">" + (formatRp(sumTotalModalStock)) + "</td>\n      <td colspan=\"2\"></td>\n    </tr>\n  "));
}

function renderPrivVarCostTable() {
  if (!isOwnerLoggedIn()) return;
  let sumModal = 0, sumJual = 0, sumLaba = 0;
  appState.priceVariants.forEach(function(v) {
    const m = Number(v.hargaModal) || 0;
    const j = Number(v.harga) || 0;
    sumModal += m;
    sumJual += j;
    sumLaba += (j - m);
  });
  const pagedVars = paginateArray('privVarCost', appState.priceVariants, 10, 'privVarCostPagination', 'renderPrivVarCostTable');
  document.getElementById('privVarCostTbody').innerHTML = sanitizeKasirMarkup(pagedVars.map(v => {
    const modal = Number(v.hargaModal) || 0;
    const jual = Number(v.harga) || 0;
    const laba = jual - modal;
    const pct = jual > 0 ? ((laba / jual) * 100).toFixed(1) : '0.0';

    return ("\n      <tr>\n        <td class=\"mono\">" + (v.urutan) + "</td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (v.id) + "</td>\n        <td><span class=\"badge badge-pre\">" + (v.kategori) + "</span></td>\n        <td><strong>" + (v.nama) + "</strong></td>\n        <td class=\"mono\">" + (v.volumeMl || 1) + " ml</td>\n        <td class=\"mono\" style=\"color:#EF4444;font-weight:700;\">" + (formatRp(modal)) + "</td>\n        <td class=\"mono\" style=\"font-weight:800;\">" + (formatRp(jual)) + "</td>\n        <td class=\"mono\" style=\"color:#10B981;font-weight:800;\">+" + (formatRp(laba)) + "</td>\n        <td class=\"mono\">" + (pct) + "%</td>\n        <td>\n          <button type=\"button\" class=\"btn btn-sm\" onclick=\"openVariantModal('" + (v.id) + "')\">✏️ Edit HPP</button>\n        </td>\n      </tr>\n    ");
  }).join(''));

  document.getElementById('privVarCostTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"5\">GRAND TOTAL AKUMULASI HPP & MARGIN VARIAN (" + (appState.priceVariants.length) + " Varian)</td>\n      <td class=\"mono\">" + (formatRp(sumModal)) + "</td>\n      <td class=\"mono\">" + (formatRp(sumJual)) + "</td>\n      <td class=\"mono\">" + (formatRp(sumLaba)) + "</td>\n      <td colspan=\"2\"></td>\n    </tr>\n  "));
}

// ============================================================================
// MENU PELANGGAN, SALES & PEMASOK
// ============================================================================
function getNextCustomerCode() {
  let maxNum = 0;
  appState.customers.forEach(c => {
    const m = String(c.kode || '').match(/(\d+)/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  return ("PLG-" + (String(maxNum + 1).padStart(4, '0')));
}

function getFilteredCustomersList() {
  const q = (document.getElementById('custSearchInput').value || '').trim().toLowerCase();
  const col = document.getElementById('custSearchCol').value;
  const fDate = document.getElementById('custFilterDate') ? document.getElementById('custFilterDate').value : '';
  const fDateEnd = document.getElementById('custFilterDateEnd') ? document.getElementById('custFilterDateEnd').value : '';
  const fMonth = document.getElementById('custFilterMonth') ? document.getElementById('custFilterMonth').value : 'ALL';
  const fYear = document.getElementById('custFilterYear') ? document.getElementById('custFilterYear').value : 'ALL';

  return appState.customers.filter(function(c) {
    if (!matchesDateMonthYearFilter(c.tanggalBergabung, fDate, fMonth, fYear, fDateEnd)) return false;
    if (!q) return true;
    if (col === 'kode') return (c.kode || '').toLowerCase().includes(q);
    if (col === 'nama') return (c.nama || '').toLowerCase().includes(q);
    if (col === 'telepon') return (c.telepon || '').toLowerCase().includes(q);
    if (col === 'email') return (c.email || '').toLowerCase().includes(q);
    if (col === 'keterangan') return (c.keterangan || '').toLowerCase().includes(q);
    return (c.kode + ' ' + c.nama + ' ' + c.telepon + ' ' + c.email + ' ' + c.alamat + ' ' + c.keterangan + ' ' + (c.tanggalBergabung || '')).toLowerCase().includes(q);
  });
}

function renderCustomersTable() {
  document.getElementById('countCustomersBadge').textContent = appState.customers.length;
  const limit = Math.min(50, parseInt(document.getElementById('custPageSize').value || '20', 10) || 20);
  const owner = isAdminOrOwner();

  // Integrasi Database Lintas Tabel: Hitung frekuensi & nilai belanja per pelanggan dari Transactions + Archives
  const cFDate = document.getElementById('custFilterDate') ? document.getElementById('custFilterDate').value : '';
  const cFDateEnd = document.getElementById('custFilterDateEnd') ? document.getElementById('custFilterDateEnd').value : '';
  const cFMonth = document.getElementById('custFilterMonth') ? document.getElementById('custFilterMonth').value : 'ALL';
  const cFYear = document.getElementById('custFilterYear') ? document.getElementById('custFilterYear').value : 'ALL';
  const custStatsMap = {};
  const allTrx = appState.transactions.concat(appState.archives || []);
  allTrx.forEach(function(t) {
    const k = t.kodePelanggan || '';
    if (!k || k === 'UMUM') return;
    if (!matchesDateMonthYearFilter(t.waktu, cFDate, cFMonth, cFYear, cFDateEnd)) return;
    if (!custStatsMap[k]) custStatsMap[k] = { count: 0, totalSpent: 0 };
    custStatsMap[k].count += 1;
    custStatsMap[k].totalSpent += (Number(t.totalBayar) || 0);
  });

  const filtered = getFilteredCustomersList();
  const slice = paginateArray('customers', filtered, limit > 50 ? 20 : limit, 'custPagination', 'renderCustomersTable');
  let totalFilteredSpent = 0;
  filtered.forEach(function(c) {
    if (custStatsMap[c.kode]) totalFilteredSpent += custStatsMap[c.kode].totalSpent;
  });

  document.getElementById('customersTbody').innerHTML = sanitizeKasirMarkup(slice.map(function(c, idx) {
    const st = custStatsMap[c.kode] || { count: 0, totalSpent: 0 };
    const statBadge = st.count > 0
      ? ('<span class="badge badge-lau mono">' + st.count + 'x Trx • ' + formatRp(st.totalSpent) + '</span>')
      : '<span style="font-size:11px;color:var(--text-muted);">Belum Trx</span>';
    const actionCell = owner ? (
      '<td><div style="display:flex;gap:4px;">' +
        '<button type="button" class="btn btn-sm" onclick="openCustomerModal(\'' + c.kode + '\', false)">✏️</button>' +
        '<button type="button" class="btn btn-danger btn-sm" onclick="deleteCustomerRecord(\'' + c.kode + '\')">🗑️</button>' +
      '</div></td>'
    ) : '';
    return '<tr>' +
      '<td class="mono">' + (idx + 1) + '</td>' +
      '<td class="mono" style="font-weight:700;color:var(--primary);">' + c.kode + '</td>' +
      '<td><strong>' + c.nama + '</strong></td>' +
      '<td class="mono">' + c.telepon + '</td>' +
      '<td class="mono" style="font-size:11.5px;">' + (c.email || '-') + '</td>' +
      '<td class="mono">' + (c.tanggalBergabung || '-') + '</td>' +
      '<td>' + (c.alamat || '-') + '</td>' +
      '<td><span class="badge badge-cls">' + (c.keterangan || 'Member Reguler') + '</span></td>' +
      '<td>' + statBadge + '</td>' +
      '<td><div style="display:flex;gap:4px;">' +
        '<a href="https://wa.me/' + String(c.telepon).replace(/\D/g, '') + '" target="_blank" rel="noopener noreferrer" class="btn btn-emerald btn-sm" style="text-decoration:none;">WA</a>' +
        '<a href="mailto:' + (c.email || '') + '" class="btn btn-sm" style="text-decoration:none;">✉️</a>' +
      '</div></td>' +
      actionCell +
    '</tr>';
  }).join(''));

  document.getElementById('customersTfoot').innerHTML =
    sanitizeKasirMarkup('<tr><td colspan="' + (owner ? 11 : 10) + '">TOTAL DATABASE PELANGGAN TERFILTER: ' +
    filtered.length.toLocaleString('id-ID') + ' Pelanggan • Total Nilai Transaksi Terintegrasi: ' + formatRp(totalFilteredSpent) +
    ' (Ditampilkan: ' + slice.length + ' dari ' + appState.customers.length.toLocaleString('id-ID') + ' Master Pelanggan)</td></tr>');
}

function renderSuppliersTable() {
  if (!isOwnerLoggedIn()) return;
  document.getElementById('countSuppliersBadge').textContent = appState.suppliers.length;
  const q = (document.getElementById('supSearchInput').value || '').trim().toLowerCase();

  const filtered = appState.suppliers.filter(s =>
    !q || ("" + (s.kode) + " " + (s.nama) + " " + (s.brand) + " " + (s.telepon) + " " + (s.email) + " " + (s.alamat)).toLowerCase().includes(q)
  );

  let totalPo = 0;
  const pagedSup = paginateArray('suppliers', filtered, 15, 'supPagination', 'renderSuppliersTable');
  document.getElementById('suppliersTbody').innerHTML = sanitizeKasirMarkup(pagedSup.map(function(s) {
    totalPo += Number(s.estimasiPo) || 0;
    return ("\n      <tr>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (s.kode) + "</td>\n        <td><strong>" + (s.nama) + "</strong></td>\n        <td><span class=\"badge badge-gender\">" + (s.brand) + "</span></td>\n        <td class=\"mono\">" + (s.telepon) + "</td>\n        <td class=\"mono\">" + (s.email) + "</td>\n        <td>" + (s.alamat) + "</td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (formatRp(s.estimasiPo)) + "</td>\n        <td>" + (s.keterangan) + "</td>\n        <td>\n          <div style=\"display:flex;gap:4px;\">\n            <button type=\"button\" class=\"btn btn-sm\" onclick=\"openSupplierModal('" + (s.kode) + "')\">✏️</button>\n            <button type=\"button\" class=\"btn btn-danger btn-sm\" onclick=\"deleteSupplierRecord('" + (s.kode) + "')\">🗑️</button>\n          </div>\n        </td>\n      </tr>\n    ");
  }).join(''));

  document.getElementById('suppliersTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"6\">GRAND TOTAL ESTIMASI NILAI PO PEMASOK (" + (filtered.length) + " Supplier)</td>\n      <td class=\"mono\">" + (formatRp(totalPo)) + "</td>\n      <td colspan=\"2\"></td>\n    </tr>\n  "));
}

function renderSalesTable() {
  document.getElementById('countSalesBadge').textContent = appState.salesStaff.length;
  const q = (document.getElementById('salesSearchInput').value || '').trim().toLowerCase();
  const owner = isAdminOrOwner();

  const allTrx = [...appState.transactions, ...appState.archives];
  const filtered = appState.salesStaff.filter(s =>
    !q || ("" + (s.kode) + " " + (s.nama) + " " + (s.jabatan) + " " + (s.telepon) + " " + (s.email)).toLowerCase().includes(q)
  );

  let sumTarget = 0, sumOmzet = 0, sumKomisi = 0;
  const pagedSales = paginateArray('sales', filtered, 15, 'salesPagination', 'renderSalesTable');
  document.getElementById('salesTbody').innerHTML = sanitizeKasirMarkup(pagedSales.map(function(s) {
    const omzet = allTrx.filter(t => t.kodeSales === s.kode).reduce((acc, t) => acc + (Number(t.totalBayar) || 0), 0);
    const komisiNom = Math.round(omzet * ((Number(s.komisiPct) || 0) / 100));
    sumTarget += Number(s.target) || 0;
    sumOmzet += omzet;
    sumKomisi += komisiNom;

    const actionCell = owner ? ("\n      <td>\n        <div style=\"display:flex;gap:4px;\">\n          <button type=\"button\" class=\"btn btn-sm\" onclick=\"openSalesModal('" + (s.kode) + "')\">✏️</button>\n          <button type=\"button\" class=\"btn btn-danger btn-sm\" onclick=\"deleteSalesRecord('" + (s.kode) + "')\">🗑️</button>\n        </div>\n      </td>\n    ") : '';

    return ("\n      <tr>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (s.kode) + "</td>\n        <td><strong>" + (s.nama) + "</strong></td>\n        <td>" + (s.jabatan) + "</td>\n        <td class=\"mono\">" + (s.telepon) + "</td>\n        <td class=\"mono\">" + (s.email) + "</td>\n        <td class=\"mono\">" + (formatRp(s.target)) + "</td>\n        <td class=\"mono\" style=\"font-weight:800;color:var(--primary);\">" + (formatRp(omzet)) + "</td>\n        <td class=\"mono\">" + (s.komisiPct) + "%</td>\n        <td class=\"mono\" style=\"font-weight:700;color:#10B981;\">" + (formatRp(komisiNom)) + "</td>\n        <td><span class=\"badge badge-lau\">" + (s.status) + "</span></td>\n        " + (actionCell) + "\n      </tr>\n    ");
  }).join(''));

  document.getElementById('salesTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"5\">GRAND TOTAL TIM SALES & KASIR (" + (filtered.length) + " Personel)</td>\n      <td class=\"mono\">" + (formatRp(sumTarget)) + "</td>\n      <td class=\"mono\">" + (formatRp(sumOmzet)) + "</td>\n      <td>-</td>\n      <td class=\"mono\">" + (formatRp(sumKomisi)) + "</td>\n      <td colspan=\"" + (owner ? 2 : 1) + "\"></td>\n    </tr>\n  "));
}

// ============================================================================
// MENU RINGKASAN ANALITIK & TABEL REKAP DENGAN GRAND TOTAL
// ============================================================================
function getFilteredSummaryTransactions() {
  const q = (document.getElementById('sumSearchInput').value || '').trim().toLowerCase();
  const src = document.getElementById('sumSourceFilter').value;
  const cat = document.getElementById('sumCatFilter').value;
  const method = document.getElementById('sumMethodFilter').value;
  const sales = document.getElementById('sumSalesFilter').value;
  const fDate = document.getElementById('sumFilterDate') ? document.getElementById('sumFilterDate').value : '';
  const fDateEnd = document.getElementById('sumFilterDateEnd') ? document.getElementById('sumFilterDateEnd').value : '';
  const fMonth = document.getElementById('sumFilterMonth') ? document.getElementById('sumFilterMonth').value : 'ALL';
  const fYear = document.getElementById('sumFilterYear') ? document.getElementById('sumFilterYear').value : 'ALL';

  let pool = [];
  if (src === 'ACTIVE' || src === 'ALL') {
    pool.push.apply(pool, appState.transactions.map(function(t) { return Object.assign({}, t, { _source: 'AKTIF' }); }));
  }
  if (src === 'ARCHIVE' || src === 'ALL') {
    pool.push.apply(pool, appState.archives.map(function(t) { return Object.assign({}, t, { _source: 'ARSIP' }); }));
  }

  return pool.filter(function(t) {
    if (method !== 'ALL' && t.metodeBayar !== method) return false;
    if (sales !== 'ALL' && t.kodeSales !== sales) return false;
    if (!matchesDateMonthYearFilter(t.waktu, fDate, fMonth, fYear, fDateEnd)) return false;
    if (cat !== 'ALL') {
      const hasCat = (t.items || []).some(function(i) { return i.kategori === cat; });
      if (!hasCat) return false;
    }
    if (q) {
      const itemsStr = (t.items || []).map(function(i) { return i.kodeProduk + ' ' + i.namaProduk + ' ' + i.namaVarian; }).join(' ');
      if (!(t.noNota + ' ' + (t.pgId || '') + ' ' + t.waktu + ' ' + t.namaPelanggan + ' ' + t.namaSales + ' ' + itemsStr).toLowerCase().includes(q)) return false;
    }
    return true;
  });
}

function renderSummaryDashboard() {
  const rows = getFilteredSummaryTransactions();
  const owner = isOwnerLoggedIn();
  let sumQty = 0, sumMl = 0, sumSub = 0, sumDisc = 0, sumOmzet = 0, sumModal = 0, sumProfit = 0;

  document.getElementById('summaryTableThead').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <th>No</th>\n      <th>No. Nota</th>\n      <th>Tanggal</th>\n      <th>Status Data</th>\n      <th>Pelanggan</th>\n      <th>Sales / Kasir</th>\n      <th>Kategori Dominan</th>\n      <th>Metode Bayar</th>\n      <th>Jml Item</th>\n      <th>Volume (ml)</th>\n      <th>Subtotal</th>\n      <th>Diskon</th>\n      <th>Total Penjualan</th>\n      " + (owner ? '<th>HPP / Modal</th><th>Laba Bersih</th>' : '') + "\n    </tr>\n  "));

  rows.forEach(function(t) {
    sumQty += Number(t.totalQty) || 0;
    sumMl += Number(t.totalMl) || 0;
    sumSub += Number(t.subtotal) || 0;
    sumDisc += Number(t.diskon) || 0;
    sumOmzet += Number(t.totalBayar) || 0;
    sumModal += Number(t.totalModal) || 0;
    sumProfit += Number(t.labaKotor) || 0;
  });
  const pagedSumRows = paginateArray('summary', rows, 15, 'sumPagination', 'renderSummaryDashboard');
  const tbody = document.getElementById('summaryTableTbody');
  tbody.innerHTML = sanitizeKasirMarkup(pagedSumRows.map(function(t, idx) {
    const cats = Array.from(new Set((t.items || []).map(i => i.kategori))).join(', ');
    const ownerCols = owner ? ("\n      <td class=\"mono\">" + (formatRp(t.totalModal)) + "</td>\n      <td class=\"mono\" style=\"font-weight:700;color:#10B981;\">" + (formatRp(t.labaKotor)) + "</td>\n    ") : '';

    return ("\n      <tr>\n        <td class=\"mono\">" + (idx + 1) + "</td>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (t.noNota) + "</td>\n        <td class=\"mono\">" + (t.waktu) + "</td>\n        <td><span class=\"badge " + (t._source === 'AKTIF' ? 'badge-lau' : 'badge-gender') + "\">" + (t._source) + "</span></td>\n        <td><strong>" + (t.namaPelanggan) + "</strong></td>\n        <td>" + (t.namaSales) + "</td>\n        <td>" + (cats || 'PREMIUM') + "</td>\n        <td>" + (t.metodeBayar) + "</td>\n        <td class=\"mono\">" + (t.totalQty) + "</td>\n        <td class=\"mono\">" + (t.totalMl) + " ml</td>\n        <td class=\"mono\">" + (formatRp(t.subtotal)) + "</td>\n        <td class=\"mono\">" + (formatRp(t.diskon)) + "</td>\n        <td class=\"mono\" style=\"font-weight:800;\">" + (formatRp(t.totalBayar)) + "</td>\n        " + (ownerCols) + "\n      </tr>\n    ");
  }).join(''));

  document.getElementById('summaryTableTfoot').innerHTML = (sanitizeKasirMarkup("\n    <tr>\n      <td colspan=\"8\">GRAND TOTAL AKUMULASI RINGKASAN (" + (rows.length) + " Nota Transaksi)</td>\n      <td class=\"mono\">" + (sumQty.toLocaleString('id-ID')) + "</td>\n      <td class=\"mono\">" + (sumMl.toLocaleString('id-ID')) + " ml</td>\n      <td class=\"mono\">" + (formatRp(sumSub)) + "</td>\n      <td class=\"mono\">" + (formatRp(sumDisc)) + "</td>\n      <td class=\"mono\">" + (formatRp(sumOmzet)) + "</td>\n      " + (owner ? ("<td class=\"mono\">" + (formatRp(sumModal)) + "</td><td class=\"mono\">" + (formatRp(sumProfit)) + "</td>") : '') + "\n    </tr>\n  "));

  ensureFinanceDefaults();
  const sumFDate = document.getElementById('sumFilterDate') ? document.getElementById('sumFilterDate').value : '';
  const sumFDateEnd = document.getElementById('sumFilterDateEnd') ? document.getElementById('sumFilterDateEnd').value : '';
  const sumFMonth = document.getElementById('sumFilterMonth') ? document.getElementById('sumFilterMonth').value : 'ALL';
  const sumFYear = document.getElementById('sumFilterYear') ? document.getElementById('sumFilterYear').value : 'ALL';
  const sumFSearch = (document.getElementById('sumSearchInput') ? document.getElementById('sumSearchInput').value : '').trim().toLowerCase();

  const filteredExps = (appState.operationalExpenses || []).filter(function(e) {
    if (!matchesDateMonthYearFilter(e.tanggal, sumFDate, sumFMonth, sumFYear, sumFDateEnd)) return false;
    if (sumFSearch) {
      const hay = ((e.id || '') + ' ' + (e.kategori || '') + ' ' + (e.keterangan || '') + ' ' + (e.sumberDana || '')).toLowerCase();
      if (hay.indexOf(sumFSearch) === -1) return false;
    }
    return true;
  });
  const totalExpAll = filteredExps.reduce(function(acc, e) { return acc + (Number(e.nominal) || 0); }, 0);

  const unpaidRecs = (appState.receivables || []).filter(function(r) {
    if ((Number(r.sisaPiutang) || 0) <= 0) return false;
    if (!matchesDateMonthYearFilter(r.tanggal, sumFDate, sumFMonth, sumFYear, sumFDateEnd)) return false;
    if (sumFSearch) {
      const hay = ((r.id || '') + ' ' + (r.noNota || '') + ' ' + (r.namaPelanggan || '') + ' ' + (r.catatan || '')).toLowerCase();
      if (hay.indexOf(sumFSearch) === -1) return false;
    }
    return true;
  });
  const totalRecSisa = unpaidRecs.reduce(function(acc, r) { return acc + (Number(r.sisaPiutang) || 0); }, 0);
  const netOperProfit = sumProfit - totalExpAll;

  document.getElementById('kpiTotalOmzet').textContent = formatRp(sumOmzet);
  document.getElementById('kpiTotalTrxSub').textContent = rows.length + ' Nota Transaksi Terfilter';
  if (document.getElementById('kpiTotalExpenses')) {
    document.getElementById('kpiTotalExpenses').textContent = formatRp(totalExpAll);
    document.getElementById('kpiExpensesCountSub').textContent = filteredExps.length + ' Catatan Biaya Terfilter';
  }
  if (document.getElementById('kpiTotalReceivables')) {
    document.getElementById('kpiTotalReceivables').textContent = formatRp(totalRecSisa);
    document.getElementById('kpiReceivablesCountSub').textContent = unpaidRecs.length + ' Tagihan Belum Lunas Terfilter';
  }
  document.getElementById('kpiTotalProfit').textContent = formatRp(netOperProfit);
  const marginPct = sumOmzet > 0 ? ((netOperProfit / sumOmzet) * 100).toFixed(1) : '0.0';
  document.getElementById('kpiProfitMarginSub').textContent = 'Laba Kotor ' + formatRp(sumProfit) + ' - Biaya Ops (' + marginPct + '%)';
  document.getElementById('kpiTotalModal').textContent = formatRp(sumModal);
  document.getElementById('kpiTotalDiscountSub').textContent = 'Total Diskon Diberikan: ' + formatRp(sumDisc);
  document.getElementById('kpiTotalVolume').textContent = sumMl.toLocaleString('id-ID') + ' ml';
  document.getElementById('kpiTotalQtySub').textContent = sumQty.toLocaleString('id-ID') + ' Total Paket/Unit';

  renderDashboardDetailPoints(rows, unpaidRecs);
  renderSummaryCharts(rows);
}

function renderSummaryCharts(rows) {
  if (typeof Chart === 'undefined') return;

  const methods = ['Tunai', 'QRIS', 'Transfer Bank', 'E-Wallet', 'EDC / Debit', 'Piutang'];
  const methodTotals = methods.map(function(m) {
    return rows.filter(function(r) { return r.metodeBayar === m; }).reduce(function(acc, r) { return acc + (Number(r.totalBayar) || 0); }, 0);
  });

  const ctx1 = document.getElementById('summaryBarChart');
  if (ctx1) {
    if (summaryChart1) summaryChart1.destroy();
    summaryChart1 = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels: methods,
        datasets: [{
          label: 'Total Omzet (Rp)',
          data: methodTotals,
          backgroundColor: ['#FACC15', '#111111', '#EAB308', '#2563EB', '#10B981', '#DC2626'],
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } }
      }
    });
  }

  const salesNames = appState.salesStaff.map(s => s.nama.split(' ')[0]);
  const salesTotals = appState.salesStaff.map(s =>
    rows.filter(r => r.kodeSales === s.kode).reduce((acc, r) => acc + (Number(r.totalBayar) || 0), 0)
  );

  const ctx2 = document.getElementById('summarySalesChart');
  if (ctx2) {
    if (summaryChart2) summaryChart2.destroy();
    summaryChart2 = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: salesNames,
        datasets: [{
          label: 'Omzet per Sales (Rp)',
          data: salesTotals,
          backgroundColor: '#FACC15',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } }
      }
    });
  }
}

// ============================================================================
// SISTEM CETAK & SIMPAN LAPORAN PDF A4 (PORTRAIT & LANDSCAPE) SETIAP DATABASE
// ============================================================================
function getReportSchemaMap() {
  const owner = isOwnerLoggedIn();
  const sumCols = [
    { key: 'noNota', label: 'No. Nota' },
    { key: 'waktu', label: 'Tanggal & Waktu' },
    { key: '_source', label: 'Status' },
    { key: 'namaPelanggan', label: 'Pelanggan' },
    { key: 'namaSales', label: 'Sales / Kasir' },
    { key: 'metodeBayar', label: 'Metode' },
    { key: 'totalQty', label: 'Qty', isNum: true },
    { key: 'totalMl', label: 'Volume (ml)', isNum: true },
    { key: 'subtotal', label: 'Subtotal', isRp: true },
    { key: 'diskon', label: 'Diskon', isRp: true },
    { key: 'totalBayar', label: 'Total Penjualan', isRp: true }
  ];
  if (owner) {
    sumCols.push({ key: 'totalModal', label: 'HPP / Modal', isRp: true });
    sumCols.push({ key: 'labaKotor', label: 'Laba Kotor', isRp: true });
  }

  return {
    SUMMARY: {
      title: 'LAPORAN RINGKASAN & REKAPITULASI PENJUALAN',
      columns: sumCols,
      getData: () => getFilteredSummaryTransactions()
    },
    TRANSACTIONS: {
      title: 'LAPORAN DATABASE TRANSAKSI PENJUALAN AKTIF',
      columns: [
        { key: 'noNota', label: 'No. Nota' },
        { key: 'waktu', label: 'Waktu' },
        { key: 'namaPelanggan', label: 'Pelanggan' },
        { key: 'namaSales', label: 'Sales / Kasir' },
        { key: 'metodeBayar', label: 'Metode Bayar' },
        { key: 'totalQty', label: 'Total Item', isNum: true },
        { key: 'totalMl', label: 'Total Ml', isNum: true },
        { key: 'diskon', label: 'Diskon', isRp: true },
        { key: 'totalBayar', label: 'Total Bayar', isRp: true }
      ],
      getData: () => appState.transactions
    },
    ARCHIVES: {
      title: 'LAPORAN DATABASE ARSIP TRANSAKSI LAMA',
      columns: [
        { key: 'batchKode', label: 'Kode Batch' },
        { key: 'batchLabel', label: 'Periode Arsip' },
        { key: 'noNota', label: 'No. Nota' },
        { key: 'waktu', label: 'Tgl Transaksi' },
        { key: 'namaPelanggan', label: 'Pelanggan' },
        { key: 'namaSales', label: 'Sales' },
        { key: 'metodeBayar', label: 'Metode' },
        { key: 'totalMl', label: 'Volume (ml)', isNum: true },
        { key: 'totalBayar', label: 'Total Nilai', isRp: true }
      ],
      getData: () => appState.archives
    },
    PRODUCTS: {
      title: 'LAPORAN DATABASE MASTER PRODUK PARFUM',
      columns: [
        { key: 'kode', label: 'Kode Produk' },
        { key: 'nama', label: 'Nama Aroma (Inspired By)' },
        { key: 'kategori', label: 'Kategori' },
        { key: 'gender', label: 'Gender' },
        { key: 'notesDominan', label: 'Notes Dominan' },
        { key: 'lokasiRak', label: 'Rak' },
        { key: 'stokMl', label: 'Stok (ml)', isNum: true },
        { key: 'hargaDasar', label: 'Harga Jual/ml', isRp: true }
      ],
      getData: () => getFilteredProducts()
    },
    VARIANTS: {
      title: 'LAPORAN DATABASE VARIAN UKURAN & HARGA JUAL',
      columns: [
        { key: 'id', label: 'ID Varian' },
        { key: 'kategori', label: 'Kategori' },
        { key: 'nama', label: 'Nama Varian' },
        { key: 'grade', label: 'Grade Racik' },
        { key: 'volumeMl', label: 'Volume (ml)', isNum: true },
        { key: 'harga', label: 'Harga Jual', isRp: true },
        { key: 'keterangan', label: 'Keterangan' }
      ],
      getData: () => appState.priceVariants
    },
    PRIVACY: {
      title: 'LAPORAN FORMULA, HPP & DATA RAHASIA (KHUSUS PEMILIK)',
      columns: [
        { key: 'kodeProduk', label: 'Kode Produk' },
        { key: 'brandPabrikan', label: 'Brand Pabrikan' },
        { key: 'varianBibit', label: 'Kode Bibit Pabrik' },
        { key: 'inspiredBy', label: 'Inspired By' },
        { key: 'rasioVIP', label: 'Rasio VIP' },
        { key: 'rasioVVIP', label: 'Rasio VVIP' },
        { key: 'hargaModalMl', label: 'HPP/ml', isRp: true },
        { key: 'pemasok', label: 'Pemasok Utama' },
        { key: 'lokasiRak', label: 'Rak' }
      ],
      getData: () => isOwnerLoggedIn() ? appState.privacyData : []
    },
    PAYMENT_GATEWAY: {
      title: 'LAPORAN TRANSAKSI PAYMENT GATEWAY, QRIS DINAMIS & SETTLEMENT',
      dateField: 'waktu',
      columns: [
        { key: 'idPg', label: 'ID Payment Gateway' },
        { key: 'noNota', label: 'No. Nota POS' },
        { key: 'waktu', label: 'Waktu Transaksi' },
        { key: 'namaPelanggan', label: 'Pelanggan' },
        { key: 'channel', label: 'Channel Bayar' },
        { key: 'provider', label: 'Provider Gateway' },
        { key: 'refNo', label: 'Kode Ref / RRN' },
        { key: 'nominalTagihan', label: 'Nominal Tagihan', isRp: true },
        { key: 'biayaMdr', label: 'Biaya MDR', isRp: true },
        { key: 'nominalBersih', label: 'Settlement Bersih', isRp: true },
        { key: 'status', label: 'Status' }
      ],
      getData: function() { return getFilteredPaymentGatewayLogs(); }
    },
    CUSTOMERS: {
      title: 'LAPORAN DATABASE MASTER PELANGGAN WISATA PARFUM',
      dateField: 'tanggalBergabung',
      columns: [
        { key: 'kode', label: 'Kode Pelanggan' },
        { key: 'nama', label: 'Nama Lengkap' },
        { key: 'telepon', label: 'No. Telepon / WA' },
        { key: 'email', label: 'Email' },
        { key: 'tanggalBergabung', label: 'Tgl Gabung' },
        { key: 'alamat', label: 'Alamat' },
        { key: 'keterangan', label: 'Keterangan' }
      ],
      getData: function() { return getFilteredCustomersList(); }
    },
    SUPPLIERS: {
      title: 'LAPORAN RAHASIA DATABASE PEMASOK (KHUSUS PEMILIK)',
      columns: [
        { key: 'kode', label: 'Kode Pemasok' },
        { key: 'nama', label: 'Nama Perusahaan' },
        { key: 'brand', label: 'Brand Suplai' },
        { key: 'telepon', label: 'Telepon / WA' },
        { key: 'email', label: 'Email' },
        { key: 'alamat', label: 'Alamat' },
        { key: 'estimasiPo', label: 'Estimasi Nilai PO', isRp: true }
      ],
      getData: () => isOwnerLoggedIn() ? appState.suppliers : []
    },
    SALES: {
      title: 'LAPORAN DATABASE MASTER SALES & KASIR',
      columns: [
        { key: 'kode', label: 'Kode Sales' },
        { key: 'nama', label: 'Nama Lengkap' },
        { key: 'jabatan', label: 'Jabatan & Shift' },
        { key: 'telepon', label: 'Telepon / WA' },
        { key: 'target', label: 'Target Bulanan', isRp: true },
        { key: 'komisiPct', label: 'Komisi (%)', isNum: true },
        { key: 'status', label: 'Status' }
      ],
      getData: () => appState.salesStaff
    },
    OPERATIONAL_EXPENSES: {
      title: 'LAPORAN BIAYA OPERASIONAL TOKO WISATA PARFUM',
      columns: [
        { key: 'id', label: 'ID Biaya' },
        { key: 'tanggal', label: 'Tanggal' },
        { key: 'kategori', label: 'Kategori Biaya' },
        { key: 'keterangan', label: 'Keterangan' },
        { key: 'sumberDana', label: 'Sumber Dana' },
        { key: 'nominal', label: 'Nominal (Rp)', isRp: true },
        { key: 'dicatatOleh', label: 'Dicatat Oleh' }
      ],
      getData: function() { return getFilteredExpensesList(); }
    },
    RECEIVABLES: {
      title: 'LAPORAN PENDATAAN & SISA PIUTANG PELANGGAN',
      columns: [
        { key: 'id', label: 'ID Piutang' },
        { key: 'noNota', label: 'No. Nota' },
        { key: 'tanggal', label: 'Tgl Transaksi' },
        { key: 'jatuhTempo', label: 'Jatuh Tempo' },
        { key: 'namaPelanggan', label: 'Pelanggan' },
        { key: 'totalTagihan', label: 'Total Tagihan', isRp: true },
        { key: 'sudahDibayar', label: 'Sudah Dibayar', isRp: true },
        { key: 'sisaPiutang', label: 'Sisa Piutang', isRp: true },
        { key: 'status', label: 'Status' }
      ],
      getData: function() { return getFilteredReceivablesList(); }
    },
    DAILY_CLOSINGS: {
      title: 'LAPORAN RIWAYAT TUTUP BUKU HARIAN & REKONSILIASI KAS',
      columns: [
        { key: 'id', label: 'ID Tutup Buku' },
        { key: 'tanggalBuku', label: 'Tanggal Buku' },
        { key: 'totalOmzet', label: 'Total Omzet', isRp: true },
        { key: 'penjualanTunai', label: 'Tunai', isRp: true },
        { key: 'penjualanQris', label: 'QRIS', isRp: true },
        { key: 'penjualanTransfer', label: 'Transfer', isRp: true },
        { key: 'totalBiayaOps', label: 'Biaya Ops', isRp: true },
        { key: 'kasSeharusnya', label: 'Kas Seharusnya', isRp: true },
        { key: 'kasAktualLaci', label: 'Kas Aktual', isRp: true },
        { key: 'selisihKas', label: 'Selisih', isRp: true },
        { key: 'ditutupOleh', label: 'Petugas' }
      ],
      getData: function() { return appState.dailyClosings || []; }
    },
    LOGS: {
      title: 'LAPORAN AUDIT LOG AKTIVITAS SISTEM',
      columns: [
        { key: 'id', label: 'ID Log' },
        { key: 'waktu', label: 'Waktu' },
        { key: 'username', label: 'Username' },
        { key: 'aksi', label: 'Aksi' },
        { key: 'kodeProduk', label: 'Kode' },
        { key: 'detail', label: 'Detail Aktivitas' }
      ],
      getData: () => appState.activityLogs
    }
  };
}

function openPdfReportModal(preset) {
  const srcSelect = document.getElementById('pdfSourceSelect');
  const orientSelect = document.getElementById('pdfOrientationSelect');
  const schemaMap = getReportSchemaMap();

  if (preset === 'SUMMARY_PORTRAIT') {
    srcSelect.value = 'SUMMARY';
    orientSelect.value = 'portrait';
  } else if (preset === 'SUMMARY_LANDSCAPE') {
    srcSelect.value = 'SUMMARY';
    orientSelect.value = 'landscape';
  } else if (preset === 'CURRENT') {
    const mapTab = { pos: 'TRANSACTIONS', products: 'PRODUCTS', privacy: 'PRIVACY', crm: 'CUSTOMERS', summary: 'SUMMARY', excel: 'PRODUCTS', settings: 'SUMMARY', access: 'LOGS' };
    srcSelect.value = mapTab[currentActiveTab] || 'SUMMARY';
  } else if (schemaMap[preset]) {
    srcSelect.value = preset;
  }

  if ((srcSelect.value === 'PRIVACY' || srcSelect.value === 'SUPPLIERS') && !isOwnerLoggedIn()) {
    showToast('Laporan ini bersifat rahasia dan hanya dapat diakses oleh Pemilik!');
    return;
  }

  syncActivePeriodFilterToPdfModal(srcSelect.value);
  initPdfColumnChecklist();
  refreshPdfReportPreview();
  document.getElementById('pdfReportModal').classList.add('open');
}

function initPdfColumnChecklist() {
  const src = document.getElementById('pdfSourceSelect').value;
  const schemaMap = getReportSchemaMap();
  const schema = schemaMap[src] || schemaMap.SUMMARY;
  activePdfColumns = schema.columns.map(c => c.key);

  const container = document.getElementById('pdfColumnsChecklist');
  container.innerHTML = sanitizeKasirMarkup(schema.columns.map(col => ("\n    <label style=\"display:inline-flex;align-items:center;gap:4px;cursor:pointer;\">\n      <input type=\"checkbox\" checked value=\"" + (col.key) + "\" onchange=\"togglePdfColumn('" + (col.key) + "', this.checked)\">\n      <span>" + (col.label) + "</span>\n    </label>\n  ")).join(''));
}

function togglePdfColumn(key, checked) {
  if (checked) {
    if (!activePdfColumns.includes(key)) activePdfColumns.push(key);
  } else {
    if (activePdfColumns.length <= 2) {
      showToast('Minimal 2 kolom harus ditampilkan pada laporan PDF.');
      initPdfColumnChecklist();
      return;
    }
    activePdfColumns = activePdfColumns.filter(k => k !== key);
  }
  renderPdfSheetContent();
}

function refreshPdfReportPreview() {
  initPdfColumnChecklist();
  renderPdfSheetContent();
}

function renderPdfSheetContent() {
  const src = document.getElementById('pdfSourceSelect').value;
  const orient = document.getElementById('pdfOrientationSelect').value;
  const q = (document.getElementById('pdfQuickSearch').value || '').trim().toLowerCase();
  const limit = parseInt(document.getElementById('pdfRowLimit').value || '300', 10);

  const schemaMap = getReportSchemaMap();
  const schema = schemaMap[src] || schemaMap.SUMMARY;
  const pdfDate = document.getElementById('pdfFilterDate') ? document.getElementById('pdfFilterDate').value : '';
  const pdfDateEnd = document.getElementById('pdfFilterDateEnd') ? document.getElementById('pdfFilterDateEnd').value : '';
  const pdfMonth = document.getElementById('pdfFilterMonth') ? document.getElementById('pdfFilterMonth').value : 'ALL';
  const pdfYear = document.getElementById('pdfFilterYear') ? document.getElementById('pdfFilterYear').value : 'ALL';
  const rawRows = schema.getData();
  const filtered = rawRows.filter(function(r) {
    const rowDateVal = r.waktu || r.tanggal || r.tanggalBergabung || r.updatedAt || '';
    if (rowDateVal && !matchesDateMonthYearFilter(rowDateVal, pdfDate, pdfMonth, pdfYear, pdfDateEnd)) return false;
    if (!q) return true;
    return Object.values(r).join(' ').toLowerCase().includes(q);
  });
  const rows = filtered.slice(0, limit);
  const cols = schema.columns.filter(c => activePdfColumns.includes(c.key));

  const sheet = document.getElementById('pdfPreviewSheet');
  sheet.className = ("a4-preview-sheet " + (orient));

  const totals = {};
  cols.forEach(c => {
    if (c.isRp || c.isNum) {
      totals[c.key] = filtered.reduce((acc, r) => acc + (Number(r[c.key]) || 0), 0);
    }
  });

  const theadHtml = ("<tr><th>No</th>") + cols.map(c => ("<th>" + (c.label) + "</th>")).join('') + ("</tr>");
  const tbodyHtml = rows.map((r, idx) => {
    const tds = cols.map(c => {
      const val = r[c.key];
      if (c.isRp) return ("<td class=\"mono\" style=\"text-align:right;\">" + (formatRp(val)) + "</td>");
      if (c.isNum) return ("<td class=\"mono\" style=\"text-align:right;\">" + ((Number(val)||0).toLocaleString('id-ID')) + "</td>");
      return ("<td>" + (val !== undefined && val !== null ? val : '-') + "</td>");
    }).join('');
    return ("<tr><td class=\"mono\">" + (idx + 1) + "</td>" + (tds) + "</tr>");
  }).join('');

  const tfootCells = cols.map((c, idx) => {
    if (idx === 0 && !c.isRp && !c.isNum) {
      return ("<td><strong>GRAND TOTAL (" + (filtered.length) + " Baris Data)</strong></td>");
    }
    if (c.isRp) return ("<td class=\"mono\" style=\"text-align:right;font-weight:800;\">" + (formatRp(totals[c.key])) + "</td>");
    if (c.isNum) return ("<td class=\"mono\" style=\"text-align:right;font-weight:800;\">" + (totals[c.key].toLocaleString('id-ID')) + "</td>");
    return ("<td>-</td>");
  }).join('');

  const s = appState.settings;
  sheet.innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0F766E;padding-bottom:10px;margin-bottom:12px;\">\n      <div>\n        <div style=\"font-size:16px;font-weight:800;color:#0F172A;\">" + (s.storeName) + " — " + (s.appName) + "</div>\n        <div style=\"font-size:11.5px;color:#475569;\">" + (s.storeAddress) + "</div>\n        <div style=\"font-size:11px;color:#64748B;\">WhatsApp Resmi: " + (s.waPhone) + " • Email Resmi: " + (s.emailSender) + "</div>\n      </div>\n      <div style=\"text-align:right;\">\n        <div style=\"font-size:13px;font-weight:800;color:#0F766E;\">" + (schema.title) + "</div>\n        <div style=\"font-size:11px;color:#475569;\">Orientasi: A4 " + (orient.toUpperCase()) + " • Dicetak: " + (formatDateTimeNow()) + "</div>\n        <div style=\"font-size:11px;color:#475569;\">Total Record Terfilter: " + (filtered.length) + " Data</div>\n      </div>\n    </div>\n    <table class=\"data-table\" style=\"width:100%;\">\n      <thead>" + (theadHtml) + "</thead>\n      <tbody>" + (tbodyHtml) + "</tbody>\n      <tfoot><tr><td>∑</td>" + (tfootCells) + "</tr></tfoot>\n    </table>\n  "));
}

function executePrintA4Report() {
  const orient = document.getElementById('pdfOrientationSelect').value;
  const dynStyle = document.getElementById('dynamicPrintPageRule');
  dynStyle.textContent = ("@media print { @page { size: A4 " + (orient) + "; margin: 8mm; } }");

  const printRoot = document.getElementById('printAreaRoot');
  printRoot.innerHTML = (sanitizeKasirMarkup("<div class=\"a4-report-print\">" + (document.getElementById('pdfPreviewSheet').innerHTML) + "</div>"));
  addActivityLog('PRINT_PDF_A4', orient.toUpperCase(), ("Cetak / Simpan Laporan PDF A4 (" + (orient) + ")"));
  showToast(("Menyiapkan dokumen PDF A4 (" + (orient.toUpperCase()) + ")... Pilih \"Save as PDF\" atau printer A4 Anda."));
  setTimeout(function() {
    try { window.focus(); } catch (e) {}
    window.print();
  }, 180);
}

// ============================================================================
// MENU EKSPOR & IMPOR DATABASE MASTER EXCEL (.XLSX) (KHUSUS PEMILIK)
// ============================================================================
function buildMasterWorkbook(target) {
  const wb = XLSX.utils.book_new();
  const addSheet = (name, rows) => {
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, name);
  };

  if (target === 'ALL_MASTER' || target === 'Products') {
    addSheet('Products', appState.products.map(p => ({
      Kode_Produk: p.kode, Inspired_By: p.nama, Kategori: p.kategori, Gender: p.gender,
      Notes_Dominan: p.notesDominan, Top_Notes: p.topNotes, Middle_Notes: p.middleNotes,
      Base_Notes: p.baseNotes, Tahun: p.tahun, Link_Produk: p.link, Keterangan: p.keterangan,
      Image_URL: p.image, Stok_Ml: p.stokMl, Harga_Dasar_Ml: p.hargaDasar,
      Lokasi_Rak: p.lokasiRak, Updated_At: p.updatedAt
    })));
  }

  if (target === 'ALL_MASTER' || target === 'Price_Variants') {
    addSheet('Price_Variants', appState.priceVariants.map(v => ({
      ID_Varian: v.id, Kategori_Kualitas: v.kategori, Nama_Varian: v.nama,
      Harga: v.harga, Volume_Ml: v.volumeMl, Tipe_Hitung: v.tipe,
      Urutan: v.urutan, Status_Aktif: v.status, Keterangan_Varian: v.keterangan,
      Updated_At: v.updatedAt
    })));
  }

  if (target === 'ALL_MASTER' || target === 'data privacy') {
    addSheet('data privacy', appState.privacyData.map(d => ({
      Kode_Produk: d.kodeProduk, Brand: d.brandPabrikan, Varian: d.varianBibit,
      Inspired_By: d.inspiredBy, Rasio_VIP: d.rasioVIP, Rasio_VVIP: d.rasioVVIP,
      Harga_Modal_Ml: d.hargaModalMl, Pemasok: d.pemasok, Lokasi_Rak: d.lokasiRak
    })));
  }

  if (target === 'ALL_MASTER' || target === 'data pelanggan') {
    addSheet('data pelanggan', appState.customers.map(c => ({
      'kode (unik)': c.kode, nama: c.nama, 'phone/whatsapp': c.telepon,
      email: c.email, 'tanggal bergabung': c.tanggalBergabung,
      alamat: c.alamat, keterangan: c.keterangan
    })));
  }

  if (target === 'ALL_MASTER' || target === 'Pemasok') {
    addSheet('Pemasok', appState.suppliers);
  }
  if (target === 'ALL_MASTER' || target === 'Sales') {
    addSheet('Sales', appState.salesStaff);
  }
  if (target === 'ALL_MASTER' || target === 'Transactions') {
    addSheet('Transactions', appState.transactions.map(t => ({
      No_Nota: t.noNota, Waktu: t.waktu, Kode_Pelanggan: t.kodePelanggan,
      Nama_Pelanggan: t.namaPelanggan, Telepon_WA: t.teleponPelanggan,
      Email: t.emailPelanggan, Kode_Sales: t.kodeSales, Nama_Sales: t.namaSales,
      Metode_Bayar: t.metodeBayar, Total_Qty: t.totalQty, Total_Ml: t.totalMl,
      Subtotal: t.subtotal, Diskon: t.diskon, Total_Bayar: t.totalBayar,
      Total_Modal: t.totalModal, Laba_Kotor: t.labaKotor, Catatan: t.catatan
    })));
  }
  if (target === 'ALL_MASTER' || target === 'Archives') {
    addSheet('Archives', appState.archives);
  }
  if (target === 'ALL_MASTER' || target === 'Payment_Gateway_Logs') {
    addSheet('Payment_Gateway_Logs', appState.paymentGatewayLogs || []);
  }
  if (target === 'ALL_MASTER' || target === 'Operational_Expenses') {
    addSheet('Operational_Expenses', appState.operationalExpenses || []);
  }
  if (target === 'ALL_MASTER' || target === 'Receivables') {
    addSheet('Receivables', appState.receivables || []);
  }
  if (target === 'ALL_MASTER' || target === 'Daily_Closings') {
    addSheet('Daily_Closings', appState.dailyClosings || []);
  }
  if (target === 'ALL_MASTER' || target === 'Activity_Logs') {
    addSheet('Activity_Logs', appState.activityLogs);
  }
  return wb;
}

function exportExcelDatabase(forcedTarget) {
  if (!isAdminOrOwner()) return;
  if (typeof XLSX === 'undefined') {
    showToast('Pustaka Excel sedang dimuat, silakan coba sesaat lagi.');
    return;
  }
  const target = forcedTarget || document.getElementById('exportTargetSelect').value;
  const wb = buildMasterWorkbook(target);
  const fname = target === 'ALL_MASTER' ? ("WisataParfum_Master_Database.xlsx") : ("WisataParfum_" + (target.replace(/\s+/g, '_')) + ".xlsx");
  XLSX.writeFile(wb, fname);
  addActivityLog('EXPORT_EXCEL', target, ("Mengekspor database ke file Excel " + (fname)));
  showToast(("File Excel \"" + (fname) + "\" berhasil diekspor!"));
}

function exportExcelTemplate() {
  if (!isAdminOrOwner()) return;
  if (typeof XLSX === 'undefined') return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
    { Kode_Produk: 'CLS-00999', Inspired_By: 'CONTOH AROMA BARU', Kategori: 'CLASSIC', Gender: 'Unisex', Notes_Dominan: 'Fresh, Citrus', Top_Notes: 'Bergamot', Middle_Notes: 'Jasmine', Base_Notes: 'Musk', Tahun: 2026, Link_Produk: 'https://wisataparfum.id', Keterangan: 'Deskripsi parfum', Stok_Ml: 500, Harga_Dasar_Ml: 2500, Lokasi_Rak: 'RAK-CLS-01' }
  ]), 'Products');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
    { 'kode (unik)': 'PLG-1028', nama: 'Nama Pelanggan Baru', 'phone/whatsapp': '6281234567890', email: 'pelanggan@gmail.com', 'tanggal bergabung': '13/11/2026', alamat: 'Jakarta Timur', keterangan: 'Member Reguler' }
  ]), 'data pelanggan');
  XLSX.writeFile(wb, 'Template_Impor_WisataParfum.xlsx');
  showToast('Template standar Excel berhasil diunduh!');
}

function previewExcelImportFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      parsedImportData = {};
      let summaryLines = [];
      wb.SheetNames.forEach(sName => {
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[sName], { defval: '' });
        parsedImportData[sName] = rows;
        summaryLines.push(("• Sheet <strong>" + (sName) + "</strong>: " + (rows.length) + " baris terdeteksi"));
      });
      document.getElementById('importPreviewBox').style.display = 'block';
      document.getElementById('importPreviewSummary').textContent = ("✅ File \"" + (file.name) + "\" valid (" + (wb.SheetNames.length) + " Sheet):");
      document.getElementById('importPreviewSample').innerHTML = sanitizeKasirMarkup(summaryLines.join('<br>'));
      document.getElementById('btnExecuteImport').disabled = !isAdminOrOwner();
    } catch (err) {
      showToast('Gagal membaca file Excel. Pastikan format .xlsx / .csv benar.');
    }
  };
  reader.readAsArrayBuffer(file);
}

function confirmExecuteExcelImport() {
  if (!isAdminOrOwner()) return;
  if (!parsedImportData) {
    showToast('Pilih file Excel terlebih dahulu!');
    return;
  }
  const target = document.getElementById('importTargetTable').value;
  const mode = document.getElementById('importModeSelect').value;
  const modeLabel = mode === 'REPLACE' ? 'Ganti Semua Data' : (mode === 'APPEND' ? 'Tambah Data Baru' : 'Edit / Perbarui Berdasarkan Kode Unik');

  openConfirmModal(
    'Konfirmasi Impor Database Master Excel',
    ("Yakin ingin menjalankan impor ke \"" + (target) + "\" dengan mode \"" + (modeLabel) + "\"? Sistem akan memvalidasi setiap kolom secara otomatis."),
    () => {
      executeExcelImportProcess(target, mode);
    }
  );
}

function executeExcelImportProcess(target, mode) {
  let updatedCount = 0;
  const request = { products: [], priceVariants: [], privacyData: [], customers: [], suppliers: [], salesStaff: [] };

  const importProductsSheet = (rows) => {
    if (!rows || !rows.length) return;
    rows.forEach((r) => {
      const kode = String(r.Kode_Produk || r.kode || '').trim();
      if (!kode) return;
      const item = {
        kode,
        nama: String(r.Inspired_By || r.nama || kode).trim(),
        kategori: String(r.Kategori || (kode.startsWith('CLS') ? 'CLASSIC' : (kode.startsWith('LAU') ? 'LAUNDRY' : 'PREMIUM'))).trim(),
        gender: String(r.Gender || r.gender || 'Unisex').trim(),
        notesDominan: String(r.Notes_Dominan || r.notesDominan || '').trim(),
        topNotes: String(r.Top_Notes || r.topNotes || '').trim(),
        middleNotes: String(r.Middle_Notes || r.middleNotes || '').trim(),
        baseNotes: String(r.Base_Notes || r.baseNotes || '').trim(),
        tahun: Number(r.Tahun || r.tahun || 2024),
        link: String(r.Link_Produk || r.link || '').trim(),
        keterangan: String(r.Keterangan || r.keterangan || '').trim(),
        image: String(r.Image_URL || r.image || '').trim(),
        stokMl: Math.max(0, Number(r.Stok_Ml ?? r.stokMl ?? 0) || 0),
        minStokMl: 100,
        hargaModalMl: Number(r.Harga_Modal_Ml || r.hargaModalMl || 1200),
        hargaDasar: Number(r.Harga_Dasar_Ml || r.hargaDasar || 3000),
        lokasiRak: String(r.Lokasi_Rak || r.lokasiRak || 'RAK-A01').trim(),
        updatedAt: formatDateTimeNow()
      };
      const exIdx = appState.products.findIndex(p => p.kode === kode);
      if ((exIdx >= 0 && mode === 'UPSERT') || exIdx < 0) {
        request.products.push(item);
        updatedCount++;
      }
    });
  };

  const importVariantsSheet = (rows) => {
    if (!rows || !rows.length) return;
    rows.forEach((r, idx) => {
      const id = String(r.ID_Varian || r.id || '').trim();
      if (!id) return;
      const item = {
        id,
        kategori: String(r.Kategori_Kualitas || r.kategori || 'CLASSIC').trim(),
        nama: String(r.Nama_Varian || r.nama || id).trim(),
        grade: String(r.Grade || r.grade || '').trim(),
        volumeMl: Number(r.Volume_Ml ?? r.volumeMl ?? 1) || 1,
        harga: Number(r.Harga ?? r.harga ?? 0) || 0,
        hargaModal: Number(r.Harga_Modal ?? r.hargaModal ?? 0) || 0,
        tipe: String(r.Tipe_Hitung || r.tipe || 'PAKET').trim(),
        urutan: Number(r.Urutan ?? r.urutan ?? (idx + 1)) || (idx + 1),
        status: String(r.Status_Aktif || r.status || 'AKTIF').trim(),
        keterangan: String(r.Keterangan_Varian || r.keterangan || '').trim(),
        updatedAt: formatDateTimeNow()
      };
      const exIdx = appState.priceVariants.findIndex(v => v.id === id);
      if ((exIdx >= 0 && mode === 'UPSERT') || exIdx < 0) {
        request.priceVariants.push(item);
        updatedCount++;
      }
    });
  };

  const importPrivacySheet = (rows) => {
    if (!rows || !rows.length) return;
    rows.forEach((r) => {
      const kodeProduk = String(r.Kode_Produk || r.kodeProduk || '').trim();
      if (!kodeProduk) return;
      const item = {
        kodeProduk,
        brandPabrikan: String(r.Brand || r.brandPabrikan || 'LUZI').trim(),
        varianBibit: String(r.Varian || r.varianBibit || '').trim(),
        inspiredBy: String(r.Inspired_By || r.inspiredBy || '').trim(),
        kategori: String(r.Kategori || (kodeProduk.startsWith('CLS') ? 'CLASSIC' : (kodeProduk.startsWith('LAU') ? 'LAUNDRY' : 'PREMIUM'))).trim(),
        rasioVIP: String(r.Rasio_VIP || r.rasioVIP || '65% Bibit : 35% Absolute').trim(),
        rasioVVIP: String(r.Rasio_VVIP || r.rasioVVIP || '85% Bibit : 15% Absolute').trim(),
        hargaModalMl: Number(r.Harga_Modal_Ml ?? r.hargaModalMl ?? 1500) || 1500,
        pemasok: String(r.Pemasok || r.pemasok || '').trim(),
        lokasiRak: String(r.Lokasi_Rak || r.lokasiRak || 'RAK-PRE-01').trim()
      };
      const exIdx = appState.privacyData.findIndex(d => d.kodeProduk === kodeProduk);
      if ((exIdx >= 0 && mode === 'UPSERT') || exIdx < 0) {
        request.privacyData.push(item);
        updatedCount++;
      }
    });
  };

  const importCustomersSheet = (rows) => {
    if (!rows || !rows.length) return;
    rows.forEach(r => {
      const nama = String(r.nama || r.Nama || '').trim();
      const tel = String(r['phone/whatsapp'] || r.telepon || '').replace(/\D/g, '');
      if (!nama && !tel) return;
      const kode = String(r['kode (unik)'] || r.kode || '').trim() || getNextCustomerCode();
      const item = {
        kode,
        nama: nama || 'Pelanggan',
        telepon: tel,
        email: String(r.email || '').trim(),
        tanggalBergabung: String(r['tanggal bergabung'] || formatDateTimeNow().slice(0,10)),
        alamat: String(r.alamat || 'Jakarta Timur'),
        keterangan: String(r.keterangan || 'Member Reguler')
      };
      const exIdx = appState.customers.findIndex(c => c.kode === kode);
      if ((exIdx >= 0 && mode === 'UPSERT') || exIdx < 0) {
        request.customers.push(item);
        updatedCount++;
      }
    });
  };

  const importSuppliersSheet = (rows) => {
    if (!rows || !rows.length) return;
    rows.forEach((r) => {
      const kode = String(r.kode || r.Kode_Pemasok || '').trim();
      if (!kode) return;
      const item = {
        kode,
        nama: String(r.nama || r.Nama || kode).trim(),
        brand: String(r.brand || r.Brand || '').trim(),
        telepon: String(r.telepon || r.Telepon || '').trim(),
        email: String(r.email || r.Email || '').trim(),
        alamat: String(r.alamat || r.Alamat || '').trim(),
        estimasiPo: Number(r.estimasiPo ?? r.Estimasi_PO ?? 0) || 0,
        keterangan: String(r.keterangan || r.Keterangan || '').trim()
      };
      const exIdx = appState.suppliers.findIndex(s => s.kode === kode);
      if ((exIdx >= 0 && mode === 'UPSERT') || exIdx < 0) {
        request.suppliers.push(item);
        updatedCount++;
      }
    });
  };

  const importSalesSheet = (rows) => {
    if (!rows || !rows.length) return;
    rows.forEach((r) => {
      const kode = String(r.kode || r.Kode_Sales || '').trim();
      if (!kode) return;
      const item = {
        kode,
        nama: String(r.nama || r.Nama || kode).trim(),
        jabatan: String(r.jabatan || r.Jabatan || 'Kasir & Peracik').trim(),
        telepon: String(r.telepon || r.Telepon || '').trim(),
        email: String(r.email || r.Email || '').trim(),
        target: Number(r.target ?? r.Target ?? 0) || 0,
        komisiPct: Number(r.komisiPct ?? r.Komisi_Pct ?? 3) || 3,
        status: String(r.status || r.Status || 'AKTIF').trim()
      };
      const exIdx = appState.salesStaff.findIndex(s => s.kode === kode);
      if ((exIdx >= 0 && mode === 'UPSERT') || exIdx < 0) {
        request.salesStaff.push(item);
        updatedCount++;
      }
    });
  };

  const firstSheetRows = Object.values(parsedImportData)[0] || [];
  if (target === 'AUTO_ALL' || target === 'Products') {
    importProductsSheet(parsedImportData['Products'] || (target === 'Products' ? firstSheetRows : []));
  }
  if (target === 'AUTO_ALL' || target === 'Price_Variants') {
    importVariantsSheet(parsedImportData['Price_Variants'] || (target === 'Price_Variants' ? firstSheetRows : []));
  }
  if (target === 'AUTO_ALL' || target === 'data privacy') {
    importPrivacySheet(parsedImportData['data privacy'] || (target === 'data privacy' ? firstSheetRows : []));
  }
  if (target === 'AUTO_ALL' || target === 'data pelanggan') {
    importCustomersSheet(parsedImportData['data pelanggan'] || (target === 'data pelanggan' ? firstSheetRows : []));
  }
  if (target === 'AUTO_ALL' || target === 'Pemasok') {
    importSuppliersSheet(parsedImportData['Pemasok'] || (target === 'Pemasok' ? firstSheetRows : []));
  }
  if (target === 'AUTO_ALL' || target === 'Sales') {
    importSalesSheet(parsedImportData['Sales'] || (target === 'Sales' ? firstSheetRows : []));
  }

  if (updatedCount === 0) {
    showToast('⚠️ Tidak ada baris baru/perubahan yang cocok untuk diimpor. Periksa nama kolom atau pilih tabel yang sesuai.');
    return;
  }

  showToast('⏳ Mengimpor ' + updatedCount + ' baris ke Supabase...');
  callGasBackend('syncFullMasterToSheetV91', request, function(result) {
    if (result && result.status === 'success') {
      showToast('✅ Impor selesai. ' + updatedCount + ' baris berhasil disimpan.');
    } else {
      showToast('⚠️ ' + ((result && result.message) || 'Impor gagal atau hanya tersimpan sebagian. Periksa hasil di Supabase.'));
    }
    initGasCloudBootstrap();
  }, function() {
    showToast('⚠️ Koneksi terputus. Periksa hasil impor sebelum mencoba kembali.');
    initGasCloudBootstrap();
  });
}

// ============================================================================
// FORM CRUD MODAL UNTUK PRODUK, VARIAN, PRIVACY, PELANGGAN, PEMASOK, SALES, TRANSAKSI
// ============================================================================
function openProductModal(kode) {
  if (!isAdminOrOwner()) return;
  const existing = kode ? appState.products.find(p => p.kode === kode) : null;
  currentCrudContext = { type: 'PRODUCT', isEdit: Boolean(existing), key: kode };

  document.getElementById('crudModalTitle').textContent = existing ? ("✏️ Edit Produk: " + (existing.kode)) : '➕ Tambah Produk Parfum Baru';
  document.getElementById('crudModalBody').innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:10px;\">\n      <div class=\"field-group\">\n        <label class=\"field-label\">Kode Produk (Wajib)</label>\n        <input type=\"text\" id=\"fProdKode\" class=\"input mono\" required value=\"" + (existing ? existing.kode : 'PRE-00199') + "\" " + (existing ? 'readonly' : '') + ">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Nama Aroma / Inspired By (Wajib)</label>\n        <input type=\"text\" id=\"fProdNama\" class=\"input\" required value=\"" + (existing ? existing.nama : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Kategori Kualitas Varian</label>\n        <select id=\"fProdKat\" class=\"select\">\n          <option value=\"CLASSIC\" " + (existing && existing.kategori === 'CLASSIC' ? 'selected' : '') + ">CLASSIC</option>\n          <option value=\"PREMIUM\" " + (!existing || existing.kategori === 'PREMIUM' ? 'selected' : '') + ">PREMIUM</option>\n          <option value=\"LAUNDRY\" " + (existing && existing.kategori === 'LAUNDRY' ? 'selected' : '') + ">LAUNDRY</option>\n        </select>\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Gender</label>\n        <select id=\"fProdGender\" class=\"select\">\n          <option value=\"Female\" " + (existing && existing.gender === 'Female' ? 'selected' : '') + ">Female</option>\n          <option value=\"Male\" " + (existing && existing.gender === 'Male' ? 'selected' : '') + ">Male</option>\n          <option value=\"Unisex\" " + (!existing || existing.gender === 'Unisex' ? 'selected' : '') + ">Unisex</option>\n        </select>\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Notes Dominan</label>\n        <input type=\"text\" id=\"fProdNotesDom\" class=\"input\" value=\"" + (existing ? existing.notesDominan : 'Floral, Vanilla, Fresh') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Top Notes</label>\n        <input type=\"text\" id=\"fProdTop\" class=\"input\" value=\"" + (existing ? existing.topNotes : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Middle Notes</label>\n        <input type=\"text\" id=\"fProdMid\" class=\"input\" value=\"" + (existing ? existing.middleNotes : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Base Notes</label>\n        <input type=\"text\" id=\"fProdBase\" class=\"input\" value=\"" + (existing ? existing.baseNotes : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Lokasi Rak</label>\n        <input type=\"text\" id=\"fProdRak\" class=\"input mono\" value=\"" + (existing ? existing.lokasiRak : 'RAK-PRE-01') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Stok Tersedia (ml)</label>\n        <input type=\"number\" id=\"fProdStok\" class=\"input mono\" required value=\"" + (existing ? existing.stokMl : 500) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Harga Jual Dasar / ml (Rp)</label>\n        <input type=\"number\" id=\"fProdHarga\" class=\"input mono\" required value=\"" + (existing ? existing.hargaDasar : 4000) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Tahun Rilis</label>\n        <input type=\"number\" id=\"fProdTahun\" class=\"input mono\" value=\"" + (existing ? existing.tahun : 2024) + "\">\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Link Referensi Produk</label>\n        <input type=\"text\" id=\"fProdLink\" class=\"input\" value=\"" + (existing ? existing.link : '') + "\">\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Deskripsi / Keterangan</label>\n        <input type=\"text\" id=\"fProdKet\" class=\"input\" value=\"" + (existing ? existing.keterangan : '') + "\">\n      </div>\n    </div>\n  "));
  document.getElementById('crudFormModal').classList.add('open');
}

function deleteProductRecord(kode) {
  if (!isAdminOrOwner()) return;
  openConfirmModal(
    'Konfirmasi Hapus Produk Database',
    ("Yakin ingin menghapus produk \"" + (kode) + "\" dari database master? Tindakan ini tidak dapat dibatalkan."),
    () => {
      appState.products = appState.products.filter(p => p.kode !== kode);
      saveState();
      callGasBackend('deleteCrudRecordV91', { type: 'PRODUCT', key: kode, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      addActivityLog('DELETE_PRODUCT', kode, 'Menghapus produk ' + kode);
      renderProductsTable();
      renderPosCatalog();
      showToast(("Produk " + (kode) + " berhasil dihapus."));
    }
  );
}

function openVariantModal(idVar) {
  if (!isAdminOrOwner()) return;
  const ex = idVar ? appState.priceVariants.find(v => v.id === idVar) : null;
  currentCrudContext = { type: 'VARIANT', isEdit: Boolean(ex), key: idVar };

  document.getElementById('crudModalTitle').textContent = ex ? ("✏️ Edit Varian & HPP: " + (ex.id)) : '➕ Tambah Varian Harga Baru';
  document.getElementById('crudModalBody').innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:10px;\">\n      <div class=\"field-group\">\n        <label class=\"field-label\">ID Varian (Unik)</label>\n        <input type=\"text\" id=\"fVarId\" class=\"input mono\" required value=\"" + (ex ? ex.id : 'PRE_60_VVIP') + "\" " + (ex ? 'readonly' : '') + ">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Kategori Produk</label>\n        <select id=\"fVarKat\" class=\"select\">\n          <option value=\"CLASSIC\" " + (ex && ex.kategori === 'CLASSIC' ? 'selected' : '') + ">CLASSIC</option>\n          <option value=\"PREMIUM\" " + (!ex || ex.kategori === 'PREMIUM' ? 'selected' : '') + ">PREMIUM</option>\n          <option value=\"LAUNDRY\" " + (ex && ex.kategori === 'LAUNDRY' ? 'selected' : '') + ">LAUNDRY</option>\n        </select>\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Nama Varian Kemasan</label>\n        <input type=\"text\" id=\"fVarNama\" class=\"input\" required value=\"" + (ex ? ex.nama : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Volume Botol (ml)</label>\n        <input type=\"number\" id=\"fVarVol\" class=\"input mono\" required value=\"" + (ex ? ex.volumeMl : 30) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Grade Racikan</label>\n        <input type=\"text\" id=\"fVarGrade\" class=\"input\" value=\"" + (ex ? ex.grade : 'VVIP (85:15)') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Harga Modal / HPP (Rahasia Data Privacy)</label>\n        <input type=\"number\" id=\"fVarModal\" class=\"input mono\" required value=\"" + (ex ? ex.hargaModal : 35000) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Harga Jual Resmi (Rp)</label>\n        <input type=\"number\" id=\"fVarHarga\" class=\"input mono\" required value=\"" + (ex ? ex.harga : 85000) + "\">\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Keterangan Varian</label>\n        <input type=\"text\" id=\"fVarKet\" class=\"input\" value=\"" + (ex ? ex.keterangan : '') + "\">\n      </div>\n    </div>\n  "));
  document.getElementById('crudFormModal').classList.add('open');
}

function deleteVariantRecord(idVar) {
  if (!isAdminOrOwner()) return;
  openConfirmModal(
    'Konfirmasi Hapus Varian Harga',
    ("Yakin ingin menghapus varian harga \"" + (idVar) + "\" dari database?"),
    () => {
      appState.priceVariants = appState.priceVariants.filter(v => v.id !== idVar);
      saveState();
      callGasBackend('deleteCrudRecordV91', { type: 'VARIANT', key: idVar, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      renderVariantsTable();
      renderPrivVarCostTable();
      renderPosCatalog();
      showToast(("Varian " + (idVar) + " berhasil dihapus."));
    }
  );
}

function openPrivacyModal(kodeProduk) {
  if (!isOwnerLoggedIn()) return;
  const ex = kodeProduk ? appState.privacyData.find(d => d.kodeProduk === kodeProduk) : null;
  currentCrudContext = { type: 'PRIVACY', isEdit: Boolean(ex), key: kodeProduk };

  document.getElementById('crudModalTitle').textContent = ex ? ("🔒 Edit Formula & HPP: " + (ex.kodeProduk)) : '➕ Tambah Formula & Harga Modal';
  document.getElementById('crudModalBody').innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:10px;\">\n      <div class=\"field-group\">\n        <label class=\"field-label\">Kode Produk</label>\n        <input type=\"text\" id=\"fPrivKode\" class=\"input mono\" required value=\"" + (ex ? ex.kodeProduk : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Brand Pabrikan Bibit (Rahasia)</label>\n        <input type=\"text\" id=\"fPrivBrand\" class=\"input\" required value=\"" + (ex ? ex.brandPabrikan : 'LUZI') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Nama Kode Bibit Pabrik</label>\n        <input type=\"text\" id=\"fPrivVar\" class=\"input mono\" required value=\"" + (ex ? ex.varianBibit : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Inspired By (Nama Jual)</label>\n        <input type=\"text\" id=\"fPrivInsp\" class=\"input\" required value=\"" + (ex ? ex.inspiredBy : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Rasio Racikan VIP</label>\n        <input type=\"text\" id=\"fPrivVip\" class=\"input\" value=\"" + (ex ? ex.rasioVIP : '65% Bibit : 35% Absolute') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Rasio Racikan VVIP</label>\n        <input type=\"text\" id=\"fPrivVvip\" class=\"input\" value=\"" + (ex ? ex.rasioVVIP : '85% Bibit : 15% Absolute') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Harga Modal Bibit / ml (HPP Rp)</label>\n        <input type=\"number\" id=\"fPrivModal\" class=\"input mono\" value=\"" + (ex ? ex.hargaModalMl : 1550) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Pemasok Utama</label>\n        <input type=\"text\" id=\"fPrivSup\" class=\"input\" value=\"" + (ex ? ex.pemasok : 'PT Luzi Fragrance Indonesia') + "\">\n      </div>\n    </div>\n  "));
  document.getElementById('crudFormModal').classList.add('open');
}

function deletePrivacyRecord(kodeProduk) {
  if (!isOwnerLoggedIn()) return;
  openConfirmModal(
    'Konfirmasi Hapus Data Formula & HPP',
    ("Yakin ingin menghapus data formula & HPP untuk kode \"" + (kodeProduk) + "\"?"),
    () => {
      appState.privacyData = appState.privacyData.filter(d => d.kodeProduk !== kodeProduk);
      saveState();
      callGasBackend('deleteCrudRecordV91', { type: 'PRIVACY', key: kodeProduk, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      renderPrivacyTable();
      showToast(("Data formula " + (kodeProduk) + " dihapus."));
    }
  );
}

function openCustomerModal(kode, fromPos) {
  if (kode && !isAdminOrOwner()) {
    showToast('Edit data pelanggan hanya dapat dilakukan oleh Admin atau Pemilik!');
    return;
  }
  const ex = kode ? appState.customers.find(c => c.kode === kode) : null;
  const autoCode = ex ? ex.kode : getNextCustomerCode();
  currentCrudContext = { type: 'CUSTOMER', isEdit: Boolean(ex), key: kode, fromPos: Boolean(fromPos) };

  document.getElementById('crudModalTitle').textContent = ex ? ("✏️ Edit Pelanggan: " + (ex.kode)) : ("➕ Tambah Pelanggan Baru (Kode Otomatis: " + (autoCode) + ")");
  document.getElementById('crudModalBody').innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:10px;\">\n      <div class=\"field-group\">\n        <label class=\"field-label\">Kode Pelanggan Unik (Otomatis)</label>\n        <input type=\"text\" id=\"fCustKode\" class=\"input mono\" readonly value=\"" + (autoCode) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Nama Lengkap Pelanggan (WAJIB)</label>\n        <input type=\"text\" id=\"fCustNama\" class=\"input\" required placeholder=\"Masukkan nama wajib...\" value=\"" + (ex ? ex.nama : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">No. Telepon / WhatsApp (WAJIB)</label>\n        <input type=\"text\" id=\"fCustTel\" class=\"input mono\" required placeholder=\"Contoh: 62812xxxxxxx\" value=\"" + (ex ? ex.telepon : '628') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Alamat Email (Untuk Nota Digital)</label>\n        <input type=\"email\" id=\"fCustEmail\" class=\"input mono\" placeholder=\"nama@gmail.com\" value=\"" + (ex ? ex.email : '') + "\">\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Alamat Lengkap</label>\n        <input type=\"text\" id=\"fCustAlamat\" class=\"input\" value=\"" + (ex ? ex.alamat : 'Cipayung, Jakarta Timur') + "\">\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Keterangan / Preferensi Aroma</label>\n        <input type=\"text\" id=\"fCustKet\" class=\"input\" value=\"" + (ex ? ex.keterangan : 'Member Reguler') + "\">\n      </div>\n    </div>\n  "));
  document.getElementById('crudFormModal').classList.add('open');
}

function deleteCustomerRecord(kode) {
  if (!isAdminOrOwner()) return;
  openConfirmModal(
    'Konfirmasi Hapus Data Pelanggan',
    ("Yakin ingin menghapus pelanggan \"" + (kode) + "\" dari database?"),
    () => {
      appState.customers = appState.customers.filter(c => c.kode !== kode);
      saveState();
      callGasBackend('deleteCrudRecordV91', { type: 'CUSTOMER', key: kode, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      renderCustomersTable();
      populatePosDropdowns();
      showToast(("Data pelanggan " + (kode) + " berhasil dihapus."));
    }
  );
}

function openSupplierModal(kode) {
  if (!isOwnerLoggedIn()) return;
  const ex = kode ? appState.suppliers.find(s => s.kode === kode) : null;
  const nextCode = ex ? ex.kode : ("SUP-" + (String(appState.suppliers.length + 1).padStart(3, '0')));
  currentCrudContext = { type: 'SUPPLIER', isEdit: Boolean(ex), key: kode };

  document.getElementById('crudModalTitle').textContent = ex ? ("✏️ Edit Pemasok Rahasia: " + (ex.kode)) : '➕ Tambah Pemasok Rahasia Baru';
  document.getElementById('crudModalBody').innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:10px;\">\n      <div class=\"field-group\">\n        <label class=\"field-label\">Kode Pemasok</label>\n        <input type=\"text\" id=\"fSupKode\" class=\"input mono\" readonly value=\"" + (nextCode) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Nama Perusahaan Supplier (Wajib)</label>\n        <input type=\"text\" id=\"fSupNama\" class=\"input\" required value=\"" + (ex ? ex.nama : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Brand / Kategori Suplai</label>\n        <input type=\"text\" id=\"fSupBrand\" class=\"input\" required value=\"" + (ex ? ex.brand : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">No. Telepon / WhatsApp</label>\n        <input type=\"text\" id=\"fSupTel\" class=\"input mono\" required value=\"" + (ex ? ex.telepon : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Email Resmi</label>\n        <input type=\"email\" id=\"fSupEmail\" class=\"input mono\" value=\"" + (ex ? ex.email : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Estimasi Nilai PO (Rp)</label>\n        <input type=\"number\" id=\"fSupPo\" class=\"input mono\" value=\"" + (ex ? ex.estimasiPo : 15000000) + "\">\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Alamat</label>\n        <input type=\"text\" id=\"fSupAlamat\" class=\"input\" value=\"" + (ex ? ex.alamat : '') + "\">\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Keterangan</label>\n        <input type=\"text\" id=\"fSupKet\" class=\"input\" value=\"" + (ex ? ex.keterangan : '') + "\">\n      </div>\n    </div>\n  "));
  document.getElementById('crudFormModal').classList.add('open');
}

function deleteSupplierRecord(kode) {
  if (!isOwnerLoggedIn()) return;
  openConfirmModal(
    'Konfirmasi Hapus Pemasok',
    ("Yakin ingin menghapus pemasok \"" + (kode) + "\" dari database rahasia?"),
    () => {
      appState.suppliers = appState.suppliers.filter(s => s.kode !== kode);
      saveState();
      callGasBackend('deleteCrudRecordV91', { type: 'SUPPLIER', key: kode, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      renderSuppliersTable();
      showToast(("Pemasok " + (kode) + " berhasil dihapus."));
    }
  );
}

function openSalesModal(kode) {
  if (!isAdminOrOwner()) return;
  const ex = kode ? appState.salesStaff.find(s => s.kode === kode) : null;
  const nextCode = ex ? ex.kode : ("SLS-" + (String(appState.salesStaff.length + 1).padStart(3, '0')));
  currentCrudContext = { type: 'SALES', isEdit: Boolean(ex), key: kode };

  document.getElementById('crudModalTitle').textContent = ex ? ("✏️ Edit Sales/Staf: " + (ex.kode)) : '➕ Tambah Sales / Kasir Baru';
  document.getElementById('crudModalBody').innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:10px;\">\n      <div class=\"field-group\">\n        <label class=\"field-label\">Kode Sales</label>\n        <input type=\"text\" id=\"fSlsKode\" class=\"input mono\" readonly value=\"" + (nextCode) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Nama Lengkap (Wajib)</label>\n        <input type=\"text\" id=\"fSlsNama\" class=\"input\" required value=\"" + (ex ? ex.nama : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Jabatan & Shift</label>\n        <input type=\"text\" id=\"fSlsJabatan\" class=\"input\" required value=\"" + (ex ? ex.jabatan : 'Kasir & Peracik') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">No. Telepon / WhatsApp</label>\n        <input type=\"text\" id=\"fSlsTel\" class=\"input mono\" required value=\"" + (ex ? ex.telepon : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Email</label>\n        <input type=\"email\" id=\"fSlsEmail\" class=\"input mono\" value=\"" + (ex ? ex.email : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Target Bulanan (Rp)</label>\n        <input type=\"number\" id=\"fSlsTarget\" class=\"input mono\" value=\"" + (ex ? ex.target : 25000000) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Persentase Komisi (%)</label>\n        <input type=\"number\" step=\"0.5\" id=\"fSlsKomisi\" class=\"input mono\" value=\"" + (ex ? ex.komisiPct : 3) + "\">\n      </div>\n    </div>\n  "));
  document.getElementById('crudFormModal').classList.add('open');
}

function deleteSalesRecord(kode) {
  if (!isAdminOrOwner()) return;
  openConfirmModal(
    'Konfirmasi Hapus Data Sales',
    ("Yakin ingin menghapus personel sales \"" + (kode) + "\" dari database?"),
    () => {
      appState.salesStaff = appState.salesStaff.filter(s => s.kode !== kode);
      saveState();
      callGasBackend('deleteCrudRecordV91', { type: 'SALES', key: kode, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      renderSalesTable();
      populatePosDropdowns();
      showToast(("Data sales " + (kode) + " berhasil dihapus."));
    }
  );
}

function openEditTransactionModal(noNota) {
  if (!isAdminOrOwner()) return;
  const ex = appState.transactions.find(t => t.noNota === noNota);
  if (!ex) return;
  currentCrudContext = { type: 'TRANSACTION', isEdit: true, key: noNota };

  document.getElementById('crudModalTitle').textContent = ("✏️ Edit Transaksi: " + (ex.noNota));
  document.getElementById('crudModalBody').innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:10px;\">\n      <div class=\"field-group\">\n        <label class=\"field-label\">Nama Pelanggan</label>\n        <input type=\"text\" id=\"fTrxPelanggan\" class=\"input\" required value=\"" + (ex.namaPelanggan) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Metode Pembayaran</label>\n        <select id=\"fTrxMethod\" class=\"select\">\n          <option value=\"Tunai\" " + (ex.metodeBayar === 'Tunai' ? 'selected' : '') + ">Tunai</option>\n          <option value=\"QRIS\" " + (ex.metodeBayar === 'QRIS' ? 'selected' : '') + ">QRIS</option>\n          <option value=\"Transfer Bank\" " + (ex.metodeBayar === 'Transfer Bank' ? 'selected' : '') + ">Transfer Bank</option>\n          <option value=\"EDC / Debit\" " + (ex.metodeBayar === 'EDC / Debit' ? 'selected' : '') + ">EDC / Debit</option>\n        </select>\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Diskon Nota (Rp)</label>\n        <input type=\"number\" id=\"fTrxDiskon\" class=\"input mono\" value=\"" + (ex.diskon) + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Catatan Transaksi</label>\n        <input type=\"text\" id=\"fTrxCatatan\" class=\"input\" value=\"" + (ex.catatan || '') + "\">\n      </div>\n    </div>\n  "));
  document.getElementById('crudFormModal').classList.add('open');
}

function deleteTransactionRecord(noNota, isArchive) {
  if (!isAdminOrOwner()) return;
  openConfirmModal(
    'Konfirmasi Hapus Data Transaksi & Rollback Stok',
    'Yakin ingin menghapus nota transaksi "' + noNota + '"? Untuk transaksi aktif, stok produk akan dikembalikan otomatis dan log Payment Gateway terkait akan dihapus.',
    function() {
      if (isArchive) {
        appState.archives = appState.archives.filter(function(a) { return a.noNota !== noNota; });
        renderArchiveTable();
      } else {
        const targetTrx = appState.transactions.find(function(t) { return t.noNota === noNota; });
        if (targetTrx && appState.settings.stockMode !== 'NO_STOCK' && Array.isArray(targetTrx.items)) {
          targetTrx.items.forEach(function(it) {
            const p = appState.products.find(function(x) { return x.kode === it.kodeProduk; });
            if (p) p.stokMl = (Number(p.stokMl) || 0) + (Number(it.volumeMl) || 0);
          });
        }
        appState.transactions = appState.transactions.filter(function(t) { return t.noNota !== noNota; });
        appState.paymentGatewayLogs = (appState.paymentGatewayLogs || []).filter(function(g) { return g.noNota !== noNota; });
        renderTransactionHistoryTable();
        renderPosCatalog();
        if (isOwnerLoggedIn()) renderPaymentGatewayModule();
      }
      saveState();
      callGasBackend('deleteCrudRecordV91', { type: 'TRANSACTION', key: noNota, isArchive: Boolean(isArchive), stockMode: appState.settings.stockMode, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      addActivityLog('DELETE_TRANSACTION', noNota, 'Menghapus nota transaksi ' + noNota + (!isArchive ? ' (+ rollback stok & PG)' : ''));
      showToast('Transaksi ' + noNota + ' berhasil dihapus & stok telah disinkronkan.');
    }
  );
}

function openUserAccountModal(username) {
  if (!isOwnerLoggedIn()) return;
  const ex = username ? appState.users.find(u => u.username === username) : null;
  currentCrudContext = { type: 'USER_ACCOUNT', isEdit: Boolean(ex), key: username };

  document.getElementById('crudModalTitle').textContent = ex ? ("🛡️ Edit Akun: " + (ex.username)) : '➕ Tambah Akun Pengguna Baru';
  document.getElementById('crudModalBody').innerHTML = (sanitizeKasirMarkup("\n    <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:10px;\">\n      <div class=\"field-group\">\n        <label class=\"field-label\">Username Login</label>\n        <input type=\"text\" id=\"fUsrName\" class=\"input mono\" required placeholder=\"huruf kecil, min. 3 karakter\" value=\"" + (ex ? ex.username : '') + "\" " + (ex ? 'readonly' : '') + ">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">Nama Lengkap</label>\n        <input type=\"text\" id=\"fUsrFull\" class=\"input\" required value=\"" + (ex ? ex.namaLengkap : '') + "\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">" + (ex ? 'Password Baru (Opsional)' : 'Password (Min. 12 Karakter)') + "</label>\n        <input type=\"password\" id=\"fUsrPass\" class=\"input mono\" " + (ex ? '' : 'required') + " minlength=\"12\" placeholder=\"" + (ex ? 'Kosongkan jika tidak diubah' : 'Minimal 12 karakter') + "\" value=\"\">\n      </div>\n      <div class=\"field-group\">\n        <label class=\"field-label\">PIN Cepat Kasir (6–12 Digit, Opsional)</label>\n        <input type=\"password\" id=\"fUsrPin\" class=\"input mono\" inputmode=\"numeric\" placeholder=\"Kosongkan jika tidak diubah\" value=\"\">\n      </div>\n      <div class=\"field-group\" style=\"grid-column:span 2;\">\n        <label class=\"field-label\">Level Hak Akses (Role)</label>\n        <select id=\"fUsrRole\" class=\"select\">\n          <option value=\"Pemilik\" " + (ex && (ex.role === 'Pemilik' || ex.role === 'Administrator') ? 'selected' : '') + ">Pemilik (Akses Penuh: Semua Menu, HPP/Formula, Setting &amp; Pengguna)</option>\n          <option value=\"Admin\" " + (ex && ex.role === 'Admin' ? 'selected' : '') + ">Admin (Manajer Operasional: Produk, Stok, Pelanggan, Sales, Keuangan, Excel &amp; QRIS)</option>\n          <option value=\"Kasir\" " + (!ex || ex.role === 'Kasir' ? 'selected' : '') + ">Kasir (Transaksi POS, Nota Tertunda, Pelanggan &amp; Laporan Harian)</option>\n        </select>\n      </div>\n    </div>\n  "));
  document.getElementById('crudFormModal').classList.add('open');
}

function handleCrudFormSubmit(e) {
  e.preventDefault();
  if (!currentCrudContext) return;
  const ctx = currentCrudContext;

  openConfirmModal(
    'Konfirmasi Simpan Data',
    'Yakin ingin menyimpan perubahan data ini ke dalam database master?',
    () => {
      if (ctx.type === 'PRODUCT') {
        const kode = document.getElementById('fProdKode').value.trim();
        const obj = {
          kode,
          nama: document.getElementById('fProdNama').value.trim(),
          kategori: document.getElementById('fProdKat').value,
          gender: document.getElementById('fProdGender').value,
          notesDominan: document.getElementById('fProdNotesDom').value.trim(),
          topNotes: document.getElementById('fProdTop').value.trim(),
          middleNotes: document.getElementById('fProdMid').value.trim(),
          baseNotes: document.getElementById('fProdBase').value.trim(),
          lokasiRak: document.getElementById('fProdRak').value.trim(),
          stokMl: Number(document.getElementById('fProdStok').value) || 0,
          minStokMl: 100,
          hargaDasar: Number(document.getElementById('fProdHarga').value) || 0,
          tahun: Number(document.getElementById('fProdTahun').value) || 2024,
          link: document.getElementById('fProdLink').value.trim(),
          keterangan: document.getElementById('fProdKet').value.trim(),
          updatedAt: formatDateTimeNow()
        };
        const idx = appState.products.findIndex(p => p.kode === kode);
        if (idx >= 0) appState.products[idx] = Object.assign(appState.products[idx], obj);
        else appState.products.unshift(Object.assign({ hargaModalMl: 1500 }, obj));
        addActivityLog(ctx.isEdit ? 'EDIT_PRODUCT' : 'ADD_PRODUCT', kode, ("Simpan produk: " + (obj.nama)));
        renderProductsTable();
        renderPosCatalog();
      } else if (ctx.type === 'VARIANT') {
        const id = document.getElementById('fVarId').value.trim();
        const obj = {
          id,
          kategori: document.getElementById('fVarKat').value,
          nama: document.getElementById('fVarNama').value.trim(),
          volumeMl: Number(document.getElementById('fVarVol').value) || 1,
          grade: document.getElementById('fVarGrade').value.trim(),
          hargaModal: Number(document.getElementById('fVarModal').value) || 0,
          harga: Number(document.getElementById('fVarHarga').value) || 0,
          tipe: Number(document.getElementById('fVarVol').value) === 1 ? 'PER_ML' : 'PAKET',
          urutan: appState.priceVariants.length + 1,
          status: 'AKTIF',
          keterangan: document.getElementById('fVarKet').value.trim(),
          updatedAt: formatDateTimeNow()
        };
        const idx = appState.priceVariants.findIndex(v => v.id === id);
        if (idx >= 0) appState.priceVariants[idx] = Object.assign(appState.priceVariants[idx], obj);
        else appState.priceVariants.push(obj);
        renderVariantsTable();
        renderPrivVarCostTable();
        renderPosCatalog();
      } else if (ctx.type === 'PRIVACY') {
        const kodeProduk = document.getElementById('fPrivKode').value.trim();
        const modalVal = Number(document.getElementById('fPrivModal').value) || 1500;
        const obj = {
          kodeProduk,
          brandPabrikan: document.getElementById('fPrivBrand').value.trim(),
          varianBibit: document.getElementById('fPrivVar').value.trim(),
          inspiredBy: document.getElementById('fPrivInsp').value.trim(),
          kategori: kodeProduk.startsWith('CLS') ? 'CLASSIC' : 'PREMIUM',
          rasioVIP: document.getElementById('fPrivVip').value.trim(),
          rasioVVIP: document.getElementById('fPrivVvip').value.trim(),
          hargaModalMl: modalVal,
          pemasok: document.getElementById('fPrivSup').value.trim(),
          lokasiRak: 'RAK-PRE-01'
        };
        const idx = appState.privacyData.findIndex(d => d.kodeProduk === kodeProduk);
        if (idx >= 0) appState.privacyData[idx] = Object.assign(appState.privacyData[idx], obj);
        else appState.privacyData.unshift(obj);

        const pIdx = appState.products.findIndex(p => p.kode === kodeProduk);
        if (pIdx >= 0) appState.products[pIdx].hargaModalMl = modalVal;
        renderPrivacyTable();
      } else if (ctx.type === 'CUSTOMER') {
        const kode = document.getElementById('fCustKode').value.trim();
        const nama = document.getElementById('fCustNama').value.trim();
        const telepon = document.getElementById('fCustTel').value.replace(/\D/g, '');
        if (!nama || !telepon) {
          showToast('Nama dan No. Telepon pelanggan wajib diisi!');
          return;
        }
        const obj = {
          kode,
          nama,
          telepon,
          email: document.getElementById('fCustEmail').value.trim() || ("" + (nama.toLowerCase().replace(/[^a-z0-9]/g,'')) + "@gmail.com"),
          tanggalBergabung: formatDateTimeNow().slice(0, 10),
          alamat: document.getElementById('fCustAlamat').value.trim(),
          keterangan: document.getElementById('fCustKet').value.trim()
        };
        const idx = appState.customers.findIndex(c => c.kode === kode);
        if (idx >= 0) appState.customers[idx] = Object.assign(appState.customers[idx], obj);
        else appState.customers.unshift(obj);
        renderCustomersTable();
        populatePosDropdowns();
        if (ctx.fromPos) {
          document.getElementById('posCustomerSelect').value = kode;
          onPosCustomerChange();
        }
      } else if (ctx.type === 'SUPPLIER') {
        const kode = document.getElementById('fSupKode').value.trim();
        const obj = {
          kode,
          nama: document.getElementById('fSupNama').value.trim(),
          brand: document.getElementById('fSupBrand').value.trim(),
          telepon: document.getElementById('fSupTel').value.trim(),
          email: document.getElementById('fSupEmail').value.trim(),
          estimasiPo: Number(document.getElementById('fSupPo').value) || 0,
          alamat: document.getElementById('fSupAlamat').value.trim(),
          keterangan: document.getElementById('fSupKet').value.trim()
        };
        const idx = appState.suppliers.findIndex(s => s.kode === kode);
        if (idx >= 0) appState.suppliers[idx] = obj;
        else appState.suppliers.push(obj);
        renderSuppliersTable();
      } else if (ctx.type === 'SALES') {
        const kode = document.getElementById('fSlsKode').value.trim();
        const obj = {
          kode,
          nama: document.getElementById('fSlsNama').value.trim(),
          jabatan: document.getElementById('fSlsJabatan').value.trim(),
          telepon: document.getElementById('fSlsTel').value.trim(),
          email: document.getElementById('fSlsEmail').value.trim(),
          target: Number(document.getElementById('fSlsTarget').value) || 0,
          komisiPct: Number(document.getElementById('fSlsKomisi').value) || 3,
          status: 'AKTIF'
        };
        const idx = appState.salesStaff.findIndex(s => s.kode === kode);
        if (idx >= 0) appState.salesStaff[idx] = obj;
        else appState.salesStaff.push(obj);
        renderSalesTable();
        populatePosDropdowns();
      } else if (ctx.type === 'TRANSACTION') {
        const idx = appState.transactions.findIndex(t => t.noNota === ctx.key);
        if (idx >= 0) {
          const t = appState.transactions[idx];
          t.namaPelanggan = document.getElementById('fTrxPelanggan').value.trim();
          t.metodeBayar = document.getElementById('fTrxMethod').value;
          t.diskon = Math.max(0, Number(document.getElementById('fTrxDiskon').value) || 0);
          t.totalBayar = Math.max(0, t.subtotal - t.diskon);
          t.labaKotor = t.totalBayar - t.totalModal;
          t.catatan = document.getElementById('fTrxCatatan').value.trim();
          renderTransactionHistoryTable();
        }
      } else if (ctx.type === 'EXPENSE') {
        ensureFinanceDefaults();
        const id = document.getElementById('fExpId').value.trim();
        const tglIso = document.getElementById('fExpTgl').value;
        const pT = tglIso ? tglIso.split('-') : [];
        const tglStr = pT.length === 3 ? (pT[2] + '/' + pT[1] + '/' + pT[0]) : formatDateTimeNow().slice(0, 10);
        const obj = {
          id: id,
          tanggal: tglStr,
          kategori: document.getElementById('fExpKat').value,
          keterangan: document.getElementById('fExpKet').value.trim(),
          sumberDana: document.getElementById('fExpSumber').value,
          nominal: Math.max(0, Number(document.getElementById('fExpNom').value) || 0),
          dicatatOleh: (appState.currentUser && appState.currentUser.username) || 'KASIR',
          updatedAt: formatDateTimeNow()
        };
        const idx = appState.operationalExpenses.findIndex(function(x) { return x.id === id; });
        if (idx >= 0) appState.operationalExpenses[idx] = obj;
        else appState.operationalExpenses.unshift(obj);
        renderExpensesTable();
        renderDailyClosingPanel();
        renderSummaryDashboard();
      } else if (ctx.type === 'RECEIVABLE') {
        ensureFinanceDefaults();
        const id = document.getElementById('fRecId').value.trim();
        const dueIso = document.getElementById('fRecDue').value;
        const pD = dueIso ? dueIso.split('-') : [];
        const dueStr = pD.length === 3 ? (pD[2] + '/' + pD[1] + '/' + pD[0]) : '';
        const tot = Math.max(0, Number(document.getElementById('fRecTotal').value) || 0);
        const paid = Math.min(tot, Math.max(0, Number(document.getElementById('fRecPaid').value) || 0));
        const sisa = Math.max(0, tot - paid);
        const obj = {
          id: id,
          noNota: document.getElementById('fRecNota').value.trim() || '-',
          tanggal: formatDateTimeNow(),
          jatuhTempo: dueStr,
          kodePelanggan: 'MANUAL',
          namaPelanggan: document.getElementById('fRecNama').value.trim(),
          telepon: document.getElementById('fRecTel').value.trim(),
          totalTagihan: tot,
          sudahDibayar: paid,
          sisaPiutang: sisa,
          status: sisa <= 0 ? 'LUNAS' : (paid > 0 ? 'CICILAN' : 'BELUM LUNAS'),
          riwayatCicilan: paid > 0 ? [{ tanggal: formatDateTimeNow(), nominal: paid, metode: 'Tunai', catatan: 'Pembayaran Awal' }] : [],
          keterangan: document.getElementById('fRecKet').value.trim()
        };
        const idx = appState.receivables.findIndex(function(x) { return x.id === id; });
        if (idx >= 0) appState.receivables[idx] = Object.assign(appState.receivables[idx], obj);
        else appState.receivables.unshift(obj);
        renderReceivablesTable();
        renderSummaryDashboard();
      } else if (ctx.type === 'USER_ACCOUNT') {
        const username = document.getElementById('fUsrName').value.trim().toLowerCase();
        const passVal = document.getElementById('fUsrPass').value.trim();
        const pinVal = document.getElementById('fUsrPin').value.trim();
        const roleVal = document.getElementById('fUsrRole').value;
        if (!username || username.length < 3 || /\s/.test(username)) {
          showToast('⚠️ Username minimal 3 karakter dan tanpa spasi.');
          return;
        }
        if ((!ctx.isEdit && !passVal) || (passVal && passVal.length < 12)) {
          showToast('⚠️ Password minimal 12 karakter.');
          return;
        }
        if (pinVal && !/^\d{6,12}$/.test(pinVal)) {
          showToast('⚠️ PIN harus berupa 6–12 digit angka.');
          return;
        }
        const safeUser = {
          username,
          namaLengkap: document.getElementById('fUsrFull').value.trim(),
          role: roleVal,
          updatedAt: formatDateTimeNow()
        };
        const idx = appState.users.findIndex(u => u.username === username);
        if (idx >= 0) appState.users[idx] = Object.assign(appState.users[idx], safeUser);
        else appState.users.push(safeUser);
        renderUsersAndLogs();
        var userApiPayload = Object.assign({}, safeUser, { password: passVal, pin: pinVal });
      }

      saveState();
      var activeUname = (appState.currentUser && appState.currentUser.username) || 'prassetiosh';
      var latestRec = null;
      if (ctx.type === 'PRODUCT') latestRec = appState.products.find(function(x){ return x.kode === document.getElementById('fProdKode').value.trim(); });
      else if (ctx.type === 'VARIANT') latestRec = appState.priceVariants.find(function(x){ return x.id === document.getElementById('fVarId').value.trim(); });
      else if (ctx.type === 'PRIVACY') latestRec = appState.privacyData.find(function(x){ return x.kodeProduk === document.getElementById('fPrivKode').value.trim(); });
      else if (ctx.type === 'CUSTOMER') latestRec = appState.customers.find(function(x){ return x.kode === document.getElementById('fCustKode').value.trim(); });
      else if (ctx.type === 'SUPPLIER') latestRec = appState.suppliers.find(function(x){ return x.kode === document.getElementById('fSupKode').value.trim(); });
      else if (ctx.type === 'SALES') latestRec = appState.salesStaff.find(function(x){ return x.kode === document.getElementById('fSlsKode').value.trim(); });
      else if (ctx.type === 'TRANSACTION') latestRec = appState.transactions.find(function(x){ return x.noNota === ctx.key; });
      else if (ctx.type === 'EXPENSE') latestRec = appState.operationalExpenses.find(function(x){ return x.id === document.getElementById('fExpId').value.trim(); });
      else if (ctx.type === 'RECEIVABLE') latestRec = appState.receivables.find(function(x){ return x.id === document.getElementById('fRecId').value.trim(); });
      else if (ctx.type === 'USER_ACCOUNT') latestRec = userApiPayload;
      if (latestRec) {
        showToast('⏳ Menyimpan ke Supabase...');
        callGasBackend('saveCrudRecordV91', { type: ctx.type, isEdit: ctx.isEdit, record: latestRec, username: activeUname }, function(res) {
          if (res && res.status === 'success') {
            closeModal('crudFormModal');
            initGasCloudBootstrap();
            showToast('✅ Data berhasil disimpan & disinkronkan!');
          } else {
            showToast('⚠️ ' + ((res && res.message) || 'Gagal menyimpan data ke server.'));
            initGasCloudBootstrap();
          }
        }, function() {
          showToast('⚠️ Koneksi terputus saat menyimpan data.');
          initGasCloudBootstrap();
        });
      } else {
        closeModal('crudFormModal');
      }
    }
  );
}

// ============================================================================
// PENGATURAN WEB/WA/EMAIL/TEMA/STOK & MANAJEMEN AKSES LOGIN (KHUSUS PEMILIK)
// ============================================================================
function loadSettingsToForm() {
  const s = appState.settings;
  document.getElementById('setDefaultTheme').value = s.theme === 'dark' ? 'dark' : 'light';
  document.getElementById('setStockMode').value = s.stockMode || 'WITH_STOCK';
  document.getElementById('setAppName').value = s.appName || 'Wisata Parfum POS';
  document.getElementById('setStoreName').value = s.storeName || 'WISATA PARFUM';
  document.getElementById('setStoreAddress').value = s.storeAddress || '';
  document.getElementById('setReceiptFooter').value = s.receiptFooter || '';
  document.getElementById('setWaPhone').value = s.waPhone || '085692009910';
  document.getElementById('setWaGreeting').value = s.waGreeting || '';
  document.getElementById('setWaTemplate').value = s.waTemplate || '';
  document.getElementById('setWaClosing').value = s.waClosing || '';
  document.getElementById('setEmailSender').value = s.emailSender || 'wisataparfum10@gmail.com';
  document.getElementById('setEmailSubject').value = s.emailSubject || '';
  document.getElementById('setEmailTemplate').value = s.emailTemplate || '';
}

function confirmSaveAppSettings() {
  if (!isOwnerLoggedIn()) return;
  openConfirmModal(
    'Konfirmasi Simpan Pengaturan Sistem',
    'Yakin ingin menyimpan pengaturan Tema Tampilan, Mode Stok, Identitas Toko, Email, dan WhatsApp?',
    () => {
      const s = appState.settings;
      s.theme = document.getElementById('setDefaultTheme').value;
      s.stockMode = document.getElementById('setStockMode').value;
      s.appName = document.getElementById('setAppName').value.trim() || 'Wisata Parfum POS';
      s.storeName = document.getElementById('setStoreName').value.trim() || 'WISATA PARFUM';
      s.storeAddress = document.getElementById('setStoreAddress').value.trim();
      s.receiptFooter = document.getElementById('setReceiptFooter').value;
      s.waPhone = document.getElementById('setWaPhone').value.trim() || '085692009910';
      s.waGreeting = document.getElementById('setWaGreeting').value;
      s.waTemplate = document.getElementById('setWaTemplate').value;
      s.waClosing = document.getElementById('setWaClosing').value;
      s.emailSender = document.getElementById('setEmailSender').value.trim() || 'wisataparfum10@gmail.com';
      s.emailSubject = document.getElementById('setEmailSubject').value;
      s.emailTemplate = document.getElementById('setEmailTemplate').value;

      applyTheme(s.theme);
      document.getElementById('hdrBrandTitle').textContent = s.appName;
      document.getElementById('hdrBrandSub').textContent = ("" + (s.storeName) + " • WA: " + (s.waPhone) + " • Email: " + (s.emailSender));
      saveState();
      callGasBackend('saveAppSettingsV91', { settings: appState.settings, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      updateRoleUI();
      addActivityLog('UPDATE_SETTINGS', '-', 'Memperbarui pengaturan Web App, Tema, Mode Stok, Format WA & Email');
      showToast('Seluruh pengaturan aplikasi berhasil disimpan!');
    }
  );
}

function renderUsersAndLogs() {
  if (!isOwnerLoggedIn()) return;
  const pagedUsers = paginateArray('users', appState.users, 10, 'usersPagination', 'renderUsersAndLogs');
  document.getElementById('usersTbody').innerHTML = sanitizeKasirMarkup(pagedUsers.map(u => {
    const isOwn = u.role === 'Pemilik' || u.role === 'Administrator';
    const isAdm = u.role === 'Admin';
    const badgeCls = isOwn ? 'badge-pre' : (isAdm ? 'badge-cls' : 'badge-gender');
    const roleDesc = isOwn
      ? '👑 Akses Penuh (Semua Menu, Formula/HPP, Pemasok, Email/WA, Pengaturan Toko & Pengguna)'
      : isAdm
      ? '🛠️ Akses Admin Operasional (Produk, Stok, Pelanggan, Sales, Keuangan, Excel & Verifikasi QRIS)'
      : '🧑‍💼 Akses Kasir (Kasir POS, Nota Tertunda, Cek Produk, Pelanggan & Laporan Harian)';
    return ("\n      <tr>\n        <td class=\"mono\" style=\"font-weight:700;\">" + (u.username) + "</td>\n        <td><strong>" + (u.namaLengkap) + "</strong></td>\n        <td><span class=\"badge " + badgeCls + "\">" + (u.role) + "</span></td>\n        <td>" + roleDesc + "</td>\n        <td class=\"mono\">" + (u.updatedAt) + "</td>\n        <td>\n          <div style=\"display:flex;gap:4px;\">\n            <button type=\"button\" class=\"btn btn-sm\" onclick=\"openUserAccountModal('" + (u.username) + "')\">✏️</button>\n          </div>\n        </td>\n      </tr>\n    ");
  }).join(''));

  const pagedLogs = paginateArray('logs', appState.activityLogs, 20, 'logPagination', 'renderUsersAndLogs');
  document.getElementById('activityLogsTbody').innerHTML = sanitizeKasirMarkup(pagedLogs.map(l => ("\n    <tr>\n      <td class=\"mono\">" + (l.id) + "</td>\n      <td class=\"mono\" style=\"font-size:11px;\">" + (l.waktu) + "</td>\n      <td class=\"mono\">" + (l.username) + "</td>\n      <td><span class=\"badge badge-cls\">" + (l.aksi) + "</span></td>\n      <td class=\"mono\">" + (l.kodeProduk) + "</td>\n      <td>" + (l.detail) + "</td>\n    </tr>\n  ")).join(''));
}


// ============================================================================
// ENGINE PAGINASI UNIVERSAL (TAMPILKAN PER HALAMAN AGAR RINGAN & RAPI)
// ============================================================================
const paginationState = {};

const paginationPageSizes = {};
const _debounceTimers = {};

function debouncedRender(tableKey, rerenderFnName, delayMs) {
  if (_debounceTimers[tableKey]) clearTimeout(_debounceTimers[tableKey]);
  _debounceTimers[tableKey] = setTimeout(function() {
    paginationState[tableKey] = 1;
    if (typeof window[rerenderFnName] === "function") {
      window[rerenderFnName]();
    }
  }, delayMs || 180);
}

function paginateArray(tableKey, items, defaultPageSize, containerId, rerenderFnName, isMini) {
  const list = Array.isArray(items) ? items : [];
  const total = list.length;
  const sz = Math.max(1, Number(paginationPageSizes[tableKey] || defaultPageSize || 15));
  const totalPages = Math.max(1, Math.ceil(total / sz));
  let cur = paginationState[tableKey] || 1;
  if (cur > totalPages) cur = totalPages;
  if (cur < 1) cur = 1;
  paginationState[tableKey] = cur;

  const startIdx = (cur - 1) * sz;
  const endIdx = Math.min(total, startIdx + sz);
  const slice = list.slice(startIdx, endIdx);

  const bar = document.getElementById(containerId);
  if (bar) {
    if (total === 0) {
      bar.innerHTML = sanitizeKasirMarkup("<div class=\"pagination-info\">Menampilkan 0 data</div><div></div>");
    } else if (isMini) {
      let btns = "<button type=\"button\" class=\"pg-btn\" " + (cur <= 1 ? "disabled" : "") + " onclick=\"goToTablePage(\x27" + tableKey + "\x27," + (cur - 1) + ",\x27" + rerenderFnName + "\x27)\">&lsaquo;</button>";
      btns += "<span style=\"font-weight:700;padding:0 4px;\">" + cur + "/" + totalPages + "</span>";
      btns += "<button type=\"button\" class=\"pg-btn\" " + (cur >= totalPages ? "disabled" : "") + " onclick=\"goToTablePage(\x27" + tableKey + "\x27," + (cur + 1) + ",\x27" + rerenderFnName + "\x27)\">&rsaquo;</button>";
      bar.innerHTML = sanitizeKasirMarkup("<div class=\"pagination-info\">" + (startIdx + 1) + "&ndash;" + endIdx + " dari " + total.toLocaleString("id-ID") + "</div><div class=\"pagination-controls\">" + btns + "</div>");
    } else {
      const sizeOpts = tableKey === "posCatalog" ? [8, 12, 24, 48] : [10, 15, 25, 50];
      if (sizeOpts.indexOf(sz) === -1) sizeOpts.push(sz);
      sizeOpts.sort(function(a, b) { return a - b; });
      const sizeSel = "<select class=\"pg-size-select\" title=\"Jumlah baris per halaman\" onchange=\"changeTablePageSize(\x27" + tableKey + "\x27,this.value,\x27" + rerenderFnName + "\x27)\">" +
        sizeOpts.map(function(n) { return "<option value=\"" + n + "\"" + (n === sz ? " selected" : "") + ">" + n + " / hal</option>"; }).join("") +
      "</select>";

      let btns = "<button type=\"button\" class=\"pg-btn\" title=\"Halaman Pertama\" " + (cur <= 1 ? "disabled" : "") + " onclick=\"goToTablePage(\x27" + tableKey + "\x27,1,\x27" + rerenderFnName + "\x27)\">&laquo;</button>";
      btns += "<button type=\"button\" class=\"pg-btn\" title=\"Sebelumnya\" " + (cur <= 1 ? "disabled" : "") + " onclick=\"goToTablePage(\x27" + tableKey + "\x27," + (cur - 1) + ",\x27" + rerenderFnName + "\x27)\">&lsaquo;</button>";

      const startPage = Math.max(1, cur - 1);
      const endPage = Math.min(totalPages, cur + 1);
      if (startPage > 1) {
        btns += "<button type=\"button\" class=\"pg-btn\" onclick=\"goToTablePage(\x27" + tableKey + "\x27,1,\x27" + rerenderFnName + "\x27)\">1</button>";
        if (startPage > 2) btns += "<span class=\"pg-ellipsis\">&hellip;</span>";
      }
      for (let p = startPage; p <= endPage; p++) {
        btns += "<button type=\"button\" class=\"pg-btn " + (p === cur ? "active" : "") + "\" onclick=\"goToTablePage(\x27" + tableKey + "\x27," + p + ",\x27" + rerenderFnName + "\x27)\">" + p + "</button>";
      }
      if (endPage < totalPages) {
        if (endPage < totalPages - 1) btns += "<span class=\"pg-ellipsis\">&hellip;</span>";
        btns += "<button type=\"button\" class=\"pg-btn\" onclick=\"goToTablePage(\x27" + tableKey + "\x27," + totalPages + ",\x27" + rerenderFnName + "\x27)\">" + totalPages + "</button>";
      }

      btns += "<button type=\"button\" class=\"pg-btn\" title=\"Berikutnya\" " + (cur >= totalPages ? "disabled" : "") + " onclick=\"goToTablePage(\x27" + tableKey + "\x27," + (cur + 1) + ",\x27" + rerenderFnName + "\x27)\">&rsaquo;</button>";
      btns += "<button type=\"button\" class=\"pg-btn\" title=\"Halaman Terakhir\" " + (cur >= totalPages ? "disabled" : "") + " onclick=\"goToTablePage(\x27" + tableKey + "\x27," + totalPages + ",\x27" + rerenderFnName + "\x27)\">&raquo;</button>";

      bar.innerHTML = sanitizeKasirMarkup("<div class=\"pagination-info\">Menampilkan <strong>" + (startIdx + 1) + "&ndash;" + endIdx + "</strong> dari <strong>" + total.toLocaleString("id-ID") + "</strong> data &bull; Hal " + cur + "/" + totalPages + "</div>" +
                      "<div class=\"pagination-controls\">" + sizeSel + btns + "</div>");
    }
  }
  return slice;
}

function goToTablePage(tableKey, pageNum, rerenderFnName) {
  paginationState[tableKey] = pageNum;
  if (typeof window[rerenderFnName] === "function") {
    window[rerenderFnName]();
  }
}

function changeTablePageSize(tableKey, newSize, rerenderFnName) {
  const n = Math.max(1, parseInt(newSize, 10) || 15);
  paginationPageSizes[tableKey] = n;
  paginationState[tableKey] = 1;
  if (tableKey === "products") {
    const el = document.getElementById("prodPageSize");
    if (el) el.value = String(n);
  } else if (tableKey === "customers") {
    const el = document.getElementById("custPageSize");
    if (el) el.value = String(n);
  }
  if (typeof window[rerenderFnName] === "function") {
    window[rerenderFnName]();
  }
}

function rerenderDashboardDetailPointsFromCache() {
  renderDashboardDetailPoints(window._lastDashboardRows || [], window._lastDashboardUnpaidRecs);
}

// ============================================================================
// DASHBOARD DETAIL POIN-POIN PENJUALAN, PEMBAYARAN, STOK & PIUTANG
// ============================================================================
function renderDashboardDetailPoints(rows, filteredUnpaidRecs) {
  window._lastDashboardRows = rows || [];
  if (Array.isArray(filteredUnpaidRecs)) window._lastDashboardUnpaidRecs = filteredUnpaidRecs;
  const payGrid = document.getElementById('dashPaymentPointsGrid');
  if (payGrid) {
    const channels = [
      { key: 'Tunai', icon: '💵', label: 'Tunai (Cash)' },
      { key: 'QRIS', icon: '📱', label: 'QRIS Toko' },
      { key: 'Transfer Bank', icon: '🏦', label: 'Transfer Bank' },
      { key: 'E-Wallet', icon: '📲', label: 'E-Wallet' },
      { key: 'EDC / Debit', icon: '💳', label: 'EDC / Debit' },
      { key: 'Piutang', icon: '📋', label: 'Piutang / Tempo' }
    ];
    payGrid.innerHTML = sanitizeKasirMarkup(channels.map(function(ch) {
      const matched = rows.filter(function(r) { return r.metodeBayar === ch.key; });
      const sum = matched.reduce(function(a, b) { return a + (Number(b.totalBayar) || 0); }, 0);
      return '<div class="pay-point-card">' +
        '<div class="pay-point-title"><span>' + ch.icon + ' ' + ch.label + '</span><span class="badge badge-cls mono">' + matched.length + ' trx</span></div>' +
        '<div class="pay-point-val mono">' + formatRp(sum) + '</div>' +
        '<div class="pay-point-sub">Tercatat terintegrasi</div>' +
      '</div>';
    }).join(''));
  }

  // Top 5 Produk Terlaris
  const topBox = document.getElementById('dashTopProductsList');
  if (topBox) {
    const prodAgg = {};
    rows.forEach(function(r) {
      (r.items || []).forEach(function(it) {
        const k = it.namaProduk || it.kodeProduk;
        if (!prodAgg[k]) prodAgg[k] = { nama: k, qty: 0, omzet: 0 };
        prodAgg[k].qty += Number(it.qty) || 1;
        prodAgg[k].omzet += Number(it.subtotal) || 0;
      });
    });
    const allTopArr = Object.values(prodAgg).sort(function(a, b) { return b.omzet - a.omzet; });
    const topArr = paginateArray('dashTopProd', allTopArr, 5, 'dashTopProdPagination', 'rerenderDashboardDetailPointsFromCache', true);
    const topOffset = ((paginationState['dashTopProd'] || 1) - 1) * 5;
    topBox.innerHTML = sanitizeKasirMarkup(topArr.length === 0
      ? '<div style="color:var(--text-muted);">Belum ada data penjualan pada filter ini.</div>'
      : topArr.map(function(p, i) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:var(--bg-subtle);border-radius:7px;">' +
            '<span><strong>' + (topOffset + i + 1) + '. ' + p.nama + '</strong> <span class="mono" style="color:var(--text-muted);">(' + p.qty + ' pcs)</span></span>' +
            '<span class="mono" style="font-weight:800;color:var(--primary);">' + formatRp(p.omzet) + '</span>' +
          '</div>';
        }).join(''));
  }

  // Stok Menipis
  const lowBox = document.getElementById('dashLowStockList');
  if (lowBox) {
    if (appState.settings.stockMode === 'NO_STOCK') {
      lowBox.innerHTML = sanitizeKasirMarkup('<div class="badge badge-lau">♾️ Mode Tanpa Stok Aktif — Semua produk siap dijual tanpa batas stok.</div>');
    } else {
      const allLowList = (appState.products || []).filter(function(p) { return (Number(p.stokMl) || 0) <= 350; }).sort(function(a, b) { return a.stokMl - b.stokMl; });
      const lowList = paginateArray('dashLowStock', allLowList, 5, 'dashLowStockPagination', 'rerenderDashboardDetailPointsFromCache', true);
      lowBox.innerHTML = sanitizeKasirMarkup(lowList.length === 0
        ? '<div style="color:#10B981;font-weight:700;">✅ Seluruh stok bibit dalam kondisi aman (&gt; 350 ml).</div>'
        : lowList.map(function(p) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:var(--bg-subtle);border-radius:7px;">' +
              '<span><strong>' + p.nama + '</strong> <span class="mono" style="font-size:10.5px;color:var(--text-muted);">(' + p.kode + ')</span></span>' +
              '<span class="badge badge-gender mono">' + p.stokMl + ' ml</span>' +
            '</div>';
          }).join(''));
    }
  }

  // Piutang Belum Lunas
  const recBox = document.getElementById('dashActiveReceivablesList');
  if (recBox) {
    ensureFinanceDefaults();
    const allUnpaid = Array.isArray(filteredUnpaidRecs) ? filteredUnpaidRecs : appState.receivables.filter(function(r) { return (Number(r.sisaPiutang) || 0) > 0; });
    const unpaid = paginateArray('dashActiveRec', allUnpaid, 5, 'dashActiveRecPagination', 'rerenderDashboardDetailPointsFromCache', true);
    recBox.innerHTML = sanitizeKasirMarkup(unpaid.length === 0
      ? '<div style="color:#10B981;font-weight:700;">✅ Tidak ada piutang tertunggak. Semua tagihan lunas.</div>'
      : unpaid.map(function(r) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:var(--bg-subtle);border-radius:7px;gap:6px;">' +
            '<span><strong>' + r.namaPelanggan + '</strong> <span class="mono" style="font-size:10.5px;color:var(--text-muted);">JT: ' + (r.jatuhTempo || '-') + '</span></span>' +
            '<span class="mono" style="font-weight:800;color:#EF4444;">' + formatRp(r.sisaPiutang) + '</span>' +
          '</div>';
        }).join(''));
  }
}

// ============================================================================
// MODUL KEUANGAN: TUTUP BUKU HARIAN, BIAYA OPERASIONAL, PIUTANG & PEMBAYARAN MANUAL
// ============================================================================
function ensureFinanceDefaults() {
  if (!Array.isArray(appState.operationalExpenses)) appState.operationalExpenses = [];
  if (!Array.isArray(appState.receivables)) appState.receivables = [];
  if (!Array.isArray(appState.dailyClosings)) appState.dailyClosings = [];
  if (!Array.isArray(appState.paymentGatewayLogs)) appState.paymentGatewayLogs = [];
}

function switchFinanceSubtab(sub) {
  const map = {
    closing: ['finSubClosing', 'subFinClosingBtn'],
    expenses: ['finSubExpenses', 'subFinExpensesBtn'],
    receivables: ['finSubReceivables', 'subFinReceivablesBtn'],
    manualpay: ['finSubManualPay', 'subFinManualPayBtn']
  };
  Object.keys(map).forEach(function(k) {
    const panel = document.getElementById(map[k][0]);
    const btn = document.getElementById(map[k][1]);
    if (panel) panel.style.display = (k === sub) ? 'block' : 'none';
    if (btn) btn.className = (k === sub) ? 'btn btn-primary btn-sm' : 'btn btn-sm';
  });
  if (sub === 'closing') renderDailyClosingPanel();
  else if (sub === 'expenses') renderExpensesTable();
  else if (sub === 'receivables') renderReceivablesTable();
  else if (sub === 'manualpay') renderFinManualPayTable();
}

function renderFinanceModuleAll() {
  ensureFinanceDefaults();
  const cDateEl = document.getElementById('closingDateInput');
  if (cDateEl && !cDateEl.value) {
    const now = new Date();
    const pad = function(x) { return String(x).padStart(2, '0'); };
    cDateEl.value = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  }
  if (isElVisible('finSubExpenses')) renderExpensesTable();
  else if (isElVisible('finSubReceivables')) renderReceivablesTable();
  else if (isElVisible('finSubManualPay')) renderFinManualPayTable();
  else renderDailyClosingPanel();
}

let activeClosingSnapshot = null;

function computeDailyClosingSnapshot(isoDateStr) {
  ensureFinanceDefaults();
  const allTrx = (appState.transactions || []).concat(appState.archives || []);
  const dayTrx = allTrx.filter(function(t) { return matchesDateMonthYearFilter(t.waktu, isoDateStr, 'ALL', 'ALL'); });
  const dayExp = appState.operationalExpenses.filter(function(e) { return matchesDateMonthYearFilter(e.tanggal, isoDateStr, 'ALL', 'ALL'); });

  let pTunai = 0, pQris = 0, pTransfer = 0, pEwallet = 0, pEdc = 0, pPiutang = 0, totalOmzet = 0;
  dayTrx.forEach(function(t) {
    const val = Number(t.totalBayar) || 0;
    totalOmzet += val;
    if (t.metodeBayar === 'Tunai') pTunai += val;
    else if (t.metodeBayar === 'QRIS') pQris += val;
    else if (t.metodeBayar === 'Transfer Bank') pTransfer += val;
    else if (t.metodeBayar === 'E-Wallet') pEwallet += val;
    else if (t.metodeBayar === 'EDC / Debit') pEdc += val;
    else if (t.metodeBayar === 'Piutang') pPiutang += val;
  });

  // Hitung pelunasan/cicilan piutang yang masuk pada tanggal terpilih
  let pelunasanTunai = 0, pelunasanNonTunai = 0;
  appState.receivables.forEach(function(r) {
    (r.riwayatCicilan || []).forEach(function(c) {
      if (matchesDateMonthYearFilter(c.tanggal, isoDateStr, 'ALL', 'ALL')) {
        const nom = Number(c.nominal) || 0;
        if (String(c.metode || '').indexOf('Tunai') !== -1) pelunasanTunai += nom;
        else pelunasanNonTunai += nom;
      }
    });
  });

  let expTunai = 0, expNonTunai = 0, totalExp = 0;
  dayExp.forEach(function(e) {
    const nom = Number(e.nominal) || 0;
    totalExp += nom;
    if (String(e.sumberDana || '').indexOf('Tunai') !== -1) expTunai += nom;
    else expNonTunai += nom;
  });

  return {
    isoDate: isoDateStr,
    trxCount: dayTrx.length,
    expCount: dayExp.length,
    penjualanTunai: pTunai,
    penjualanQris: pQris,
    penjualanTransfer: pTransfer,
    penjualanEwallet: pEwallet,
    penjualanEdc: pEdc,
    penjualanPiutang: pPiutang,
    pelunasanPiutangTunai: pelunasanTunai,
    pelunasanPiutangNonTunai: pelunasanNonTunai,
    biayaOpsTunai: expTunai,
    biayaOpsNonTunai: expNonTunai,
    totalBiayaOps: totalExp,
    totalOmzet: totalOmzet
  };
}

function renderDailyClosingPanel() {
  ensureFinanceDefaults();
  const cDateEl = document.getElementById('closingDateInput');
  const isoDate = (cDateEl && cDateEl.value) ? cDateEl.value : new Date().toISOString().slice(0, 10);
  activeClosingSnapshot = computeDailyClosingSnapshot(isoDate);
  const s = activeClosingSnapshot;

  const pointsEl = document.getElementById('closingLivePointsGrid');
  if (pointsEl) {
    const cards = [
      { title: '🛒 Total Omzet Hari Ini', val: s.totalOmzet, sub: s.trxCount + ' Nota Transaksi' },
      { title: '💵 Penjualan Tunai', val: s.penjualanTunai, sub: 'Masuk Laci Kas' },
      { title: '📱 QRIS Toko', val: s.penjualanQris, sub: 'Mutasi QRIS' },
      { title: '🏦 Transfer Bank', val: s.penjualanTransfer, sub: 'Mutasi Rekening' },
      { title: '📲 E-Wallet & EDC', val: s.penjualanEwallet + s.penjualanEdc, sub: 'Non-Tunai Digital' },
      { title: '📋 Piutang Baru / Tempo', val: s.penjualanPiutang, sub: 'Masuk Daftar Piutang' },
      { title: '💰 Pelunasan Piutang', val: s.pelunasanPiutangTunai + s.pelunasanPiutangNonTunai, sub: 'Tunai: ' + formatRp(s.pelunasanPiutangTunai) },
      { title: '💸 Biaya Operasional', val: s.totalBiayaOps, sub: s.expCount + ' Pengeluaran (Kas: ' + formatRp(s.biayaOpsTunai) + ')' }
    ];
    pointsEl.innerHTML = sanitizeKasirMarkup(cards.map(function(c) {
      return '<div class="pay-point-card">' +
        '<div class="pay-point-title"><span>' + c.title + '</span></div>' +
        '<div class="pay-point-val mono">' + formatRp(c.val) + '</div>' +
        '<div class="pay-point-sub">' + c.sub + '</div>' +
      '</div>';
    }).join(''));
  }

  recalcDailyClosingVariance();

  // Render tabel riwayat tutup buku dengan paginasi
  const pagedCls = paginateArray('closings', appState.dailyClosings, 10, 'closingPagination', 'renderDailyClosingPanel');
  const tbody = document.getElementById('dailyClosingsTbody');
  if (tbody) {
    tbody.innerHTML = sanitizeKasirMarkup(pagedCls.length === 0
      ? '<tr><td colspan="11" style="text-align:center;color:var(--text-muted);padding:16px;">Belum ada riwayat Tutup Buku Harian. Klik "Simpan & Kunci Tutup Buku Harian" di atas untuk mencatat.</td></tr>'
      : pagedCls.map(function(c) {
          const nonTunai = (Number(c.penjualanQris) || 0) + (Number(c.penjualanTransfer) || 0) + (Number(c.penjualanEwallet) || 0) + (Number(c.penjualanEdc) || 0);
          const selColor = c.selisihKas === 0 ? '#10B981' : (c.selisihKas > 0 ? '#2563EB' : '#EF4444');
          return '<tr>' +
            '<td class="mono" style="font-weight:700;color:var(--primary);">' + c.id + '</td>' +
            '<td class="mono">' + c.tanggalBuku + '</td>' +
            '<td class="mono" style="font-weight:800;">' + formatRp(c.totalOmzet) + '</td>' +
            '<td class="mono">' + formatRp(c.penjualanTunai) + '</td>' +
            '<td class="mono">' + formatRp(nonTunai) + '</td>' +
            '<td class="mono">' + formatRp(c.penjualanPiutang) + '</td>' +
            '<td class="mono" style="color:var(--accent);">' + formatRp(c.totalBiayaOps) + '</td>' +
            '<td class="mono">' + formatRp(c.kasSeharusnya) + '</td>' +
            '<td class="mono">' + formatRp(c.kasAktualLaci) + '</td>' +
            '<td class="mono" style="font-weight:800;color:' + selColor + ';">' + formatRp(c.selisihKas) + ' (' + c.statusSelisih + ')</td>' +
            '<td>' + (c.ditutupOleh || '-') + '</td>' +
          '</tr>';
        }).join(''));
  }
}

function recalcDailyClosingVariance() {
  if (!activeClosingSnapshot) return;
  const s = activeClosingSnapshot;
  const kasAwal = Math.max(0, Number(document.getElementById('closingOpeningCash').value) || 0);
  const kasAktual = Math.max(0, Number(document.getElementById('closingActualCash').value) || 0);
  const kasSeharusnya = kasAwal + s.penjualanTunai + s.pelunasanPiutangTunai - s.biayaOpsTunai;
  const selisih = kasAktual - kasSeharusnya;
  const statusStr = selisih === 0 ? 'BALANCE' : (selisih > 0 ? 'SURPLUS' : 'MINUS');
  const color = selisih === 0 ? '#10B981' : (selisih > 0 ? '#2563EB' : '#EF4444');

  const box = document.getElementById('closingReconcileSummaryBox');
  if (box) {
    box.innerHTML =
      sanitizeKasirMarkup('<div style="display:flex;justify-content:space-between;"><span>Kas Awal Laci:</span><strong class="mono">' + formatRp(kasAwal) + '</strong></div>' +
      '<div style="display:flex;justify-content:space-between;"><span>(+) Penjualan Tunai + Pelunasan Piutang Tunai:</span><strong class="mono" style="color:#10B981;">+' + formatRp(s.penjualanTunai + s.pelunasanPiutangTunai) + '</strong></div>' +
      '<div style="display:flex;justify-content:space-between;"><span>(-) Biaya Operasional dari Kas Tunai:</span><strong class="mono" style="color:#EF4444;">-' + formatRp(s.biayaOpsTunai) + '</strong></div>' +
      '<div style="display:flex;justify-content:space-between;padding-top:6px;border-top:1px dashed var(--border-strong);font-size:14px;"><span><strong>Saldo Kas Fisik Seharusnya:</strong></span><strong class="mono">' + formatRp(kasSeharusnya) + '</strong></div>' +
      '<div style="display:flex;justify-content:space-between;"><span>Uang Fisik Aktual di Laci:</span><strong class="mono">' + formatRp(kasAktual) + '</strong></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:14.5px;font-weight:800;color:' + color + ';"><span>Selisih Kas (' + statusStr + '):</span><span class="mono">' + formatRp(selisih) + '</span></div>');
  }
}

function matchClosingActualToExpected() {
  if (!activeClosingSnapshot) return;
  const s = activeClosingSnapshot;
  const kasAwal = Math.max(0, Number(document.getElementById('closingOpeningCash').value) || 0);
  const kasSeharusnya = Math.max(0, kasAwal + s.penjualanTunai + s.pelunasanPiutangTunai - s.biayaOpsTunai);
  document.getElementById('closingActualCash').value = kasSeharusnya;
  recalcDailyClosingVariance();
}

function executeSaveDailyClosing() {
  if (!activeClosingSnapshot) return;
  const s = activeClosingSnapshot;
  const kasAwal = Math.max(0, Number(document.getElementById('closingOpeningCash').value) || 0);
  const kasAktual = Math.max(0, Number(document.getElementById('closingActualCash').value) || 0);
  const kasSeharusnya = kasAwal + s.penjualanTunai + s.pelunasanPiutangTunai - s.biayaOpsTunai;
  const selisih = kasAktual - kasSeharusnya;
  const statusStr = selisih === 0 ? 'BALANCE' : (selisih > 0 ? 'SURPLUS' : 'MINUS');
  const isoParts = (s.isoDate || '').split('-');
  const tglBuku = isoParts.length === 3 ? (isoParts[2] + '/' + isoParts[1] + '/' + isoParts[0]) : formatDateTimeNow().slice(0, 10);

  openConfirmModal(
    'Konfirmasi Simpan & Kunci Tutup Buku Harian',
    'Yakin ingin menyimpan Tutup Buku Harian tanggal ' + tglBuku + ' (Total Omzet: ' + formatRp(s.totalOmzet) + ', Selisih Kas: ' + formatRp(selisih) + ' / ' + statusStr + ')?',
    function() {
      const rec = {
        id: 'CLS-' + getTodayCompactStr() + '-' + String(appState.dailyClosings.length + 1).padStart(2, '0'),
        tanggalBuku: tglBuku,
        waktuClosing: formatDateTimeNow(),
        kasAwal: kasAwal,
        penjualanTunai: s.penjualanTunai,
        penjualanQris: s.penjualanQris,
        penjualanTransfer: s.penjualanTransfer,
        penjualanEwallet: s.penjualanEwallet,
        penjualanEdc: s.penjualanEdc,
        penjualanPiutang: s.penjualanPiutang,
        pelunasanPiutangTunai: s.pelunasanPiutangTunai,
        pelunasanPiutangNonTunai: s.pelunasanPiutangNonTunai,
        totalBiayaOps: s.totalBiayaOps,
        totalOmzet: s.totalOmzet,
        kasSeharusnya: kasSeharusnya,
        kasAktualLaci: kasAktual,
        selisihKas: selisih,
        statusSelisih: statusStr,
        catatan: document.getElementById('closingNoteInput').value.trim() || '-',
        ditutupOleh: (appState.currentUser && appState.currentUser.namaLengkap) || 'Kasir'
      };
      appState.dailyClosings.unshift(rec);
      saveState();
      callGasBackend('saveCrudRecordV91', { type: 'DAILY_CLOSING', isEdit: false, record: rec, username: (appState.currentUser && appState.currentUser.username) || 'KASIR' });
      addActivityLog('DAILY_CLOSING', rec.id, 'Tutup Buku Harian ' + tglBuku + ' (Omzet ' + formatRp(rec.totalOmzet) + ')');
      document.getElementById('closingNoteInput').value = '';
      renderDailyClosingPanel();
      showToast('✅ Tutup Buku Harian (' + rec.id + ') berhasil disimpan ke database!');
    }
  );
}

// --- BIAYA OPERASIONAL ---
function getFilteredExpensesList() {
  ensureFinanceDefaults();
  const q = document.getElementById('expFilterSearch') ? (document.getElementById('expFilterSearch').value || '').trim().toLowerCase() : '';
  const kat = document.getElementById('expFilterCategory') ? document.getElementById('expFilterCategory').value : 'ALL';
  const fDate = document.getElementById('expFilterDate') ? document.getElementById('expFilterDate').value : '';
  const fDateEnd = document.getElementById('expFilterDateEnd') ? document.getElementById('expFilterDateEnd').value : '';
  const fMonth = document.getElementById('expFilterMonth') ? document.getElementById('expFilterMonth').value : 'ALL';
  const fYear = document.getElementById('expFilterYear') ? document.getElementById('expFilterYear').value : 'ALL';

  return appState.operationalExpenses.filter(function(e) {
    if (kat !== 'ALL' && e.kategori !== kat) return false;
    if (!matchesDateMonthYearFilter(e.tanggal, fDate, fMonth, fYear, fDateEnd)) return false;
    if (q && !(e.id + ' ' + e.kategori + ' ' + e.keterangan + ' ' + e.sumberDana).toLowerCase().includes(q)) return false;
    return true;
  });
}

function renderExpensesTable() {
  ensureFinanceDefaults();
  const badge = document.getElementById('countExpensesBadge');
  if (badge) badge.textContent = appState.operationalExpenses.length;
  const filtered = getFilteredExpensesList();
  const paged = paginateArray('expenses', filtered, 15, 'expPagination', 'renderExpensesTable');
  const owner = isAdminOrOwner();
  const totalNom = filtered.reduce(function(acc, e) { return acc + (Number(e.nominal) || 0); }, 0);

  const tbody = document.getElementById('expensesTbody');
  if (tbody) {
    tbody.innerHTML = sanitizeKasirMarkup(paged.length === 0
      ? '<tr><td colspan="' + (owner ? 9 : 8) + '" style="text-align:center;color:var(--text-muted);padding:16px;">Belum ada data biaya operasional pada filter ini.</td></tr>'
      : paged.map(function(e, idx) {
          const act = owner ? ('<td><div style="display:flex;gap:4px;"><button type="button" class="btn btn-sm" onclick="openExpenseModal(\'' + e.id + '\')">✏️</button><button type="button" class="btn btn-danger btn-sm" onclick="deleteExpenseRecord(\'' + e.id + '\')">🗑️</button></div></td>') : '';
          return '<tr>' +
            '<td class="mono">' + (idx + 1) + '</td>' +
            '<td class="mono" style="font-weight:700;color:var(--primary);">' + e.id + '</td>' +
            '<td class="mono">' + e.tanggal + '</td>' +
            '<td><span class="badge badge-gender">' + e.kategori + '</span></td>' +
            '<td><strong>' + e.keterangan + '</strong></td>' +
            '<td><span class="badge badge-cls">' + e.sumberDana + '</span></td>' +
            '<td class="mono" style="font-weight:800;color:#EF4444;">' + formatRp(e.nominal) + '</td>' +
            '<td class="mono">' + (e.dicatatOleh || '-') + '</td>' +
            act +
          '</tr>';
        }).join(''));
  }
  const tfoot = document.getElementById('expensesTfoot');
  if (tfoot) {
    tfoot.innerHTML = sanitizeKasirMarkup('<tr><td colspan="6">GRAND TOTAL BIAYA OPERASIONAL TERFILTER (' + filtered.length + ' Catatan)</td><td class="mono">' + formatRp(totalNom) + '</td><td colspan="' + (owner ? 2 : 1) + '"></td></tr>');
  }
}

function openExpenseModal(id) {
  ensureFinanceDefaults();
  const ex = id ? appState.operationalExpenses.find(function(x) { return x.id === id; }) : null;
  if (ex && !isAdminOrOwner()) {
    showToast('Edit biaya operasional hanya untuk Admin atau Pemilik.');
    return;
  }
  const nextId = ex ? ex.id : ('OPS-' + String(appState.operationalExpenses.length + 1).padStart(4, '0'));
  const todayIso = new Date().toISOString().slice(0, 10);
  currentCrudContext = { type: 'EXPENSE', isEdit: Boolean(ex), key: id };

  document.getElementById('crudModalTitle').textContent = ex ? ('✏️ Edit Biaya Operasional: ' + ex.id) : '💸 Catat Biaya Operasional Baru';
  const cats = ['Listrik & Air', 'Sewa Tempat', 'Gaji & Bonus Staf', 'Beli Botol & Kemasan', 'Beli Pelarut / Absolute', 'Konsumsi & Harian', 'Transportasi & Ongkir', 'Promosi & Iklan', 'Perawatan Toko', 'Lain-lain'];
  const catOpts = cats.map(function(c) { return '<option value="' + c + '" ' + (ex && ex.kategori === c ? 'selected' : '') + '>' + c + '</option>'; }).join('');

  document.getElementById('crudModalBody').innerHTML =
    sanitizeKasirMarkup('<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
      '<div class="field-group"><label class="field-label">ID Biaya</label><input type="text" id="fExpId" class="input mono" readonly value="' + nextId + '"></div>' +
      '<div class="field-group"><label class="field-label">Tanggal Pengeluaran</label><input type="date" id="fExpTgl" class="input mono" required value="' + todayIso + '"></div>' +
      '<div class="field-group"><label class="field-label">Kategori Biaya Operasional</label><select id="fExpKat" class="select">' + catOpts + '</select></div>' +
      '<div class="field-group"><label class="field-label">Sumber Dana Pembayaran</label><select id="fExpSumber" class="select">' +
        '<option value="Kas Tunai Laci" ' + (!ex || ex.sumberDana === 'Kas Tunai Laci' ? 'selected' : '') + '>💵 Kas Tunai Laci</option>' +
        '<option value="Transfer Bank" ' + (ex && ex.sumberDana === 'Transfer Bank' ? 'selected' : '') + '>🏦 Transfer Bank</option>' +
        '<option value="E-Wallet / QRIS" ' + (ex && ex.sumberDana === 'E-Wallet / QRIS' ? 'selected' : '') + '>📲 E-Wallet / QRIS</option>' +
      '</select></div>' +
      '<div class="field-group" style="grid-column:span 2;"><label class="field-label">Nominal Pengeluaran (Rp)</label><input type="number" id="fExpNom" class="input mono" required min="500" step="500" value="' + (ex ? ex.nominal : 0) + '"></div>' +
      '<div class="field-group" style="grid-column:span 2;"><label class="field-label">Keterangan Detail Biaya (Wajib)</label><input type="text" id="fExpKet" class="input" required placeholder="Contoh: Beli 100 botol 30ml / Token listrik / Ongkir kurir..." value="' + (ex ? ex.keterangan : '') + '"></div>' +
    '</div>');
  document.getElementById('crudFormModal').classList.add('open');
}

function deleteExpenseRecord(id) {
  if (!isAdminOrOwner()) return;
  openConfirmModal('Hapus Biaya Operasional', 'Yakin ingin menghapus catatan biaya operasional "' + id + '"?', function() {
    appState.operationalExpenses = appState.operationalExpenses.filter(function(e) { return e.id !== id; });
    saveState();
    callGasBackend('deleteCrudRecordV91', { type: 'EXPENSE', key: id, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
    renderExpensesTable();
    renderDailyClosingPanel();
    renderSummaryDashboard();
    showToast('Catatan biaya ' + id + ' berhasil dihapus.');
  });
}

// --- PENDATAAN & PEMBAYARAN PIUTANG ---
function getFilteredReceivablesList() {
  ensureFinanceDefaults();
  const q = document.getElementById('recFilterSearch') ? (document.getElementById('recFilterSearch').value || '').trim().toLowerCase() : '';
  const st = document.getElementById('recFilterStatus') ? document.getElementById('recFilterStatus').value : 'ALL';
  const fDate = document.getElementById('recFilterDate') ? document.getElementById('recFilterDate').value : '';
  const fDateEnd = document.getElementById('recFilterDateEnd') ? document.getElementById('recFilterDateEnd').value : '';
  const fMonth = document.getElementById('recFilterMonth') ? document.getElementById('recFilterMonth').value : 'ALL';
  const fYear = document.getElementById('recFilterYear') ? document.getElementById('recFilterYear').value : 'ALL';

  return appState.receivables.filter(function(r) {
    if (st !== 'ALL' && r.status !== st) return false;
    if (!matchesDateMonthYearFilter(r.tanggal, fDate, fMonth, fYear, fDateEnd)) return false;
    if (q && !(r.id + ' ' + r.noNota + ' ' + r.namaPelanggan + ' ' + r.telepon + ' ' + r.keterangan).toLowerCase().includes(q)) return false;
    return true;
  });
}

function renderReceivablesTable() {
  ensureFinanceDefaults();
  const badge = document.getElementById('countReceivablesBadge');
  const unpaidCount = appState.receivables.filter(function(r) { return (Number(r.sisaPiutang) || 0) > 0; }).length;
  if (badge) badge.textContent = unpaidCount;

  const filtered = getFilteredReceivablesList();
  const paged = paginateArray('receivables', filtered, 15, 'recPagination', 'renderReceivablesTable');
  const owner = isOwnerLoggedIn();

  let sumTag = 0, sumPaid = 0, sumSisa = 0;
  filtered.forEach(function(r) {
    sumTag += Number(r.totalTagihan) || 0;
    sumPaid += Number(r.sudahDibayar) || 0;
    sumSisa += Number(r.sisaPiutang) || 0;
  });

  if (document.getElementById('kpiRecTotal')) {
    document.getElementById('kpiRecTotal').textContent = formatRp(sumTag);
    document.getElementById('kpiRecCountSub').textContent = filtered.length + ' Catatan Piutang Terfilter';
    document.getElementById('kpiRecPaid').textContent = formatRp(sumPaid);
    document.getElementById('kpiRecRemaining').textContent = formatRp(sumSisa);
    document.getElementById('kpiRecUnpaidSub').textContent = unpaidCount + ' Tagihan Belum Lunas';
  }

  const tbody = document.getElementById('receivablesTbody');
  if (tbody) {
    tbody.innerHTML = sanitizeKasirMarkup(paged.length === 0
      ? '<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:16px;">Tidak ada data piutang pada filter ini.</td></tr>'
      : paged.map(function(r, idx) {
          const stCls = r.status === 'LUNAS' ? 'badge-lau' : (r.status === 'CICILAN' ? 'badge-gender' : 'badge-cls');
          const payBtn = (Number(r.sisaPiutang) || 0) > 0
            ? '<button type="button" class="btn btn-emerald btn-sm" onclick="openPayReceivableModal(\'' + r.id + '\')">💵 Bayar / Cicil</button>'
            : '<span class="badge badge-lau">✅ Lunas</span>';
          const waBtn = r.telepon ? '<button type="button" class="btn btn-sm" onclick="sendWaReceivableReminder(\'' + r.id + '\')" title="Kirim Pengingat Tagihan WA">💬</button>' : '';
          const delBtn = owner ? '<button type="button" class="btn btn-danger btn-sm" onclick="deleteReceivableRecord(\'' + r.id + '\')">🗑️</button>' : '';
          return '<tr>' +
            '<td class="mono">' + (idx + 1) + '</td>' +
            '<td class="mono"><strong>' + r.id + '</strong><br><span style="font-size:10.5px;color:var(--text-muted);">' + r.noNota + '</span></td>' +
            '<td class="mono" style="font-size:11px;">' + r.tanggal + '<br><span style="color:#EF4444;font-weight:700;">JT: ' + (r.jatuhTempo || '-') + '</span></td>' +
            '<td><strong>' + r.namaPelanggan + '</strong><br><span class="mono" style="font-size:10.5px;color:var(--text-muted);">' + (r.telepon || '-') + '</span></td>' +
            '<td class="mono">' + formatRp(r.totalTagihan) + '</td>' +
            '<td class="mono" style="color:#10B981;font-weight:700;">' + formatRp(r.sudahDibayar) + '</td>' +
            '<td class="mono" style="color:#EF4444;font-weight:800;">' + formatRp(r.sisaPiutang) + '</td>' +
            '<td><span class="badge ' + stCls + '">' + r.status + '</span></td>' +
            '<td style="font-size:11.5px;">' + (r.keterangan || '-') + '</td>' +
            '<td><div style="display:flex;gap:4px;flex-wrap:wrap;">' + payBtn + waBtn + delBtn + '</div></td>' +
          '</tr>';
        }).join(''));
  }

  const tfoot = document.getElementById('receivablesTfoot');
  if (tfoot) {
    tfoot.innerHTML = sanitizeKasirMarkup('<tr><td colspan="4">GRAND TOTAL PIUTANG (' + filtered.length + ' Catatan)</td><td class="mono">' + formatRp(sumTag) + '</td><td class="mono">' + formatRp(sumPaid) + '</td><td class="mono">' + formatRp(sumSisa) + '</td><td colspan="3"></td></tr>');
  }
}

function openReceivableModal(id) {
  ensureFinanceDefaults();
  const nextId = 'PIU-' + String(appState.receivables.length + 1).padStart(4, '0');
  const dueDefault = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  currentCrudContext = { type: 'RECEIVABLE', isEdit: false, key: null };

  document.getElementById('crudModalTitle').textContent = '📋 Catat Piutang Pelanggan Manual';
  document.getElementById('crudModalBody').innerHTML =
    sanitizeKasirMarkup('<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
      '<div class="field-group"><label class="field-label">ID Piutang</label><input type="text" id="fRecId" class="input mono" readonly value="' + nextId + '"></div>' +
      '<div class="field-group"><label class="field-label">No. Nota Referensi (Opsional)</label><input type="text" id="fRecNota" class="input mono" placeholder="INV-... atau -"></div>' +
      '<div class="field-group"><label class="field-label">Nama Pelanggan (Wajib)</label><input type="text" id="fRecNama" class="input" required></div>' +
      '<div class="field-group"><label class="field-label">No. WhatsApp Pelanggan</label><input type="text" id="fRecTel" class="input mono" placeholder="62812..."></div>' +
      '<div class="field-group"><label class="field-label">Total Tagihan (Rp)</label><input type="number" id="fRecTotal" class="input mono" required min="1000" step="1000" value="100000"></div>' +
      '<div class="field-group"><label class="field-label">DP / Sudah Dibayar (Rp)</label><input type="number" id="fRecPaid" class="input mono" min="0" step="1000" value="0"></div>' +
      '<div class="field-group"><label class="field-label">Tanggal Jatuh Tempo</label><input type="date" id="fRecDue" class="input mono" value="' + dueDefault + '"></div>' +
      '<div class="field-group"><label class="field-label">Keterangan</label><input type="text" id="fRecKet" class="input" placeholder="Tempo 14 hari / Reseller"></div>' +
    '</div>');
  document.getElementById('crudFormModal').classList.add('open');
}

function openPayReceivableModal(recId) {
  ensureFinanceDefaults();
  const r = appState.receivables.find(function(x) { return x.id === recId; });
  if (!r) return;
  document.getElementById('payRecIdHidden').value = r.id;
  document.getElementById('payRecModalTitle').textContent = '💵 Pembayaran Piutang: ' + r.namaPelanggan + ' (' + r.id + ')';
  document.getElementById('payRecAmountInput').value = r.sisaPiutang;
  document.getElementById('payRecAmountInput').max = r.sisaPiutang;
  document.getElementById('payRecNoteInput').value = '';
  document.getElementById('payRecSummaryBox').innerHTML =
    sanitizeKasirMarkup('<div><strong>Pelanggan:</strong> ' + r.namaPelanggan + ' (' + r.noNota + ')</div>' +
    '<div style="display:flex;justify-content:space-between;margin-top:4px;"><span>Total Tagihan: <strong class="mono">' + formatRp(r.totalTagihan) + '</strong></span><span>Sisa Piutang: <strong class="mono" style="color:#EF4444;">' + formatRp(r.sisaPiutang) + '</strong></span></div>');

  const hist = r.riwayatCicilan || [];
  document.getElementById('payRecHistoryBox').innerHTML = sanitizeKasirMarkup('<div style="font-weight:800;margin-bottom:4px;">📜 Riwayat Pembayaran Sebelumnya:</div>' +
    (hist.length === 0 ? '<div style="color:var(--text-muted);">Belum ada riwayat cicilan.</div>' : hist.map(function(h, idx) {
      return '<div>' + (idx + 1) + '. <span class="mono">' + h.tanggal + '</span> — <strong>' + formatRp(h.nominal) + '</strong> (' + h.metode + ') ' + (h.catatan ? '• ' + h.catatan : '') + '</div>';
    }).join('')));
  document.getElementById('payReceivableModal').classList.add('open');
}

function executePayReceivableSubmit() {
  const recId = document.getElementById('payRecIdHidden').value;
  const nom = Math.max(0, Number(document.getElementById('payRecAmountInput').value) || 0);
  const method = document.getElementById('payRecMethodSelect').value;
  const note = document.getElementById('payRecNoteInput').value.trim() || 'Pembayaran Piutang';

  const r = appState.receivables.find(function(x) { return x.id === recId; });
  if (!r || nom <= 0) return;
  const payAmt = Math.min(Number(r.sisaPiutang) || 0, nom);
  const nowStr = formatDateTimeNow();

  r.sudahDibayar = (Number(r.sudahDibayar) || 0) + payAmt;
  r.sisaPiutang = Math.max(0, (Number(r.totalTagihan) || 0) - r.sudahDibayar);
  r.status = r.sisaPiutang <= 0 ? 'LUNAS' : 'CICILAN';
  if (!Array.isArray(r.riwayatCicilan)) r.riwayatCicilan = [];
  r.riwayatCicilan.push({ tanggal: nowStr, nominal: payAmt, metode: method, catatan: note });

  // Catat juga ke Pendataan Pembayaran Manual agar muncul di rekap mutasi & tersimpan di Supabase
  const paymentLogEntry = {
    idPg: 'PG-PIU-' + getTodayCompactStr() + '-' + String(appState.paymentGatewayLogs.length + 1).padStart(3, '0'),
    noNota: r.noNota + ' (Bayar Piutang)',
    waktu: nowStr,
    kodePelanggan: r.kodePelanggan,
    namaPelanggan: r.namaPelanggan,
    channel: method,
    provider: 'Pelunasan Piutang (' + r.id + ')',
    refNo: note,
    nominalTagihan: payAmt,
    biayaMdr: 0,
    nominalBersih: payAmt,
    status: method === 'Tunai' ? 'TERVERIFIKASI' : 'PENDING',
    namaSales: (appState.currentUser && appState.currentUser.namaLengkap) || 'Kasir'
  };
  appState.paymentGatewayLogs.unshift(paymentLogEntry);

  saveState();
  callGasBackend('saveCrudRecordV91', {
    type: 'RECEIVABLE',
    isEdit: true,
    record: r,
    paymentLog: paymentLogEntry,
    username: (appState.currentUser && appState.currentUser.username) || 'KASIR'
  }, function(res) {
    if (res && res.status === 'success') {
      addActivityLog('PAY_RECEIVABLE', r.id, 'Pembayaran piutang ' + r.namaPelanggan + ' sebesar ' + formatRp(payAmt) + ' (' + method + ')');
      closeModal('payReceivableModal');
      initGasCloudBootstrap();
      showToast('✅ Pembayaran piutang ' + formatRp(payAmt) + ' berhasil disimpan! Status: ' + r.status);
    } else {
      showToast('⚠️ ' + ((res && res.message) || 'Gagal menyimpan pembayaran piutang.'));
      initGasCloudBootstrap();
    }
  }, function() {
    showToast('⚠️ Koneksi terputus saat menyimpan pembayaran piutang.');
    initGasCloudBootstrap();
  });
}

function sendWaReceivableReminder(recId) {
  const r = appState.receivables.find(function(x) { return x.id === recId; });
  if (!r || !r.telepon) return;
  const msg = 'Halo Kak ' + r.namaPelanggan + ', ini pengingat ramah dari *' + (appState.settings.storeName || 'WISATA PARFUM') + '* mengenai tagihan nota *' + r.noNota + '* dengan sisa pembayaran sebesar *' + formatRp(r.sisaPiutang) + '* (Jatuh Tempo: ' + (r.jatuhTempo || '-') + '). Terima kasih 🙏✨';
  dispatchViaOfficialWaWeb(r.telepon, msg);
  showToast('Membuka pengingat piutang WhatsApp ke ' + r.namaPelanggan + '...');
}

function deleteReceivableRecord(id) {
  if (!isAdminOrOwner()) return;
  openConfirmModal('Hapus Data Piutang', 'Yakin ingin menghapus data piutang "' + id + '"?', function() {
    appState.receivables = appState.receivables.filter(function(x) { return x.id !== id; });
    saveState();
    callGasBackend('deleteCrudRecordV91', { type: 'RECEIVABLE', key: id, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
    renderReceivablesTable();
    renderSummaryDashboard();
    showToast('Data piutang ' + id + ' berhasil dihapus.');
  });
}

// --- REKAP PEMBAYARAN MANUAL DI MENU KEUANGAN ---
function renderFinManualPayTable() {
  ensureFinanceDefaults();
  const rows = getFilteredPaymentGatewayLogs();
  const badge = document.getElementById('countManualPayBadge');
  if (badge) badge.textContent = rows.length;
  const paged = paginateArray('finManualPay', rows, 15, 'finManualPayPagination', 'renderFinManualPayTable');
  const owner = isAdminOrOwner();
  const sumTotal = rows.reduce(function(acc, r) { return acc + (Number(r.nominalTagihan) || 0); }, 0);

  const tbody = document.getElementById('finManualPayTbody');
  if (tbody) {
    tbody.innerHTML = sanitizeKasirMarkup(paged.map(function(r, idx) {
      const isVerified = r.status === 'SETTLED' || r.status === 'TERVERIFIKASI' || r.status === 'LUNAS';
      const verBtn = owner ? ('<td><button type="button" class="btn btn-sm ' + (isVerified ? '' : 'btn-emerald') + '" onclick="toggleManualPayVerify(\'' + r.idPg + '\')">' + (isVerified ? '✅ Terverifikasi' : '☑️ Tandai Lunas') + '</button></td>') : '';
      return '<tr>' +
        '<td class="mono">' + (idx + 1) + '</td>' +
        '<td class="mono" style="font-weight:700;color:var(--primary);">' + r.idPg + '</td>' +
        '<td class="mono">' + r.noNota + '</td>' +
        '<td class="mono" style="font-size:11px;">' + r.waktu + '</td>' +
        '<td><strong>' + r.namaPelanggan + '</strong></td>' +
        '<td><span class="badge badge-pre">' + r.channel + '</span></td>' +
        '<td>' + r.provider + '</td>' +
        '<td class="mono">' + r.refNo + '</td>' +
        '<td class="mono" style="font-weight:800;">' + formatRp(r.nominalTagihan) + '</td>' +
        '<td><span class="badge ' + (isVerified ? 'badge-lau' : 'badge-gender') + '">' + (isVerified ? 'TERVERIFIKASI' : r.status) + '</span></td>' +
        verBtn +
      '</tr>';
    }).join(''));
  }
  const tfoot = document.getElementById('finManualPayTfoot');
  if (tfoot) {
    tfoot.innerHTML = sanitizeKasirMarkup('<tr><td colspan="8">GRAND TOTAL PENDATAAN PEMBAYARAN MANUAL (' + rows.length + ' Catatan)</td><td class="mono">' + formatRp(sumTotal) + '</td><td colspan="' + (owner ? 2 : 1) + '"></td></tr>');
  }
}

function toggleManualPayVerify(idPg) {
  if (!isAdminOrOwner()) return;
  const item = (appState.paymentGatewayLogs || []).find(function(x) { return x.idPg === idPg; });
  if (!item) return;
  item.status = (item.status === 'TERVERIFIKASI' || item.status === 'SETTLED') ? 'PENDING' : 'TERVERIFIKASI';
  saveState();
  callGasBackend('saveCrudRecordV91', { type: 'PAYMENT_MANUAL_VERIFY', record: { idPg: idPg, status: item.status, refNo: item.refNo }, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
  renderFinManualPayTable();
  renderPaymentGatewayModule();
  showToast('Status verifikasi pembayaran ' + idPg + ' diubah menjadi ' + item.status);
}

// ============================================================================
// ENGINE FILTER PENCARIAN TANGGAL, BULAN & TAHUN + PAYMENT GATEWAY & QRIS DINAMIS
// ============================================================================
function extractDatePartsFromRecord(dateStr) {
  if (!dateStr) return null;
  const s = String(dateStr).trim();
  // Format 1: DD/MM/YYYY atau DD/MM/YYYY HH:mm:ss
  const m1 = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (m1) {
    return {
      day: String(m1[1]).padStart(2, '0'),
      month: String(m1[2]).padStart(2, '0'),
      year: String(m1[3])
    };
  }
  // Format 2: YYYY-MM-DD
  const m2 = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m2) {
    return {
      day: String(m2[3]).padStart(2, '0'),
      month: String(m2[2]).padStart(2, '0'),
      year: String(m2[1])
    };
  }
  return null;
}

function matchesDateMonthYearFilter(recordDateStr, filterDateFromIso, filterMonth, filterYear, filterDateToIso) {
  const fFrom = (filterDateFromIso || '').trim();
  const fTo = (filterDateToIso || '').trim();
  const hasFrom = Boolean(fFrom !== '');
  const hasTo = Boolean(fTo !== '');
  const hasMonth = Boolean(filterMonth && filterMonth !== 'ALL');
  const hasYear = Boolean(filterYear && filterYear !== 'ALL');
  if (!hasFrom && !hasTo && !hasMonth && !hasYear) return true;

  const parts = extractDatePartsFromRecord(recordDateStr);
  if (!parts) return false;

  const recIso = parts.year + '-' + parts.month + '-' + parts.day;
  if (hasFrom && hasTo) {
    const minIso = fFrom <= fTo ? fFrom : fTo;
    const maxIso = fFrom <= fTo ? fTo : fFrom;
    if (recIso < minIso || recIso > maxIso) return false;
  } else if (hasFrom) {
    if (recIso !== fFrom) return false;
  } else if (hasTo) {
    if (recIso > fTo) return false;
  }

  if (hasMonth && parts.month !== filterMonth) return false;
  if (hasYear && parts.year !== filterYear) return false;
  return true;
}

function resetPeriodFilter(prefix) {
  const mapIds = {
    trx: ['trxFilterDate', 'trxFilterDateEnd', 'trxFilterMonth', 'trxFilterYear', 'trxFilterSearch', 'trxFilterMethod', 'trxFilterSales'],
    arc: ['arcFilterDate', 'arcFilterDateEnd', 'arcFilterMonth', 'arcFilterYear', 'archiveSearchInput', 'archiveBatchSelect'],
    cust: ['custFilterDate', 'custFilterDateEnd', 'custFilterMonth', 'custFilterYear', 'custSearchInput'],
    sum: ['sumFilterDate', 'sumFilterDateEnd', 'sumFilterMonth', 'sumFilterYear', 'sumSearchInput', 'sumCatFilter', 'sumMethodFilter', 'sumSalesFilter'],
    pdf: ['pdfFilterDate', 'pdfFilterDateEnd', 'pdfFilterMonth', 'pdfFilterYear', 'pdfQuickSearch'],
    pg: ['pgFilterDate', 'pgFilterDateEnd', 'pgFilterMonth', 'pgFilterYear', 'pgFilterSearch', 'pgFilterChannel'],
    exp: ['expFilterDate', 'expFilterDateEnd', 'expFilterMonth', 'expFilterYear', 'expFilterSearch', 'expFilterCategory'],
    rec: ['recFilterDate', 'recFilterDateEnd', 'recFilterMonth', 'recFilterYear', 'recFilterSearch', 'recFilterStatus']
  };
  const list = mapIds[prefix] || [];
  list.forEach(function(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.tagName === 'SELECT') el.value = 'ALL';
    else el.value = '';
  });
  if (prefix === 'trx') renderTransactionHistoryTable();
  else if (prefix === 'arc') renderArchiveTable();
  else if (prefix === 'cust') renderCustomersTable();
  else if (prefix === 'sum') renderSummaryDashboard();
  else if (prefix === 'pdf') renderPdfSheetContent();
  else if (prefix === 'pg') renderPaymentGatewayModule();
  else if (prefix === 'exp') renderExpensesTable();
  else if (prefix === 'rec') renderReceivablesTable();
  showToast('Filter pencarian tanggal, bulan & tahun telah direset.');
}

function syncActivePeriodFilterToPdfModal(sourceType) {
  let srcPrefix = '';
  if (sourceType === 'SUMMARY' || sourceType === 'DAILY_CLOSINGS') srcPrefix = 'sum';
  else if (sourceType === 'TRANSACTIONS') srcPrefix = 'trx';
  else if (sourceType === 'ARCHIVES') srcPrefix = 'arc';
  else if (sourceType === 'CUSTOMERS') srcPrefix = 'cust';
  else if (sourceType === 'PAYMENT_GATEWAY') srcPrefix = 'pg';
  else if (sourceType === 'OPERATIONAL_EXPENSES') srcPrefix = 'exp';
  else if (sourceType === 'RECEIVABLES') srcPrefix = 'rec';

  const pDate = document.getElementById('pdfFilterDate');
  const pDateEnd = document.getElementById('pdfFilterDateEnd');
  const pMonth = document.getElementById('pdfFilterMonth');
  const pYear = document.getElementById('pdfFilterYear');
  if (!pDate || !pMonth || !pYear) return;

  if (srcPrefix) {
    const sDate = document.getElementById(srcPrefix + 'FilterDate');
    const sDateEnd = document.getElementById(srcPrefix + 'FilterDateEnd');
    const sMonth = document.getElementById(srcPrefix + 'FilterMonth');
    const sYear = document.getElementById(srcPrefix + 'FilterYear');
    pDate.value = sDate ? sDate.value : '';
    if (pDateEnd) pDateEnd.value = sDateEnd ? sDateEnd.value : '';
    pMonth.value = sMonth ? sMonth.value : 'ALL';
    pYear.value = sYear ? sYear.value : 'ALL';
  } else {
    pDate.value = '';
    if (pDateEnd) pDateEnd.value = '';
    pMonth.value = 'ALL';
    pYear.value = 'ALL';
  }
}

function ensurePaymentGatewayDefaults() {
  if (!appState.settings.paymentGateway) {
    appState.settings.paymentGateway = {
      providerMode: 'STANDALONE_QRIS',
      merchantName: 'WISATA PARFUM',
      nmid: '',
      mdrPct: 0.7,
      staticQrisPayload: '',
      customQrisImageDataUrl: '',
      bankAccounts: '',
      ewalletAccount: '085692009910 (GoPay / DANA / OVO / ShopeePay a.n Wisata Parfum)',
      useUniqueCode: false,
      autoSettleOnSave: true,
      apiMerchantId: '',
      apiClientKey: '',
      apiServerKey: ''
    };
  }
  if (!Array.isArray(appState.paymentGatewayLogs)) {
    appState.paymentGatewayLogs = [];
  }
}

function generateNextPgRefCode(payMethod) {
  const prefix = payMethod === 'QRIS' ? 'QRIS' : (payMethod === 'Transfer Bank' ? 'TRF' : (payMethod === 'E-Wallet' ? 'EWL' : (payMethod === 'EDC / Debit' ? 'EDC' : 'CASH')));
  const seq = String((appState.paymentGatewayLogs ? appState.paymentGatewayLogs.length : 0) + 1).padStart(4, '0');
  return prefix + '-' + getTodayCompactStr() + '-' + seq;
}

function onPosPayMethodChange() {
  ensurePaymentGatewayDefaults();
  const method = document.getElementById('posPayMethod').value;
  if (method === 'Piutang') {
    document.getElementById('posCashReceived').value = 0;
  }
  recalcPosCart(method !== 'Piutang');
  const inlineBox = document.getElementById('posInlinePgBox');
  const titleEl = document.getElementById('posInlinePgTitle');
  const refInput = document.getElementById('posPgRefInput');
  const dueWrap = document.getElementById('posPiutangDueWrap');
  const dueInput = document.getElementById('posPiutangDueDate');
  if (!inlineBox) return;

  if (method === 'Tunai') {
    inlineBox.style.display = 'none';
    if (dueWrap) dueWrap.style.display = 'none';
  } else {
    inlineBox.style.display = 'block';
    if (titleEl) titleEl.textContent = method === 'Piutang' ? '📋 Pendataan Piutang / Tempo Pelanggan' : ('💳 Pendataan Manual: ' + method);
    if (refInput && (!refInput.value || /^(CASH|QRIS|TRF|EWL|EDC|PIU)-\d{8}-/.test(refInput.value.trim()))) {
      refInput.value = generateNextPgRefCode(method);
    }
    if (dueWrap) {
      dueWrap.style.display = method === 'Piutang' ? 'block' : 'none';
      if (method === 'Piutang' && dueInput && !dueInput.value) {
        const d = new Date(Date.now() + 14 * 86400000);
        dueInput.value = d.toISOString().slice(0, 10);
      }
    }
  }
}

function computeCrc16Ccitt(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      } else {
        crc = (crc << 1) & 0xFFFF;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function buildDynamicQrisEmvcoPayload(staticPayload, amountRp) {
  let base = String(staticPayload || '').trim();
  if (!base || base.indexOf('000201') !== 0) {
    throw new Error('QRIS resmi belum dikonfigurasi.');
  }
  // Hapus CRC lama (6304XXXX) jika ada
  const crcIdx = base.lastIndexOf('6304');
  if (crcIdx !== -1 && crcIdx >= base.length - 8) {
    base = base.slice(0, crcIdx);
  }
  // Ubah tipe QRIS dari Statis (010211) menjadi Dinamis (010212)
  base = base.replace('010211', '010212');

  const amtNum = Math.max(0, Math.round(Number(amountRp) || 0));
  if (amtNum > 0) {
    const amtStr = String(amtNum);
    const tag54 = '54' + String(amtStr.length).padStart(2, '0') + amtStr;
    // Hapus tag 54 lama jika sudah ada sebelum 5802ID
    base = base.replace(/54\d{2}\d+(?=5802ID)/, '');
    const countryIdx = base.indexOf('5802ID');
    if (countryIdx !== -1) {
      base = base.slice(0, countryIdx) + tag54 + base.slice(countryIdx);
    } else {
      base = base + tag54;
    }
  }
  const withCrcPrefix = base + '6304';
  return withCrcPrefix + computeCrc16Ccitt(withCrcPrefix);
}


function openPosQrisGatewayModal(isSimulation) {
  ensurePaymentGatewayDefaults();
  const pgCfg = appState.settings.paymentGateway;
  const subtotal = posCart.reduce(function(s, i) { return s + i.subtotal; }, 0);
  const discount = Math.min(subtotal, Math.max(0, Number(document.getElementById('posDiscountInput').value) || 0));
  let grandTotal = Math.max(0, subtotal - discount);
  if (isSimulation && grandTotal === 0) {
    grandTotal = 150000;
  }
  if (pgCfg.useUniqueCode && grandTotal > 0) {
    const uniq = ((appState.paymentGatewayLogs.length + 1) % 89) + 11;
    grandTotal += uniq;
  }

  const method = isSimulation ? 'QRIS' : (document.getElementById('posPayMethod').value || 'QRIS');
  const refCode = (document.getElementById('posPgRefInput') && document.getElementById('posPgRefInput').value.trim()) || generateNextPgRefCode(method);

  document.getElementById('qrisCardMerchantName').textContent = pgCfg.merchantName || 'WISATA PARFUM';
  document.getElementById('qrisCardNmid').textContent = 'NMID: ' + (pgCfg.nmid || '');
  document.getElementById('qrisCardAmountText').textContent = formatRp(grandTotal);
  document.getElementById('qrisCardRefText').textContent = 'Ref: ' + refCode + ' (' + method + ')';
  document.getElementById('qrisModalRefInput').value = refCode;

  const graphicBox = document.getElementById('qrisDynamicGraphicBox');
  const emvBadge = document.getElementById('qrisEmvcoStatusBadge');
  graphicBox.innerHTML = sanitizeKasirMarkup('');
  if (pgCfg.customQrisImageDataUrl) {
    graphicBox.innerHTML = sanitizeKasirMarkup('<img src="' + pgCfg.customQrisImageDataUrl + '" alt="QRIS Toko" style="width:200px;height:200px;object-fit:contain;">');
    if (emvBadge) emvBadge.textContent = '🖼️ Menampilkan Gambar QRIS Resmi Toko';
  } else if (pgCfg.staticQrisPayload && typeof QRCode !== 'undefined') {
    try {
      const dynamicEmvPayload = buildDynamicQrisEmvcoPayload(pgCfg.staticQrisPayload, grandTotal);
      new QRCode(graphicBox, {
        text: dynamicEmvPayload,
        width: 196,
        height: 196,
        colorDark: '#0F172A',
        colorLight: '#FFFFFF',
        correctLevel: QRCode.CorrectLevel.M
      });
      if (emvBadge) emvBadge.textContent = 'QR dari pengaturan toko. Konfirmasi pembayaran secara manual.';
    } catch (qrErr) {
      graphicBox.textContent = 'QRIS belum tersedia.';
      if (emvBadge) emvBadge.textContent = 'Periksa konfigurasi QRIS toko.';
    }
  } else {
    graphicBox.textContent = 'QRIS belum tersedia.';
    if (emvBadge) emvBadge.textContent = 'Atur QRIS resmi di menu Pemilik.';
  }

  const infoBox = document.getElementById('qrisBankTransferInfoBox');
  infoBox.innerHTML = sanitizeKasirMarkup('<div><strong>🏦 Rekening VA / Transfer:</strong> ' + (pgCfg.bankAccounts || '-') + '</div>' +
                      '<div style="margin-top:4px;"><strong>📲 E-Wallet Toko:</strong> ' + (pgCfg.ewalletAccount || '085692009910') + '</div>');

  document.getElementById('posQrisGatewayModal').classList.add('open');
}

function confirmPosPaymentGatewaySettled() {
  const refVal = (document.getElementById('qrisModalRefInput').value || '').trim();
  const statusVal = document.getElementById('qrisModalStatusSelect').value;
  const posRefEl = document.getElementById('posPgRefInput');
  if (posRefEl && refVal) posRefEl.value = refVal;
  const badgeEl = document.getElementById('posInlinePgStatusBadge');
  if (badgeEl) {
    badgeEl.textContent = statusVal === 'SETTLED' ? '✅ TERVERIFIKASI LUNAS' : '⏳ PENDING';
  }
  closeModal('posQrisGatewayModal');
  showToast('Pembayaran Payment Gateway (' + (refVal || 'QRIS') + ') dikonfirmasi ' + statusVal + '!');
}

function handleUploadCustomQrisImage(e) {
  if (!isOwnerLoggedIn()) return;
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(evt) {
    const img = new Image();
    img.onload = function() {
      const maxDim = 480;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
      ensurePaymentGatewayDefaults();
      appState.settings.paymentGateway.customQrisImageDataUrl = compressedDataUrl;
      saveState();
      callGasBackend('saveAppSettingsV91', {
        settings: appState.settings,
        username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh'
      }, function(res) {
        if (res && res.status === 'success') {
          showToast('✅ Gambar QRIS resmi toko dikompresi & tersimpan ke cloud!');
        } else {
          showToast('⚠️ Gambar QRIS gagal disimpan ke cloud.');
        }
      });
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

function clearCustomQrisImage() {
  if (!isOwnerLoggedIn()) return;
  ensurePaymentGatewayDefaults();
  appState.settings.paymentGateway.customQrisImageDataUrl = '';
  saveState();
  callGasBackend('saveAppSettingsV91', {
    settings: appState.settings,
    username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh'
  });
  showToast('Gambar QRIS direset ke Generator QRIS Dinamis EMVCo.');
}

function savePaymentGatewaySettingsOwner() {
  if (!isOwnerLoggedIn()) return;
  ensurePaymentGatewayDefaults();
  const pg = appState.settings.paymentGateway;
  pg.providerMode = document.getElementById('pgSetProviderMode').value;
  pg.merchantName = document.getElementById('pgSetMerchantName').value.trim() || 'WISATA PARFUM';
  pg.nmid = document.getElementById('pgSetNmid').value.trim() || '';
  pg.mdrPct = Math.max(0, Number(document.getElementById('pgSetMdrPct').value) || 0);
  pg.staticQrisPayload = document.getElementById('pgSetStaticPayload').value.trim();
  pg.bankAccounts = document.getElementById('pgSetBankAccounts').value.trim();
  pg.ewalletAccount = document.getElementById('pgSetEwalletAccount').value.trim();
  pg.useUniqueCode = Boolean(document.getElementById('chkPgUseUniqueCode').checked);
  pg.autoSettleOnSave = Boolean(document.getElementById('chkPgAutoSettle').checked);
  pg.apiMerchantId = document.getElementById('pgSetApiMerchantId').value.trim();
  pg.apiClientKey = document.getElementById('pgSetApiClientKey').value.trim();
  pg.apiServerKey = document.getElementById('pgSetApiServerKey').value.trim();

  saveState();
  callGasBackend('saveAppSettingsV91', {
    settings: appState.settings,
    username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh'
  });
  addActivityLog('UPDATE_PAYMENT_GATEWAY', pg.providerMode, 'Pemilik memperbarui pengaturan Payment Gateway (' + pg.merchantName + ')');
  renderPaymentGatewayModule();
  showToast('Pengaturan Payment Gateway & QRIS berhasil disimpan!');
}

function getFilteredPaymentGatewayLogs() {
  ensurePaymentGatewayDefaults();
  // Sinkronkan juga dari transaksi apabila ada transaksi lama yang belum masuk log PG
  const existingNotas = new Set(appState.paymentGatewayLogs.map(function(l) { return l.noNota; }));
  appState.transactions.concat(appState.archives || []).forEach(function(t, idx) {
    if (!existingNotas.has(t.noNota)) {
      const isNonCash = t.metodeBayar !== 'Tunai';
      const mdr = isNonCash ? Math.round((Number(t.totalBayar) || 0) * ((Number(appState.settings.paymentGateway.mdrPct) || 0.7) / 100)) : 0;
      appState.paymentGatewayLogs.push({
        idPg: t.pgId || ('PG-AUTO-' + String(idx + 1).padStart(4, '0')),
        noNota: t.noNota,
        waktu: t.waktu,
        kodePelanggan: t.kodePelanggan || 'UMUM',
        namaPelanggan: t.namaPelanggan || 'Pelanggan Umum',
        channel: t.metodeBayar || 'Tunai',
        provider: isNonCash ? 'QRIS & Gateway Wisata Parfum' : 'Kasir POS Tunai',
        refNo: t.pgRefNo || ('REF-' + t.noNota),
        nominalTagihan: Number(t.totalBayar) || 0,
        biayaMdr: mdr,
        nominalBersih: (Number(t.totalBayar) || 0) - mdr,
        status: t.pgStatus || 'SETTLED',
        namaSales: t.namaSales || 'Kasir'
      });
    }
  });

  const q = document.getElementById('pgFilterSearch') ? (document.getElementById('pgFilterSearch').value || '').trim().toLowerCase() : '';
  const fDate = document.getElementById('pgFilterDate') ? document.getElementById('pgFilterDate').value : '';
  const fDateEnd = document.getElementById('pgFilterDateEnd') ? document.getElementById('pgFilterDateEnd').value : '';
  const fMonth = document.getElementById('pgFilterMonth') ? document.getElementById('pgFilterMonth').value : 'ALL';
  const fYear = document.getElementById('pgFilterYear') ? document.getElementById('pgFilterYear').value : 'ALL';
  const fChan = document.getElementById('pgFilterChannel') ? document.getElementById('pgFilterChannel').value : 'ALL';

  return appState.paymentGatewayLogs.filter(function(item) {
    if (fChan !== 'ALL' && item.channel !== fChan) return false;
    if (!matchesDateMonthYearFilter(item.waktu, fDate, fMonth, fYear, fDateEnd)) return false;
    if (q) {
      const hay = (item.idPg + ' ' + item.noNota + ' ' + item.namaPelanggan + ' ' + item.channel + ' ' + item.provider + ' ' + item.refNo).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderPaymentGatewayModule() {
  if (!isAdminOrOwner()) return;
  ensurePaymentGatewayDefaults();
  const pg = appState.settings.paymentGateway;

  const modeEl = document.getElementById('pgSetProviderMode');
  if (modeEl) {
    modeEl.value = pg.providerMode || 'STANDALONE_QRIS';
    document.getElementById('pgSetMerchantName').value = pg.merchantName || 'WISATA PARFUM';
    document.getElementById('pgSetNmid').value = pg.nmid || '';
    document.getElementById('pgSetMdrPct').value = pg.mdrPct !== undefined ? pg.mdrPct : 0.7;
    document.getElementById('pgSetStaticPayload').value = pg.staticQrisPayload || '';
    document.getElementById('pgSetBankAccounts').value = pg.bankAccounts || '';
    document.getElementById('pgSetEwalletAccount').value = pg.ewalletAccount || '085692009910';
    document.getElementById('chkPgUseUniqueCode').checked = Boolean(pg.useUniqueCode);
    document.getElementById('chkPgAutoSettle').checked = pg.autoSettleOnSave !== false;
    document.getElementById('pgSetApiMerchantId').value = pg.apiMerchantId || '';
    document.getElementById('pgSetApiClientKey').value = pg.apiClientKey || '';
    document.getElementById('pgSetApiServerKey').value = pg.apiServerKey || '';
  }

  const rows = getFilteredPaymentGatewayLogs();
  let sumGross = 0, sumMdr = 0, sumNet = 0, nonCashTotal = 0, nonCashCount = 0;

  const tbody = document.getElementById('pgLogsTbody');
  if (tbody) {
    const pagedPg = paginateArray('pgLogs', rows, 15, 'pgPagination', 'renderPaymentGatewayModule');
    tbody.innerHTML = sanitizeKasirMarkup(pagedPg.map(function(r, idx) {
      const gross = Number(r.nominalTagihan) || 0;
      const mdr = Number(r.biayaMdr) || 0;
      const net = Number(r.nominalBersih) || (gross - mdr);
      sumGross += gross;
      sumMdr += mdr;
      sumNet += net;
      if (r.channel !== 'Tunai') {
        nonCashTotal += gross;
        nonCashCount += 1;
      }
      return '<tr>' +
        '<td class="mono">' + (idx + 1) + '</td>' +
        '<td class="mono" style="font-weight:800;color:var(--primary);">' + r.idPg + '</td>' +
        '<td class="mono" style="font-weight:700;">' + r.noNota + '</td>' +
        '<td class="mono" style="font-size:11.5px;">' + r.waktu + '</td>' +
        '<td><strong>' + r.namaPelanggan + '</strong></td>' +
        '<td><span class="badge ' + (r.channel === 'QRIS' ? 'badge-pre' : 'badge-cls') + '">' + r.channel + '</span></td>' +
        '<td>' + r.provider + '</td>' +
        '<td class="mono">' + r.refNo + '</td>' +
        '<td class="mono" style="font-weight:700;">' + formatRp(gross) + '</td>' +
        '<td class="mono" style="color:var(--accent);">' + formatRp(mdr) + '</td>' +
        '<td class="mono" style="font-weight:800;color:#10B981;">' + formatRp(net) + '</td>' +
        '<td><span class="badge badge-lau">' + r.status + '</span></td>' +
        '<td><button type="button" class="btn btn-sm" onclick="openPostSaveReceiptModal(\'' + r.noNota + '\')">🧾 Lihat Nota</button></td>' +
      '</tr>';
    }).join(''));
  }

  const tfoot = document.getElementById('pgLogsTfoot');
  if (tfoot) {
    tfoot.innerHTML = sanitizeKasirMarkup('<tr>' +
      '<td colspan="8">GRAND TOTAL REKONSILIASI PAYMENT GATEWAY (' + rows.length + ' Transaksi Terfilter)</td>' +
      '<td class="mono">' + formatRp(sumGross) + '</td>' +
      '<td class="mono">' + formatRp(sumMdr) + '</td>' +
      '<td class="mono">' + formatRp(sumNet) + '</td>' +
      '<td colspan="2"></td>' +
    '</tr>');
  }

  if (document.getElementById('kpiPgTotalGross')) {
    document.getElementById('kpiPgTotalGross').textContent = formatRp(sumGross);
    document.getElementById('kpiPgTotalCountSub').textContent = rows.length + ' Transaksi Tercatat';
    document.getElementById('kpiPgNonCashTotal').textContent = formatRp(nonCashTotal);
    document.getElementById('kpiPgNonCashCountSub').textContent = nonCashCount + ' Transaksi Non-Tunai (QRIS/VA/E-Wallet/EDC)';
    document.getElementById('kpiPgTotalMdr').textContent = formatRp(sumMdr);
    document.getElementById('kpiPgMdrRateSub').textContent = 'Tarif MDR Aktif: ' + pg.mdrPct + '%';
    document.getElementById('kpiPgTotalNet').textContent = formatRp(sumNet);
  }
}

// ============================================================================
// MENU KHUSUS PEMILIK: LOGIN EMAIL & PEMINDAI QR WEB WHATSAPP (RINGAN & AMAN)
// ============================================================================
let waQrCountdownInterval = null;
let waQrSecondsLeft = 60;

function ensureIntegrationDefaults() {
  if (!appState.settings.integration) {
    appState.settings.integration = {
      emailLoggedIn: false,
      emailAuthMode: 'GAS_NATIVE',
      emailPasskey: '',
      emailQuota: 100,
      waLinked: false,
      waDeviceName: 'Chrome POS Wisata Parfum (085692009910)',
      waSessionId: '',
      waGatewayUrl: '',
      waGatewayToken: '',
      autoSendEmailOnSave: false,
      autoSendWaOnSave: false,
      autoCcOwnerEmail: true
    };
  }
  if (!Array.isArray(appState.settings.autoDispatchLogs)) {
    appState.settings.autoDispatchLogs = [];
  }
}

function generateLightweightWaQrSvg(seedText) {
  // Generator SVG QR Code deterministik ultra-ringan (0 KB library eksternal)
  const size = 21;
  let hash = 2166136261;
  const str = String(seedText || 'WA-POS-WISATAPARFUM');
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let rects = '';
  const isFinder = function(r, c) {
    if (r < 7 && c < 7) return true;
    if (r < 7 && c >= size - 7) return true;
    if (r >= size - 7 && c < 7) return true;
    return false;
  };
  const drawFinder = function(ox, oy) {
    return '<rect x="' + (ox * 6 + 4) + '" y="' + (oy * 6 + 4) + '" width="42" height="42" rx="4" fill="none" stroke="#0F172A" stroke-width="5"/>' +
           '<rect x="' + ((ox + 2) * 6 + 4) + '" y="' + ((oy + 2) * 6 + 4) + '" width="18" height="18" rx="2" fill="#059669"/>';
  };
  rects += drawFinder(0, 0) + drawFinder(size - 7, 0) + drawFinder(0, size - 7);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) continue;
      if (r >= 8 && r <= 12 && c >= 8 && c <= 12) continue;
      const bit = ((hash >>> ((r * size + c) % 24)) ^ (r * 13 + c * 7)) & 1;
      if (bit === 1) {
        rects += '<rect x="' + (c * 6 + 4) + '" y="' + (r * 6 + 4) + '" width="5.2" height="5.2" rx="1" fill="#0F172A"/>';
      }
    }
  }
  const centerBadge = '<rect x="52" y="52" width="30" height="30" rx="7" fill="#059669" stroke="#FFFFFF" stroke-width="2"/>' +
                      '<text x="67" y="71" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-weight="800" font-size="11">WA</text>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 134 134" width="138" height="138">' +
         '<rect width="134" height="134" rx="8" fill="#FFFFFF"/>' + rects + centerBadge + '</svg>';
}

let waOfficialPopupRef = null;
let waLiveCaptureStream = null;
let waCustomBarcodeDataUrl = '';

function openOfficialWaWebDockedScanner() {
  if (!isOwnerLoggedIn()) return;
  const w = 520;
  const h = 720;
  const left = Math.max(0, (window.screen.availWidth || 1280) - w - 20);
  const top = 40;
  const features = 'width=' + w + ',height=' + h + ',left=' + left + ',top=' + top + ',menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes';
  waOfficialPopupRef = window.open('https://web.whatsapp.com/', 'v91OfficialWhatsAppWebWindow', features);
  const timerEl = document.getElementById('waQrTimerText');
  if (timerEl) {
    timerEl.textContent = 'Jendela Resmi Aktif';
  }
  showToast('Membuka jendela resmi https://web.whatsapp.com/ untuk pengambilan barcode login perangkat...');
}

function captureOfficialWaQrLive() {
  if (!isOwnerLoggedIn()) return;
  const videoEl = document.getElementById('waLiveScreenVideo');
  const svgContainer = document.getElementById('waQrSvgContainer');
  const timerEl = document.getElementById('waQrTimerText');

  if (waLiveCaptureStream) {
    try {
      waLiveCaptureStream.getTracks().forEach(function(t) { t.stop(); });
    } catch (e) {}
    waLiveCaptureStream = null;
    if (videoEl) videoEl.style.display = 'none';
    if (svgContainer) svgContainer.style.display = 'flex';
    if (timerEl) timerEl.textContent = 'Live QR Dihentikan';
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    openOfficialWaWebDockedScanner();
    showToast('Browser Anda membatasi tangkapan layar di dalam frame; silakan pindai barcode langsung pada jendela resmi web.whatsapp.com yang terbuka.');
    return;
  }

  navigator.mediaDevices.getDisplayMedia({
    video: { cursor: 'never' },
    audio: false
  }).then(function(stream) {
    waLiveCaptureStream = stream;
    if (svgContainer) svgContainer.style.display = 'none';
    if (videoEl) {
      videoEl.srcObject = stream;
      videoEl.style.display = 'block';
    }
    if (timerEl) {
      timerEl.textContent = '🔴 LIVE WEB.WHATSAPP.COM';
    }
    stream.getVideoTracks()[0].addEventListener('ended', function() {
      waLiveCaptureStream = null;
      if (videoEl) videoEl.style.display = 'none';
      if (svgContainer) svgContainer.style.display = 'flex';
      if (timerEl) timerEl.textContent = 'Sesi Resmi Siap';
    });
    showToast('Live Barcode dari https://web.whatsapp.com/ berhasil ditampilkan di panel!');
  }).catch(function() {
    openOfficialWaWebDockedScanner();
    showToast('Gunakan jendela pendamping resmi https://web.whatsapp.com/ atau tekan Ctrl+V setelah menyalin screenshot barcode.');
  });
}

function pasteOfficialWaQrClipboard() {
  if (!isOwnerLoggedIn()) return;
  if (navigator.clipboard && navigator.clipboard.read) {
    navigator.clipboard.read().then(function(items) {
      let foundImg = false;
      items.forEach(function(item) {
        item.types.forEach(function(type) {
          if (type.indexOf('image/') === 0) {
            foundImg = true;
            item.getType(type).then(function(blob) {
              const reader = new FileReader();
              reader.onload = function(evt) {
                waCustomBarcodeDataUrl = evt.target.result;
                renderWaEmailIntegrationPanel();
                showToast('Gambar Barcode Resmi dari web.whatsapp.com berhasil ditempel ke panel!');
              };
              reader.readAsDataURL(blob);
            });
          }
        });
      });
      if (!foundImg) {
        showToast('Tidak ada gambar di clipboard. Ambil screenshot barcode di web.whatsapp.com (Win+Shift+S) lalu klik Tempel QR.');
      }
    }).catch(function() {
      showToast('Tekan langsung Ctrl+V pada keyboard Anda setelah menyalin screenshot barcode resmi dari web.whatsapp.com.');
    });
  } else {
    showToast('Tekan langsung Ctrl+V pada keyboard Anda setelah menyalin screenshot barcode resmi dari web.whatsapp.com.');
  }
}

window.addEventListener('paste', function(e) {
  if (currentActiveTab !== 'waemail' || !isOwnerLoggedIn()) return;
  const items = (e.clipboardData || (e.originalEvent && e.originalEvent.clipboardData) || {}).items;
  if (!items) return;
  for (let i = 0; i < items.length; i++) {
    if (items[i].type && items[i].type.indexOf('image/') === 0) {
      const blob = items[i].getAsFile();
      const reader = new FileReader();
      reader.onload = function(evt) {
        waCustomBarcodeDataUrl = evt.target.result;
        renderWaEmailIntegrationPanel();
        showToast('Barcode resmi web.whatsapp.com berhasil ditampilkan dari clipboard!');
      };
      reader.readAsDataURL(blob);
      break;
    }
  }
});

function onWaDispatchModeChange() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  const modeSel = document.getElementById('waDispatchChannelMode');
  if (modeSel) {
    appState.settings.integration.waDispatchMode = modeSel.value;
    saveState();
  }
}

function dispatchViaOfficialWaWeb(phone, message) {
  let cleanPhone = normalizeWaPhoneV91(phone);
  if (!cleanPhone || cleanPhone.length < 9) cleanPhone = '6285692009910';

  ensureIntegrationDefaults();
  const mode = appState.settings.integration.waDispatchMode || 'WA_ME';
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  const encodedText = encodeURIComponent(message || '');
  const waMeUrl = 'https://wa.me/' + cleanPhone + '?text=' + encodedText;

  if (isMobile || mode === 'WA_ME') {
    const win = window.open(waMeUrl, '_blank', 'noopener,noreferrer');
    if (!win) {
      const a = document.createElement('a');
      a.href = waMeUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return waMeUrl;
  }

  const officialUrl = 'https://web.whatsapp.com/send?phone=' + encodeURIComponent(cleanPhone) + '&text=' + encodedText;
  waOfficialPopupRef = window.open(officialUrl, 'v91OfficialWhatsAppWebWindow');
  if (!waOfficialPopupRef) {
    window.open(waMeUrl, '_blank', 'noopener,noreferrer');
  }
  return officialUrl;
}

function renderWaEmailIntegrationPanel() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  const integ = appState.settings.integration;

  const chkEmail = document.getElementById('chkAutoEmailPos');
  const chkWa = document.getElementById('chkAutoWaPos');
  const chkCc = document.getElementById('chkAutoCcOwner');
  if (chkEmail) chkEmail.checked = Boolean(integ.autoSendEmailOnSave);
  if (chkWa) chkWa.checked = Boolean(integ.autoSendWaOnSave);
  if (chkCc) chkCc.checked = Boolean(integ.autoCcOwnerEmail);

  const emailAddrEl = document.getElementById('loginEmailAddrInput');
  const emailNameEl = document.getElementById('loginEmailNameInput');
  const emailModeEl = document.getElementById('loginEmailModeSelect');
  const emailPassEl = document.getElementById('loginEmailPassInput');
  if (emailAddrEl) emailAddrEl.value = appState.settings.emailSender || 'wisataparfum10@gmail.com';
  if (emailNameEl) emailNameEl.value = appState.settings.emailSenderName || 'Wisata Parfum';
  if (emailModeEl) emailModeEl.value = integ.emailAuthMode || 'APP_PASSWORD';
  if (emailPassEl) emailPassEl.value = integ.emailPasskey || '';

  const quotaEl = document.getElementById('loginEmailQuotaBadge');
  if (quotaEl) quotaEl.textContent = 'Kuota: ' + (integ.emailQuota || 500) + '/hari';

  const badgeEmail = document.getElementById('badgeEmailSessionStatus');
  const infoEmail = document.getElementById('emailLoginInfoBox');
  if (badgeEmail) {
    badgeEmail.className = integ.emailLoggedIn ? 'badge badge-lau' : 'badge badge-gender';
    badgeEmail.textContent = integ.emailLoggedIn
      ? ('✅ Email Aktif: ' + (appState.settings.emailSender || 'wisataparfum10@gmail.com'))
      : '🔒 Email: Belum Terhubung';
  }
  if (infoEmail) {
    infoEmail.innerHTML = sanitizeKasirMarkup(integ.emailLoggedIn
      ? ('✅ Status Sesi: <strong>Terautentikasi Aktif</strong> pada <code>' + (appState.settings.emailSender || 'wisataparfum10@gmail.com') + '</code> (' + (integ.emailAuthMode === 'GAS_NATIVE' ? 'Kredensial SMTP Server' : 'App Password SMTP') + '). Pengiriman otomatis siap berjalan.')
      : '⚠️ Status Sesi: <strong>Terputus / Belum Terhubung</strong>. Masukkan alamat email & klik <em>"Login & Hubungkan Email"</em> untuk mengaktifkan pengiriman otomatis.');
  }

  const waPhoneEl = document.getElementById('loginWaPhoneInput');
  const waUrlEl = document.getElementById('waGatewayUrlInput');
  const waTokEl = document.getElementById('waGatewayTokenInput');
  if (waPhoneEl) waPhoneEl.value = appState.settings.waPhone || '085692009910';
  if (waUrlEl) waUrlEl.value = integ.waGatewayUrl || '';
  if (waTokEl) waTokEl.value = integ.waGatewayToken || '';

  const badgeWa = document.getElementById('badgeWaSessionStatus');
  const waStatusBox = document.getElementById('waScannerStatusBox');
  if (badgeWa) {
    badgeWa.className = integ.waLinked ? 'badge badge-pre' : 'badge badge-gender';
    badgeWa.textContent = integ.waLinked
      ? ('✅ WA Web Tertaut: ' + (appState.settings.waPhone || '085692009910'))
      : '📷 WA Web: Menunggu Scan QR';
  }
  if (waStatusBox) {
    waStatusBox.innerHTML = sanitizeKasirMarkup(integ.waLinked
      ? ('📱 <strong>Perangkat Tertaut:</strong> ' + (integ.waDeviceName || 'Kasir Web Wisata Parfum') + ' • Sesi <code>' + (integ.waSessionId || 'WA-POS-ACTIVE') + '</code> siap mengirim nota otomatis.')
      : '📷 <strong>Belum Tertaut:</strong> Pindai kode QR di samping menggunakan aplikasi WhatsApp di HP (<em>Perangkat Tertaut &rarr; Tautkan Perangkat</em>) atau klik tombol <strong>Pindai / Tautkan Sesi WA</strong>.');
  }

  const modeSelEl = document.getElementById('waDispatchChannelMode');
  if (modeSelEl) {
    modeSelEl.value = integ.waDispatchMode || 'WEB_OFFICIAL';
  }
  const qrBox = document.getElementById('waQrSvgContainer');
  if (qrBox) {
    if (waCustomBarcodeDataUrl) {
      qrBox.innerHTML = sanitizeKasirMarkup('<img src="' + waCustomBarcodeDataUrl + '" alt="Barcode Resmi web.whatsapp.com" style="width:154px;height:154px;object-fit:contain;border-radius:6px;">');
    } else {
      qrBox.innerHTML = sanitizeKasirMarkup('<div onclick="openOfficialWaWebDockedScanner()" style="cursor:pointer;position:relative;" title="Klik untuk mengambil Barcode Resmi langsung dari https://web.whatsapp.com/">' +
        generateLightweightWaQrSvg((integ.waSessionId || 'WA-V91') + '-' + (appState.settings.waPhone || '085692009910')) +
        '<div style="position:absolute;inset:0;background:rgba(15,23,42,0.04);display:flex;align-items:flex-end;justify-content:center;padding-bottom:4px;">' +
        '<span style="background:#059669;color:#FFFFFF;font-size:9px;font-weight:800;padding:2px 6px;border-radius:999px;box-shadow:0 2px 6px rgba(0,0,0,0.2);">Klik Buka QR Resmi</span>' +
        '</div></div>');
    }
  }
  startWaQrCountdownTimer();
  renderAutoDispatchLogsTable();
}

function startWaQrCountdownTimer() {
  if (waQrCountdownInterval) clearInterval(waQrCountdownInterval);
  waQrSecondsLeft = 60;
  waQrCountdownInterval = setInterval(function() {
    if (currentActiveTab !== 'waemail') {
      clearInterval(waQrCountdownInterval);
      waQrCountdownInterval = null;
      return;
    }
    waQrSecondsLeft--;
    if (waQrSecondsLeft <= 0) {
      waQrSecondsLeft = 60;
      ensureIntegrationDefaults();
      appState.settings.integration.waSessionId = 'WA-POS-' + Math.floor(100000 + Math.random() * 900000);
      const qrBox = document.getElementById('waQrSvgContainer');
      if (qrBox) {
        qrBox.innerHTML = sanitizeKasirMarkup(generateLightweightWaQrSvg(appState.settings.integration.waSessionId));
      }
    }
    const timerEl = document.getElementById('waQrTimerText');
    if (timerEl) {
      timerEl.textContent = 'Token QR • ' + waQrSecondsLeft + ' dtk';
    }
  }, 1000);
}

function refreshWaQrCode() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  appState.settings.integration.waSessionId = 'WA-POS-' + Math.floor(100000 + Math.random() * 900000);
  waQrSecondsLeft = 60;
  renderWaEmailIntegrationPanel();
  showToast('Kode QR Pemindai WhatsApp Web berhasil diperbarui!');
}

function onEmailAuthModeChange() {
  const mode = document.getElementById('loginEmailModeSelect').value;
  const passGrp = document.getElementById('loginEmailPassGroup');
  if (passGrp) {
    passGrp.style.opacity = mode === 'GAS_NATIVE' ? '0.75' : '1';
  }
}

function togglePasswordVisibility(inputId) {
  const el = document.getElementById(inputId);
  if (!el) return;
  el.type = el.type === 'password' ? 'text' : 'password';
}

function toggleAutoIntegrationFlag() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  const integ = appState.settings.integration;
  integ.autoSendEmailOnSave = Boolean(document.getElementById('chkAutoEmailPos').checked);
  integ.autoSendWaOnSave = Boolean(document.getElementById('chkAutoWaPos').checked);
  integ.autoCcOwnerEmail = Boolean(document.getElementById('chkAutoCcOwner').checked);
  saveState();
}

function submitOwnerEmailLogin() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  const emailAddr = (document.getElementById('loginEmailAddrInput').value || '').trim();
  const senderName = (document.getElementById('loginEmailNameInput').value || '').trim() || 'Wisata Parfum';
  const authMode = document.getElementById('loginEmailModeSelect').value;
  const passkey = (document.getElementById('loginEmailPassInput').value || '').trim();

  if (!emailAddr || emailAddr.indexOf('@') === -1) {
    showToast('Masukkan alamat email resmi yang valid terlebih dahulu!');
    return;
  }

  appState.settings.emailSender = emailAddr;
  appState.settings.emailSenderName = senderName;
  appState.settings.integration.emailAuthMode = authMode;
  if (passkey && passkey !== '********' && passkey !== 'wp-oauth-v91-verified') {
    appState.settings.integration.emailPasskey = passkey;
  }

  showToast('⏳ Memverifikasi koneksi SMTP email ' + emailAddr + '...');
  callGasBackend('verifyAndLoginEmailV91', {
    email: emailAddr,
    senderName: senderName,
    authMode: authMode,
    passkey: passkey,
    username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh'
  }, function(res) {
    if (res && res.status === 'success') {
      appState.settings.integration.emailLoggedIn = true;
      if (res.remainingQuota !== undefined) {
        appState.settings.integration.emailQuota = res.remainingQuota;
      }
      saveState();
      loadSettingsToForm();
      renderWaEmailIntegrationPanel();
      callGasBackend('saveAppSettingsV91', { settings: appState.settings, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      addActivityLog('EMAIL_LOGIN_CONNECTED', emailAddr, 'Pemilik menghubungkan sesi SMTP email otomatis (' + emailAddr + ')');
      showToast('✅ Email (' + emailAddr + ') terverifikasi & aktif untuk pengiriman otomatis!');
    } else {
      appState.settings.integration.emailLoggedIn = false;
      saveState();
      renderWaEmailIntegrationPanel();
      showToast('⚠️ ' + ((res && res.message) || 'Verifikasi SMTP gagal. Pastikan 16 digit Google App Password benar.'));
    }
  }, function(err) {
    showToast('⚠️ Gagal menghubungi server verifikasi email.');
  });
}

function disconnectOwnerEmailSession() {
  if (!isOwnerLoggedIn()) return;
  openConfirmModal(
    'Putuskan Sesi Login Email Otomatis',
    'Yakin ingin memutuskan sesi login pengiriman email otomatis? Nota tidak akan dikirim otomatis via email sampai Anda login kembali.',
    function() {
      ensureIntegrationDefaults();
      appState.settings.integration.emailLoggedIn = false;
      saveState();
      callGasBackend('saveAppSettingsV91', { settings: appState.settings, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      renderWaEmailIntegrationPanel();
      showToast('Sesi login email otomatis telah diputuskan.');
    }
  );
}

function confirmWaQrScanLink() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  const phone = (document.getElementById('loginWaPhoneInput').value || '085692009910').trim();
  const gwUrl = (document.getElementById('waGatewayUrlInput').value || '').trim();
  const gwTok = (document.getElementById('waGatewayTokenInput').value || '').trim();

  appState.settings.waPhone = phone;
  appState.settings.integration.waLinked = true;
  appState.settings.integration.waGatewayUrl = gwUrl;
  appState.settings.integration.waGatewayToken = gwTok;
  appState.settings.integration.waDeviceName = 'WhatsApp Web POS (' + phone + ')';
  appState.settings.integration.waSessionId = 'WA-POS-' + Math.floor(100000 + Math.random() * 900000);

  saveState();
  loadSettingsToForm();
  renderWaEmailIntegrationPanel();
  callGasBackend('saveAppSettingsV91', { settings: appState.settings, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
  addActivityLog('WA_WEB_LINKED', phone, 'Pemilik menautkan sesi Pemindai Web WhatsApp (' + phone + ')');
  showToast('Sesi Pemindai Web WhatsApp (' + phone + ') berhasil tertaut & aktif!');
}

function openWaWebSyncWindow() {
  if (!isOwnerLoggedIn()) return;
  openOfficialWaWebDockedScanner();
}

function disconnectWaWebSession() {
  if (!isOwnerLoggedIn()) return;
  openConfirmModal(
    'Putuskan Tautan Perangkat WhatsApp Web',
    'Yakin ingin memutuskan tautan sesi WhatsApp Web pada aplikasi kasir ini?',
    function() {
      ensureIntegrationDefaults();
      appState.settings.integration.waLinked = false;
      saveState();
      callGasBackend('saveAppSettingsV91', { settings: appState.settings, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
      renderWaEmailIntegrationPanel();
      showToast('Tautan sesi WhatsApp Web telah diputuskan.');
    }
  );
}

function saveIntegrationSettingsOwner() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  toggleAutoIntegrationFlag();
  appState.settings.emailSender = (document.getElementById('loginEmailAddrInput').value || 'wisataparfum10@gmail.com').trim();
  appState.settings.emailSenderName = (document.getElementById('loginEmailNameInput').value || 'Wisata Parfum').trim();
  appState.settings.waPhone = (document.getElementById('loginWaPhoneInput').value || '085692009910').trim();
  appState.settings.integration.waGatewayUrl = (document.getElementById('waGatewayUrlInput').value || '').trim();
  appState.settings.integration.waGatewayToken = (document.getElementById('waGatewayTokenInput').value || '').trim();

  saveState();
  loadSettingsToForm();
  callGasBackend('saveAppSettingsV91', { settings: appState.settings, username: (appState.currentUser && appState.currentUser.username) || 'prassetiosh' });
  renderWaEmailIntegrationPanel();
  showToast('Konfigurasi Login Email & Pemindai Web WhatsApp berhasil disimpan!');
}

function appendAutoDispatchLog(noNota, pelanggan, saluran, tujuan, statusText) {
  ensureIntegrationDefaults();
  appState.settings.autoDispatchLogs.unshift({
    waktu: formatDateTimeNow(),
    noNota: noNota || '-',
    pelanggan: pelanggan || 'Pelanggan',
    saluran: saluran,
    tujuan: tujuan || '-',
    status: statusText
  });
  if (appState.settings.autoDispatchLogs.length > 80) {
    appState.settings.autoDispatchLogs = appState.settings.autoDispatchLogs.slice(0, 80);
  }
  saveState();
  if (currentActiveTab === 'waemail') {
    renderAutoDispatchLogsTable();
  }
}

function renderAutoDispatchLogsTable() {
  const tbody = document.getElementById('autoDispatchLogsTbody');
  if (!tbody) return;
  ensureIntegrationDefaults();
  const logs = appState.settings.autoDispatchLogs;
  const pagedAdl = paginateArray('autoDispatch', logs || [], 10, 'autoDispatchPagination', 'renderAutoDispatchLogsTable');
  if (!pagedAdl || pagedAdl.length === 0) {
    tbody.innerHTML = sanitizeKasirMarkup('<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:16px;">Belum ada riwayat pengiriman otomatis. Simpan transaksi di Kasir POS atau klik tombol Tes Kirim.</td></tr>');
    return;
  }
  tbody.innerHTML = sanitizeKasirMarkup(pagedAdl.map(function(item) {
    const isWa = item.saluran.indexOf('WhatsApp') !== -1;
    return '<tr>' +
      '<td class="mono" style="font-size:11px;">' + item.waktu + '</td>' +
      '<td class="mono" style="font-weight:700;">' + item.noNota + '</td>' +
      '<td><strong>' + item.pelanggan + '</strong></td>' +
      '<td><span class="badge ' + (isWa ? 'badge-lau' : 'badge-cls') + '">' + item.saluran + '</span></td>' +
      '<td class="mono">' + item.tujuan + '</td>' +
      '<td><span class="badge badge-pre">' + item.status + '</span></td>' +
      '<td><button type="button" class="btn btn-sm" onclick="openPostSaveReceiptModal(\'' + item.noNota + '\')">🔄 Buka Nota</button></td>' +
    '</tr>';
  }).join(''));
}

function clearAutoDispatchLogs() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  appState.settings.autoDispatchLogs = [];
  saveState();
  renderAutoDispatchLogsTable();
  showToast('Riwayat log pengiriman otomatis berhasil dibersihkan.');
}

function sendTestAutoEmailNow() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  const targetEmail = (document.getElementById('loginEmailAddrInput').value || appState.settings.emailSender || 'wisataparfum10@gmail.com').trim();
  const sampleTrx = appState.transactions[0] || {
    noNota: 'TEST-EMAIL-POS',
    waktu: formatDateTimeNow(),
    namaPelanggan: 'Pelanggan Uji (Tes Otomatis)',
    namaSales: 'Sistem Wisata Parfum POS',
    metodeBayar: 'QRIS',
    items: [{ kodeProduk: 'PRE-00087', namaProduk: 'PARAYA DE MARLY', namaVarian: '50ml VVIP PREMIUM', qty: 1, volumeMl: 50, subtotal: 170000 }],
    totalQty: 1,
    subtotal: 170000,
    diskon: 0,
    totalBayar: 170000,
    uangDiterima: 170000,
    kembalian: 0
  };
  const subj = '[TES OTOMATIS] ' + (appState.settings.emailSubject || 'Nota Digital {no_nota}').replace(/\{no_nota\}/g, sampleTrx.noNota);
  const body = formatDigitalNotaText(appState.settings.emailTemplate, sampleTrx);

  showToast('⏳ Mengirim email tes ke ' + targetEmail + '...');
  callGasBackend('sendDigitalReceiptEmailV91', {
    to: targetEmail,
    replyTo: appState.settings.emailSender,
    senderName: appState.settings.emailSenderName || 'Wisata Parfum',
    subject: subj,
    body: body,
    noNota: sampleTrx.noNota
  }, function(res) {
    if (res && res.status === 'success') {
      appendAutoDispatchLog(sampleTrx.noNota, sampleTrx.namaPelanggan, 'Email Otomatis', targetEmail, 'TERKIRIM OTOMATIS');
      showToast('✅ Email tes berhasil terkirim ke ' + targetEmail + '!');
    } else {
      const msg = (res && res.message) ? res.message : 'SMTP belum terkonfigurasi';
      appendAutoDispatchLog(sampleTrx.noNota, sampleTrx.namaPelanggan, 'Email Otomatis', targetEmail, 'GAGAL: ' + msg);
      showToast('⚠️ ' + msg);
    }
  }, function() {
    showToast('⚠️ Gagal menghubungi server email.');
  });
}

function sendTestAutoWhatsAppNow() {
  if (!isOwnerLoggedIn()) return;
  ensureIntegrationDefaults();
  const phone = normalizeWaPhoneV91(document.getElementById('loginWaPhoneInput').value || appState.settings.waPhone || '085692009910');
  const sampleTrx = appState.transactions[0] || {
    noNota: 'TEST-WA-POS',
    waktu: formatDateTimeNow(),
    namaPelanggan: 'Pelanggan VIP Wisata Parfum',
    namaSales: 'Sistem Wisata Parfum POS',
    metodeBayar: 'Tunai',
    items: [{ kodeProduk: 'PRE-00087', namaProduk: 'PARAYA DE MARLY', namaVarian: '50ml VVIP PREMIUM', qty: 1, volumeMl: 50, subtotal: 170000 }],
    totalQty: 1,
    subtotal: 170000,
    diskon: 0,
    totalBayar: 170000,
    uangDiterima: 170000,
    kembalian: 0
  };
  const msg = formatDigitalNotaText(appState.settings.waTemplate, sampleTrx);
  const integ = appState.settings.integration;

  if (integ.waGatewayUrl) {
    showToast('⏳ Mengirim pesan tes WA via Gateway ke ' + phone + '...');
    callGasBackend('sendWhatsAppAutoV91', {
      phone: phone,
      message: msg,
      gatewayUrl: integ.waGatewayUrl,
      gatewayToken: integ.waGatewayToken,
      noNota: sampleTrx.noNota
    }, function(res) {
      if (res && res.status === 'success') {
        appendAutoDispatchLog(sampleTrx.noNota, sampleTrx.namaPelanggan, 'WhatsApp Gateway', phone, 'TERKIRIM BACKGROUND');
        showToast('✅ Pesan tes WhatsApp berhasil terkirim via Gateway ke ' + phone + '!');
      } else {
        const errMsg = (res && res.message) ? res.message : 'Gagal kirim WA Gateway';
        appendAutoDispatchLog(sampleTrx.noNota, sampleTrx.namaPelanggan, 'WhatsApp Gateway', phone, 'GAGAL: ' + errMsg);
        showToast('⚠️ ' + errMsg);
      }
    });
  } else {
    appendAutoDispatchLog(sampleTrx.noNota, sampleTrx.namaPelanggan, 'WhatsApp', phone, 'DIBUKA DI WHATSAPP');
    dispatchViaOfficialWaWeb(phone, msg);
    showToast('💬 Membuka WhatsApp dengan pesan tes ke ' + phone + '...');
  }
}

function updateAutoDispatchBannerHtml(parts) {
  const bannerEl = document.getElementById('postSaveAutoDispatchBanner');
  if (!bannerEl) return;
  if (parts.length > 0) {
    bannerEl.style.display = 'block';
    bannerEl.innerHTML = sanitizeKasirMarkup(parts.join('<br>'));
  } else {
    bannerEl.style.display = 'none';
  }
}

function runAutoDispatchForTransaction(trx) {
  if (!trx) return;
  ensureIntegrationDefaults();
  const integ = appState.settings.integration;
  const bannerLines = [];

  // 1. Pengiriman Email Otomatis di Latar Belakang jika Sesi Email Login & Auto-Email Aktif
  if (integ.emailLoggedIn && integ.autoSendEmailOnSave) {
    const recipientEmail = (trx.emailPelanggan || '').trim() || (integ.autoCcOwnerEmail ? appState.settings.emailSender : '');
    const ccEmail = (integ.autoCcOwnerEmail && appState.settings.emailSender && recipientEmail !== appState.settings.emailSender)
      ? appState.settings.emailSender
      : '';
    if (recipientEmail && recipientEmail.indexOf('@') !== -1) {
      const subj = (appState.settings.emailSubject || 'Nota Digital {no_nota}').replace(/\{no_nota\}/g, trx.noNota);
      const body = formatDigitalNotaText(appState.settings.emailTemplate, trx);
      const emailIdx = bannerLines.length;
      bannerLines.push('⏳ <strong>Email:</strong> Mengirim nota otomatis ke <code>' + recipientEmail + '</code>...');
      callGasBackend('sendDigitalReceiptEmailV91', {
        to: recipientEmail,
        cc: ccEmail,
        replyTo: appState.settings.emailSender || 'wisataparfum10@gmail.com',
        senderName: appState.settings.emailSenderName || 'Wisata Parfum',
        subject: subj,
        body: body,
        noNota: trx.noNota
      }, function(res) {
        if (res && res.status === 'success') {
          appendAutoDispatchLog(trx.noNota, trx.namaPelanggan, 'Email Otomatis', recipientEmail, 'TERKIRIM OTOMATIS');
          bannerLines[emailIdx] = '✅ <strong>Email Otomatis:</strong> Nota terkirim ke <code>' + recipientEmail + '</code>.';
          showToast('✅ Email nota otomatis terkirim ke ' + recipientEmail);
        } else {
          const errMsg = (res && res.message) ? res.message : 'SMTP belum dikonfigurasi';
          appendAutoDispatchLog(trx.noNota, trx.namaPelanggan, 'Email Otomatis', recipientEmail, 'PERLU SMTP: ' + errMsg);
          bannerLines[emailIdx] = '⚠️ <strong>Email Otomatis:</strong> ' + errMsg + ' (gunakan tombol <em>Buka Gmail Web</em> di kanan).';
        }
        updateAutoDispatchBannerHtml(bannerLines);
      }, function() {
        bannerLines[emailIdx] = '⚠️ <strong>Email Otomatis:</strong> Gagal menghubungi server email.';
        updateAutoDispatchBannerHtml(bannerLines);
      });
    }
  }

  // 2. Pengiriman WhatsApp Otomatis ke Pelanggan jika Auto-WA Aktif
  if (integ.waLinked && integ.autoSendWaOnSave) {
    const rawCustPhone = String(trx.teleponPelanggan || '').trim();
    const targetPhone = normalizeWaPhoneV91(rawCustPhone);
    const waMsg = formatDigitalNotaText(appState.settings.waTemplate, trx);

    if (targetPhone && targetPhone.length >= 9) {
      if (integ.waGatewayUrl) {
        const waIdx = bannerLines.length;
        bannerLines.push('⏳ <strong>WhatsApp:</strong> Mengirim nota otomatis ke <code>' + targetPhone + '</code>...');
        callGasBackend('sendWhatsAppAutoV91', {
          phone: targetPhone,
          message: waMsg,
          gatewayUrl: integ.waGatewayUrl || '',
          gatewayToken: integ.waGatewayToken || '',
          noNota: trx.noNota
        }, function(res) {
          if (res && res.status === 'success') {
            appendAutoDispatchLog(trx.noNota, trx.namaPelanggan, 'WhatsApp Gateway', targetPhone, 'TERKIRIM BACKGROUND');
            bannerLines[waIdx] = '✅ <strong>WhatsApp Gateway:</strong> Nota terkirim otomatis ke <code>' + targetPhone + '</code>.';
            showToast('✅ WhatsApp nota terkirim ke ' + targetPhone);
          } else {
            const errMsg = (res && res.message) ? res.message : 'Gagal kirim WA Gateway';
            appendAutoDispatchLog(trx.noNota, trx.namaPelanggan, 'WhatsApp Gateway', targetPhone, 'GAGAL: ' + errMsg);
            bannerLines[waIdx] = '⚠️ <strong>WhatsApp Gateway:</strong> ' + errMsg + ' — klik tombol <em>💬 Kirim ke WhatsApp Pelanggan</em> di bawah.';
          }
          updateAutoDispatchBannerHtml(bannerLines);
        });
      } else {
        dispatchViaOfficialWaWeb(targetPhone, waMsg);
        appendAutoDispatchLog(trx.noNota, trx.namaPelanggan, 'WhatsApp', targetPhone, 'DIBUKA DI WHATSAPP');
        const waLink = 'https://wa.me/' + targetPhone + '?text=' + encodeURIComponent(waMsg);
        bannerLines.push('💬 <strong>WhatsApp Pelanggan:</strong> Chat ke <code>' + targetPhone + '</code> dibuka otomatis (<a href="' + waLink + '" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-weight:800;">Klik di sini jika jendela terblokir</a>).');
      }
    } else if (trx.kodePelanggan && trx.kodePelanggan !== 'UMUM') {
      bannerLines.push('ℹ️ <strong>WhatsApp:</strong> Pelanggan belum memiliki nomor WA yang valid.');
    }
  }

  updateAutoDispatchBannerHtml(bannerLines);
}

// ============================================================================
// NODE.JS + SUPABASE API BRIDGE & TWO-WAY CLOUD SYNC (VERCEL READY)
// ============================================================================
const V91_API_BASE = '/api';
function getV91AuthToken() { return authToken; }
function setV91AuthToken(token) { authToken = token; }

function callGasBackend(funcName, payload, onSuccess, onError) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getV91AuthToken();
  if (token) {
    headers['Authorization'] = 'Bearer ' + token;
  }
  fetch(V91_API_BASE + '/rpc/' + encodeURIComponent(funcName), {
    method: 'POST',
    credentials: 'same-origin',
    headers: headers,
    body: JSON.stringify(payload || {}),
    signal: AbortSignal.timeout(20000)
  })
    .then(function(res) {
      if (res.status === 401 && (token || hasActiveSession)) {
        hasActiveSession = false;
        setV91AuthToken('');
        appState.currentUser = null;
        window.location.reload();
      }
      return res.json();
    })
    .then(function(data) {
      if (typeof onSuccess === 'function') onSuccess(data);
    })
    .catch(function(err) {
      if (typeof onError === 'function') onError(err);
    });
}

function initGasCloudBootstrap(done) {
  if (!getV91AuthToken() && !hasActiveSession) return;
  callGasBackend('getAppBootstrapDataV91', {}, function(res) {
    if (!res || res.status !== 'success' || !res.data) {
      if (done) done(false);
      return;
    }
    const d = res.data;
    for (const key of Object.keys(initialState)) {
      if (Array.isArray(initialState[key])) appState[key] = Array.isArray(d[key]) ? d[key] : [];
    }
    if (d.configMap) {
      if (d.configMap.STOCK_MODE) appState.settings.stockMode = d.configMap.STOCK_MODE;
      if (d.configMap.DEFAULT_THEME) appState.settings.theme = d.configMap.DEFAULT_THEME;
      if (d.configMap.APP_NAME) appState.settings.appName = d.configMap.APP_NAME;
      if (d.configMap.STORE_NAME) appState.settings.storeName = d.configMap.STORE_NAME;
      if (d.configMap.STORE_ADDRESS) appState.settings.storeAddress = d.configMap.STORE_ADDRESS;
      if (d.configMap.RECEIPT_FOOTER) appState.settings.receiptFooter = d.configMap.RECEIPT_FOOTER;
      if (d.configMap.WA_PHONE) appState.settings.waPhone = d.configMap.WA_PHONE;
      if (d.configMap.WA_GREETING) appState.settings.waGreeting = d.configMap.WA_GREETING;
      if (d.configMap.WA_TEMPLATE) appState.settings.waTemplate = d.configMap.WA_TEMPLATE;
      if (d.configMap.WA_CLOSING) appState.settings.waClosing = d.configMap.WA_CLOSING;
      if (d.configMap.EMAIL_SENDER) appState.settings.emailSender = d.configMap.EMAIL_SENDER;
      if (d.configMap.EMAIL_SUBJECT) appState.settings.emailSubject = d.configMap.EMAIL_SUBJECT;
      if (d.configMap.EMAIL_TEMPLATE) appState.settings.emailTemplate = d.configMap.EMAIL_TEMPLATE;
      ensureIntegrationDefaults();
      if (d.configMap.EMAIL_AUTH_STATUS) appState.settings.integration.emailLoggedIn = d.configMap.EMAIL_AUTH_STATUS === 'CONNECTED';
      if (d.configMap.EMAIL_AUTH_MODE) appState.settings.integration.emailAuthMode = d.configMap.EMAIL_AUTH_MODE;
      if (d.configMap.AUTO_SEND_EMAIL_POS) appState.settings.integration.autoSendEmailOnSave = d.configMap.AUTO_SEND_EMAIL_POS === 'TRUE';
      if (d.configMap.AUTO_CC_OWNER_EMAIL) appState.settings.integration.autoCcOwnerEmail = d.configMap.AUTO_CC_OWNER_EMAIL === 'TRUE';
      if (d.configMap.EMAIL_SENDER_NAME) appState.settings.emailSenderName = d.configMap.EMAIL_SENDER_NAME;
      if (d.configMap.EMAIL_HAS_PASSKEY === 'TRUE') appState.settings.integration.emailPasskey = '********';
      if (d.configMap.WA_WEB_STATUS) appState.settings.integration.waLinked = d.configMap.WA_WEB_STATUS === 'LINKED';
      if (d.configMap.WA_DISPATCH_MODE) appState.settings.integration.waDispatchMode = d.configMap.WA_DISPATCH_MODE;
      if (d.configMap.WA_GATEWAY_URL) appState.settings.integration.waGatewayUrl = d.configMap.WA_GATEWAY_URL;
      if (d.configMap.AUTO_SEND_WA_POS) appState.settings.integration.autoSendWaOnSave = d.configMap.AUTO_SEND_WA_POS === 'TRUE';
      if (res.emailQuota !== undefined) appState.settings.integration.emailQuota = res.emailQuota;

      ensurePaymentGatewayDefaults();
      const pg = appState.settings.paymentGateway;
      if (d.configMap.PG_PROVIDER_MODE) pg.providerMode = d.configMap.PG_PROVIDER_MODE;
      if (d.configMap.PG_MERCHANT_NAME) pg.merchantName = d.configMap.PG_MERCHANT_NAME;
      if (d.configMap.PG_NMID) pg.nmid = d.configMap.PG_NMID;
      if (d.configMap.PG_STATIC_QRIS) pg.staticQrisPayload = d.configMap.PG_STATIC_QRIS;
      if (d.configMap.PG_BANK_ACCOUNTS) pg.bankAccounts = d.configMap.PG_BANK_ACCOUNTS;
      if (d.configMap.PG_EWALLET_ACCOUNT) pg.ewalletAccount = d.configMap.PG_EWALLET_ACCOUNT;
      if (d.configMap.PG_MDR_PCT !== undefined && d.configMap.PG_MDR_PCT !== '') pg.mdrPct = Number(d.configMap.PG_MDR_PCT) || 0;
      if (d.configMap.PG_UNIQUE_CODE) pg.useUniqueCode = d.configMap.PG_UNIQUE_CODE === 'TRUE';
      if (d.configMap.PG_API_MERCHANT_ID) pg.apiMerchantId = d.configMap.PG_API_MERCHANT_ID;
      if (d.configMap.PG_API_CLIENT_KEY) pg.apiClientKey = d.configMap.PG_API_CLIENT_KEY;
      if (d.configMap.PG_CUSTOM_QRIS_IMAGE !== undefined) pg.customQrisImageDataUrl = d.configMap.PG_CUSTOM_QRIS_IMAGE;
    }
    saveState();
    applyTheme(appState.settings.theme || 'light');
    populatePosDropdowns();
    recalcPosCart();
    loadSettingsToForm();
    if (appState.currentUser) {
      updateRoleUI();
    }
    if (done) done(true);
  }, function() { if (done) done(false); });
}

function syncMasterDataWithCloud(showNotify) {
  if (!getV91AuthToken() && !hasActiveSession) {
    if (showNotify) showToast('⚠️ Silakan login terlebih dahulu.');
    return;
  }
  if (showNotify) showToast('⏳ Menyinkronkan data terbaru dari Supabase Cloud...');
  initGasCloudBootstrap(function(ok) {
    if (showNotify) {
      showToast(ok ? '✅ Data berhasil disinkronkan dari Supabase Cloud!' : '⚠️ Gagal menyinkronkan data dari cloud.');
    }
  });
}

// ============================================================================
// INITIALIZE APPLICATION ON DOM READY
// ============================================================================
function initUxComfortHelpers() {
  const connBadge = document.getElementById('uxCloudConnBadge');
  if (connBadge) {
    connBadge.className = 'badge badge-lau';
    connBadge.textContent = '☁️ Terhubung • Supabase Cloud';
  }
  const updateClock = function() {
    const el = document.getElementById('uxLiveClockText');
    if (el) el.textContent = '🕒 ' + formatDateTimeNow() + ' WIB';
  };
  updateClock();
  setInterval(updateClock, 1000);

  // Set default label arsip sesuai bulan & tahun saat ini
  const arcLbl = document.getElementById('archivePeriodLabel');
  if (arcLbl) {
    const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    const now = new Date();
    arcLbl.value = 'Arsip Pembukuan ' + months[now.getMonth()] + ' ' + now.getFullYear();
  }

  // Pintasan Keyboard Nyaman Pengguna: "/" fokus cari parfum, "Esc" tutup modal aktif
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeMobileSidebar();
      document.querySelectorAll('.modal-backdrop.open').forEach(function(m) {
        m.classList.remove('open');
      });
    } else if (e.key === '/' && appState.currentUser && currentActiveTab === 'pos') {
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
        e.preventDefault();
        const srch = document.getElementById('posSearchInput');
        if (srch) srch.focus();
      }
    }
  });
}

async function restoreSessionOnBoot() {
  const gate = document.getElementById('authGateScreen');
  if (gate) gate.style.display = 'none';
  try {
    const res = await fetch(V91_API_BASE + '/auth/me', {
      method: 'GET',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) {
      updateRoleUI();
      return;
    }
    const data = await res.json();
    if (!data || data.status !== 'success' || !data.user) {
      updateRoleUI();
      return;
    }
    hasActiveSession = true;
    appState.currentUser = {
      username: data.user.username,
      role: data.user.role,
      namaLengkap: data.user.namaLengkap
    };
    initGasCloudBootstrap(function(loaded) {
      if (!loaded) {
        hasActiveSession = false;
        appState.currentUser = null;
        updateRoleUI();
        return;
      }
      let savedTab = '';
      try { savedTab = sessionStorage.getItem('kasir-active-tab') || ''; } catch (_) {}
      const allowedTabs = ['summary', 'pos', 'finance', 'products', 'crm', 'privacy', 'paygateway', 'waemail', 'excel', 'settings', 'access'];
      const ownerOnlyTabs = ['privacy', 'waemail', 'settings', 'access'];
      const adminOnlyTabs = ['paygateway', 'excel'];
      let targetTab = allowedTabs.includes(savedTab) ? savedTab : (isAdminOrOwner() ? 'summary' : 'pos');
      if (ownerOnlyTabs.includes(targetTab) && !isOwnerLoggedIn()) {
        targetTab = 'pos';
      } else if (adminOnlyTabs.includes(targetTab) && !isAdminOrOwner()) {
        targetTab = 'pos';
      }
      updateRoleUI();
      switchTab(targetTab);
    });
  } catch (_) {
    updateRoleUI();
  }
}

window.addEventListener('DOMContentLoaded', function() {
  initMasterData();
  setupPwaInstallability();
  applyTheme(appState.settings.theme || 'light');
  restoreSidebarState();
  populatePosDropdowns();
  recalcPosCart();
  loadSettingsToForm();
  initUxComfortHelpers();
  if (typeof Thermal !== 'undefined') Thermal.syncUI();
  restoreSessionOnBoot();
});
