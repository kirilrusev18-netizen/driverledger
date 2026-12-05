/*
 * Miles & Money licence relay. Optional, free on Cloudflare Workers.
 * Use it only if the app cannot reach Lemon Squeezy directly from the browser.
 * It passes licence checks to Lemon Squeezy, refuses keys from other products,
 * and only answers your own website.
 *
 * Setup: Cloudflare dashboard > Workers & Pages > Create > Worker > paste this file > Deploy.
 * Then Settings > Variables: add ALLOWED_ORIGIN (e.g. https://yourname.github.io),
 * STORE_ID and PRODUCT_ID. Put the worker's address in PRO.proxyUrl in index.html.
 */
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Accept, Content-Type",
      "Vary": "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (env.ALLOWED_ORIGIN && origin !== env.ALLOWED_ORIGIN) return new Response("Forbidden", { status: 403 });
    const action = new URL(req.url).pathname.replace(/^\/+/, "");
    if (req.method !== "POST" || !["activate", "validate", "deactivate"].includes(action)) {
      return new Response("Not found", { status: 404, headers: cors });
    }
    const body = await req.text();
    if (body.length > 2000) return new Response("Too large", { status: 413, headers: cors });
    const r = await fetch("https://api.lemonsqueezy.com/v1/licenses/" + action, {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    let j;
    try { j = await r.json(); } catch { j = { error: "Licence server error" }; }
    const wrongProduct = j && j.meta && (
      (env.STORE_ID && String(j.meta.store_id) !== String(env.STORE_ID)) ||
      (env.PRODUCT_ID && String(j.meta.product_id) !== String(env.PRODUCT_ID)));
    if (wrongProduct) j = { activated: false, valid: false, error: "That key is for a different product." };
    return new Response(JSON.stringify(j), { status: r.status, headers: { ...cors, "Content-Type": "application/json" } });
  },
};
