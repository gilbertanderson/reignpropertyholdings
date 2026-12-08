"""Build the Reign Property Holdings site in the 2026-12 design.

Run `python3 -I scripts/build-v2.py public --root` to build the live pages at
public/ from the archived content in public/v1/. (Without --root it builds the
old /v2/ preview, which now only redirects.)

Home, Homes (properties), and Apply are written fresh. About, Contact and the
three property pages keep their exact content (facts come from the live pages,
never retyped) and get the new chrome around it.

Usage: python3 -I scripts/build-v2.py public

Re-run after editing a live page so /v2/ picks up the change. v2.css,
v2.js and brand/ are hand-written and not touched by this script.
"""
import math
import re
import shutil
import sys
from pathlib import Path

PUB = Path(sys.argv[1])
OUT = PUB / "v2"
# --root builds the live site: pages go to public/ (assets stay under /v2/),
# and the content is lifted from public/v1/, the archived pre-refresh pages.
ROOT = "--root" in sys.argv
# --preview builds the live content into public/v3/ (noindex) with the
# rebuilt theme toggle, so it can be tried before it goes to the root.
PREVIEW = "--preview" in sys.argv
SRC = PUB / "v1" if (ROOT or PREVIEW) else PUB
(OUT / "css").mkdir(parents=True, exist_ok=True)
(OUT / "js").mkdir(parents=True, exist_ok=True)

ARROW = "&rarr;"

NAV = [
    ("properties.html", "Homes"),
    ("apply.html", "How to apply"),
    ("about.html", "About"),
    ("contact.html", "Contact"),
]


# The sun/moon theme switch is off for now (Dec 8 2026, Gilbert's call)
# while it is made reliable. With it off, pages carry data-theme-auto, so
# theme.js ignores any stored override and the site follows the system
# setting. Set THEME_SWITCH = True to bring it back in the header and footer.
THEME_SWITCH = PREVIEW
# The rebuilt toggle: a sun/moon slider. Its look comes from CSS keyed on the
# page's theme (not on state the script has to keep in sync), and theme.js
# handles clicks through one document-level listener bound in <head>, so it
# works however late the rest of the page's scripts run.
THEME_SWITCH_HTML = ('''      <button type="button" class="theme-flip" data-theme-flip aria-label="Dark mode" aria-pressed="false">
        <span class="theme-flip-track" aria-hidden="true">
          <svg class="theme-flip-sun" viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
          <svg class="theme-flip-moon" viewBox="0 0 24 24" focusable="false"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
          <span class="theme-flip-knob"></span>
        </span>
      </button>
''' if THEME_SWITCH else "")
HTML_TAG = '<html lang="en">' if THEME_SWITCH else '<html lang="en" data-theme-auto>'


def href(page):
    return "/v2/" if page == "index.html" else f"/v2/{page}"


def head(title, desc, live_path, extra=""):
    return f"""<!DOCTYPE html>
{HTML_TAG}
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<meta name="description" content="{desc}">
<!-- /v2/ is a design preview beside the live site: keep it out of search and
     point search engines at the live page it will replace. -->
<meta name="robots" content="noindex">
<link rel="canonical" href="https://reignpropertyholdings.com{live_path}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600&family=IBM+Plex+Mono:wght@500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/v2/css/base.css">
<link rel="stylesheet" href="/v2/css/v2.css">
<link rel="icon" type="image/svg+xml" href="/v2/brand/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/v2/brand/icon-32.png">
<link rel="apple-touch-icon" href="/v2/brand/icon-180.png">
<link rel="manifest" href="/v2/brand/site.webmanifest">
<meta name="theme-color" content="#111214">
{extra}<script src="/js/theme.js"></script>
</head>
<body class="v2">
<a class="skip-link" href="#main">Skip to content</a>
"""


def header(active):
    links = "\n".join(
        f'      <a href="{href(p)}"{" aria-current=\"page\"" if p == active else ""}>{label}</a>'
        for p, label in NAV
    )
    mobile = "\n".join(f'    <a href="{href(p)}">{label}</a>' for p, label in NAV)
    return f"""
<header class="site-header">
  <div class="container nav">
    <a href="/v2/" class="brand" aria-label="Reign Property Holdings, home">
      <svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path fill="currentColor" d="M10 47V21l8.5 9.35V47Z"/><path fill="currentColor" fill-rule="evenodd" d="M20 47V32A20 20 0 0 1 32 16A20 20 0 0 1 44 32L54 21V35.71L43.74 47H20ZM27.5 47V36.5a4.5 4.5 0 0 1 9 0V47h-9Z"/><path fill="currentColor" d="M54 37.94V47H45.76Z"/><rect x="10" y="48.5" width="8.5" height="3.5" fill="currentColor"/><rect x="20" y="48.5" width="24" height="3.5" fill="currentColor"/><rect x="45.5" y="48.5" width="8.5" height="3.5" fill="currentColor"/></svg>
      <span class="brand-name">Reign<span class="brand-sub">Property Holdings &middot; New Orleans</span></span>
    </a>
    <nav class="nav-links" aria-label="Main">
{links}
    </nav>
    <div class="nav-cta">
{THEME_SWITCH_HTML}      <a href="/portal" class="nav-portal">Resident Login</a>
      <a href="/v2/apply.html" class="btn btn-primary">Apply</a>
      <button class="nav-toggle" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button>
    </div>
  </div>
  <div class="mobile-panel container">
    <a href="/v2/">Home</a>
{mobile}
    <a href="/portal">Resident Login</a>
  </div>
</header>
<main id="main">
"""


def footer(scripts=()):
    tags = "\n".join(f'<script{" type=\"module\"" if "calendar" in s else ""} src="{s}"></script>' for s in ("/js/main.js", *scripts, "/v2/js/v2.js"))
    return f"""</main>

<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <p class="footer-pitch">Looking for a home in New Orleans? <a href="/v2/apply.html">Start your application {ARROW}</a></p>
    </div>
    <div class="footer-grid">
      <div class="footer-brand">
        <div class="brand">
          <svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path fill="currentColor" d="M10 47V21l8.5 9.35V47Z"/><path fill="currentColor" fill-rule="evenodd" d="M20 47V32A20 20 0 0 1 32 16A20 20 0 0 1 44 32L54 21V35.71L43.74 47H20ZM27.5 47V36.5a4.5 4.5 0 0 1 9 0V47h-9Z"/><path fill="currentColor" d="M54 37.94V47H45.76Z"/><rect x="10" y="48.5" width="8.5" height="3.5" fill="currentColor"/><rect x="20" y="48.5" width="24" height="3.5" fill="currentColor"/><rect x="45.5" y="48.5" width="8.5" height="3.5" fill="currentColor"/></svg>
          <span>Reign Property Holdings</span>
        </div>
        <p>A Louisiana-based, woman-owned real estate investment company acquiring and renovating quality rental housing across the Greater New Orleans area, professionally managed by StrikeWorks, a veteran-owned company.</p>
      </div>
      <div>
        <h2>Renters</h2>
        <ul>
          <li><a href="/v2/properties.html">Browse homes</a></li>
          <li><a href="/v2/apply.html">How to apply</a></li>
          <li><a href="/v2/apply.html#step-account">Your TurboTenant account</a></li>
          <li><a href="/v2/contact.html">Ask a question</a></li>
        </ul>
      </div>
      <div>
        <h2>Residents</h2>
        <ul>
          <li><a href="/portal">Resident Login</a></li>
          <li><a href="/portal">Pay rent</a></li>
          <li><a href="/portal">Maintenance request</a></li>
        </ul>
      </div>
      <div>
        <h2>Contact</h2>
        <ul>
          <li><a href="tel:5043502120">(504) 350-2120</a></li>
          <li><a href="mailto:admin@reignpropertyholdings.com">admin@reignpropertyholdings.com</a></li>
          <li>Serving Greater New Orleans, LA</li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>&copy; 2026 Reign Property Holdings LLC. Equal housing opportunity.</span>
{THEME_SWITCH_HTML}    </div>
  </div>
</footer>

{tags}
</body>
</html>
"""


# ---------------------------------------------------------------------------
# Reused content: lift a page's body between </header> and <footer, then point
# its links at /v2/ and its assets at the site root.

def lift(name):
    html = (SRC / name).read_text()
    body = html.split("</header>", 1)[1].split('<footer class="site-footer">', 1)[0]
    return rewrite(body)


def rewrite(body):
    # The archived /v1/ pages link to each other under /v1/; treat those links
    # as page links like any other.
    body = body.replace('href="/v1/"', 'href="index.html"')
    body = re.sub(r'href="/v1/([a-z0-9-]+\.html)', r'href="\1', body)
    body = re.sub(r'href="index\.html"', 'href="/v2/"', body)
    body = re.sub(r'href="([a-z0-9-]+\.html)([#?][^"]*)?"', lambda m: f'href="/v2/{m.group(1)}{m.group(2) or ""}"', body)
    body = re.sub(r'(?<=["\s,])images/', '/images/', body)
    return body


# ---------------------------------------------------------------------------
# Property cards. Facts copied verbatim from public/properties.html.

PROPS = [
    dict(
        slug="1332-tricou-st", page="property-1332-tricou-st.html", name="1332 Tricou St",
        city="New Orleans, LA 70117", type="Multi-Family", photos="11 photos",
        specs="2 <span>bd</span> 2 <span>ba</span> 1,088 <span>sqft</span>",
        tags=["Central Air", "Off-Street Parking"], stays=True,
        img="1332-tricou/exterior-front", widths=[400, 800, 1200], w=1600, h=1067,
        status=("open", "Open month to month"),
        # Asking rent from its own TurboTenant listing, checked Dec 8 2026.
        rent="$1,950",
    ),
    dict(
        slug="1334-tricou-st", page="property-1334-tricou-st.html", name="1334 Tricou St",
        city="New Orleans, LA 70117", type="Multi-Family", photos="10 photos",
        specs="2 <span>bd</span> 1 <span>ba</span> 1,117 <span>sqft</span>",
        tags=["Open Concept", "Covered Porch"], stays=True,
        img="1334-tricou/exterior-front", widths=[400, 800, 1200, 1600], w=1600, h=1067,
        status=("booked", "Booked"),
    ),
    dict(
        slug="508-avenue-e", page="property-508-avenue-e.html", name="508 Avenue E",
        city="Marrero, LA 70072", type="Single Family", photos="19 photos",
        specs="2 <span>bd</span> 2 <span>ba</span> 900 <span>sqft</span>",
        tags=["Renovated", "Off-Street Parking"], stays=False,
        img="508-avenue-e/exterior-front-original", widths=[400, 800, 1024], w=1024, h=682,
        status=("leased", "Leased"),
    ),
]


def card(p, lazy=True, level=3):
    srcset = ", ".join(f"/images/properties/{p['img']}-{w}.webp {w}w" for w in p["widths"])
    if p["stays"]:
        body_attr = f' data-stays="{p["slug"]}"'
        status_line = '<p class="card-availability" data-stays-availability data-stays-compact hidden></p>'
        book = f'<a href="/v2/{p["page"]}#stays" class="btn btn-outline btn-sm">Book</a>'
    else:
        body_attr = ""
        status_line = '' if p['status'] else f'<p class="card-listing-status" data-listing-status-label="{p["slug"]}" data-listing-status-compact hidden></p>'
        book = '<button type="button" class="btn btn-outline btn-sm" disabled>Book</button>'
    rent_line = f'<p class="card-rent"><strong>{p["rent"]}</strong> / month</p>' if p.get("rent") else ""
    is_open = bool(p["status"]) and p["status"][0] == "open"
    rent = (
        f'<a href="/apply/{p["slug"]}" class="btn btn-primary btn-sm">Rent</a>' if is_open
        else '<a href="/v2/contact.html" class="btn btn-outline btn-sm">Ask about it</a>'
    )
    pill = (
        f'<span class="status-pill status-{p["status"][0]}">{p["status"][1]}</span>'
        if p["status"] else ""
    )
    tags = "\n            ".join(f'<span class="tag">{t}</span>' for t in p["tags"])
    loading = ' loading="lazy"' if lazy else ""
    alt = f"Front exterior of {p['name']}, {p['city'].rsplit(' ', 1)[0]}"
    return f"""
      <article class="card">
        <a href="/v2/{p['page']}" class="card-photo" tabindex="-1" aria-hidden="true">
          <span class="card-badge">{p['type']}</span>
          <span class="card-photo-count">{p['photos']}</span>
          <picture>
            <source type="image/webp" srcset="{srcset}" sizes="(max-width: 700px) 100vw, 380px">
            <img src="/images/properties/{p['img']}.jpg" alt="{alt}" width="{p['w']}" height="{p['h']}"{loading}>
          </picture>
        </a>
        <div class="card-body"{body_attr}>
          {pill}
          <h{level} class="card-address"><a href="/v2/{p['page']}">{p['name']}</a></h{level}>
          <div class="card-city">{p['city']}</div>
          {rent_line}
          <div class="card-specs">{p['specs']}</div>
          {status_line}
          <div class="card-tags">
            {tags}
          </div>
          <div class="card-footer">
            <a href="/v2/{p['page']}" class="card-link">View home {ARROW}</a>
            <div class="card-footer-actions">
              {book}
              {rent}
            </div>
          </div>
        </div>
      </article>"""


def cards(level=3):
    # The homes page has no h2 above its cards, so they are h2 there (headings never skip a level).
    return "".join(card(p, level=level) for p in PROPS)


# ---------------------------------------------------------------------------
# The renter path, shared by home and apply.

STEPS = [
    ("step-home", "Pick a home", "Each home has its own application, so start from the one you want."),
    ("step-ready", "Get ready", "Have your ID, proof of income and rental history on hand."),
    ("step-account", "Create your account", "Set up a free TurboTenant renter account and apply."),
    ("step-review", "Screening", "TurboTenant runs the checks; we review and reach out."),
    ("step-move-in", "Lease &amp; move in", "Sign, move in, and pay rent from the same account."),
]


def path_strip():
    items = "\n".join(
        f"""        <li>
          <a href="/v2/apply.html#{sid}">
            <span class="path-num">0{i}</span>
            <strong>{title}</strong>
            <span>{text}</span>
          </a>
        </li>"""
        for i, (sid, title, text) in enumerate(STEPS, 1)
    )
    return f"""<ol class="path-strip">
{items}
      </ol>"""


LOGO_PATH = "M10 47V21l10 11A20 20 0 0 1 32 16A20 20 0 0 1 44 32l10-11v26H10Zm17.5 0V36.5a4.5 4.5 0 0 1 9 0V47h-9Z"
# The same mark split in two for the hero: the left point stays ink, and the
# middle point, right point and right three-quarters of the base, split in line with the R (the R once the
# mark turns 90 degrees) go blue.
LOGO_LEFT = "M10 47V21l8.5 9.35V47Z"
LOGO_R = "M20 47V32A20 20 0 0 1 32 16A20 20 0 0 1 44 32L54 21V35.71L43.74 47H20ZM27.5 47V36.5a4.5 4.5 0 0 1 9 0V47h-9Z"
LOGO_LEG = "M54 37.94V47H45.76Z"
LOGO_GAP = 1.5
LOGO_LAYERS = 14  # slices stacked in depth to extrude the flat mark


def logo3d():
    """The logo as a CSS 3D object: the mark sliced into stacked layers so it
    has depth, turning between the crown (upright) and the R (90 degrees
    clockwise). Decorative: the page names the company in text already."""
    layers = "".join(
        f'<svg class="logo3d-layer" style="--i:{i}" viewBox="0 0 64 64" focusable="false">'
        f'<g clip-path="url(#logo3d-cut-l)"><path class="logo3d-ink" d="{LOGO_LEFT}"/><rect class="logo3d-ink" x="10" y="48.5" width="8.5" height="3.5"/></g>'
        f'<path class="logo3d-r" fill-rule="evenodd" d="{LOGO_R}"/><path class="logo3d-ink" d="{LOGO_LEG}"/>'
        f'<rect class="logo3d-r" x="20" y="48.5" width="24" height="3.5"/><rect class="logo3d-r" x="45.5" y="48.5" width="8.5" height="3.5"/></svg>'
        for i in range(LOGO_LAYERS)
    )
    # A break where the blue R meets the ink: LOGO_GAP viewBox units wide,
    # centred on x=20, cut through the crown and the base alike.
    cuts = (f'<svg width="0" height="0" style="position:absolute"><defs>'
            f'<clipPath id="logo3d-cut-l"><rect x="0" y="0" width="18.5" height="64"/></clipPath>'
            f'<clipPath id="logo3d-cut-r"><rect x="20" y="0" width="64" height="64"/></clipPath>'
            f'</defs></svg>')
    return f"""<div class="logo3d" aria-hidden="true" data-logo3d>{cuts}
      <div class="logo3d-tilt" data-logo3d-tilt>
        <div class="logo3d-turn">{layers}</div>
      </div>
    </div>"""


# ---------------------------------------------------------------------------
# Pages

def page_index():
    feat = PROPS[0]
    srcset = ", ".join(f"/images/properties/{feat['img']}-{w}.webp {w}w" for w in feat["widths"])
    return head(
        "Reign Property Holdings | Rental homes in New Orleans",
        "Renovated rental homes in New Orleans, managed locally by veteran-owned StrikeWorks. Pick a home and apply online through TurboTenant.",
        "/",
    ) + header("index.html") + f"""
<section class="v2-hero">
  <div class="container v2-hero-grid">
    <div class="v2-hero-copy">
      <p class="mono-kicker">Woman-owned &middot; Veteran-managed &middot; New Orleans</p>
      <h1 class="headline" data-headline>Find your <em class="hl">home</em> in <em class="hl-warm">New Orleans</em>.</h1>
      <p class="lead">Renovated homes in Holy Cross and Marrero, managed locally by StrikeWorks. Applications, your lease and rent all run through one free TurboTenant account.</p>
      <div class="hero-actions">
        <a href="/v2/properties.html" class="btn btn-primary btn-lg">Browse homes</a>
        <a href="/v2/apply.html" class="btn btn-outline btn-lg">How applying works</a>
      </div>
    </div>
    {logo3d()}
  </div>

  <div class="container">
    <aside class="now-leasing" aria-labelledby="feature-h">
      <a href="/v2/{feat['page']}" class="now-leasing-photo" tabindex="-1" aria-hidden="true">
        <picture>
          <source type="image/webp" srcset="{srcset}" sizes="(max-width: 700px) 100vw, 280px">
          <img src="/images/properties/{feat['img']}.jpg" alt="" width="{feat['w']}" height="{feat['h']}" fetchpriority="high">
        </picture>
      </a>
      <div class="now-leasing-body">
        <span class="status-pill status-open">{feat["status"][1]}</span>
        <h2 id="feature-h"><a href="/v2/{feat['page']}">{feat['name']}</a></h2>
        <p class="card-city">{feat['city']} &middot; Holy Cross</p>
        {f'<p class="card-rent"><strong>{feat["rent"]}</strong> / month</p>' if feat.get("rent") else ""}
        <div class="card-specs">{feat['specs']}</div>
      </div>
      <div class="now-leasing-actions">
        <a href="/apply/{feat['slug']}" class="btn btn-primary btn-lg">Apply on TurboTenant</a>
        <a href="/v2/{feat['page']}" class="btn btn-outline btn-lg">See the home</a>
      </div>
    </aside>
  </div>
</section>

<section class="v2-section" aria-labelledby="path-h">
  <div class="container">
    <div class="v2-section-head">
      <p class="mono-kicker">Renting with us</p>
      <h2 id="path-h">From first look to move-in, in five steps.</h2>
      <p>Everything after you pick a home happens in one TurboTenant renter account: your application, screening, lease, rent and maintenance requests.</p>
    </div>
    {path_strip()}
  </div>
</section>

<section class="v2-section v2-section-alt" aria-labelledby="homes-h">
  <div class="container">
    <div class="v2-section-head v2-section-head-row">
      <div>
        <p class="mono-kicker">Our homes</p>
        <h2 id="homes-h">Homes we own and manage</h2>
        <p>Two homes owned by Reign Property Holdings in New Orleans, plus a home owned by StrikeWorks in Marrero. All are managed by StrikeWorks.</p>
      </div>
      <a href="/v2/properties.html" class="text-link">All homes {ARROW}</a>
    </div>
    <div class="property-grid">{cards()}
    </div>
  </div>
</section>

<section class="v2-section" aria-labelledby="residents-h">
  <div class="container resident-band">
    <div>
      <p class="mono-kicker">Already a resident?</p>
      <h2 id="residents-h">Your home, one login away.</h2>
      <p>Sign in with the same TurboTenant account you applied with.</p>
    </div>
    <ul class="resident-actions">
      <li><a href="/portal"><strong>Pay rent</strong><span>Pay online or turn on autopay</span></a></li>
      <li><a href="/portal"><strong>Request maintenance</strong><span>Submit and track a repair</span></a></li>
      <li><a href="/portal"><strong>Your lease</strong><span>Lease and payment history</span></a></li>
    </ul>
  </div>
</section>

<section class="v2-section v2-section-alt" aria-labelledby="why-h">
  <div class="container">
    <div class="v2-section-head">
      <p class="mono-kicker">Why rent with Reign</p>
      <h2 id="why-h">Local owners, a local manager, and homes done right.</h2>
    </div>
    <div class="why-grid">
      <div>
        <h3>Thoughtful renovations</h3>
        <p>Every home is renovated with durable finishes, stainless appliances, custom cabinetry and updated flooring before it's leased.</p>
      </div>
      <div>
        <h3>Local and responsive</h3>
        <p>StrikeWorks, a veteran-owned company, manages every home, so you get a quick, direct answer from someone who knows New Orleans.</p>
      </div>
      <div>
        <h3>Woman-owned, family-operated</h3>
        <p>A family-run owner working with a local manager means a personal, hands-on approach, not a call center.</p>
      </div>
    </div>
  </div>
</section>
""" + footer()


def page_properties():
    return head(
        "Homes for rent | Reign Property Holdings",
        "Rental homes in New Orleans and Marrero managed by StrikeWorks. See what's open and apply through TurboTenant.",
        "/properties.html",
    ) + header("properties.html") + f"""
<section class="v2-page-head">
  <div class="container">
    <p class="mono-kicker"><a href="/v2/">Home</a> / Homes</p>
    <h1>Homes for rent</h1>
    <p class="lead">Rental homes owned by Reign Property Holdings in New Orleans, plus a home owned by StrikeWorks in Marrero. All are managed by StrikeWorks. Press <strong>Rent</strong> to apply for a long-term lease through TurboTenant, or <strong>Book</strong> for a furnished stay of 30 nights or more.</p>
  </div>
</section>

<section class="v2-section v2-section-tight">
  <div class="container">
    <div class="property-grid">{cards(2)}
    </div>
    <div class="callout">
      <div>
        <h2>Not sure which home?</h2>
        <p>Availability and pricing change through the year. Ask us about any home, or about a future opening.</p>
      </div>
      <div class="callout-actions">
        <a href="/v2/apply.html" class="btn btn-primary">How applying works</a>
        <a href="/v2/contact.html" class="btn btn-outline">Ask a question</a>
      </div>
    </div>
  </div>
</section>
""" + footer()


def page_apply():
    # Step bodies come from the live apply page so the copy and listing state
    # stay identical; only the frame and step rail are new.
    live = (SRC / "apply.html").read_text()
    steps_html = "".join(re.findall(r'(<section class="detail-section journey-step".*?</section>)', live, re.S))
    steps_html = rewrite(steps_html)
    steps_html = steps_html.replace('class="detail-section journey-step"', 'class="journey-step"')
    equal = re.search(r'(<p class="note">Reign Property Holdings is an equal housing.*?</p>)', live, re.S).group(1)

    rail = "\n".join(
        f'          <li><a href="#{sid}" data-step-link><span class="step-num">{i}</span><span>{title}</span></a></li>'
        for i, (sid, title, _t) in enumerate(STEPS, 1)
    )
    account = """
        <figure class="account-map" aria-labelledby="account-map-h">
          <figcaption id="account-map-h">One TurboTenant account, start to finish</figcaption>
          <ol>
            <li><strong>Apply</strong><span>Application and screening</span></li>
            <li><strong>Sign</strong><span>Your lease</span></li>
            <li><strong>Pay</strong><span>Rent and autopay</span></li>
            <li><strong>Request</strong><span>Maintenance</span></li>
          </ol>
        </figure>"""
    steps_html = steps_html.replace(
        '<div class="journey-actions">', account + '\n          <div class="journey-actions">', 1
    )

    return head(
        "How to apply | Reign Property Holdings",
        "Pick a home, set up your free TurboTenant renter account and apply. The whole path from application to move-in.",
        "/apply.html",
    ) + header("apply.html") + f"""
<section class="v2-page-head">
  <div class="container">
    <p class="mono-kicker"><a href="/v2/">Home</a> / How to apply</p>
    <h1>Apply for a home</h1>
    <p class="lead">Here's the whole path, from picking a home to moving in. Applications, screening, your lease and rent payments all run through <strong>TurboTenant</strong>, under one free renter account you set up when you apply.</p>
  </div>
</section>

<section class="v2-section v2-section-tight">
  <div class="container apply-layout">
    <nav class="step-rail" aria-label="Application steps">
      <ol>
{rail}
      </ol>
      <div class="step-rail-help">
        <p><strong>Questions before applying?</strong> Ask about availability, pricing or screening before you pay an application fee.</p>
        <p><a href="tel:5043502120">(504) 350-2120</a><br><a href="/v2/contact.html">Send a message</a></p>
        <p class="powered-by">Already applied? <a href="/portal">Sign in to TurboTenant</a> to check your status.</p>
      </div>
    </nav>
    <div class="apply-steps">
      {steps_html}
      {equal}
    </div>
  </div>
</section>
""" + footer(("/js/apply.js",))


def page_lifted(name, title, desc, live_path, active, scripts=()):
    body = lift(name)
    # Old page headers become the new page head style.
    body = body.replace('<section class="page-header">', '<section class="v2-page-head">')
    body = re.sub(r'<div class="breadcrumb">(.*?)</div>', r'<p class="mono-kicker">\1</p>', body)
    body = body.replace('/v2/properties.html">Properties</a>', '/v2/properties.html">Homes</a>')
    # Replace the old CTA band styling hook with the new callout.
    body = body.replace('class="btn btn-white btn-lg"', 'class="btn btn-primary btn-lg"')
    return head(title, desc, live_path) + header(active) + body + footer(scripts)


def property_page(name):
    html = (SRC / name).read_text()
    title = re.search(r"<title>(.*?)</title>", html).group(1)
    desc = re.search(r'<meta name="description" content="([^"]*)"', html).group(1)
    ld = re.search(r'(<script type="application/ld\+json">.*?</script>)', html, re.S)
    slug = name[len("property-"):-len(".html")]
    short = re.search(r'<h1>(.*?)</h1>', html).group(1)
    # The sticky Rent bar is only for a home that is taking applications;
    # a leased or not-yet-open home keeps the lifted page's own CTA.
    open_now = any(p["slug"] == slug and p["status"] and p["status"][0] == "open" for p in PROPS)
    bar = "" if not open_now else f'''
<div class="mobile-apply-bar">
  <span><strong>{short}</strong><span>Apply through TurboTenant</span></span>
  <a href="/apply/{slug}" class="btn btn-primary">Rent</a>
</div>
'''
    page = page_lifted(name, title, desc, f"/{name}", "properties.html", ("/js/calendar.js",))
    return page.replace("</main>", bar + "</main>", 1)


SEO_TAGS = re.compile(
    r'^<meta (?:property="og:|name="twitter:)[^>]*>$'
    r'|<script type="application/ld\+json">.*?</script>'
    r'|^<script defer src="https://static\.cloudflareinsights\.com[^\n]*</script>$',
    re.M | re.S)


def page_404():
    links = [f'<a href="/v2/{p["page"]}">{p["name"]}</a>' for p in PROPS]
    homes = ", ".join(links[:-1]) + " or " + links[-1]
    return head(
        "Page Not Found | Reign Property Holdings",
        "The page you were looking for isn't here. Browse our homes, see how applying works, or get in touch.",
        "/404.html",
    ) + header("") + f"""
<section class="v2-page-head">
  <div class="container">
    <p class="mono-kicker">Error 404</p>
    <h1>Page not found</h1>
    <p class="lead">The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.</p>
    <div class="hero-actions" style="margin-top: 28px">
      <a href="/v2/properties.html" class="btn btn-primary btn-lg">Browse homes</a>
      <a href="/v2/apply.html" class="btn btn-outline btn-lg">How applying works</a>
      <a href="/v2/contact.html" class="btn btn-outline btn-lg">Contact us</a>
    </div>
  </div>
</section>
<section class="v2-section v2-section-tight">
  <div class="container">
    <p class="not-found-homes">Looking for a specific home? Try {homes}. Current residents can sign in at the <a href="/portal">resident portal</a>.</p>
  </div>
</section>
""" + footer()


def to_root(name, html):
    """Turn a /v2/ page into the live page at the site root."""
    html = re.sub(r'<!-- /v2/ is a design preview.*?-->\n<meta name="robots" content="noindex">\n', "", html, flags=re.S)
    html = html.replace('href="/v2/"', 'href="/"')
    html = re.sub(r'/v2/([a-z0-9-]+\.html)', r'/\1', html)
    # Lifted content links to the archive's /v1/ pages; point it at the live ones.
    html = html.replace('href="/v1/"', 'href="/"')
    html = re.sub(r'/v1/([a-z0-9-]+\.html)', r'/\1', html)
    # Keep the live page's title and description, so search listings and the
    # social cards below stay in step.
    src = (SRC / name).read_text()
    for pat in (r"<title>.*?</title>", r'<meta name="description" content="[^"]*">'):
        m = re.search(pat, src)
        if m:
            html = re.sub(pat, lambda _: m.group(0), html, count=1)
    # Carry the live page's social cards, structured data and analytics beacon.
    src_head = (SRC / name).read_text().split("</head>", 1)[0]
    have = html.split("</head>", 1)[0]
    keep = [m.group(0) for m in SEO_TAGS.finditer(src_head) if m.group(0) not in have]
    if keep:
        html = html.replace('<script src="/js/theme.js"></script>\n</head>', "\n".join(keep) + '\n<script src="/js/theme.js"></script>\n</head>', 1)
    return html


def to_preview(html):
    html = html.replace('href="/v2/"', 'href="/v3/"').replace('href="/v1/"', 'href="/v3/"')
    html = re.sub(r'/v[12]/([a-z0-9-]+\.html)', r'/v3/\1', html)
    return html.replace("<!-- /v2/ is a design preview", "<!-- /v3/ is a design preview", 1)


def write(name, html):
    out = PUB if ROOT else (PUB / "v3" if PREVIEW else OUT)
    out.mkdir(parents=True, exist_ok=True)
    if ROOT:
        html = to_root(name, html)
    elif PREVIEW:
        html = to_preview(html)
    (out / name).write_text(html)
    print("wrote", out / name)


shutil.copyfile(PUB / "css" / "style.css", OUT / "css" / "base.css")
write("index.html", page_index())
write("properties.html", page_properties())
write("apply.html", page_apply())
write("about.html", page_lifted(
    "about.html", "About | Reign Property Holdings",
    "A Louisiana-based, woman-owned real estate investment company, with homes managed by veteran-owned StrikeWorks.",
    "/about.html", "about.html"))
write("contact.html", page_lifted(
    "contact.html", "Contact | Reign Property Holdings",
    "Questions about a home or applying? Call, text or send a message.",
    "/contact.html", "contact.html"))
for prop in ("property-1332-tricou-st.html", "property-1334-tricou-st.html", "property-508-avenue-e.html"):
    write(prop, property_page(prop))
if ROOT:
    # The 404 page has no /v1/ source and stays out of search.
    html = page_404().replace('href="/v2/"', 'href="/"')
    html = re.sub(r'/v2/([a-z0-9-]+\.html)', r'/\1', html)
    (PUB / "404.html").write_text(html)
    print("wrote", PUB / "404.html")
