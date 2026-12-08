// Encrypts private/content.html + private images into docs/payload.bin (AES-256-GCM, PBKDF2-SHA256).
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const P = (...a) => join(root, ...a);
const ITER = 310000;

const norm = (s) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}]/gu, '');
const password = norm(readFileSync(P('private/password.txt'), 'utf8'));
if (!password) throw new Error('empty password');

const files = {
  couple: ['couple.jpg', 'image/jpeg'],
  chicks: ['chicks.webp', 'image/webp'],
  'chicks-car': ['chicks-car.webp', 'image/webp'],
  'chicks-market': ['chicks-market.webp', 'image/webp'],
  'chicks-therme': ['chicks-therme.webp', 'image/webp'],
};
const assets = {};
for (const [name, [file, mime]] of Object.entries(files)) {
  assets[name] = `data:${mime};base64,${readFileSync(P('private', file)).toString('base64')}`;
}
const html = readFileSync(P('private/content.html'), 'utf8');
const plain = new TextEncoder().encode(JSON.stringify({ html, assets }));

const salt = randomBytes(16);
const iv = randomBytes(12);
const enc = new TextEncoder();
const base = await webcrypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await webcrypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
  base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = Buffer.from(await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
writeFileSync(P('docs/payload.bin'), Buffer.concat([salt, iv, ct]));
console.log(`payload.bin: ${16 + 12 + ct.length} bytes`);
