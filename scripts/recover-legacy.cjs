'use strict';

const { readFileSync, writeFileSync } = require('node:fs');
const XLSX = require('../public/vendor/xlsx.full.min.js');
const [source, output] = process.argv.slice(2);
if (!source || !output || !output.endsWith('.xlsx')) {
  console.error('Penggunaan: node scripts/recover-legacy.cjs /path/index-lama.html /path/master-pribadi.xlsx');
  process.exit(1);
}

const html = readFileSync(source, 'utf8');
const embedded = /^const RAW_DB = (\{[^\r\n]+\});$/m.exec(html);
if (!embedded) throw new Error('RAW_DB tidak ditemukan di HTML versi lama.');
const data = JSON.parse(embedded[1]);
if (!Array.isArray(data.p) || !Array.isArray(data.c)) throw new Error('Format data lama tidak dikenali.');

const products = data.p.map(row => {
  const [code, name, gender, notes, top, middle, base, year, link, description, image] = row;
  return {
    Kode_Produk: code, Inspired_By: name,
    Kategori: code.startsWith('CLS') ? 'CLASSIC' : code.startsWith('LAU') ? 'LAUNDRY' : 'PREMIUM',
    Gender: gender, Notes_Dominan: notes, Top_Notes: top, Middle_Notes: middle,
    Base_Notes: base, Tahun: year, Link_Produk: link, Keterangan: description, Image_URL: image,
    Stok_Ml: 0
  };
});
const customers = data.c.map(([name, phone], index) => ({
  'kode (unik)': 'PLG-' + String(index + 1).padStart(4, '0'),
  nama: name, 'phone/whatsapp': String(phone || '')
}));

const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(products), 'Products');
XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(customers), 'data pelanggan');
writeFileSync(output, XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }), { flag: 'wx', mode: 0o600 });
console.log('Workbook privat dibuat. Periksa stok dan kontak sebelum mengimpor.');
