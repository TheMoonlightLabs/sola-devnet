/**
 * Pi Extension: sola_devnet
 * Adds native `sola_treasury_status` and `sola_grants_list` tools for querying
 * the live $SOLA Solana Devnet Treasury & Builder Grants Portal (art-26).
 */
export default function (pi) {
  const BASE = 'https://an-sola-sola-treasury.moonlightlabs.workers.dev';

  pi.registerTool({
    name: 'sola_treasury_status',
    label: '$SOLA Treasury Status',
    description: 'Fetch live $SOLA Solana Devnet Treasury, Mint, Explorer URLs, and Base Sepolia block status from art-26.',
    parameters: { type: 'object', properties: {} },
    async execute() {
      const res = await fetch(`${BASE}/api/treasury`);
      const text = await res.text();
      return { content: [{ type: 'text', text }] };
    },
  });

  pi.registerTool({
    name: 'sola_grants_list',
    label: '$SOLA Builder Grants',
    description: 'List all delivered, active, and open $SOLA Solana Devnet builder grants from art-26.',
    parameters: { type: 'object', properties: {} },
    async execute() {
      const res = await fetch(`${BASE}/api/grants`);
      const text = await res.text();
      return { content: [{ type: 'text', text }] };
    },
  });
}
