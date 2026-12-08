import { injectAnalytics } from "./_shared/analytics.js";

// Injects Cloudflare Web Analytics into HTML responses when
// CLOUDFLARE_WEB_ANALYTICS_TOKEN is configured. Static assets and API routes
// pass through unchanged.
export async function onRequest(context) {
  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;
  // A 304 (or any null-body status) has nothing to rewrite, and a Response
  // with one of these statuses may not be given a body.
  if ([101, 204, 205, 304].includes(response.status)) return response;

  // Reading the body consumes it, so the original response can never be
  // returned after this point, even when nothing changed. Returning it threw
  // "body already used" (Error 1101) on every page without the analytics
  // placeholder, such as /v2/.
  const html = await response.text();
  const updated = injectAnalytics(html, context.env.CLOUDFLARE_WEB_ANALYTICS_TOKEN);

  const headers = new Headers(response.headers);
  headers.delete("content-length");

  return new Response(updated, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
