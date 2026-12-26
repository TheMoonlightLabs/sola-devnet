import crypto from 'node:crypto';
import fs from 'node:fs';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const ALPHABET_MAP = Object.fromEntries([...ALPHABET].map((c, i) => [c, BigInt(i)]));

export function base58Decode(str) {
  let num = 0n;
  for (const ch of str) {
    if (!(ch in ALPHABET_MAP)) throw new Error(`Invalid base58 char: ${ch}`);
    num = num * 58n + ALPHABET_MAP[ch];
  }
  const bytes = [];
  while (num > 0n) {
    bytes.push(Number(num & 0xffn));
    num >>= 8n;
  }
  bytes.reverse();
  let leadingZeros = 0;
  for (const ch of str) {
    if (ch === '1') leadingZeros++;
    else break;
  }
  return Buffer.concat([Buffer.alloc(leadingZeros, 0), Buffer.from(bytes)]);
}

function encodeShortVec(len) {
  const out = [];
  let rem = len;
  while (true) {
    let elem = rem & 0x7f;
    rem >>= 7;
    if (rem === 0) {
      out.push(elem);
      break;
    }
    out.push(elem | 0x80);
  }
  return Buffer.from(out);
}

/**
 * Builds an unsigned Solana Legacy Message for:
 * 1. SystemProgram.CreateAccount (82 bytes for SPL Token Mint)
 * 2. TokenProgram.InitializeMint2 (decimals = 6, mintAuthority = treasury, freezeAuthority = None)
 */
export function buildCreateMintMessage({ treasuryPubkey, mintPubkey, recentBlockhash, rentLamports = 1461600n }) {
  const SYSTEM_PROGRAM = base58Decode('11111111111111111111111111111111');
  const TOKEN_PROGRAM = base58Decode('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
  const treasury = base58Decode(treasuryPubkey);
  const mint = base58Decode(mintPubkey);
  const blockhash = base58Decode(recentBlockhash);

  // Account keys: [0: treasury (signer, writable), 1: mint (signer, writable), 2: system (readonly), 3: token (readonly)]
  const header = Buffer.from([2, 0, 2]);
  const accounts = Buffer.concat([encodeShortVec(4), treasury, mint, SYSTEM_PROGRAM, TOKEN_PROGRAM]);

  // Instruction 1: SystemProgram::CreateAccount (index 0, lamports u64 LE, space u64 LE = 82, owner = TOKEN_PROGRAM)
  const ix1Data = Buffer.alloc(4 + 8 + 8 + 32);
  ix1Data.writeUInt32LE(0, 0);
  ix1Data.writeBigUInt64LE(BigInt(rentLamports), 4);
  ix1Data.writeBigUInt64LE(82n, 12);
  TOKEN_PROGRAM.copy(ix1Data, 20);
  const ix1 = Buffer.concat([Buffer.from([2]), encodeShortVec(2), Buffer.from([0, 1]), encodeShortVec(ix1Data.length), ix1Data]);

  // Instruction 2: TokenProgram::InitializeMint2 (index 20, decimals u8 = 6, mintAuthority [32], freezeAuthority COption = 0)
  const ix2Data = Buffer.alloc(1 + 1 + 32 + 1);
  ix2Data.writeUInt8(20, 0);
  ix2Data.writeUInt8(6, 1);
  treasury.copy(ix2Data, 2);
  ix2Data.writeUInt8(0, 34);
  const ix2 = Buffer.concat([Buffer.from([3]), encodeShortVec(1), Buffer.from([1]), encodeShortVec(ix2Data.length), ix2Data]);

  return Buffer.concat([header, accounts, blockhash, encodeShortVec(2), ix1, ix2]);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const msg = buildCreateMintMessage({
    treasuryPubkey: '8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW',
    mintPubkey: '8Hj5tcBzRSFJs9oSPXmYWtjQYf6EFUax39uSKvRQyy5H',
    recentBlockhash: 'GRs8juBsaA5scwGRUJfBDV4uSEiPcvrr2UvnEAzFeZpc',
  });
  console.log(JSON.stringify({ ok: true, message_bytes: msg.length, message_base64: msg.toString('base64') }, null, 2));
}
