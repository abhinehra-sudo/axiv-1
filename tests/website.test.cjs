const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const script = fs.readFileSync(path.join(__dirname, "..", "website.js"), "utf8");
const contentUrl = "https://example.supabase.co/storage/v1/object/public/shop-website/website.json";
const imageUrl = "https://example.supabase.co/storage/v1/object/public/shop-website/images/example.jpg";
const tick = () => new Promise(resolve => setImmediate(resolve));

function createPage(responses) {
    const elements = new Map();
    let activeElement;
    let calls = 0;

    class Element {
        constructor(tag) {
            this.tag = tag;
            this.children = [];
            this.listeners = {};
            this.attributes = {};
            this.style = {};
            this.dataset = {};
            this.hidden = false;
        }
        append(...children) { this.children.push(...children); }
        appendChild(child) { this.children.push(child); return child; }
        replaceChildren(...children) { this.children = children; }
        setAttribute(name, value) { this.attributes[name] = value; }
        addEventListener(name, callback) { this.listeners[name] = callback; }
        fire(name, event = {}) { this.listeners[name]?.(event); }
        focus() { activeElement = this; }
        showModal() { this.open = true; }
        close() { this.open = false; this.fire("close"); }
    }

    for (const id of ["gallery", "empty-state", "lightbox", "lightbox-img", "lightbox-title",
        "lightbox-previous", "lightbox-next", "lightbox-close", "lightbox-inquiry", "lightbox-image-error"])
        elements.set(id, new Element("div"));

    const document = {
        title: "एथलेटिक्स | Shop",
        getElementById: id => elements.get(id) || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: tag => new Element(tag),
        createTextNode: text => ({ textContent: text })
    };
    const context = {
        document, location: { pathname: "/athletics.html" }, URL,
        window: { WEBSITE_CONTENT_URL: contentUrl }, navigator: {},
        console: { error() {}, warn() {} },
        fetch: async () => {
            const response = responses[calls++];
            return response.status === 200
                ? { ok: true, json: async () => response.content }
                : { ok: false, status: response.status };
        }
    };
    vm.runInNewContext(script, context);
    return { elements, get calls() { return calls; }, get activeElement() { return activeElement; } };
}

function design(sport, name) {
    return { sport, name, imageUrl, featured: false };
}

test("gallery filters designs, links the selected design and supports keyboard navigation", async () => {
    const page = createPage([{ status: 200, content: {
        version: 1, businessName: "Shop", whatsApp: "919876543210",
        designs: [design("athletics", "Run <101>"), design("athletics", "Run 102"), design("cricket", "Other")]
    } }]);
    await tick();
    const cards = page.elements.get("gallery").children;
    assert.equal(cards.length, 2);
    const [open, inquiry] = cards[0].children;
    assert.equal(open.children[1].textContent, "Run <101>");
    const message = new URL(inquiry.href).searchParams.get("text");
    assert.match(message, /एथलेटिक्स/);
    assert.match(message, /Run <101>/);
    open.fire("click");
    assert.equal(page.elements.get("lightbox").open, true);
    assert.equal(page.elements.get("lightbox-previous").disabled, true);
    page.elements.get("lightbox").fire("keydown", { key: "ArrowRight", preventDefault() {} });
    assert.equal(page.elements.get("lightbox-title").textContent, "Run 102");
    assert.match(new URL(page.elements.get("lightbox-inquiry").href).searchParams.get("text"), /Run 102/);
    page.elements.get("lightbox").fire("keydown", { key: "Escape", preventDefault() {} });
    assert.equal(page.elements.get("lightbox").open, false);
    assert.equal(page.activeElement, open);
});

test("failed catalogue load can be retried and an absent WhatsApp number creates no inquiry links", async () => {
    const page = createPage([
        { status: 503 },
        { status: 200, content: { version: 1, businessName: "Shop", whatsApp: "", designs: [design("athletics", "One")] } }
    ]);
    await tick();
    const state = page.elements.get("empty-state");
    assert.equal(state.children[0].textContent, "डिज़ाइन लोड नहीं हो सके।");
    state.children[1].fire("click");
    await tick();
    assert.equal(page.calls, 2);
    assert.equal(page.elements.get("gallery").children[0].children.length, 1);
    assert.equal(state.style.display, "none");
});
