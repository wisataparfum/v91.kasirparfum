'use strict';

/**
 * WISATA PARFUM POS — THERMAL PRINTER 58MM ENGINE
 * Mendukung: Bluetooth Direct (Web Bluetooth BLE), USB/COM Direct (Web Serial / WebUSB),
 * RawBT (Android), dan Dialog Cetak OS (Desktop 58mm).
 */
const Thermal = (() => {
  const PREFS_KEY = 'wp_pos_printer_prefs_v1';
  const BLE_SERVICE_UUIDS = [
    '000018f0-0000-1000-8000-00805f9b34fb',
    '0000ff00-0000-1000-8000-00805f9b34fb',
    '0000ffe0-0000-1000-8000-00805f9b34fb',
    '49535343-fe7d-4ae5-8fa9-9fafd205e455',
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f'
  ];

  const encoder = new TextEncoder();
  let activeConn = null; // { type: 'bluetooth'|'usb', name: string, write: fn, close?: fn }
  let busy = false;
  let connectingType = '';

  function getPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        mode: ['auto', 'bluetooth', 'usb', 'os'].includes(parsed.mode) ? parsed.mode : 'auto',
        baudRate: Number(parsed.baudRate) || 9600,
        feedLines: Math.min(8, Math.max(1, Number(parsed.feedLines) || 3)),
        autoPrint: Boolean(parsed.autoPrint)
      };
    } catch (_) {
      return { mode: 'auto', baudRate: 9600, feedLines: 3, autoPrint: false };
    }
  }

  function savePrefs(partial) {
    const next = Object.assign(getPrefs(), partial || {});
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch (_) {}
    syncUI();
    return next;
  }

  function isConnected() {
    return Boolean(activeConn);
  }

  function getConnectionInfo() {
    return activeConn ? { type: activeConn.type, name: activeConn.name } : null;
  }

  function buildEscPosBytes(text, feedLines) {
    const cols = 32;
    const lines = String(text || '')
      .normalize('NFKD')
      .replace(/\p{Mark}/gu, '')
      .replace(/[^\x20-\x7e\n]/g, ' ')
      .split('\n')
      .flatMap(line => (line.length > cols ? line.match(new RegExp('.{1,' + cols + '}', 'g')) : [line]))
      .join('\n');

    const payload = encoder.encode(lines);
    const trailing = Math.min(8, Math.max(1, Number(feedLines) || getPrefs().feedLines || 3));
    const bytes = new Uint8Array(2 + payload.length + trailing);
    bytes[0] = 27; // ESC @
    bytes[1] = 64;
    bytes.set(payload, 2);
    bytes.fill(10, 2 + payload.length);
    return bytes;
  }

  function padRow(left, right, width) {
    const w = width || 32;
    const l = String(left || '');
    const r = String(right || '');
    const space = w - l.length - r.length;
    if (space >= 1) return l + ' '.repeat(space) + r;
    const maxL = Math.max(4, w - r.length - 1);
    return l.slice(0, maxL) + ' ' + r;
  }

  function formatReceiptText(trx, settings) {
    const s = settings || {};
    const store = String(s.storeName || 'WISATA PARFUM').toUpperCase();
    const addr = String(s.storeAddress || '').trim();
    const wa = String(s.waPhone || '').trim();
    const sep = '-'.repeat(32);
    const out = [
      store,
      ...(addr ? [addr] : []),
      ...(wa ? ['WA: ' + wa] : []),
      sep,
      padRow('Nota:', trx.noNota || '-'),
      padRow('Tgl :', String(trx.waktu || '-').slice(0, 19)),
      padRow('Plg :', trx.namaPelanggan || 'Umum'),
      padRow('Ksr :', trx.namaSales || '-'),
      sep
    ];

    (trx.items || []).forEach(it => {
      out.push(String(it.namaProduk || 'Produk'));
      out.push(padRow(' ' + (it.namaVarian || '') + ' x' + (it.qty || 1), 'Rp ' + (Number(it.subtotal) || 0).toLocaleString('id-ID')));
    });

    out.push(sep);
    out.push(padRow('Subtotal', 'Rp ' + (Number(trx.subtotal) || 0).toLocaleString('id-ID')));
    if (Number(trx.diskon) > 0) {
      out.push(padRow('Diskon', '-Rp ' + Number(trx.diskon).toLocaleString('id-ID')));
    }
    out.push(padRow('TOTAL', 'Rp ' + (Number(trx.totalBayar) || 0).toLocaleString('id-ID')));
    out.push(padRow('Bayar (' + (trx.metodeBayar || 'Tunai') + ')', 'Rp ' + (Number(trx.uangDiterima) || 0).toLocaleString('id-ID')));
    out.push(padRow('Kembali', 'Rp ' + (Number(trx.kembalian) || 0).toLocaleString('id-ID')));
    out.push(sep);
    if (s.receiptFooter) {
      String(s.receiptFooter).split('\n').forEach(line => {
        if (line.trim()) out.push(line.trim());
      });
    } else {
      out.push('Terima kasih telah berbelanja');
    }
    return out.join('\n');
  }

  async function connectBluetooth() {
    if (busy) return false;
    if (!navigator.bluetooth) {
      throw new Error('Browser ini belum mendukung Web Bluetooth. Gunakan Chrome/Edge di Android atau PC.');
    }
    busy = true;
    connectingType = 'bluetooth';
    syncUI();
    try {
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: BLE_SERVICE_UUIDS
      });
      const server = await device.gatt.connect();
      const services = await server.getPrimaryServices();
      let writeChar = null;

      for (const svc of services) {
        const chars = await svc.getCharacteristics();
        for (const ch of chars) {
          if (ch.properties.writeWithoutResponse || ch.properties.write) {
            writeChar = ch;
            break;
          }
        }
        if (writeChar) break;
      }

      if (!writeChar) {
        throw new Error('Printer Bluetooth tersambung, tetapi karakteristik cetak tidak ditemukan.');
      }

      const devName = device.name || 'Printer Bluetooth 58mm';
      device.addEventListener('gattserverdisconnected', () => {
        if (activeConn && activeConn.type === 'bluetooth') {
          activeConn = null;
          syncUI();
        }
      });

      activeConn = {
        type: 'bluetooth',
        name: devName,
        async write(bytes) {
          if (!device.gatt.connected) {
            await device.gatt.connect();
          }
          const chunkSize = 100;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            const chunk = bytes.subarray(i, i + chunkSize);
            if (writeChar.properties.writeWithoutResponse) {
              await writeChar.writeValueWithoutResponse(chunk);
            } else {
              await writeChar.writeValue(chunk);
            }
            if (i + chunkSize < bytes.length) {
              await new Promise(r => setTimeout(r, 25));
            }
          }
        },
        close() {
          try { if (device.gatt.connected) device.gatt.disconnect(); } catch (_) {}
        }
      };
      syncUI();
      return true;
    } finally {
      busy = false;
      connectingType = '';
      syncUI();
    }
  }

  async function connectUsbOrSerial() {
    if (busy) return false;
    busy = true;
    connectingType = 'usb';
    syncUI();
    try {
      const prefs = getPrefs();
      if (navigator.serial) {
        const port = await navigator.serial.requestPort();
        const info = port.getInfo ? port.getInfo() : {};
        const label = info.usbProductId ? ('USB/COM (' + info.usbProductId.toString(16).toUpperCase() + ')') : 'Port USB / COM';
        activeConn = {
          type: 'usb',
          name: label,
          async write(bytes) {
            await port.open({ baudRate: Number(getPrefs().baudRate || prefs.baudRate || 9600) });
            try {
              const writer = port.writable.getWriter();
              try {
                await writer.write(bytes);
              } finally {
                writer.releaseLock();
              }
            } finally {
              await port.close();
            }
          }
        };
        syncUI();
        return true;
      }

      if (navigator.usb) {
        const device = await navigator.usb.requestDevice({ filters: [{ classCode: 7 }] });
        const output = device.configurations.flatMap(config => config.interfaces.flatMap(iface =>
          iface.alternates.filter(alt => alt.interfaceClass === 7).flatMap(alt =>
            alt.endpoints.filter(ep => ep.direction === 'out' && ep.type === 'bulk')
              .map(ep => ({ config, iface, alt, ep }))
          )
        ))[0];
        if (!output) throw new Error('Antarmuka printer USB ESC/POS tidak ditemukan.');
        activeConn = {
          type: 'usb',
          name: device.productName || 'Printer USB 58mm',
          async write(bytes) {
            const { config, iface, alt, ep } = output;
            await device.open();
            try {
              if (device.configuration?.configurationValue !== config.configurationValue) {
                await device.selectConfiguration(config.configurationValue);
              }
              await device.claimInterface(iface.interfaceNumber);
              await device.selectAlternateInterface(iface.interfaceNumber, alt.alternateSetting);
              for (let offset = 0; offset < bytes.length; offset += 4096) {
                const chunk = bytes.subarray(offset, offset + 4096);
                const result = await device.transferOut(ep.endpointNumber, chunk);
                if (result.status !== 'ok' || result.bytesWritten !== chunk.length) {
                  throw new Error('Printer USB tidak menerima semua data.');
                }
              }
            } finally {
              await device.close();
            }
          }
        };
        syncUI();
        return true;
      }

      throw new Error('Browser ini tidak mendukung Web Serial maupun WebUSB. Gunakan Chrome/Edge Desktop.');
    } finally {
      busy = false;
      connectingType = '';
      syncUI();
    }
  }

  function disconnect() {
    if (activeConn && typeof activeConn.close === 'function') {
      activeConn.close();
    }
    activeConn = null;
    syncUI();
  }

  function isAndroidDevice() {
    return /Android/i.test(navigator.userAgent || '');
  }

  function printViaRawBt(text) {
    const encoded = encodeURIComponent(String(text || '') + '\n\n\n');
    window.location.href = 'intent:#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;S.text=' + encoded + ';end;';
  }

  async function print(text, fallbackOsFn) {
    if (busy) return;
    const prefs = getPrefs();
    const mode = prefs.mode;

    if (mode === 'os') {
      if (isAndroidDevice()) {
        printViaRawBt(text);
        return { method: 'rawbt' };
      }
      if (typeof fallbackOsFn === 'function') fallbackOsFn(58);
      return { method: 'os' };
    }

    if (mode === 'bluetooth') {
      if (!activeConn || activeConn.type !== 'bluetooth') {
        throw new Error('Printer Bluetooth belum terhubung. Klik "Hubungkan Bluetooth" terlebih dahulu.');
      }
      busy = true;
      try {
        await activeConn.write(buildEscPosBytes(text, prefs.feedLines));
        return { method: 'bluetooth' };
      } finally {
        busy = false;
      }
    }

    if (mode === 'usb') {
      if (!activeConn || activeConn.type !== 'usb') {
        throw new Error('Printer USB / COM belum terhubung. Klik "Hubungkan USB / COM" terlebih dahulu.');
      }
      busy = true;
      try {
        await activeConn.write(buildEscPosBytes(text, prefs.feedLines));
        return { method: 'usb' };
      } finally {
        busy = false;
      }
    }

    // Mode 'auto'
    if (activeConn) {
      busy = true;
      try {
        await activeConn.write(buildEscPosBytes(text, prefs.feedLines));
        return { method: activeConn.type };
      } finally {
        busy = false;
      }
    }

    if (isAndroidDevice()) {
      printViaRawBt(text);
      return { method: 'rawbt' };
    }

    if (typeof fallbackOsFn === 'function') fallbackOsFn(58);
    return { method: 'os' };
  }

  function syncUI() {
    const prefs = getPrefs();
    const conn = activeConn;

    // 1. Update Topbar Printer Indicator
    const topDot = document.getElementById('topbarPrinterDot');
    const topLabel = document.getElementById('topbarPrinterLabel');
    if (topDot && topLabel) {
      if (conn) {
        topDot.style.background = '#22C55E';
        topLabel.textContent = '58mm Terhubung';
      } else {
        topDot.style.background = '#FACC15';
        topLabel.textContent = 'Printer';
      }
    }

    // 2. Update Modal Status
    const statusDot = document.getElementById('printerModalStatusDot');
    const statusText = document.getElementById('printerModalStatusText');
    const disconnectBtn = document.getElementById('btnPrinterDisconnect');
    const btBtn = document.getElementById('btnConnectBluetooth');
    const usbBtn = document.getElementById('btnConnectUsb');

    if (btBtn) {
      btBtn.disabled = busy;
      btBtn.innerHTML = connectingType === 'bluetooth'
        ? '⏳ Menghubungkan...'
        : (conn && conn.type === 'bluetooth' ? '✅ Bluetooth Terhubung' : '✳️ Hubungkan Bluetooth');
    }
    if (usbBtn) {
      usbBtn.disabled = busy;
      usbBtn.innerHTML = connectingType === 'usb'
        ? '⏳ Menghubungkan...'
        : (conn && conn.type === 'usb' ? '✅ USB/COM Terhubung' : 'Hubungkan USB / COM');
    }
    if (disconnectBtn) {
      disconnectBtn.style.display = conn ? 'inline-flex' : 'none';
    }

    if (statusDot && statusText) {
      if (conn) {
        statusDot.style.background = '#22C55E';
        statusText.textContent = 'Terhubung: ' + conn.name + ' (Siap Cetak Langsung)';
      } else {
        statusDot.style.background = '#F59E0B';
        const modeMap = {
          auto: 'Siap Cetak (Mode Otomatis 58mm)',
          bluetooth: 'Belum Terhubung (Mode Bluetooth Direct)',
          usb: 'Belum Terhubung (Mode USB / COM Direct)',
          os: 'Siap Cetak (Dialog OS / RawBT)'
        };
        statusText.textContent = modeMap[prefs.mode] || modeMap.auto;
      }
    }

    // 3. Highlight Selected Mode Card
    document.querySelectorAll('.printer-mode-card').forEach(card => {
      card.classList.toggle('active', card.getAttribute('data-printer-mode') === prefs.mode);
    });

    // 4. Sync Selects & Checkbox
    const baudSel = document.getElementById('printerBaudSelect');
    if (baudSel) baudSel.value = String(prefs.baudRate);
    const feedSel = document.getElementById('printerFeedSelect');
    if (feedSel) feedSel.value = String(prefs.feedLines);
    const autoChk = document.getElementById('chkAutoPrintAfterSave');
    if (autoChk) autoChk.checked = Boolean(prefs.autoPrint);

    // 5. Update Direct Print Button Label on POS & Modal
    const posBtn = document.getElementById('btnPosPrintAfterSave');
    if (posBtn) {
      posBtn.innerHTML = conn ? '🖨️ Cetak Langsung 58mm' : '🖨️ Cetak Struk 58mm';
    }
  }

  return {
    getPrefs,
    savePrefs,
    isConnected,
    getConnectionInfo,
    formatReceiptText,
    connectBluetooth,
    connectUsbOrSerial,
    disconnect,
    print,
    syncUI
  };
})();
