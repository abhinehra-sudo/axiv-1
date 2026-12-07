(() => {
    const gallery = document.getElementById("gallery");
    const galleryState = document.getElementById("empty-state");
    const showcase = document.querySelector(".showcase-grid");
    const showcaseState = document.getElementById("showcase-state");
    const sport = location.pathname.split("/").pop().replace(/\.html$/, "");
    const lightbox = document.getElementById("lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const labels = {
        cricket: "क्रिकेट", football: "फुटबॉल", athletics: "एथलेटिक्स", volleyball: "वॉलीबॉल",
        kabaddi: "कबड्डी", khokho: "खो-खो", badminton: "बैडमिंटन", tabletennis: "टेबल टेनिस"
    };
    let galleryDesigns = [];
    let currentIndex = 0;
    let whatsapp = "";
    let opener = null;

    function state(element, text, retry = false) {
        if (!element) return;
        element.replaceChildren(document.createTextNode(text));
        element.style.display = text ? "block" : "none";
        if (retry) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = "फिर प्रयास करें";
            button.addEventListener("click", loadContent);
            element.appendChild(button);
        }
    }

    function imageUrl(value) {
        const base = new URL(window.WEBSITE_CONTENT_URL);
        const image = new URL(value);
        const bucketPath = base.pathname.slice(0, base.pathname.lastIndexOf("/") + 1);
        if (image.protocol !== "https:" || image.origin !== base.origin || !image.pathname.startsWith(bucketPath + "images/"))
            throw new Error("Invalid website image URL");
        return image.href;
    }

    function inquiryUrl(design) {
        if (!whatsapp) return "";
        const sportName = Object.hasOwn(labels, design.sport) ? labels[design.sport] : design.sport;
        const text = `नमस्ते, मुझे ${sportName} के डिज़ाइन "${design.name}" के बारे में जानकारी चाहिए।`;
        return `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
    }

    function inquiryLink(design) {
        const href = inquiryUrl(design);
        if (!href) return null;
        const link = document.createElement("a");
        link.className = "design-inquiry";
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "इस डिज़ाइन के बारे में पूछें";
        link.setAttribute("aria-label", `${design.name}: व्हाट्सएप पर पूछें`);
        return link;
    }

    function designImage(design, className = "") {
        const image = document.createElement("img");
        image.className = className;
        image.src = imageUrl(design.imageUrl);
        image.alt = design.name;
        image.loading = "lazy";
        image.decoding = "async";
        image.addEventListener("error", () => {
            const fallback = document.createElement("span");
            fallback.className = "image-fallback";
            fallback.textContent = "तस्वीर उपलब्ध नहीं है";
            image.replaceWith(fallback);
        }, { once: true });
        return image;
    }

    function applyContact(content) {
        if (typeof content.businessName !== "string" || !content.businessName.trim()) throw new Error("Invalid business name");
        whatsapp = typeof content.whatsApp === "string" && /^[0-9]{7,15}$/.test(content.whatsApp) ? content.whatsApp : "";
        document.querySelectorAll(".logo-text").forEach(element => { element.textContent = content.businessName; });
        document.querySelectorAll("[data-website-brand-name]").forEach(element => { element.textContent = content.businessName; });
        document.title = gallery ? `${document.title.split("|")[0].trim()} | ${content.businessName}` : `${content.businessName} | कस्टम टीम जर्सी`;
        document.querySelectorAll("[data-website-phone]").forEach(element => {
            const number = content.phone;
            if (typeof number === "string" && /^[0-9]{7,15}$/.test(number)) {
                element.href = `tel:+${number}`;
                if (element.dataset.websitePhone === "text") element.textContent = `+${number}`;
                element.hidden = false;
                const container = element.closest("[data-contact-phone]");
                if (container) container.hidden = false;
            }
        });
        document.querySelectorAll("[data-website-whatsapp]").forEach(element => {
            if (whatsapp) {
                const message = element.dataset.websiteWhatsapp;
                element.href = `https://wa.me/${whatsapp}` + (message ? `?text=${encodeURIComponent(message)}` : "");
                element.hidden = false;
            }
        });
        const email = document.querySelector("[data-website-email]");
        if (email && typeof content.email === "string" && content.email) {
            email.href = `mailto:${content.email}`;
            email.textContent = content.email;
            email.closest("li").hidden = false;
        }
        const address = document.querySelector("[data-website-address]");
        if (address && typeof content.address === "string" && content.address) {
            address.textContent = content.address;
            address.closest("li").hidden = false;
        }
    }

    function updateLightbox(index) {
        currentIndex = index;
        const design = galleryDesigns[index];
        lightboxImg.hidden = false;
        document.getElementById("lightbox-image-error").hidden = true;
        lightboxImg.src = imageUrl(design.imageUrl);
        lightboxImg.alt = design.name;
        document.getElementById("lightbox-title").textContent = design.name;
        document.getElementById("lightbox-previous").disabled = index === 0;
        document.getElementById("lightbox-next").disabled = index === galleryDesigns.length - 1;
        const inquiry = document.getElementById("lightbox-inquiry");
        const href = inquiryUrl(design);
        inquiry.hidden = !href;
        if (href) inquiry.href = href;
    }

    function renderGallery(designs) {
        if (!gallery) return;
        galleryDesigns = designs.filter(design => design.sport === sport);
        gallery.replaceChildren();
        state(galleryState, galleryDesigns.length ? "" : "अभी कोई डिज़ाइन उपलब्ध नहीं है।");
        galleryDesigns.forEach((design, index) => {
            const card = document.createElement("article");
            card.className = "gallery-card";
            const open = document.createElement("button");
            open.type = "button";
            open.className = "gallery-open";
            open.setAttribute("aria-label", `${design.name}: बड़ी तस्वीर देखें`);
            const caption = document.createElement("div");
            caption.className = "caption";
            caption.textContent = design.name;
            const hint = document.createElement("span");
            hint.className = "gallery-hint";
            hint.textContent = "बड़ी तस्वीर देखें";
            open.append(designImage(design), caption, hint);
            open.addEventListener("click", () => {
                opener = open;
                updateLightbox(index);
                lightbox.showModal();
                document.getElementById("lightbox-close").focus();
            });
            card.appendChild(open);
            const inquiry = inquiryLink(design);
            if (inquiry) card.appendChild(inquiry);
            gallery.appendChild(card);
        });
    }

    function renderShowcase(designs) {
        if (!showcase) return;
        const featured = designs.filter(design => design.featured);
        showcase.replaceChildren();
        state(showcaseState, featured.length ? "" : "अभी कोई चुनिंदा डिज़ाइन उपलब्ध नहीं है।");
        featured.forEach(design => {
            const card = document.createElement("article");
            card.className = "showcase-card";
            const info = document.createElement("div");
            info.className = "showcase-info";
            const heading = document.createElement("h3");
            heading.textContent = design.name;
            info.appendChild(heading);
            if (Object.hasOwn(labels, design.sport)) {
                const link = document.createElement("a");
                link.href = `${design.sport}.html`;
                link.textContent = `${labels[design.sport]} के सभी डिज़ाइन देखें →`;
                info.appendChild(link);
            }
            const inquiry = inquiryLink(design);
            if (inquiry) info.appendChild(inquiry);
            card.append(designImage(design, "showcase-img"), info);
            showcase.appendChild(card);
        });
    }

    if (lightbox) {
        document.getElementById("lightbox-close").addEventListener("click", () => lightbox.close());
        document.getElementById("lightbox-previous").addEventListener("click", () => updateLightbox(currentIndex - 1));
        document.getElementById("lightbox-next").addEventListener("click", () => updateLightbox(currentIndex + 1));
        lightboxImg.addEventListener("error", () => {
            lightboxImg.hidden = true;
            document.getElementById("lightbox-image-error").hidden = false;
        });
        lightbox.addEventListener("click", event => { if (event.target === lightbox) lightbox.close(); });
        lightbox.addEventListener("close", () => { if (opener) opener.focus(); });
        lightbox.addEventListener("keydown", event => {
            if (event.key === "Escape") { event.preventDefault(); lightbox.close(); }
            if (event.key === "ArrowLeft" && currentIndex > 0) { event.preventDefault(); updateLightbox(currentIndex - 1); }
            if (event.key === "ArrowRight" && currentIndex < galleryDesigns.length - 1) { event.preventDefault(); updateLightbox(currentIndex + 1); }
        });
    }

    async function loadContent() {
        state(galleryState, "डिज़ाइन लोड हो रहे हैं...");
        state(showcaseState, "डिज़ाइन लोड हो रहे हैं...");
        try {
            const response = await fetch(window.WEBSITE_CONTENT_URL, { cache: "no-cache" });
            if (!response.ok) throw new Error(`Website content request failed (${response.status})`);
            const content = await response.json();
            if (content.version !== 1 || !Array.isArray(content.designs)) throw new Error("Unsupported website content");
            content.designs.forEach(design => {
                if (!design || typeof design.sport !== "string" || typeof design.name !== "string" || typeof design.imageUrl !== "string" || typeof design.featured !== "boolean")
                    throw new Error("Invalid design");
                imageUrl(design.imageUrl);
            });
            applyContact(content);
            renderGallery(content.designs);
            renderShowcase(content.designs);
        } catch (error) {
            console.error("Could not load website content:", error);
            state(galleryState, "डिज़ाइन लोड नहीं हो सके।", true);
            state(showcaseState, "डिज़ाइन लोड नहीं हो सके।", true);
        }
    }

    const video = document.querySelector(".hero-video");
    if (video && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData) {
        video.src = video.dataset.src;
        video.load();
        video.play().catch(error => console.warn("Background video unavailable:", error));
    }
    loadContent();
})();
