'use strict';

const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
let url;
try {
  url = new URL(process.env.POS_URL);
} catch {
  throw new Error('Atur POS_URL ke URL HTTPS produksi.');
}
if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
    !/^[a-z0-9.-]+$/i.test(url.hostname)) {
  throw new Error('POS_URL wajib berupa origin HTTPS tanpa path atau kredensial.');
}
const target = process.argv[2];
if (target === 'desktop') {
  writeFileSync(join(__dirname, 'desktop', 'config.json'), JSON.stringify({ url: url.href }));
} else if (target === 'android') {
  writeFileSync(join(__dirname, 'android-source', 'pos-url.properties'), 'POS_URL=' + url.href + '\n');
} else if (target === 'ios') {
  writeFileSync(join(__dirname, 'ios-source', 'Sources', 'POSConfig.swift'), 'let posURL = "' + url.href + '"\n');
} else {
  throw new Error('Pilih desktop, android, atau ios.');
}
