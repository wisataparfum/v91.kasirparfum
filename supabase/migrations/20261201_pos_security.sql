BEGIN;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS request_id UUID, ADD COLUMN IF NOT EXISTS request_user TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS transactions_request_id_user ON public.transactions(request_user, request_id);

CREATE OR REPLACE FUNCTION public.rpc_save_pos_transaction(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_key UUID;
  v_existing public.transactions%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_variant public.price_variants%ROWTYPE;
  v_normalized JSONB := '[]'::jsonb;
  v_quantity INTEGER;
  v_count INTEGER := 0;
  v_volume NUMERIC := 0;
  v_line_volume NUMERIC;
  v_subtotal NUMERIC := 0;
  v_cost NUMERIC := 0;
  v_discount NUMERIC;
  v_received NUMERIC;
  v_due NUMERIC;
  v_method TEXT := p_payload->>'metodeBayar';
  v_now TEXT := public.now_jakarta_text();
  v_today_prefix TEXT := substring(v_now FROM 1 FOR 10);
  v_compact_date TEXT := public.today_compact_jakarta();
  v_daily_count INTEGER;
  v_trx_id TEXT;
  v_pg_count INTEGER;
  v_pg_id TEXT;
  v_pg_status TEXT;
  v_pg_ref_no TEXT;
  v_stock_mode TEXT;
  v_items JSONB;
  v_item JSONB;
  v_total_bayar NUMERIC(16,2);
  v_mdr_fee NUMERIC(16,2);
  v_net_amt NUMERIC(16,2);
BEGIN
  -- Advisory lock setara LockService GAS agar 2 kasir tidak tabrakan nomor nota & stok
  PERFORM pg_advisory_xact_lock(910001);

  v_key := (p_payload->>'requestId')::uuid;
  IF v_key IS NULL THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'ID permintaan wajib diisi.');
  END IF;
  SELECT * INTO v_existing FROM public.transactions WHERE request_id = v_key AND request_user = p_payload->>'username';
  IF FOUND THEN
    RETURN jsonb_build_object('status', 'success', 'noNota', v_existing.no_nota, 'pgId', v_existing.pg_id,
                              'waktu', v_existing.waktu, 'pgStatus', v_existing.pg_status);
  END IF;

  -- 1. Generate nomor nota harian sekuensial (INV-YYYYMMDD-001)
  SELECT COUNT(*) INTO v_daily_count
  FROM public.transactions
  WHERE waktu LIKE (v_today_prefix || '%');

  v_trx_id := 'INV-' || v_compact_date || '-' || LPAD((v_daily_count + 1)::TEXT, GREATEST(3, length((v_daily_count + 1)::TEXT)), '0');
  WHILE EXISTS (SELECT 1 FROM public.transactions WHERE no_nota = v_trx_id)
     OR EXISTS (SELECT 1 FROM public.archives WHERE no_nota = v_trx_id) LOOP
    v_daily_count := v_daily_count + 1;
    v_trx_id := 'INV-' || v_compact_date || '-' || LPAD((v_daily_count + 1)::TEXT, GREATEST(3, length((v_daily_count + 1)::TEXT)), '0');
  END LOOP;

  -- 2. Potong stok jika Mode WITH_STOCK
  SELECT COALESCE((SELECT config_value FROM public.app_config WHERE config_key = 'STOCK_MODE'), 'WITH_STOCK')
    INTO v_stock_mode;
  v_items := p_payload->'items';
  IF v_method IS NULL OR v_method NOT IN ('Tunai','QRIS','Transfer Bank','E-Wallet','EDC / Debit','Piutang')
     OR jsonb_typeof(v_items) IS DISTINCT FROM 'array' THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Metode pembayaran atau keranjang tidak valid.');
  END IF;
  IF jsonb_array_length(v_items) NOT BETWEEN 1 AND 100 THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Jumlah baris keranjang tidak valid.');
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(v_items) LOOP
    v_quantity := (v_item->>'qty')::integer;
    SELECT * INTO v_product FROM public.products WHERE kode = v_item->>'kodeProduk' FOR UPDATE;
    SELECT * INTO v_variant FROM public.price_variants
      WHERE id = v_item->>'idVarian' AND upper(status) = 'AKTIF';
    IF v_product.kode IS NULL OR v_variant.id IS NULL OR v_variant.kategori <> v_product.kategori
       OR v_quantity IS NULL OR v_quantity NOT BETWEEN 1 AND 10000 OR v_variant.volume_ml <= 0
       OR v_variant.harga < 0 THEN
      RAISE EXCEPTION USING ERRCODE = 'P9101', MESSAGE = 'Produk, varian atau jumlah tidak valid.';
    END IF;
    IF (v_item->>'hargaSatuan')::numeric IS DISTINCT FROM v_variant.harga
       OR (v_item->>'volumeMl')::numeric IS DISTINCT FROM v_variant.volume_ml * v_quantity THEN
      RAISE EXCEPTION USING ERRCODE = 'P9101', MESSAGE = 'Harga atau varian berubah. Muat ulang katalog.';
    END IF;
    v_line_volume := v_variant.volume_ml * v_quantity;
    IF v_stock_mode <> 'NO_STOCK' THEN
      IF v_product.stok_ml < v_line_volume THEN
        RAISE EXCEPTION USING ERRCODE = 'P9101', MESSAGE = 'Stok tidak mencukupi. Muat ulang katalog.';
      END IF;
      UPDATE public.products SET stok_ml = stok_ml - v_line_volume, updated_at = v_now
      WHERE kode = v_product.kode;
    END IF;
    v_count := v_count + v_quantity;
    v_volume := v_volume + v_line_volume;
    v_subtotal := v_subtotal + v_variant.harga * v_quantity;
    v_cost := v_cost + v_variant.harga_modal * v_quantity;
    v_normalized := v_normalized || jsonb_build_array(jsonb_build_object(
      'kodeProduk', v_product.kode, 'namaProduk', v_product.nama, 'kategori', v_product.kategori,
      'idVarian', v_variant.id, 'namaVarian', v_variant.nama, 'qty', v_quantity,
      'volumeMl', v_line_volume, 'hargaSatuan', v_variant.harga, 'subtotal', v_variant.harga * v_quantity
    ));
  END LOOP;
  v_items := v_normalized;
  v_discount := COALESCE((p_payload->>'diskon')::numeric, 0);
  v_received := COALESCE((p_payload->>'uangDiterima')::numeric, 0);
  v_total_bayar := v_subtotal - v_discount;
  IF v_discount NOT BETWEEN 0 AND v_subtotal OR v_received NOT BETWEEN 0 AND 999999999999
     OR (v_method <> 'Piutang' AND v_received < v_total_bayar)
     OR (v_method = 'Piutang' AND v_received > v_total_bayar)
     OR v_total_bayar IS DISTINCT FROM (p_payload->>'totalBayar')::numeric THEN
    RAISE EXCEPTION USING ERRCODE = 'P9101', MESSAGE = 'Total, diskon atau nominal pembayaran tidak valid.';
  END IF;

  -- 3. Generate ID Payment Gateway (PG-YYYYMMDD-XXXX)
  SELECT COUNT(*) INTO v_pg_count FROM public.payment_gateway_logs;
  v_pg_id := 'PG-' || v_compact_date || '-' || LPAD((v_pg_count + 1)::TEXT, GREATEST(4, length((v_pg_count + 1)::TEXT)), '0');
  WHILE EXISTS (SELECT 1 FROM public.payment_gateway_logs WHERE id_pg = v_pg_id) LOOP
    v_pg_count := v_pg_count + 1;
    v_pg_id := 'PG-' || v_compact_date || '-' || LPAD((v_pg_count + 1)::TEXT, GREATEST(4, length((v_pg_count + 1)::TEXT)), '0');
  END LOOP;

  v_pg_status := CASE WHEN v_method = 'Tunai' THEN 'SETTLED' ELSE 'PENDING' END;
  v_pg_ref_no := COALESCE(NULLIF(p_payload->>'pgRefNo', ''), 'REF-' || v_trx_id);
  v_mdr_fee := CASE WHEN v_method IN ('Tunai', 'Piutang') THEN 0 ELSE round(v_total_bayar * LEAST(100, GREATEST(0, COALESCE((SELECT config_value::numeric FROM public.app_config WHERE config_key = 'PG_MDR_PCT' AND config_value ~ '^[0-9]+([.][0-9]+)?$'), 0))) / 100) END;
  v_net_amt := v_total_bayar - v_mdr_fee;

  -- 4. Insert ke tabel transactions
  INSERT INTO public.transactions (
    no_nota, waktu, kode_pelanggan, nama_pelanggan, telepon_pelanggan, email_pelanggan,
    kode_sales, nama_sales, items, total_qty, total_ml, subtotal, diskon, total_bayar,
    uang_diterima, kembalian, total_modal, laba_kotor, metode_bayar, catatan,
    pg_id, pg_status, pg_ref_no, request_id, request_user
  ) VALUES (
    v_trx_id,
    v_now,
    COALESCE(NULLIF(p_payload->>'kodePelanggan', ''), 'UMUM'),
    COALESCE(NULLIF(p_payload->>'namaPelanggan', ''), 'Pelanggan Umum'),
    COALESCE(p_payload->>'teleponPelanggan', ''),
    COALESCE(p_payload->>'emailPelanggan', ''),
    COALESCE(NULLIF(p_payload->>'kodeSales', ''), 'SLS-001'),
    COALESCE(NULLIF(p_payload->>'namaSales', ''), 'Kasir'),
    v_items,
    v_count,
    v_volume,
    v_subtotal,
    v_discount,
    v_total_bayar,
    v_received,
    CASE WHEN v_method = 'Piutang' THEN 0 ELSE v_received - v_total_bayar END,
    v_cost,
    v_total_bayar - v_cost,
    COALESCE(NULLIF(p_payload->>'metodeBayar', ''), 'Tunai'),
    COALESCE(NULLIF(p_payload->>'catatan', ''), '-'),
    v_pg_id,
    v_pg_status,
    v_pg_ref_no, v_key, p_payload->>'username'
  );

  -- 5. Insert ke tabel payment_gateway_logs
  INSERT INTO public.payment_gateway_logs (
    id_pg, no_nota, waktu, kode_pelanggan, nama_pelanggan, channel, provider,
    ref_no, nominal_tagihan, biaya_mdr, nominal_bersih, status, nama_sales
  ) VALUES (
    v_pg_id,
    v_trx_id,
    v_now,
    COALESCE(NULLIF(p_payload->>'kodePelanggan', ''), 'UMUM'),
    COALESCE(NULLIF(p_payload->>'namaPelanggan', ''), 'Pelanggan Umum'),
    COALESCE(NULLIF(p_payload->>'metodeBayar', ''), 'Tunai'),
    COALESCE(NULLIF(p_payload->>'pgProvider', ''), 'QRIS Dinamis Wisata Parfum'),
    v_pg_ref_no,
    v_total_bayar,
    v_mdr_fee,
    v_net_amt,
    v_pg_status,
    COALESCE(NULLIF(p_payload->>'namaSales', ''), 'Kasir')
  );

  IF v_method = 'Piutang' THEN
    v_due := GREATEST(0, v_total_bayar - v_received);
    INSERT INTO public.receivables (
      id, no_nota, tanggal, jatuh_tempo, kode_pelanggan, nama_pelanggan, telepon, total_tagihan,
      sudah_dibayar, sisa_piutang, status, riwayat_cicilan, keterangan
    ) VALUES (
      'PIU-' || v_trx_id, v_trx_id, v_now, left(COALESCE(p_payload->>'jatuhTempo', ''), 10),
      COALESCE(p_payload->>'kodePelanggan', 'UMUM'), COALESCE(p_payload->>'namaPelanggan', 'Pelanggan Umum'),
      COALESCE(p_payload->>'teleponPelanggan', ''), v_total_bayar, v_received, v_due,
      CASE WHEN v_due = 0 THEN 'LUNAS' WHEN v_received > 0 THEN 'CICILAN' ELSE 'BELUM LUNAS' END,
      CASE WHEN v_received > 0 THEN jsonb_build_array(jsonb_build_object(
        'tanggal', v_now, 'nominal', v_received, 'metode', 'Tunai', 'catatan', 'DP Kasir'
      )) ELSE '[]'::jsonb END, COALESCE(p_payload->>'catatan', '')
    );
  END IF;

  -- 6. Catat Activity Log
  PERFORM public.internal_append_log(
    'POS_SALE_SAVED',
    COALESCE(p_payload->>'username', 'KASIR'),
    v_trx_id,
    'Simpan transaksi ' || v_trx_id || ' (' || COALESCE(p_payload->>'metodeBayar', 'Tunai') || ' / ' || v_pg_id || ') Rp ' || v_total_bayar::TEXT
  );

  RETURN jsonb_build_object(
    'status', 'success',
    'noNota', v_trx_id,
    'pgId', v_pg_id,
    'waktu', v_now,
    'pgStatus', v_pg_status
  );
EXCEPTION
  WHEN SQLSTATE 'P9101' THEN
    RETURN jsonb_build_object('status', 'error', 'message', SQLERRM);
  WHEN invalid_text_representation OR numeric_value_out_of_range THEN
    RETURN jsonb_build_object('status', 'error', 'message', 'Format transaksi tidak valid.');
END;
$$;

-- Fungsi mutasi hanya dipanggil oleh backend.
REVOKE EXECUTE ON FUNCTION public.rpc_save_pos_transaction(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_delete_transaction_with_rollback(text,boolean,text,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_archive_transactions(text,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rpc_bulk_update_stock(text,text,text,numeric,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.internal_append_log(text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_save_pos_transaction(jsonb), public.rpc_delete_transaction_with_rollback(text,boolean,text,text),
  public.rpc_archive_transactions(text,text), public.rpc_bulk_update_stock(text,text,text,numeric,text),
  public.internal_append_log(text,text,text,text) TO service_role;


CREATE OR REPLACE FUNCTION public.internal_sync_payment_status()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  UPDATE public.transactions
  SET pg_status = CASE WHEN NEW.status = 'TERVERIFIKASI' THEN 'SETTLED' ELSE 'PENDING' END,
      pg_ref_no = NEW.ref_no
  WHERE pg_id = NEW.id_pg AND metode_bayar NOT IN ('Tunai', 'Piutang');
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.internal_sync_payment_status() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS sync_payment_status ON public.payment_gateway_logs;
CREATE TRIGGER sync_payment_status AFTER UPDATE OF status ON public.payment_gateway_logs
FOR EACH ROW WHEN (NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('TERVERIFIKASI', 'PENDING'))
EXECUTE FUNCTION public.internal_sync_payment_status();

COMMIT;
