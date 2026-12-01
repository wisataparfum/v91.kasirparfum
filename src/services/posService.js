const { supabase } = require('../config/supabase');

/**
 * 5. SIMPAN TRANSAKSI PENJUALAN BARU & LOG PAYMENT GATEWAY (ATOMIC RPC)
 * (Setara savePosTransactionV91 di code.gs)
 */
async function savePosTransactionV91(payload) {
  const { data, error } = await supabase.rpc('rpc_save_pos_transaction', {
    p_payload: payload || {}
  });
  if (error) {
    return { status: 'error', message: error.message };
  }
  return data;
}

/**
 * 7. SETTING MASSAL STOK (DENGAN STOK / TANPA STOK + SET/ADD MASSAL)
 * (Setara updateBulkStockV91 di code.gs)
 */
async function updateBulkStockV91(payload) {
  const { data, error } = await supabase.rpc('rpc_bulk_update_stock', {
    p_stock_mode: String((payload && payload.stockMode) || 'WITH_STOCK'),
    p_target_category: String((payload && payload.targetCategory) || 'ALL'),
    p_action_type: String((payload && payload.actionType) || 'NONE'),
    p_value_ml: Math.max(0, Number((payload && payload.valueMl) || 0)),
    p_username: String((payload && payload.username) || 'prassetiosh')
  });
  if (error) {
    return { status: 'error', message: error.message };
  }
  return data;
}

/**
 * 8. PENGARSIPAN TRANSAKSI KE ARCHIVES & RESET BUKU BARU (KHUSUS PEMILIK)
 * (Setara archiveTransactionsV91 di code.gs)
 */
async function archiveTransactionsV91(payload) {
  const { data, error } = await supabase.rpc('rpc_archive_transactions', {
    p_period_label: String((payload && payload.periodLabel) || 'Arsip Periode Berjalan'),
    p_username: String((payload && payload.username) || 'prassetiosh')
  });
  if (error) {
    return { status: 'error', message: error.message };
  }
  return data;
}

module.exports = {
  savePosTransactionV91,
  updateBulkStockV91,
  archiveTransactionsV91
};
