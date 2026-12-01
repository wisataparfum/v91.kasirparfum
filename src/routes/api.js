const express = require('express');
const { rateLimit } = require('express-rate-limit');
const {
  requireAuth,
  optionalAuth,
  isOwnerRole,
  isAdminOrOwnerRole,
  requireOwner,
  requireAdminOrOwner,
  setSessionCookie,
  clearSessionCookie
} = require('../middleware/auth');
const { authenticateUserV91 } = require('../services/authService');
const {
  getAppBootstrapDataV91,
  syncFullMasterToSheetV91,
  querySheetPaginatedV91
} = require('../services/bootstrapService');
const {
  savePosTransactionV91,
  updateBulkStockV91,
  archiveTransactionsV91
} = require('../services/posService');
const { saveCrudRecordV91, deleteCrudRecordV91 } = require('../services/crudService');
const { saveAppSettingsV91 } = require('../services/settingsService');
const {
  verifyAndLoginEmailV91,
  sendDigitalReceiptEmailV91,
  sendWhatsAppAutoV91
} = require('../services/notificationService');

const router = express.Router();
const limitLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { status: 'error', message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' }
});

// Helper RBAC 3-Tingkat (Pemilik > Admin > Kasir)
const OWNER_ONLY_CRUD_TYPES = new Set([
  'PRIVACY',
  'SUPPLIER',
  'USER_ACCOUNT'
]);

const ADMIN_OR_OWNER_CRUD_SAVE_TYPES = new Set([
  'PRODUCT',
  'VARIANT',
  'SALES',
  'TRANSACTION',
  'PAYMENT_MANUAL_VERIFY'
]);

function checkCrudSavePermission(req, res, next) {
  const type = String((req.body && req.body.type) || '').toUpperCase();
  const isEdit = Boolean(req.body && req.body.isEdit);
  const role = req.user && req.user.role;
  const isOwner = isOwnerRole(role);
  const isAdmin = isAdminOrOwnerRole(role);

  if (OWNER_ONLY_CRUD_TYPES.has(type) && !isOwner) {
    return res.status(403).json({ status: 'error', message: `Akses ditolak. Kelola ${type} khusus untuk Pemilik.` });
  }

  if (!isAdmin) {
    if (ADMIN_OR_OWNER_CRUD_SAVE_TYPES.has(type)) {
      return res.status(403).json({ status: 'error', message: `Akses ditolak. Kelola ${type} khusus untuk Admin atau Pemilik.` });
    }
    if ((type === 'CUSTOMER' || type === 'EXPENSE') && isEdit) {
      return res.status(403).json({ status: 'error', message: `Akses ditolak. Edit ${type} khusus untuk Admin atau Pemilik.` });
    }
  }
  return next();
}

function checkCrudDeletePermission(req, res, next) {
  const type = String((req.body && req.body.type) || '').toUpperCase();
  const role = req.user && req.user.role;
  if (OWNER_ONLY_CRUD_TYPES.has(type)) {
    if (!isOwnerRole(role)) {
      return res.status(403).json({ status: 'error', message: `Akses ditolak. Hapus ${type} khusus untuk Pemilik.` });
    }
    return next();
  }
  if (!isAdminOrOwnerRole(role)) {
    return res.status(403).json({ status: 'error', message: 'Akses ditolak. Hapus data hanya tersedia untuk Admin atau Pemilik.' });
  }
  return next();
}

// ============================================================================
// 1. ENDPOINT REST STANDAR
// ============================================================================

// Login (Password atau PIN) -> mengembalikan { status, user, token } + set cookie sesi HttpOnly
router.post(['/auth/login', '/rpc/authenticateUserV91'], limitLogin, async (req, res, next) => {
  try {
    const result = await authenticateUserV91(req.body);
    if (result.status === 'success' && result.token) {
      setSessionCookie(req, res, result.token);
    }
    return res.status(result.status === 'success' ? 200 : 401).json(result);
  } catch (err) {
    return next(err);
  }
});

// Cek sesi aktif saat halaman di-refresh
router.get('/auth/me', requireAuth, (req, res) => {
  return res.json({
    status: 'success',
    user: {
      username: req.user.username,
      role: req.user.role,
      namaLengkap: req.user.namaLengkap
    }
  });
});

// Logout eksplisit -> hapus cookie sesi HttpOnly
router.post('/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  return res.json({ status: 'success' });
});

// Bootstrap 15 tabel (opsional auth: jika Pemilik login, data privacy & HPP ikut dimuat)
router.get('/bootstrap', requireAuth, async (req, res, next) => {
  try {
    const result = await getAppBootstrapDataV91(req.user || null);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Sync Master Operasional (Admin & Pemilik; data rahasia hanya diproses jika Pemilik)
router.post('/sync/master', requireAuth, requireAdminOrOwner, async (req, res, next) => {
  try {
    const syncPayload = { ...req.body, username: req.user.username };
    if (!isOwnerRole(req.user.role)) {
      delete syncPayload.privacyData;
      delete syncPayload.suppliers;
      delete syncPayload.users;
      delete syncPayload.settings;
    }
    const result = await syncFullMasterToSheetV91(syncPayload);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Query Paginated Server-Side
router.post('/query/paginated', requireAuth, async (req, res, next) => {
  try {
    const result = await querySheetPaginatedV91(req.body, req.user);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Simpan Transaksi POS Atomik (Potong Stok + No Nota Sekuensial + Log PG)
router.post('/transactions', requireAuth, async (req, res, next) => {
  try {
    const result = await savePosTransactionV91({
      ...req.body,
      username: req.user.username
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// CRUD Universal Save (12 Tipe)
router.post('/crud/save', requireAuth, checkCrudSavePermission, async (req, res, next) => {
  try {
    const result = await saveCrudRecordV91({
      ...req.body,
      username: req.user.username
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// CRUD Universal Delete + Stock Rollback (Admin untuk operasional, Pemilik untuk data sensitif)
router.post('/crud/delete', requireAuth, checkCrudDeletePermission, async (req, res, next) => {
  try {
    const result = await deleteCrudRecordV91({
      ...req.body,
      username: req.user.username
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Simpan Pengaturan Aplikasi & Secret Keys (Khusus Pemilik)
router.post('/settings', requireAuth, requireOwner, async (req, res, next) => {
  try {
    const result = await saveAppSettingsV91({
      ...req.body,
      username: req.user.username
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Setting Massal Stok (Admin & Pemilik)
router.post('/stock/bulk', requireAuth, requireAdminOrOwner, async (req, res, next) => {
  try {
    const result = await updateBulkStockV91({
      ...req.body,
      username: req.user.username
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Pengarsipan Transaksi & Buku Baru (Admin & Pemilik)
router.post('/archives', requireAuth, requireAdminOrOwner, async (req, res, next) => {
  try {
    const result = await archiveTransactionsV91({
      ...req.body,
      username: req.user.username
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Verifikasi Login SMTP Email (Khusus Pemilik)
router.post('/email/verify', requireAuth, requireOwner, async (req, res, next) => {
  try {
    const result = await verifyAndLoginEmailV91({
      ...req.body,
      username: req.user.username
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Kirim Nota Digital via Email
router.post('/email/send-receipt', requireAuth, async (req, res, next) => {
  try {
    const result = await sendDigitalReceiptEmailV91(req.body);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Kirim Nota Digital via WhatsApp Gateway
router.post('/whatsapp/send-auto', requireAuth, async (req, res, next) => {
  try {
    const result = await sendWhatsAppAutoV91(req.body);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Webhook Payment Gateway (Midtrans / Xendit / Tripay / Duitku — Publik untuk callback server PG)
router.post('/webhook/payment-gateway', (_req, res) => {
  res.status(503).json({ status: 'error', message: 'Verifikasi pembayaran otomatis belum dikonfigurasi. Gunakan verifikasi manual.' });
});

// ============================================================================
// 2. COMPATIBILITY RPC DISPATCHER (/api/rpc/:funcName)
//    Memungkinkan frontend index.html mengganti google.script.run secara 1:1
// ============================================================================
router.post('/rpc/:funcName', optionalAuth, async (req, res, next) => {
  try {
    const { funcName } = req.params;
    const payload = req.body || {};

    // Semua fungsi mutasi/query lain wajib autentikasi JWT
    if (!req.user) {
      return res.status(401).json({ status: 'error', message: 'Sesi login diperlukan untuk menjalankan aksi ini.' });
    }

    const isOwner = isOwnerRole(req.user.role);
    const isAdminOrOwner = isAdminOrOwnerRole(req.user.role);
    const ownerOnlyFuncs = new Set([
      'saveAppSettingsV91',
      'verifyAndLoginEmailV91'
    ]);
    const adminOrOwnerFuncs = new Set([
      'syncFullMasterToSheetV91',
      'updateBulkStockV91',
      'archiveTransactionsV91'
    ]);

    if (ownerOnlyFuncs.has(funcName) && !isOwner) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak. Fitur ini khusus untuk Pemilik.' });
    }
    if (adminOrOwnerFuncs.has(funcName) && !isAdminOrOwner) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak. Fitur ini khusus untuk Admin atau Pemilik.' });
    }

    const enrichedPayload = { ...payload, username: req.user.username };
    if (funcName === 'syncFullMasterToSheetV91' && !isOwner) {
      delete enrichedPayload.privacyData;
      delete enrichedPayload.suppliers;
      delete enrichedPayload.users;
      delete enrichedPayload.settings;
    }

    switch (funcName) {
      case 'getAppBootstrapDataV91':
        return res.json(await getAppBootstrapDataV91(req.user));
      case 'syncFullMasterToSheetV91':
        return res.json(await syncFullMasterToSheetV91(enrichedPayload));
      case 'querySheetPaginatedV91':
        return res.json(await querySheetPaginatedV91(enrichedPayload, req.user));
      case 'savePosTransactionV91':
        return res.json(await savePosTransactionV91(enrichedPayload));
      case 'saveCrudRecordV91':
        return checkCrudSavePermission(req, res, async () => {
          return res.json(await saveCrudRecordV91(enrichedPayload));
        });
      case 'deleteCrudRecordV91':
        return checkCrudDeletePermission(req, res, async () => {
          return res.json(await deleteCrudRecordV91(enrichedPayload));
        });
      case 'saveAppSettingsV91':
        return res.json(await saveAppSettingsV91(enrichedPayload));
      case 'updateBulkStockV91':
        return res.json(await updateBulkStockV91(enrichedPayload));
      case 'archiveTransactionsV91':
        return res.json(await archiveTransactionsV91(enrichedPayload));
      case 'verifyAndLoginEmailV91':
        return res.json(await verifyAndLoginEmailV91(enrichedPayload));
      case 'sendDigitalReceiptEmailV91':
        return res.json(await sendDigitalReceiptEmailV91(enrichedPayload));
      case 'sendWhatsAppAutoV91':
        return res.json(await sendWhatsAppAutoV91(enrichedPayload));
      default:
        return res.status(404).json({ status: 'error', message: `Fungsi RPC tidak ditemukan: ${funcName}` });
    }
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
