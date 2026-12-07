import { Hono } from "hono";
import { paymentMiddleware, x402ResourceServer } from "@x402/hono";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { ExactEvmScheme } from "@x402/evm/exact/server";

type Env = { PAY_TO: string; PRICE: string; NETWORK: string; MESSAGE: string; FACILITATOR_URL: string };

const app = new Hono<{ Bindings: Env }>();
const isAddress = (s: string) => /^0x[0-9a-fA-F]{40}$/.test(s ?? "");

// Free: what this endpoint sells and how to pay for it.
app.get("/", (c) =>
  c.json({
    name: "x402 paid endpoint",
    paid: "GET /paid",
    price: c.env.PRICE,
    network: c.env.NETWORK,
    payTo: isAddress(c.env.PAY_TO) ? c.env.PAY_TO : null,
    ready: isAddress(c.env.PAY_TO),
    note: isAddress(c.env.PAY_TO)
      ? "Call GET /paid. It answers 402 with the price; pay with any x402 client and it answers 200."
      : "Set PAY_TO to your wallet address (0x…) under [vars] in wrangler.toml, then deploy again.",
  }),
);

// One resource server per isolate, built on the first paid GET (Workers make no network calls at startup, and the
// middleware starts syncing with the facilitator as soon as it's built, so only a request that pays may build it).
let payments: ReturnType<typeof paymentMiddleware> | null = null;
// Does the facilitator settle `exact` on NETWORK? Asked once per isolate (the answer, never a promise, is kept: a promise
// made in one request can't be awaited in another). If it can't be asked, the gate is left to try.
let supportsNetwork: boolean | undefined;
async function facilitatorSupports(url: string, network: string): Promise<boolean | undefined> {
  try {
    const r = await fetch(url.replace(/\/$/, "") + "/supported");
    if (!r.ok) return undefined;
    const j = (await r.json()) as { kinds?: { scheme?: string; network?: string }[] };
    return (j.kinds ?? []).some((k) => k.scheme === "exact" && k.network === network);
  } catch {
    return undefined;
  }
}
const gateFix = (env: Env) =>
  `Check that FACILITATOR_URL (${env.FACILITATOR_URL}) supports NETWORK (${env.NETWORK}). The default facilitator covers test networks only; for Base mainnet (eip155:8453), point FACILITATOR_URL at one that supports it.`;

app.use("/paid", async (c, next) => {
  // The router answers HEAD with the GET handler, and the payment gate only matches GET, so HEAD would run it unpaid.
  if (c.req.method === "HEAD") return c.body(null, 405, { Allow: "GET" });
  if (c.req.method !== "GET") return next();
  if (!isAddress(c.env.PAY_TO)) return c.json({ error: c.env.PAY_TO ? "This endpoint isn't set up yet: PAY_TO isn't a wallet address." : "This endpoint isn't set up yet: PAY_TO is empty.", fix: "Set PAY_TO to your wallet address (0x…) under [vars] in wrangler.toml, then deploy again." }, 503);
  supportsNetwork ??= await facilitatorSupports(c.env.FACILITATOR_URL, c.env.NETWORK);
  if (supportsNetwork === false) return c.json({ error: "The payment gate can't take this network.", fix: gateFix(c.env) }, 503);
  payments ??= paymentMiddleware(
    {
      "GET /paid": {
        accepts: [{ scheme: "exact", price: c.env.PRICE, network: c.env.NETWORK as `${string}:${string}`, payTo: c.env.PAY_TO }],
        description: "A paid call to an x402 endpoint",
        mimeType: "application/json",
      },
    },
    new x402ResourceServer(new HTTPFacilitatorClient({ url: c.env.FACILITATOR_URL })).register(
      c.env.NETWORK as `${string}:${string}`,
      new ExactEvmScheme(),
    ),
  );
  const res = await payments(c, next);
  // The gate returns its own error response rather than setting c.res, so read the status from what it returned.
  if ((res instanceof Response ? res.status : c.res.status) >= 500) {
    payments = null;   // rebuilt on the next request
    return c.json({ error: "The payment gate couldn't start.", fix: gateFix(c.env) }, 503);
  }
  return res;
});

// What the payment buys. Replace this with whatever you want to sell.
app.get("/paid", (c) => c.json({ paid: true, message: c.env.MESSAGE, servedAt: new Date().toISOString() }));

export default app;
