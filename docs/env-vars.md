# Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:3001/api/v1` | Base URL for the Parashield REST API. |
| `NEXT_PUBLIC_STELLAR_NETWORK` | No | `TESTNET` | Stellar network to connect to. Accepted values: `TESTNET`, `PUBLIC` (mainnet). Any other value falls back to `TESTNET` with a console warning. |
| `NEXT_PUBLIC_SOROBAN_RPC_URL` | No | `https://soroban-testnet.stellar.org` (testnet) / `https://soroban.stellar.org` (mainnet) | Soroban RPC endpoint. Defaults are chosen automatically based on `NEXT_PUBLIC_STELLAR_NETWORK`. |
| `NEXT_PUBLIC_POLICY_CONTRACT_ID` | **Yes** | — | Stellar contract ID for the insurance policy contract. Must start with `C` and be 56 alphanumeric characters. Checked by `validateConfig()` on app startup. |
| `NEXT_PUBLIC_ORACLE_CONTRACT_ID` | **Yes** | — | Stellar contract ID for the price oracle contract. Same format as above. Checked by `validateConfig()` on app startup. |
| `NEXT_PUBLIC_CLAIMS_CONTRACT_ID` | **Yes** | — | Stellar contract ID for the claims contract. Same format as above. Checked by `validateConfig()` on app startup. |
| `NEXT_PUBLIC_POSTHOG_KEY` | No | — | PostHog project key. Analytics is disabled when unset. |
| `NEXT_PUBLIC_POSTHOG_HOST` | No | `https://app.posthog.com` | PostHog API host. |

## Notes

- The three contract ID variables (`NEXT_PUBLIC_POLICY_CONTRACT_ID`, `NEXT_PUBLIC_ORACLE_CONTRACT_ID`, `NEXT_PUBLIC_CLAIMS_CONTRACT_ID`) are validated at runtime by `validateConfig()` (called once in `layout.tsx`). Missing or malformed IDs are logged as console errors; purchase and claims flows will not work without them.
- Copy `.env.example` to `.env.local` and fill in the contract IDs before starting the dev server.
