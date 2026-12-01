'use strict';

const Thermal = (() => {
  let connection;
  let busy = false;
  const encoder = new TextEncoder();
  const byId = id => document.getElementById(id);
  const paper = () => byId('thermal-paper').value === '80' ? 80 : 58;
  const status = message => { byId('thermal-status').textContent = message; };

  function encode(text) {
    const cols = paper() === 80 ? 48 : 32;
    const body = String(text).normalize('NFKD')
      .replace(/\p{Mark}/gu, '')
      .replace(/[^\x20-\x7e\n]/g, ' ')
      .split('\n')
      .flatMap(line => line.match(new RegExp('.{1,' + cols + '}', 'g')) || [''])
      .join('\n');
    const payload = encoder.encode(body);
    const bytes = new Uint8Array(payload.length + 6);
    bytes.set([27, 64]);
    bytes.set(payload, 2);
    bytes.fill(10, payload.length + 2);
    return bytes;
  }

  async function selectPrinter(type) {
    if (type === 'serial') {
      if (!navigator.serial) throw new Error('Web Serial memerlukan Chrome atau Edge desktop.');
      const port = await navigator.serial.requestPort();
      return {
        async write(bytes) {
          await port.open({ baudRate: Number(byId('thermal-baud').value) });
          try {
            const writer = port.writable.getWriter();
            try { await writer.write(bytes); } finally { writer.releaseLock(); }
          } finally { await port.close(); }
        }
      };
    }

    if (!navigator.usb) throw new Error('WebUSB tidak tersedia. Gunakan driver printer.');
    const device = await navigator.usb.requestDevice({ filters: [{ classCode: 7 }] });
    const output = device.configurations.flatMap(config => config.interfaces.flatMap(iface =>
      iface.alternates.filter(alt => alt.interfaceClass === 7).flatMap(alt =>
        alt.endpoints.filter(endpoint => endpoint.direction === 'out' && endpoint.type === 'bulk')
          .map(endpoint => ({ config, iface, alt, endpoint }))
      )
    ))[0];
    if (!output) throw new Error('Antarmuka ESC/POS USB tidak ditemukan. Gunakan driver printer.');
    return {
      async write(bytes) {
        const { config, iface, alt, endpoint } = output;
        await device.open();
        try {
          if (device.configuration?.configurationValue !== config.configurationValue) {
            await device.selectConfiguration(config.configurationValue);
          }
          await device.claimInterface(iface.interfaceNumber);
          await device.selectAlternateInterface(iface.interfaceNumber, alt.alternateSetting);
          for (let offset = 0; offset < bytes.length; offset += 4096) {
            const chunk = bytes.subarray(offset, offset + 4096);
            const result = await device.transferOut(endpoint.endpointNumber, chunk);
            if (result.status !== 'ok' || result.bytesWritten !== chunk.length) {
              throw new Error('Printer tidak menerima semua data.');
            }
          }
        } finally { await device.close(); }
      }
    };
  }

  async function connect() {
    if (busy) return;
    busy = true;
    try {
      const type = byId('thermal-transport').value;
      connection = type === 'driver' ? null : await selectPrinter(type);
      status(connection ? 'Perangkat dipilih. Jalankan uji cetak.' : 'Pilih printer di dialog cetak sistem.');
    } catch (error) {
      connection = null;
      status(error.message || 'Gagal memilih printer.');
    } finally { busy = false; }
  }

  async function print(text, fallback) {
    if (busy) return;
    if (byId('thermal-transport').value === 'driver') return fallback(paper());
    if (!connection) return status('Pilih Sambungkan printer terlebih dahulu.');
    busy = true;
    try {
      await connection.write(encode(text));
      status('Data dikirim. Periksa hasil pada printer.');
    } catch (error) {
      status('Pengiriman gagal. Periksa printer sebelum mengulang. ' + error.message);
    } finally { busy = false; }
  }

  function reset() {
    connection = null;
    status('');
  }

  return { connect, print, reset };
})();
