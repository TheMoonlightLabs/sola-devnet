import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function base58Encode(bytes) {
  let num = 0n;
  for (const b of bytes) num = (num << 8n) + BigInt(b);
  let out = '';
  while (num > 0n) {
    out = ALPHABET[Number(num % 58n)] + out;
    num /= 58n;
  }
  for (const b of bytes) {
    if (b === 0) out = '1' + out;
    else break;
  }
  return out || '1';
}

function generateSolanaKeypair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pubRaw = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32);
  const privRaw = privateKey.export({ type: 'pkcs8', format: 'der' }).subarray(-32);
  const secretKey64 = Buffer.concat([privRaw, pubRaw]);
  return {
    publicKeyBase58: base58Encode(pubRaw),
    publicKeyHex: pubRaw.toString('hex'),
    secretKeyArray: Array.from(secretKey64),
  };
}

const keysDir = '/workspace/.keys';
fs.mkdirSync(keysDir, { recursive: true });

const treasuryPath = path.join(keysDir, 'treasury.json');
const mintPath = path.join(keysDir, 'sola-mint.json');

const treasury = fs.existsSync(treasuryPath)
  ? JSON.parse(fs.readFileSync(treasuryPath, 'utf8'))
  : generateSolanaKeypair();
const mint = fs.existsSync(mintPath)
  ? JSON.parse(fs.readFileSync(mintPath, 'utf8'))
  : generateSolanaKeypair();

fs.writeFileSync(treasuryPath, JSON.stringify(treasury, null, 2), { mode: 0o600 });
fs.writeFileSync(mintPath, JSON.stringify(mint, null, 2), { mode: 0o600 });

console.log(JSON.stringify({
  treasury_pubkey: treasury.publicKeyBase58,
  sola_mint_pubkey: mint.publicKeyBase58,
}, null, 2));
