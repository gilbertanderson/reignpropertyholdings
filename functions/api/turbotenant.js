// Optional TurboTenant extras for the apply page, switched on from the
// Cloudflare Pages dashboard without a deploy. Each one is null until its
// variable is set, and the page shows nothing for a null.
//
//   TURBOTENANT_EMBED_OWNER_ID  Account → Settings → Advanced → "Embed Your
//                               Property List". Copy the id, don't guess it:
//                               a wrong id renders TurboTenant's empty state
//                               silently (HANDOFF.md §2a).
//   TURBOTENANT_SHOWING_URL     Showing Scheduling booking link
//   TURBOTENANT_PRESCREEN_URL   Shareable pre-screener link
//
// TurboTenant has no public API (HANDOFF.md §1); these are its official,
// documented share surfaces, nothing more.

import { isTurboTenantUrl, withAttribution } from "../_shared/turbotenant.js";

export const EMBED_BASE = "https://rental.turbotenant.com/embedpropertylist.html";
// The id lands in a URL fragment, so keep it to characters that can't break out.
const OWNER_ID = /^[A-Za-z0-9_-]{4,64}$/;

export function embedUrl(env) {
  const id = (env.TURBOTENANT_EMBED_OWNER_ID || "").toString().trim();
  return OWNER_ID.test(id) ? `${EMBED_BASE}#/${id}` : null;
}

function link(value, content) {
  return isTurboTenantUrl(value)
    ? withAttribution(value.toString().trim(), { campaign: "apply", content })
    : null;
}

export function config(env) {
  return {
    embed: embedUrl(env),
    showings: link(env.TURBOTENANT_SHOWING_URL, "showings"),
    prescreen: link(env.TURBOTENANT_PRESCREEN_URL, "prescreen"),
  };
}

export function onRequest({ request, env }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(JSON.stringify({ error: "method not allowed" }), { status: 405, headers: { "Content-Type": "application/json; charset=utf-8" } });
  }
  return new Response(JSON.stringify(config(env || {})), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
