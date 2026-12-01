// Helpers for the U04 A29 walk (walk.js). Requiring this file runs nothing.
'use strict';

const flat = (s, n = 800) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/**
 * Watch the page's requests to hosts other than the install's, and the console's errors,
 * from now on. `take()` returns what was seen since the last take and starts afresh.
 */
function watchOutside(page, appOrigin) {
    let seen = {requests: [], referers: [], failed: [], console: []};
    const outside = (url) => /^https?:/.test(url) && new URL(url).origin !== appOrigin;
    page.on('request', async (r) => {
        if (!outside(r.url())) return;
        seen.requests.push(r.url());
        // What the request tells the other host about the reader: the Referer it carries.
        const headers = await r.allHeaders().catch(() => ({}));
        seen.referers.push({url: r.url(), referer: headers.referer || null});
    });
    page.on('requestfinished', async (r) => {
        if (!outside(r.url())) return;
        const res = await r.response().catch(() => null);
        seen.requests.push(`${r.url()} -> ${res ? res.status() : '?'}`);
    });
    page.on('requestfailed', (r) => {
        if (outside(r.url())) seen.failed.push({url: r.url(), failure: (r.failure() || {}).errorText || null});
    });
    page.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') seen.console.push({type: m.type(), text: flat(m.text(), 300)});
    });
    return {
        take() {
            const out = seen;
            seen = {requests: [], referers: [], failed: [], console: []};
            return out;
        },
    };
}

/**
 * Read the "What is ORCID?" page's sections as a person sees them: each heading with the
 * text and links under it, and every image or inline icon in the section whose heading is
 * `iconHeading` (by position, so a translated page is read the same way): an <img> with its
 * address, alt text, whether it loaded (natural size) and the box it draws; an <svg> with
 * its class and box. Never throws: a failure is returned as `error`.
 */
async function readAboutPage(page) {
    try {
        return await page.evaluate(() => {
            const root = document.querySelector('.page_message') || document.querySelector('main') || document.body;
            const box = (el) => {
                const r = el.getBoundingClientRect();
                return {w: Math.round(r.width), h: Math.round(r.height)};
            };
            const sections = [];
            const h2 = root.querySelector('h2');
            for (const h3 of root.querySelectorAll('h3')) {
                const desc = h3.nextElementSibling;
                const section = {
                    heading: h3.innerText.trim(),
                    text: desc ? desc.innerText.replace(/\s+/g, ' ').trim() : null,
                    links: desc ? [...desc.querySelectorAll('a')].map((a) => ({text: a.innerText.trim(), href: a.getAttribute('href')})) : [],
                    images: desc
                        ? [...desc.querySelectorAll('img')].map((img) => ({
                              src: img.getAttribute('src'),
                              alt: img.getAttribute('alt'),
                              complete: img.complete,
                              naturalWidth: img.naturalWidth,
                              naturalHeight: img.naturalHeight,
                              box: box(img),
                          }))
                        : [],
                    icons: desc
                        ? [...desc.querySelectorAll('svg')].map((svg) => {
                              // The box the icon would draw in a theme with no .orcid_icon rule:
                              // a copy without the class, measured in place and removed again.
                              const bare = svg.cloneNode(true);
                              bare.removeAttribute('class');
                              svg.parentNode.insertBefore(bare, svg);
                              const unstyledBox = box(bare);
                              bare.remove();
                              return {
                                  class: svg.getAttribute('class'),
                                  ariaHidden: svg.getAttribute('aria-hidden'),
                                  width: svg.getAttribute('width'),
                                  height: svg.getAttribute('height'),
                                  box: box(svg),
                                  unstyledBox,
                              };
                          })
                        : [],
                };
                sections.push(section);
            }
            const meta = document.querySelector('meta[name="referrer"]');
            return {title: document.title, heading: h2 ? h2.innerText.trim() : null, referrerMeta: meta ? meta.getAttribute('content') : null, sections};
        });
    } catch (e) {
        return {error: flat(e.message, 400)};
    }
}

module.exports = {flat, watchOutside, readAboutPage};
