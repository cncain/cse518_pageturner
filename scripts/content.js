if(!window.__gestureControlLoaded) {
    window.__gestureControlLoaded = true;

    let active = false;    
    let frame = null;
    let pinnedY = null;
    let returnY = null;

    const TOP_OFFSET = 12;          // px of breathing room above a target
    const MIN_REAL_HEADINGS = 3;    // below this, look for "fake" headings too
    const HEADING_SELECTOR = "h1,h2,h3,h4,h5,h6,[role='heading']";
    const NOISE_SELECTOR = "nav, footer, aside, form, [role='navigation'], [role='complementary'], [role='banner'], [role='contentinfo']";
    const RECIPE_CARD_SELECTOR = ".wprm-recipe-container, .tasty-recipes, .mv-create-wrapper, [itemtype*='schema.org/Recipe' i], [class*='recipe-card' i]";

    // known recipe-plugin containers, used if no "Ingredients" heading is found
    const INGREDIENT_TAGS = [
        ".wprm-recipe-ingredients-container",
        ".tasty-recipes-ingredients",
        ".mv-create-ingredients",
        "[class*='ingredients' i]"
    ];

    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === "gc-enable") enable();
        if (msg.type === "gc-disable") disable();
        if (msg.type === "gc-overlay") setOverlay(msg.show);
    });

    document.addEventListener('visibilitychange', () => {
        if (!active) return;
        if (document.visibilityState === 'visible') showPanel();
        else hidePanel();
    });

    window.addEventListener('message', (e) => {
        if (active && frame && e.source === frame.contentWindow && e.data?.type === 'gc-gesture') {
            handleGesture(e.data.name);
        }
    })

    function enable() {
        if (active) return;
        active = true;
        try { pinnedY = initPin().y; }
        catch (e) { console.error('[PageTurner] initPin failed', e); pinnedY = 0; }
        if (document.visibilityState === 'visible') showPanel();
    }

    function disable() {
        active = false;
        hidePanel();
        setOverlay(false);
    }

    function setOverlay(show) {
        let image = document.getElementById('gestureExplanation')

        if(!show) {
            image?.remove();
            return;
        }

        if(!image) {
            image = document.createElement('img');
            image.id = 'gestureExplanation';
            image.src = chrome.runtime.getURL('images/gesture_explanation.jpg');
            Object.assign(image.style, {
                position: 'fixed',
                bottom: '20px',
                right: '20px',
                width: '200px',
                zIndex: '2147483647',
                pointerEvents: 'none'
            });
            document.documentElement.appendChild(image);
        }
    }

    function showPanel() {
        if (frame) return;
        frame = document.createElement('iframe');
        frame.src = chrome.runtime.getURL('../html/panel.html');
        frame.allow = 'camera';
        Object.assign(frame.style, {
            position: 'fixed', bottom: '20px', left: '20px',
            width: '240px', height: '220px',
            border: '1px solid #ccc', borderRadius: '8px',
            background: 'white', zIndex: '2147483647'
        });
        document.documentElement.appendChild(frame);
    }

    function hidePanel() {
        frame?.remove();
        frame = null;
    }

    function handleGesture(name) {
        console.log("[PageTurner] gesture:", name);
        if (name === "Victory") jumpToPin();
        else if (name === "Closed_Fist") scrollDown();
        else if (name === "Open_Palm") scrollUp();
        else if (name === "Thumb_Down") nextSection();
        else if (name === "Thumb_Up") lastSection();
        else if (name === "Pointing_Up") pinPosition();
        else if (name === "ILoveYou") returnFromPin();
    }

    // SCROLLING HELPER FUNCTIONS
    function maxScroll() {
        return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function scrollToY(y) {
        y = Math.max(0, Math.min(y, maxScroll()))
        window.scrollTo({ top: y, behavior: "smooth" });
    }

    function getY(element) {
        return element.getBoundingClientRect().top + window.scrollY - TOP_OFFSET;
    }

    function jumpToPin() {
        returnY = window.scrollY;
        scrollToY(pinnedY);
    }

    function nextSection() {
        const headings = getHeadings();
        const next = headings.find(h => h.getBoundingClientRect().top > TOP_OFFSET + 10);
        if (next) scrollToY(getY(next));
    }

    function lastSection() {
        const headings = getHeadings();
        const prev = [...headings].reverse().find(h => h.getBoundingClientRect().top < -10);
        if (prev) scrollToY(getY(prev));
    }

    function scrollDown() { window.scrollBy({ top: 300, behavior: "smooth" }); }
    function scrollUp()   { window.scrollBy({ top: -300, behavior: "smooth" }); }
    
    function pinPosition() {
        pinnedY = window.scrollY;
    }

    function returnFromPin() {
        if (returnY === null) return;
        scrollToY(returnY);
        returnY = null;
    }

    // DETERMINING HEADINGS FUNCTIONS
    function getHeadings() {
        const real = getRealHeadings();
        if (real.length >= MIN_REAL_HEADINGS) return real;

        const all = [...new Set([...real, ...getPseudoHeadings()])];
        all.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        return all;
    }

    function getRealHeadings() {
        return [...document.querySelectorAll(HEADING_SELECTOR)]
            .filter(el => isVisible(el) && !isNoise(el) && el.textContent.trim());
    }

    function getPseudoHeadings() {
        const bodySize = parseFloat(getComputedStyle(document.body).fontSize) || 16;
        const found = new Set();

        for (const el of document.querySelectorAll("p, div, span, strong, b, dt, label")) {
            if (el.children.length > 1) continue;
            const text = el.textContent.trim();
            if (!text || text.length > 60) continue;
            if (!isVisible(el) || isNoise(el)) continue;

            // inline tags only count if they are the whole line, not bold words inside a sentence
            if (/^(STRONG|B|SPAN)$/.test(el.tagName)) {
                const parentText = el.parentElement.textContent.trim();
                if (parentText.length > text.length + 3) continue;
            }

            const style = getComputedStyle(el);
            const bold = parseInt(style.fontWeight, 10) >= 600;
            const big = parseFloat(style.fontSize) >= bodySize * 1.25;
            if (bold || big) found.add(el);
        }

        // drop wrappers whose parent also matched (keeps one element per visual heading)
        return [...found].filter(el => !found.has(el.parentElement));
    }

    function isVisible(el) {
        if (!el || el.getClientRects().length === 0) return false;
        const style = getComputedStyle(el);
        return style.visibility !== "hidden" && style.display !== "none";
    }

    function isNoise(el) {
        return !!el.closest(NOISE_SELECTOR); // menus, sidebars, footers, newsletter forms
    }

    // Higher score = more likely to be the real ingredients section
    function scoreIngredientHeading(h) {
        const text = h.textContent.trim();
        let score = 0;
        if (/^(the\s+)?ingredients?\s*:?$/i.test(text)) score += 3; // heading is just "Ingredients"
        if (h.closest(RECIPE_CARD_SELECTOR)) score += 3;            // inside a recipe card
        if (hasListNear(h)) score += 2;                             // a list follows it
        if (/\d/.test(text)) score -= 1;                            // "Grab These 9 Ingredients" style intro line
        return score;
    }

    function hasListNear(h) {
        for (const start of [h, h.parentElement]) {
            let el = start;
            for (let i = 0; i < 4 && el; i++) {
                el = el.nextElementSibling;
                if (el && (el.matches("ul, ol") || el.querySelector("ul, ol"))) return true;
            }
        }
        return false;
    }

    function initPin() { // initalize pin to ingredients header
        const element = findIngredientsHeading();
        if (element){
            return { y: getY(element), label: "Ingredients" }
        }
        return { y: 0, label: "top of page" };
    }

    function findIngredientsHeading() {
        // (1) look for common ingredient heading tags
        for (const selector of INGREDIENT_TAGS.slice(0, 3)) {
            const element = [...document.querySelectorAll(selector)].find(isVisible);
            if (element) return element;
        }

        // (2) look for a header with an "Ingredient" label
        const candidates = getHeadings().filter(h => {
            const t = h.textContent.trim();
            return t.length <= 40 && /\bingredients?\b/i.test(t);
        });
        let element = null;
        let maxScore = 0;
        for (const h of candidates) {
            const s = scoreIngredientHeading(h);
            if (s >= maxScore) { element = h; maxScore = s; }
        }
        if (element) return element;

        // (3) look for any element whose class mentions ingredients
        return [...document.querySelectorAll(INGREDIENT_TAGS[3])].find(isVisible);
    }
}