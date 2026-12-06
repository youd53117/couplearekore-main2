/**
 * couple-arekore.com — Editorial Motion Controller (Lightweight IntersectionObserver)
 * - Home Page 1.0s Curtain Reveal (once per session via sessionStorage)
 * - Article Page 0.6s Blur-to-Sharp First-View Fade
 * - Masked Section Heading Reveal
 * - 0.08s Staggered Card & Comparison Row Slide
 * - Unified Black CTA One-Shot Glint & Sticky Masthead Polish
 */
(function () {
    "use strict";

    var CURTAIN_KEY = "ca_curtain_seen_v1";
    var docEl = document.documentElement;
    var prefersReduced =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function isHomePage() {
        if (document.body && document.body.classList.contains("is-home-page")) return true;
        if (document.body && document.body.classList.contains("is-article-page")) return false;
        var p = window.location.pathname || "";
        return (
            p === "/" ||
            p.endsWith("/index.html") ||
            p.endsWith("/preview/") ||
            p.endsWith("/preview/index.html")
        );
    }

    function initCurtainOpening() {
        var overlay = document.getElementById("ca-curtain-overlay");
        if (!docEl.classList.contains("ca-curtain-active")) {
            if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
            return;
        }
        try {
            sessionStorage.setItem(CURTAIN_KEY, "1");
        } catch (_) {}

        if (prefersReduced) {
            docEl.classList.remove("ca-curtain-active", "ca-curtain-opening");
            if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
            return;
        }

        // Part curtains smoothly at 380ms -> finishes at ~980ms (~1.0s total)
        setTimeout(function () {
            docEl.classList.add("ca-curtain-opening");
        }, 380);

        setTimeout(function () {
            docEl.classList.remove("ca-curtain-active", "ca-curtain-opening");
            if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        }, 1020);
    }

    function initStickyMasthead() {
        var nav = document.querySelector(".editorial-nav");
        if (!nav) return;
        var ticking = false;
        function update() {
            nav.classList.toggle("is-scrolled", window.scrollY > 18);
            ticking = false;
        }
        window.addEventListener(
            "scroll",
            function () {
                if (!ticking) {
                    window.requestAnimationFrame(update);
                    ticking = true;
                }
            },
            { passive: true }
        );
        update();
    }

    function isAboveFold(el) {
        var rect = el.getBoundingClientRect();
        var vh = window.innerHeight || document.documentElement.clientHeight || 800;
        return rect.top < vh * 0.92 && rect.bottom > 0;
    }

    function initScrollAnimations(homeMode) {
        if (prefersReduced || typeof IntersectionObserver === "undefined") {
            document.querySelectorAll(".reveal").forEach(function (el) {
                el.classList.add("active");
            });
            return;
        }

        // 1. Prepare Masked Headings (H2 & Spot Titles outside first-view hero/alert banners)
        var headingCandidates = document.querySelectorAll(
            "#pickup h2, #articles h2, #tips h2, .comparison-header h2, main > section > h2, .editorial-card .spot-title"
        );
        var maskedClips = [];

        headingCandidates.forEach(function (h) {
            if (h.closest(".ca-mask-clip") || h.querySelector(".ca-mask-inner")) return;
            // Skip Flex headings with inline icons to preserve icon alignment if needed, or wrap inner contents cleanly
            var clip = document.createElement("span");
            clip.className = "ca-mask-clip";
            var inner = document.createElement("span");
            inner.className = "ca-mask-inner";
            while (h.firstChild) {
                inner.appendChild(h.firstChild);
            }
            clip.appendChild(inner);
            h.appendChild(clip);
            maskedClips.push(clip);
        });

        // 2. Prepare Staggered Cards & Comparison Rows
        var staggerSelector = homeMode
            ? ".magazine-card"
            : ".editorial-card, .comparison-section, .comparison-table tbody tr";
        var rawItems = Array.prototype.slice.call(document.querySelectorAll(staggerSelector));
        var staggerItems = [];

        rawItems.forEach(function (el, idx) {
            // On article pages, let the very first hero card/section keep its immediate Blur-to-Sharp first-view presence
            if (!homeMode && idx === 0 && isAboveFold(el)) {
                el.classList.add("active");
                return;
            }
            el.classList.add("ca-stagger-item");
            staggerItems.push(el);
        });

        docEl.classList.add("ca-motion-ready");

        // Immediately reveal anything already comfortably visible above the fold on initial paint
        maskedClips.forEach(function (clip) {
            if (isAboveFold(clip)) {
                clip.classList.add("is-visible");
            }
        });

        var initialVisibleIdx = 0;
        staggerItems.forEach(function (item) {
            if (isAboveFold(item)) {
                item.style.setProperty("--ca-stagger-delay", (Math.min(initialVisibleIdx, 5) * 0.08).toFixed(2) + "s");
                initialVisibleIdx += 1;
                window.requestAnimationFrame(function () {
                    item.classList.add("is-visible", "active");
                });
            }
        });

        // Observe remaining below-the-fold Masked Headings
        var headingObserver = new IntersectionObserver(
            function (entries, obs) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add("is-visible");
                    obs.unobserve(entry.target);
                });
            },
            { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
        );

        maskedClips.forEach(function (clip) {
            if (!clip.classList.contains("is-visible")) {
                headingObserver.observe(clip);
            }
        });

        // Observe below-the-fold Staggered Cards & Comparison Rows (0.08s incremental cascade per batch)
        var cardObserver = new IntersectionObserver(
            function (entries, obs) {
                var batchIdx = 0;
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    var el = entry.target;
                    var delaySec = (Math.min(batchIdx, 6) * 0.08).toFixed(2) + "s";
                    batchIdx += 1;
                    el.style.setProperty("--ca-stagger-delay", delaySec);
                    el.classList.add("is-visible", "active");
                    obs.unobserve(el);
                });
            },
            { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
        );

        staggerItems.forEach(function (item) {
            if (!item.classList.contains("is-visible")) {
                cardObserver.observe(item);
            }
        });

        // Observe legacy .reveal elements if any exist outside staggerItems
        var legacyReveals = document.querySelectorAll(".reveal:not(.ca-stagger-item)");
        if (legacyReveals.length) {
            var revObs = new IntersectionObserver(
                function (entries, obs) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) return;
                        entry.target.classList.add("active");
                        obs.unobserve(entry.target);
                    });
                },
                { rootMargin: "0px 0px -5% 0px", threshold: 0.05 }
            );
            legacyReveals.forEach(function (el) {
                if (isAboveFold(el)) el.classList.add("active");
                else revObs.observe(el);
            });
        }

        // 3. One-Shot Subtle CTA Glint when Primary Black CTA Enters View (Boosts Mobile Tap Attention)
        var ctas = document.querySelectorAll(".editorial-cta-black");
        if (ctas.length) {
            var ctaObs = new IntersectionObserver(
                function (entries, obs) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) return;
                        var btn = entry.target;
                        obs.unobserve(btn);
                        setTimeout(function () {
                            btn.classList.add("ca-cta-glint");
                            setTimeout(function () {
                                btn.classList.remove("ca-cta-glint");
                            }, 900);
                        }, 320);
                    });
                },
                { threshold: 0.65 }
            );
            ctas.forEach(function (btn) {
                ctaObs.observe(btn);
            });
        }

        // 4. Category Filter Re-Stagger on Index Page
        if (homeMode) {
            var filterTriggers = document.querySelectorAll(".filter-tab, [data-nav-filter]");
            filterTriggers.forEach(function (btn) {
                btn.addEventListener("click", function () {
                    window.requestAnimationFrame(function () {
                        var gridCards = document.querySelectorAll("#article-grid .magazine-card");
                        var visIdx = 0;
                        gridCards.forEach(function (card) {
                            if (card.style.display === "none") return;
                            card.classList.remove("is-visible");
                            card.style.setProperty("--ca-stagger-delay", (Math.min(visIdx, 8) * 0.08).toFixed(2) + "s");
                            visIdx += 1;
                            // Force reflow for clean re-cascade
                            void card.offsetWidth;
                            card.classList.add("is-visible");
                        });
                    });
                });
            });
        }
    }

    function boot() {
        if (!document.body) return;
        var home = isHomePage();
        document.body.classList.add(home ? "is-home-page" : "is-article-page");
        if (home) {
            initCurtainOpening();
        }
        initStickyMasthead();
        initScrollAnimations(home);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
