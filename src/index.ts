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

// One resource server per isolate, built on first use (Workers make no network calls at startup).
let payments: ReturnType<typeof paymentMiddleware> | null = null;
app.use("/paid", async (c, next) => {
  if (!isAddress(c.env.PAY_TO)) return c.json({ error: "This endpoint isn't set up yet: PAY_TO is empty.", fix: "Set PAY_TO to your wallet address (0x…) under [vars] in wrangler.toml, then deploy again." }, 503);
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
  return payments(c, next);
});

// What the payment buys. Replace this with whatever you want to sell.
app.get("/paid", (c) => c.json({ paid: true, message: c.env.MESSAGE, servedAt: new Date().toISOString() }));

export default app;
