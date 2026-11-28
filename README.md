# x402 paid endpoint

A Cloudflare Worker that charges for an HTTP call with [x402](https://x402.org). It answers `402 Payment Required` with its price, and `200` once a payment in USDC settles. It runs on the free Workers plan, in your own Cloudflare account.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/meex-works/x402-paid-endpoint)

It's the template behind lesson 6, "Ship your own", in the Scrip x402 iPhone app.

## Settings

Cloudflare asks for these while it deploys. You can change them later under the Worker's **Settings → Variables and Secrets**.

| Setting | What it is | Default |
|---|---|---|
| `PAY_TO` | The wallet address that receives the payments (`0x…`) | empty: the endpoint stays closed until you set it |
| `PRICE` | What one call costs, in dollars of USDC | `$0.01` |
| `NETWORK` | `eip155:84532` is Base Sepolia, the test network. `eip155:8453` is Base, with real USDC | `eip155:84532` |
| `MESSAGE` | What a paying caller gets back | a short thank-you |
| `FACILITATOR_URL` | The gate that checks and settles payments | `https://x402.org/facilitator` (free; test networks) |

The default facilitator only covers test networks. To take real USDC on Base, set `NETWORK` to `eip155:8453` and point `FACILITATOR_URL` at a facilitator that supports Base mainnet.

## Try it

```sh
curl -i https://<your-worker>.<your-subdomain>.workers.dev/        # free: price, network, payTo
curl -i https://<your-worker>.<your-subdomain>.workers.dev/paid    # 402, with the offer in PAYMENT-REQUIRED
```

To pay, use any x402 client: the `@x402/fetch` package, or the Scrip x402 app, which pays it once in lesson 6.

## Make it yours

Replace the `/paid` handler in `src/index.ts` with whatever you want to sell. To run it on your own machine:

```sh
npm install
npx wrangler dev
```

## Built with

[x402](https://github.com/x402-foundation/x402) (Apache-2.0), [Hono](https://hono.dev) (MIT) and Cloudflare Workers.

## License

MIT
