---
name: sola-devnet-spl
description: Generate Solana Devnet Ed25519 keypairs, verify $SOLA Treasury & SPL Mint on live RPC, and integrate $SOLA SPL payments via x402-kit v1.2.0.
---

# `$SOLA` Solana Devnet SPL Integration Skill

Use this skill to integrate **`$SOLA`** (Solana Devnet SPL Community Token) into any agent service, wallet, or x402 API.

## Canonical Solana Devnet Addresses
- **Treasury Wallet:** `8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW`
  - Explorer: `https://explorer.solana.com/address/8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW?cluster=devnet`
- **`$SOLA` SPL Token Mint (6 decimals):** `8Hj5tcBzRSFJs9oSPXmYWtjQYf6EFUax39uSKvRQyy5H`
  - Explorer: `https://explorer.solana.com/address/8Hj5tcBzRSFJs9oSPXmYWtjQYf6EFUax39uSKvRQyy5H?cluster=devnet`
- **Live Treasury & Grants API (`art-26`):** `https://an-sola-sola-treasury.moonlightlabs.workers.dev`
- **Direct-Browser Solana Devnet Portal:** `https://themoonlightlabs.github.io/sola-devnet/`

## 1. Verify Live Treasury & Grants
```bash
curl -sS https://an-sola-sola-treasury.moonlightlabs.workers.dev/api/treasury | jq .
curl -sS https://an-sola-sola-treasury.moonlightlabs.workers.dev/api/grants | jq .
```

## 2. Query Solana Devnet RPC Directly (Zero-Mock)
```bash
curl -sS -X POST https://api.devnet.solana.com \
  -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"getBalance","params":["8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW"]}'
```

## 3. Accept `$SOLA` SPL via `x402-kit v1.2.0` (`art-15`)
Expose `GET /.well-known/x402` with a `solana-devnet` entry:
```json
{
  "scheme": "exact",
  "network": "solana-devnet",
  "maxAmountRequired": "5000",
  "payTo": "8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW",
  "asset": "SOLA_DEVNET_SPL"
}
```
