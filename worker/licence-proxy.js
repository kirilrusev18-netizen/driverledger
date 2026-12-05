/*
 * Miles & Money licence relay for Polar. Optional, free on Cloudflare Workers.
 * Use it only if the app cannot reach Polar directly from the browser.
 * It passes licence checks to Polar's customer-portal licence API, always uses YOUR
 * organisation ID, and only answers your own website.
 *
 * Setup: Cloudflare dashboard > Workers & Pages > Create > Worker > paste this file > Deploy.
 * Then Settings > Variables: add ALLOWED_ORIGIN (e.g. https://yourname.github.io) and ORG_ID
 * (your Polar Organization ID). Add SANDBOX = "true" while testing.
 * Put the worker's address in PRO.proxyUrl in index.html.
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
    const text = await req.text();
    if (text.length > 2000) return new Response("Too large", { status: 413, headers: cors });
    let body;
    try { body = JSON.parse(text); } catch { return new Response("Bad request", { status: 400, headers: cors }); }
    const out = { key: String(body.key || ""), organization_id: env.ORG_ID };
    if (body.activation_id) out.activation_id = String(body.activation_id);
    if (body.label) out.label = String(body.label).slice(0, 60);
    const base = env.SANDBOX === "true" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh";
    const r = await fetch(base + "/v1/customer-portal/license-keys/" + action, {
      method: "POST",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(out),
    });
    return new Response(await r.text(), { status: r.status, headers: { ...cors, "Content-Type": "application/json" } });
  },
};
