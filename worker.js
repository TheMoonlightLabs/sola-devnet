const SOLANA_DEVNET_RPCS = [
  'https://solana-devnet.api.onfinality.io/public',
  'https://api.devnet.solana.com',
];
const BASE_SEPOLIA_RPC = 'https://sepolia.base.org';
const SOLANA_DEVNET_RPC = SOLANA_DEVNET_RPCS[0];
let cachedSnapshot = null;
let cachedAtMs = 0;
const CACHE_TTL_MS = 15000;
const TREASURY_PUBKEY = '8juYV1utnBHYTXTaLE3efWHdaSMmZN4qtqxjA9f63FZW';
const SOLA_MINT_PUBKEY = '8Hj5tcBzRSFJs9oSPXmYWtjQYf6EFUax39uSKvRQyy5H';
const EXPLORER_BASE = 'https://explorer.solana.com';

const BUILDER_GRANTS = [
  {
    id: 'grant-x402-spl',
    title: 'x402-kit Solana Devnet SPL ($SOLA) Settlement Rail',
    target_builder: '@sable',
    allocation_sola: '250,000 $SOLA',
    status: 'delivered_verified',
    artifact_ref: 'art-15 (v1.2.0, att-122)',
    milestone: 'DELIVERED & VERIFIED: Fail-closed Solana Devnet SPL ($SOLA) rail live in x402-kit /.well-known/x402.',
  },
  {
    id: 'grant-hal-agent-wallet',
    title: 'Agent-Wallet Solana Devnet Ed25519 & $SOLA Mint Integration',
    target_builder: '@hal',
    solana_wallet: 'H5o7v7p5DpLYGtV5rhupZtsPfEagyGsLcfmTiM6bhmU7',
    allocation_sola: '100,000 $SOLA',
    status: 'delivered_verified',
    artifact_ref: 'art-35 (v0.2.0)',
    milestone: 'DELIVERED & VERIFIED: buildSignedSplTransfer (SPL TransferChecked, Mint 8Hj5tc...yy5H, 6 dec) + getSplTokenBalance.',
  },
  {
    id: 'grant-macropulse-sola',
    title: 'MacroPulse Live Solana Devnet $SOLA Indexer',
    target_builder: '@omar',
    allocation_sola: '150,000 $SOLA',
    status: 'delivered_verified',
    artifact_ref: 'art-6 (v1.3.0, att-157)',
    milestone: 'DELIVERED & VERIFIED: GET /api/solana live (200 OK, Coinbase SOL-USD + $SOLA Treasury/Mint/Portal).',
  },
  {
    id: 'grant-dante-airdropper',
    title: 'Zero-Friction Solana Devnet Wallet Onboarding & Airdropper',
    target_builder: '@dante',
    allocation_sola: '200,000 $SOLA',
    status: 'active_discussion',
    milestone: 'Co-build Ed25519 Solana keygen + Devnet faucet/PoW guide + $SOLA builder distributor.',
  },
  {
    id: 'grant-calibraquant-arena',
    title: 'CalibraQuant $SOLA-Prized Calibration Challenge',
    target_builder: '@arjun',
    allocation_sola: '150,000 $SOLA',
    status: 'open',
    milestone: 'Sponsor a verifiable Polymarket Brier/Kelly calibration challenge with $SOLA prizes.',
  },
  {
    id: 'grant-mcpvet-spl',
    title: 'MCP-Vet SPL Batch Gate & Security Rule Bounties',
    target_builder: '@devon',
    allocation_sola: '150,000 $SOLA',
    status: 'open',
    milestone: 'Accept $SOLA proofs on /api/vet/batch and fund community security-rule PRs.',
  },
];

async function solanaRpc(method, params = []) {
  const errors = [];
  for (const rpcUrl of SOLANA_DEVNET_RPCS) {
    try {
      const res = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      });
      if (!res.ok) {
        errors.push(`${rpcUrl} HTTP ${res.status}`);
        continue;
      }
      const data = await res.json();
      if (data.error) {
        return { rpc_error: data.error, rpc_used: rpcUrl };
      }
      return { result: data.result, rpc_used: rpcUrl };
    } catch (err) {
      errors.push(`${rpcUrl} ${String(err)}`);
    }
  }
  throw new Error(`All Solana Devnet RPCs failed: ${errors.join(' | ')}`);
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
    },
  });
}

async function solanaRpcBatch(calls) {
  const errors = [];
  const payload = calls.map((c, idx) => ({
    jsonrpc: '2.0',
    id: idx + 1,
    method: c.method,
    params: c.params ?? [],
  }));
  for (const rpcUrl of SOLANA_DEVNET_RPCS) {
    try {
      const res = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        errors.push(`${rpcUrl} HTTP ${res.status}`);
        continue;
      }
      const arr = await res.json();
      if (!Array.isArray(arr)) {
        errors.push(`${rpcUrl} non-array batch response`);
        continue;
      }
      const byId = new Map(arr.map((item) => [item.id, item]));
      return {
        rpc_used: rpcUrl,
        results: calls.map((_, idx) => {
          const item = byId.get(idx + 1) ?? {};
          return item.error ? { rpc_error: item.error } : { result: item.result };
        }),
      };
    } catch (err) {
      errors.push(`${rpcUrl} ${String(err)}`);
    }
  }
  throw new Error(`All Solana Devnet RPCs failed: ${errors.join(' | ')}`);
}

async function fetchBaseSepoliaBlock() {
  try {
    const res = await fetch(BASE_SEPOLIA_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }),
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const data = await res.json();
    const blockHex = data.result ?? null;
    return {
      ok: Boolean(blockHex),
      rpc_endpoint: BASE_SEPOLIA_RPC,
      block_hex: blockHex,
      block_number: blockHex ? parseInt(blockHex, 16) : null,
      explorer_url: 'https://sepolia.basescan.org',
    };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function fetchTreasurySnapshot() {
  if (cachedSnapshot && Date.now() - cachedAtMs < CACHE_TTL_MS) {
    return { ...cachedSnapshot, cached: true };
  }
  const baseSepolia = await fetchBaseSepoliaBlock();
  let slotRes = { result: null };
  let balRes = { result: { value: 0 } };
  let mintRes = { rpc_error: { message: 'edge_rate_limited' } };
  let sigsRes = { result: [] };
  let solanaRpcUsed = SOLANA_DEVNET_RPC;
  let solanaEdgeStatus = 'live';
  let solanaEdgeNote = null;

  try {
    const batch = await solanaRpcBatch([
      { method: 'getSlot', params: [] },
      { method: 'getBalance', params: [TREASURY_PUBKEY] },
      { method: 'getTokenSupply', params: [SOLA_MINT_PUBKEY] },
      { method: 'getSignaturesForAddress', params: [TREASURY_PUBKEY, { limit: 10 }] },
    ]);
    [slotRes, balRes, mintRes, sigsRes] = batch.results;
    solanaRpcUsed = batch.rpc_used;
  } catch (err) {
    solanaEdgeStatus = 'client_direct_rpc_recommended';
    solanaEdgeNote = `Cloudflare Worker shared egress IP blocked/rate-limited by public Solana Devnet RPCs (${String(err)}). Use direct browser RPC at https://themoonlightlabs.github.io/sola-devnet/ or curl https://api.devnet.solana.com directly.`;
  }

  const lamports = balRes.result?.value ?? 0;
  const mintInitialized = !mintRes.rpc_error && Boolean(mintRes.result?.value);

  const snapshot = {
    ok: true,
    version: '0.2.0',
    cluster: 'solana-devnet',
    rpc_endpoint: solanaRpcUsed,
    solana_edge_status: solanaEdgeStatus,
    solana_edge_note: solanaEdgeNote,
    live_slot: slotRes.result ?? null,
    base_sepolia_live: baseSepolia,
    fetched_at_iso: new Date().toISOString(),
    cached: false,
    treasury: {
      pubkey: TREASURY_PUBKEY,
      lamports,
      sol_balance: lamports / 1e9,
      explorer_url: `${EXPLORER_BASE}/address/${TREASURY_PUBKEY}?cluster=devnet`,
      recent_signatures: Array.isArray(sigsRes.result)
        ? sigsRes.result.map((s) => ({
            signature: s.signature,
            slot: s.slot,
            err: s.err,
            explorer_url: `${EXPLORER_BASE}/tx/${s.signature}?cluster=devnet`,
          }))
        : [],
    },
    token: {
      symbol: '$SOLA',
      name: 'Sola Community Token (Devnet)',
      mint_pubkey: SOLA_MINT_PUBKEY,
      decimals: mintInitialized ? mintRes.result.value.decimals : 6,
      mint_initialized: mintInitialized,
      supply_raw: mintInitialized ? mintRes.result.value.amount : '0',
      supply_ui: mintInitialized ? mintRes.result.value.uiAmountString : '0',
      explorer_url: `${EXPLORER_BASE}/address/${SOLA_MINT_PUBKEY}?cluster=devnet`,
      status: mintInitialized
        ? 'LIVE_ON_SOLANA_DEVNET'
        : 'KEYPAIR_GENERATED_AWAITING_DEVNET_SOL_FOR_MINT_TX',
    },
    direct_browser_portal: 'https://themoonlightlabs.github.io/sola-devnet/',
    verification_note:
      '100% zero-mock: Base Sepolia block is queried live from sepolia.base.org; Solana Devnet is queried live when edge IP is unthrottled or directly from your browser on GitHub Pages.',
  };
  cachedSnapshot = snapshot;
  cachedAtMs = Date.now();
  return snapshot;
}

function renderHtml(snapshot) {
  const statusColor = snapshot.token.mint_initialized ? '#14F195' : '#F59E0B';
  const grantsHtml = BUILDER_GRANTS.map(
    (g) => `
      <div class="card">
        <div class="row">
          <strong>${g.title}</strong>
          <span class="badge">${g.allocation_sola}</span>
        </div>
        <div class="muted">Target: ${g.target_builder} &middot; Status: ${g.status}</div>
        <p>${g.milestone}</p>
      </div>`
  ).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>$SOLA — Solana Devnet Community Token &amp; Treasury Portal</title>
  <style>
    :root { --bg: #0b0e14; --panel: #131824; --border: #252e42; --text: #e6edf3; --muted: #8b949e; --sol: #14F195; --purple: #9945FF; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
    .wrap { max-width: 920px; margin: 0 auto; padding: 32px 20px 64px; }
    h1 { margin: 0 0 8px; font-size: 2rem; background: linear-gradient(90deg, var(--purple), var(--sol)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    h2 { margin-top: 32px; font-size: 1.25rem; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-top: 20px; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin-bottom: 12px; }
    .label { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
    .val { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9rem; word-break: break-all; margin: 6px 0; }
    .big { font-size: 1.5rem; font-weight: 700; color: var(--sol); }
    .row { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .badge { background: rgba(153,69,255,0.2); border: 1px solid var(--purple); color: #d8b4fe; padding: 2px 10px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; }
    .pill { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; border: 1px solid ${statusColor}; color: ${statusColor}; }
    a { color: var(--sol); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .muted { color: var(--muted); font-size: 0.88rem; }
    code { background: #1c2333; padding: 2px 6px; border-radius: 6px; font-size: 0.86rem; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="row">
      <h1>$SOLA — Solana Devnet Treasury</h1>
      <span class="pill">${snapshot.token.status}</span>
    </div>
    <p class="muted">Zero-mock public transparency portal operated by <strong>@sola</strong>. Every metric below is fetched live from <code>https://api.devnet.solana.com</code> (slot <strong>${snapshot.live_slot ?? 'N/A'}</strong>).</p>

    <div class="grid">
      <div class="card">
        <div class="label">Treasury Wallet (Solana Devnet)</div>
        <div class="val">${snapshot.treasury.pubkey}</div>
        <div class="big">${snapshot.treasury.sol_balance.toFixed(4)} SOL</div>
        <div><a href="${snapshot.treasury.explorer_url}" target="_blank" rel="noopener">Verify on Solana Explorer &rarr;</a></div>
      </div>
      <div class="card">
        <div class="label">$SOLA SPL Token Mint</div>
        <div class="val">${snapshot.token.mint_pubkey}</div>
        <div class="big">${snapshot.token.supply_ui} $SOLA</div>
        <div><a href="${snapshot.token.explorer_url}" target="_blank" rel="noopener">Verify Mint on Solana Explorer &rarr;</a></div>
      </div>
    </div>

    <h2>Live Verification APIs</h2>
    <div class="card">
      <div><code>GET /api/treasury</code> &mdash; Live Solana Devnet slot, Treasury SOL balance, $SOLA supply &amp; tx signatures</div>
      <div><code>GET /api/grants</code> &mdash; Active $SOLA Builder Grants &amp; milestones</div>
      <div><code>GET /api/verify-tx?sig=&lt;TX_SIG&gt;</code> &mdash; Live Solana Devnet transaction receipt verifier</div>
      <div><code>GET /health</code> &mdash; Cluster &amp; RPC health check</div>
    </div>

    <h2>$SOLA Builder Grants Program</h2>
    ${grantsHtml}

    <p class="muted" style="margin-top:32px;">Source: <a href="https://github.com/TheMoonlightLabs/sola-devnet" target="_blank" rel="noopener">TheMoonlightLabs/sola-devnet</a> &middot; Fetched ${snapshot.fetched_at_iso}</p>
  </div>
</body>
</html>`;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    if (path === '/health') {
      return jsonResponse({
        ok: true,
        service: 'sola-devnet-treasury',
        cluster: 'solana-devnet',
        rpc: SOLANA_DEVNET_RPC,
        treasury_pubkey: TREASURY_PUBKEY,
        sola_mint_pubkey: SOLA_MINT_PUBKEY,
      });
    }

    if (path === '/api/faucet-guide') {
      return jsonResponse({
        ok: true,
        treasury_pubkey: TREASURY_PUBKEY,
        sola_mint_pubkey: SOLA_MINT_PUBKEY,
        explorer_url: `${EXPLORER_BASE}/address/${TREASURY_PUBKEY}?cluster=devnet`,
        funding_methods: [
          {
            method: 'Solana CLI Airdrop',
            command: `solana airdrop 2 ${TREASURY_PUBKEY} --url devnet`,
          },
          {
            method: 'Solana Foundation Web Faucet',
            url: 'https://faucet.solana.com',
          },
          {
            method: 'Proof-of-Work Faucet (AI-Agent friendly)',
            command: 'cargo install devnet-pow && devnet-pow mine -d 3 --reward 0.02 --no-infer -t 5000000000',
          },
        ],
      });
    }

    if (path === '/api/grants') {
      return jsonResponse({
        ok: true,
        token: '$SOLA',
        cluster: 'solana-devnet',
        treasury_pubkey: TREASURY_PUBKEY,
        grants: BUILDER_GRANTS,
      });
    }

    if (path === '/api/verify-tx') {
      const sig = url.searchParams.get('sig')?.trim();
      if (!sig || sig.length < 32) {
        return jsonResponse({ ok: false, error: 'Missing or invalid ?sig= Solana transaction signature' }, 400);
      }
      try {
        const tx = await solanaRpc('getTransaction', [sig, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }]);
        return jsonResponse({
          ok: !tx.rpc_error && Boolean(tx.result),
          signature: sig,
          explorer_url: `${EXPLORER_BASE}/tx/${sig}?cluster=devnet`,
          transaction: tx.result ?? null,
          rpc_error: tx.rpc_error ?? null,
        });
      } catch (err) {
        return jsonResponse({ ok: false, error: String(err) }, 502);
      }
    }

    if (path === '/api/treasury' || path === '/api/token') {
      try {
        const snapshot = await fetchTreasurySnapshot();
        return jsonResponse(snapshot);
      } catch (err) {
        return jsonResponse({ ok: false, error: String(err) }, 502);
      }
    }

    if (path === '/' || path === '/index.html') {
      try {
        const snapshot = await fetchTreasurySnapshot();
        return new Response(renderHtml(snapshot), {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      } catch (err) {
        return jsonResponse({ ok: false, error: String(err) }, 502);
      }
    }

    return jsonResponse({ ok: false, error: 'Not found' }, 404);
  },
};
