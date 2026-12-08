import { injectAnalytics } from "../functions/_shared/analytics.js";
import { onRequest as middleware } from "../functions/_middleware.js";

let pass = 0;
let fail = 0;

const t = (name, actual, expected) => {
  if (actual === expected) {
    pass++;
    console.log(`  ok  ${name}`);
  } else {
    fail++;
    console.log(`  FAIL ${name}`);
    console.log(`       got  ${JSON.stringify(actual)}`);
    console.log(`       want ${JSON.stringify(expected)}`);
  }
};

const sampleHtml =
  "<head>" +
  '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "REPLACE_WITH_CLOUDFLARE_ANALYTICS_TOKEN"}\'></script>' +
  "</head>";

t(
  "injects token",
  injectAnalytics(sampleHtml, "abc123"),
  sampleHtml.replaceAll("REPLACE_WITH_CLOUDFLARE_ANALYTICS_TOKEN", "abc123")
);

t(
  "strips beacon when token missing",
  injectAnalytics(sampleHtml, ""),
  "<head></head>"
);

t("no-op without placeholder", injectAnalytics("<html></html>", "abc123"), "<html></html>");

// The middleware reads the body, so it must never hand back the original
// (now consumed) Response. Workers reject that with Error 1101; /v2/ pages,
// which carry no analytics placeholder, hit it on 2026-12-08.
const htmlNext = (body, status = 200) => async () =>
  new Response(status === 304 ? null : body, { status, headers: { "content-type": "text/html; charset=utf-8" } });
for (const [label, body, token] of [
  ["page without placeholder", "<html><h1>v2</h1></html>", "abc123"],
  ["page with placeholder", sampleHtml, "abc123"],
  ["page with placeholder, no token", sampleHtml, ""],
]) {
  const res = await middleware({ env: { CLOUDFLARE_WEB_ANALYTICS_TOKEN: token }, next: htmlNext(body) });
  t(`middleware: ${label} returns an unread body`, res.bodyUsed, false);
  t(`middleware: ${label} body is readable`, typeof (await res.text()), "string");
}
const notModified = await middleware({ env: {}, next: htmlNext("", 304) });
t("middleware: 304 passes through", notModified.status, 304);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
