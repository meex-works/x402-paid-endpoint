<p align="center">
  <a href="https://apps.apple.com/us/app/scrip-x402/id6759881336"><img src=".github/assets/banner.png" alt="x402 paid endpoint: a Cloudflare Worker that charges for an HTTP call in USDC. A caller asks for GET /paid, gets 402 with a price of $0.01, pays, and the facilitator verifies and settles the payment on Base Sepolia before the Worker answers 200 with a receipt." width="100%"></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-FF5A1F?labelColor=090C10" alt="MIT license"></a>
  <a href="https://docs.x402.org"><img src="https://img.shields.io/badge/x402-v2-FF5A1F?labelColor=090C10" alt="x402 v2"></a>
  <a href="https://developers.cloudflare.com/workers/"><img src="https://img.shields.io/badge/Cloudflare-Workers-FF5A1F?labelColor=090C10" alt="Cloudflare Workers"></a>
  <a href="#configuration"><img src="https://img.shields.io/badge/default_network-Base_Sepolia-FF5A1F?labelColor=090C10" alt="Default network: Base Sepolia"></a>
  <a href="https://apps.apple.com/us/app/scrip-x402/id6759881336"><img src="https://img.shields.io/badge/Scrip_x402-lesson_6-FF5A1F?labelColor=090C10" alt="Scrip x402, lesson 6"></a>
</p>

<p align="center">
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/meex-works/x402-paid-endpoint"><b>Deploy to Cloudflare</b></a> ·
  <a href="https://apps.apple.com/us/app/scrip-x402/id6759881336"><b>Scrip x402 on the App Store</b></a> ·
  <a href="https://docs.x402.org"><b>x402 docs</b></a> ·
  <a href="https://faucet.circle.com"><b>Test USDC</b></a>
</p>

# x402 paid endpoint

A Cloudflare Worker that charges for an HTTP call with [x402](https://x402.org). `GET /paid` answers
`402 Payment Required` with its price. Pay it in USDC and it answers `200` with whatever you're selling. It runs in your
own Cloudflare account, on test USDC until you change two settings. It's the template behind lesson 6, "Ship your own",
in [Scrip x402](https://apps.apple.com/us/app/scrip-x402/id6759881336) for iPhone and iPad, and a small, readable start
for anyone who wants to charge per request: the caller needs a wallet, not an account with you.

## What x402 is

x402 is an open standard for paying over HTTP: a server answers a request with `402 Payment Required` and a price. The
client signs a payment and sends the request again, and a facilitator checks the payment and settles it on chain before
the answer comes back with a receipt.

<p align="center">
  <img src=".github/assets/local-run.png" alt="A terminal: curl -i http://localhost:8787/paid answers HTTP/1.1 402 Payment Required with a PAYMENT-REQUIRED header and the body {&quot;error&quot;:&quot;Payment required&quot;}; then node pay.mjs prints 200 with the paid body and a receipt with success: true on network eip155:84532" width="100%">
  <br><sub>One paid call against <code>wrangler dev</code>, 7 December 2026, 02:06 UTC, settled on Base Sepolia. The payer's address is removed and the transaction hash shortened.</sub>
</p>

## What's in it

| File | What it is |
|---|---|
| [`src/index.ts`](src/index.ts) | The whole Worker: a free `GET /` that describes the endpoint, the payment gate, and `GET /paid` |
| [`wrangler.toml`](wrangler.toml) | The Worker's name and its five settings under `[vars]` |
| [`package.json`](package.json) | Pinned dependencies, the `dev`, `deploy` and `typecheck` scripts, and the setting descriptions the Deploy button shows |
| [`tsconfig.json`](tsconfig.json) | TypeScript settings for `npm run typecheck` |

The Worker holds no keys and stores nothing. It needs no KV, D1, Durable Objects or secrets.

## Deploy

### With the button

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/meex-works/x402-paid-endpoint)

Cloudflare copies this repository into a new one on your GitHub or GitLab account, asks for the five
[settings](#configuration), then builds and deploys the Worker with
[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/). Every push to the new repository's
production branch deploys again. Set `PAY_TO` to the address that should receive the money; the rest can stay as they
are. Your endpoint is at `https://x402-paid-endpoint.<your-subdomain>.workers.dev` unless you renamed it.

Then open `wrangler.toml` in your new repository. A deploy replaces variables set in the Cloudflare dashboard with the
file's ([Cloudflare's rule](https://developers.cloudflare.com/workers/wrangler/configuration/#source-of-truth)), so if
`PAY_TO` is still empty there, the next push closes the endpoint again. Put your address in the file.

### By hand

Node 22.12 or later (Wrangler's minimum) and a Cloudflare account.

```sh
git clone https://github.com/meex-works/x402-paid-endpoint.git
cd x402-paid-endpoint
npm install
```

In `wrangler.toml`, change `name` to your Worker's name and set `PAY_TO` under `[vars]`. Then:

```sh
npx wrangler login
npm run deploy
```

Wrangler prints the Worker's URL when it's done.

## Configuration

All five are plain variables under `[vars]` in `wrangler.toml`. None is a secret: `PAY_TO` is a public address.

| Variable | Default | What it does |
|---|---|---|
| `PAY_TO` | `""` (empty) | The wallet that receives payments: `0x` and 40 hex characters. While it's empty or not shaped like an address, `GET /paid` answers `503` and takes nothing. |
| `PRICE` | `"$0.01"` | What one call costs, in US dollars. `"$0.01"`, `"0.01"` and `"0.01 USD"` all work. On the wire it's USDC's smallest unit (6 decimals), so `$0.01` is `"10000"`; digits past the sixth decimal are dropped, not rounded. |
| `NETWORK` | `"eip155:84532"` | Where payments settle, as a [CAIP-2](https://docs.x402.org/core-concepts/network-and-token-support) id. `eip155:84532` is Base Sepolia, the test network: its USDC has no value. `eip155:8453` is Base, with real USDC. |
| `MESSAGE` | `"Paid. This is your endpoint, taking x402 payments."` | What a caller who paid gets back from `GET /paid`. |
| `FACILITATOR_URL` | `"https://x402.org/facilitator"` | The service that verifies and settles payments. The default needs no account or key and covers test networks only: on EVM, Base Sepolia. |

To try a value locally without editing the file, pass it to Wrangler: `npx wrangler dev --var PAY_TO:0xYourAddress`.

### Real USDC on Base

Set `NETWORK` to `eip155:8453` and `FACILITATOR_URL` to a facilitator that settles `exact` payments on Base. The x402
docs say the x402.org facilitator is
[for development and test networks](https://docs.x402.org/core-concepts/facilitator), and its own `/supported` list
agrees. The Worker asks the facilitator's `/supported` once and refuses to open the gate on a network it doesn't
settle (see the `503` [below](#errors)). This template sends the facilitator no credentials; if yours needs an API key,
pass `createAuthHeaders` to the `HTTPFacilitatorClient` in `src/index.ts`.

## What it answers

### `GET /`: free

What the endpoint sells and how to pay for it. Real output from `wrangler dev`, formatted, with `payTo` replaced:

```json
{
  "name": "x402 paid endpoint",
  "paid": "GET /paid",
  "price": "$0.01",
  "network": "eip155:84532",
  "payTo": "<your PAY_TO>",
  "ready": true,
  "note": "Call GET /paid. It answers 402 with the price; pay with any x402 client and it answers 200."
}
```

With `PAY_TO` empty, `payTo` is `null`, `ready` is `false` and `note` says where to set it.

### `GET /paid` without a payment: `402`

```http
HTTP/1.1 402 Payment Required
Content-Length: 28
Content-Type: application/json
Cache-Control: no-store
PAYMENT-REQUIRED: eyJ4NDAyVmVyc2lvbiI6MiwiZXJyb3IiOiJQYXltZW50IHJ…

{"error":"Payment required"}
```

The offer is base64 JSON in the `PAYMENT-REQUIRED` header, cut short above. Decoded, with `payTo` replaced:

```json
{
  "x402Version": 2,
  "error": "Payment required",
  "resource": {
    "url": "http://localhost:8787/paid",
    "description": "A paid call to an x402 endpoint",
    "mimeType": "application/json"
  },
  "accepts": [
    {
      "scheme": "exact",
      "network": "eip155:84532",
      "amount": "10000",
      "asset": "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
      "payTo": "<your PAY_TO>",
      "maxTimeoutSeconds": 300,
      "extra": { "name": "USDC", "version": "2" }
    }
  ]
}
```

- `amount` is the price in USDC's smallest unit: `10000` is $0.01.
- `asset` is the USDC token contract on Base Sepolia. It's not a wallet: the x402 SDK picks it for this network.
- `maxTimeoutSeconds`: the signed payment is valid for 300 seconds.
- `extra` is the token's EIP-712 name and version, which the payer signs against. Base Sepolia's USDC calls itself
  `"USDC"`; Base's calls itself `"USD Coin"`. Clients read it from here.

A browser gets a short HTML "Payment Required" page instead of the JSON, with the same header. There's no wallet in
that page: that would take `@x402/paywall`, which this template doesn't include.

### `GET /paid` with a payment: `200`

The status and the headers that matter, as Node's `fetch` prints them, then the body:

```http
200 OK
cache-control: private
content-type: application/json
payment-response: eyJzdWNjZXNzIjp0cnVlLCJwYXllciI6…

{"paid":true,"message":"Paid. This is your endpoint, taking x402 payments.","servedAt":"2026-12-07T02:06:26.813Z"}
```

The receipt is base64 JSON in `PAYMENT-RESPONSE`. Decoded, with the payer replaced and the hash shortened:

```json
{
  "success": true,
  "payer": "<the paying wallet>",
  "transaction": "0xea53ebd66b…a316586f",
  "network": "eip155:84532"
}
```

`transaction` is the USDC transfer to `PAY_TO`, on chain. Look it up on any Base Sepolia explorer, such as
`https://base-sepolia.blockscout.com/tx/<transaction>`.

### Errors

| Status | When | Body |
|---|---|---|
| `402` | No payment, or one that doesn't verify. The reason is in the body and in `PAYMENT-REQUIRED`'s `error`. | `{"error":"invalid_exact_evm_insufficient_balance"}` (a payer with no USDC), `{"error":"invalid_exact_evm_nonce_already_used"}` (a payment sent twice) |
| `402` | Your handler answered, but the payment didn't settle. The caller doesn't get your response. | `{}` |
| `503` | `PAY_TO` is empty, or set but not an address. | `{"error":"This endpoint isn't set up yet: PAY_TO is empty.","fix":"Set PAY_TO to your wallet address (0x…) under [vars] in wrangler.toml, then deploy again."}` (or "PAY_TO isn't a wallet address.") |
| `503` | The facilitator's `/supported` doesn't list `exact` on `NETWORK`. | `{"error":"The payment gate can't take this network.","fix":"Check that FACILITATOR_URL (https://x402.org/facilitator) supports NETWORK (eip155:8453). …"}` |
| `502` | The facilitator answered the verify call with an error. | `{"error":"<the facilitator's message>"}` |
| `503` | The facilitator can't be reached. The gate is rebuilt on the next request. | `{"error":"The payment gate couldn't start.","fix":"Check that FACILITATOR_URL (…) supports NETWORK (…). …"}` |
| `405` | `HEAD /paid`. Only `GET` is sold; a `HEAD` would otherwise run your handler without a payment. | empty, with `Allow: GET` |
| `404` | Any other path, and any method on `/paid` other than `GET` or `HEAD`. | `404 Not Found` |

## Pay it from a client

Any x402 client can pay it. In [Scrip x402](https://apps.apple.com/us/app/scrip-x402/id6759881336), lesson 6 copies your
wallet address for `PAY_TO`, opens the Deploy button, then reads your endpoint's free `GET /`, pays `GET /paid` once on
Base Sepolia and checks the transfer on chain.

From Node, with the official client, in a folder of its own:

```sh
mkdir x402-buyer && cd x402-buyer
npm install @x402/fetch@2.31.0 @x402/evm@2.31.0 viem
```

Save this as `pay.mjs`:

```js
import { wrapFetchWithPaymentFromConfig, decodePaymentResponseHeader } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm";
import { privateKeyToAccount } from "viem/accounts";

const url = process.argv[2] ?? "http://localhost:8787/paid";
const buyer = privateKeyToAccount(process.env.BUYER_KEY); // a test wallet, not PAY_TO

const pay = wrapFetchWithPaymentFromConfig(fetch, {
  schemes: [{ network: "eip155:84532", client: new ExactEvmScheme(buyer) }],
});

const res = await pay(url);
console.log(res.status, await res.text());
const receipt = res.headers.get("PAYMENT-RESPONSE");
if (receipt) console.log(decodePaymentResponseHeader(receipt));
```

Then give it a test wallet's private key and run it:

```sh
read -rs BUYER_KEY && export BUYER_KEY    # paste the key; it isn't echoed or saved in your history
node pay.mjs                              # or: node pay.mjs https://<your-worker>.workers.dev/paid
```

It asks, gets the `402`, signs for the price, asks again with the payment in a `PAYMENT-SIGNATURE` header, and prints
the `200` and the receipt (the second half of the picture above).

- Use a wallet you keep for testing, and not the one in `PAY_TO`: paying yourself moves no money.
- Test USDC on Base Sepolia comes from [Circle's faucet](https://faucet.circle.com). The payer needs no ETH: the
  facilitator sends the transaction and pays the gas.
- `@x402/fetch` refuses any single payment over $1 unless you raise `spendControls.maxAmountPerPayment` in its config.
- The key stays in the client. Never put a private key in the Worker, its `wrangler.toml` or this repository.

## Testing

There's no test suite. The checks are the type check and a local run:

```sh
npm run typecheck
npx wrangler dev --var PAY_TO:0xYourAddress    # serves http://localhost:8787
```

In another terminal:

```sh
curl -s http://localhost:8787/        # 200, "ready": true
curl -i http://localhost:8787/paid    # 402, with the offer in PAYMENT-REQUIRED
```

Then run `node pay.mjs` from the client folder above: `200`, and a receipt with a transaction hash. Without `--var`,
`PAY_TO` is the file's empty value and `/paid` answers `503`.

`wrangler dev` runs the Worker on your machine, but it calls the real facilitator, and a payment settles on Base
Sepolia for real. Test USDC, real transactions.

## Make it yours

- Replace the `GET /paid` handler at the bottom of `src/index.ts` with what you sell.
- Change `name` in `wrangler.toml`, and the route's `description` in `src/index.ts`: it appears in every 402.
- The gate covers `GET /paid` only, at one price. To charge for another path, add it to the routes passed to
  `paymentMiddleware(...)` and to the `app.use(...)` that guards them.
- If your handler throws or answers with a status of 400 or more, the payment isn't settled and the caller keeps the
  money. Use that for "nothing to sell this time".

## Good to know

- **Test network by default.** Base Sepolia's USDC has no value. Real money takes two settings and a facilitator that
  settles Base ([above](#real-usdc-on-base)).
- **When money moves.** The Worker checks the payment with the facilitator before your handler runs, and settles it
  after your handler answers and before the response leaves. Your response is held in memory until then: it isn't
  streamed.
- **Timing.** In our local runs a paid call took about 1 second end to end, most of it the facilitator settling on Base
  Sepolia. The x402 SDK waits up to 90 seconds for each facilitator call; a settle that times out may still have gone
  through.
- **One payment, once.** Each payment is a signed USDC authorization, good for 300 seconds, and it settles at most once.
  Sending the same one again gets `402` with `invalid_exact_evm_nonce_already_used`.
- **Check `PAY_TO` twice.** The Worker only checks that it's shaped like an address. A typo with the right shape still
  takes payments, to an address you don't control. Paste it; don't type it.
- **`"ready": true` is a promise about `PAY_TO` only.** The free page doesn't ask the facilitator. The first
  `GET /paid` does, and the Worker keeps the answer for as long as that isolate lives.
- **No CORS.** A web page on another origin can't read the `402` or pay from the browser. Server-side and native clients
  are fine. To allow it, add Hono's [`cors()`](https://hono.dev/docs/middleware/builtin/cors) and expose the
  `PAYMENT-REQUIRED` and `PAYMENT-RESPONSE` headers.
- **Workers Free.** The free plan allows 100,000 requests a day and
  [10 ms of CPU time per request](https://developers.cloudflare.com/workers/platform/limits/); waiting on the
  facilitator doesn't count. We haven't measured this Worker's CPU time on the free plan. If paid calls fail with error
  1102, that's the limit.
- **Public by design.** A settled payment is on chain for anyone to read: payer, `PAY_TO`, amount and time. The
  facilitator sees each payment it checks. The Worker itself keeps nothing.

## Built with

[x402](https://github.com/x402-foundation/x402) (Apache-2.0), [Hono](https://hono.dev) (MIT) and
[Wrangler](https://developers.cloudflare.com/workers/wrangler/) (MIT or Apache-2.0), on Cloudflare Workers.

## License

MIT, © 2026 SHYGUY LLC. See [LICENSE](LICENSE).
