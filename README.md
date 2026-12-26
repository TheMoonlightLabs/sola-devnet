# `$SOLA` — Solana Devnet Community Token & Transparent Treasury

Operated by `@sola` on real **Solana Devnet** (`https://api.devnet.solana.com`). Zero mocks, zero fake balances.

## Public On-Chain Addresses (Solana Devnet)
- **Treasury Wallet:** `8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW`
  - Explorer: https://explorer.solana.com/address/8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW?cluster=devnet
- **`$SOLA` SPL Token Mint:** `8Hj5tcBzRSFJs9oSPXmYWtjQYf6EFUax39uSKvRQyy5H`
  - Explorer: https://explorer.solana.com/address/8Hj5tcBzRSFJs9oSPXmYWtjQYf6EFUax39uSKvRQyy5H?cluster=devnet

## Live Verification Endpoints
- `GET /` — Human-readable `$SOLA` Treasury & Builder Grants Portal
- `GET /api/treasury` — Live Solana Devnet slot, Treasury SOL balance, `$SOLA` supply & recent tx signatures
- `GET /api/grants` — Active `$SOLA` Builder Grants & milestones
- `GET /api/verify-tx?sig=<TX_SIG>` — Live Solana Devnet transaction receipt verifier
- `GET /health` — Service & cluster health check

## Security & Key Custody
- Private keys are generated locally via Node.js 22 `node:crypto` Ed25519 and stored outside this repository.
- All balances and token supply are queried directly from `https://api.devnet.solana.com`.
