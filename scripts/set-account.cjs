'use strict';

require('dotenv').config();
const fs = require('node:fs');
const bcrypt = require('bcryptjs');
const { supabase } = require('../src/config/supabase');

async function main() {
  const [username, role = 'Pemilik', name = username] = process.argv.slice(2);
  if (!/^[a-z0-9._-]{3,64}$/.test(username || '') || !['Pemilik', 'Kasir'].includes(role)) {
    throw new Error('Penggunaan: node scripts/set-account.cjs username Pemilik|Kasir "Nama Lengkap" < input-sandi');
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Isi konfigurasi Supabase di lingkungan lokal sebelum mengatur akun.');
  }
  if (process.stdin.isTTY) throw new Error('Kirim sandi melalui stdin tanpa menampilkannya di layar.');
  const password = fs.readFileSync(0, 'utf8').trim();
  if (password.length < 12 || Buffer.byteLength(password) > 72) throw new Error('Panjang sandi 12 karakter sampai 72 byte.');
  const passwordHash = await bcrypt.hash(password, 12);
  const { error } = await supabase.from('admin_users').upsert({
    username, role, nama_lengkap: name, password_hash: passwordHash, pin_hash: ''
  }, { onConflict: 'username' });
  if (error) throw new Error('Gagal menyimpan akun: ' + error.message);
  console.log('Akun diperbarui dan PIN lama dikosongkan.');
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
