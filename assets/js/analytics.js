/**
 * カップルあれこれ (couple-arekore.com)
 * Google Analytics 4 (GA4) & 楽天アフィリエイトクリック計測スクリプト
 *
 * 【設定手順】
 * GA4で発行した測定ID（例: G-ABC123DEF4）を下の GA4_MEASUREMENT_ID に設定してください。
 * 未設定（"G-XXXXXXXXXX"）の間は外部リクエストを行わず安全に待機します。
 */
(function () {
  "use strict";

  var GA4_MEASUREMENT_ID = "G-LSK9X5Y9T4";

  var RAKUTEN_HOSTS = [
    "hb.afl.rakuten.co.jp",
    "item.rakuten.co.jp",
    "search.rakuten.co.jp",
    "travel.rakuten.co.jp",
    "books.rakuten.co.jp",
    "a.r10.to",
    "rakuten.co.jp",
    "px.a8.net",
    "rpx.a8.net",
    "a8.net",
  ];

  function getArticleSlug() {
    var path = (window.location.pathname || "/").split("/").pop() || "index.html";
    return path.replace(/\.html$/i, "") || "index";
  }

  function isRakutenAffiliateUrl(href) {
    if (!href) return false;
    try {
      var u = new URL(href, window.location.origin);
      var host = (u.hostname || "").toLowerCase();
      for (var i = 0; i < RAKUTEN_HOSTS.length; i++) {
        if (host === RAKUTEN_HOSTS[i] || host.endsWith("." + RAKUTEN_HOSTS[i])) {
          return true;
        }
      }
    } catch (_e) {
      return /rakuten\.co\.jp|a\.r10\.to/i.test(href);
    }
    return false;
  }

  // 1. Initialize GA4 (gtag.js) only when a real Measurement ID is configured
  var isConfigured = /^G-[A-Z0-9]{6,}$/i.test(GA4_MEASUREMENT_ID) && GA4_MEASUREMENT_ID !== "G-XXXXXXXXXX";
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  if (isConfigured) {
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_MEASUREMENT_ID);
    document.head.appendChild(script);

    gtag("js", new Date());
    gtag("config", GA4_MEASUREMENT_ID, {
      send_page_view: true,
      anonymize_ip: true,
    });
  }

  function extractTargetArticle(anchor, href) {
    var explicitTarget = anchor.getAttribute("data-target-article");
    if (explicitTarget) return explicitTarget.trim().slice(0, 120);
    if (!href) return "(unknown)";
    try {
      var u = new URL(href, window.location.origin);
      var seg = (u.pathname || "/").split("/").filter(Boolean).pop();
      if (seg) return seg.slice(0, 120);
      return u.hostname || "(unknown)";
    } catch (_e) {
      return href.slice(0, 120);
    }
  }

  // 2. Track TikTok Hub & Affiliate Link Clicks across all pages
  document.addEventListener(
    "click",
    function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var anchor = target.closest("a[href]");
      if (!anchor) return;

      var href = anchor.getAttribute("href") || "";
      var linkText = (anchor.innerText || anchor.getAttribute("aria-label") || anchor.getAttribute("title") || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 120);

      // 2a. TikTok Hub Quick-Jump Click Tracking (data-hub-link)
      if (anchor.hasAttribute("data-hub-link")) {
        var hubSource = (anchor.getAttribute("data-hub-link") || "").trim() || getArticleSlug();
        var hubPayload = {
          hub_source: hubSource,
          target_article: extractTargetArticle(anchor, href),
          link_text: linkText || "(no-text)",
          page_slug: getArticleSlug(),
          transport_type: "beacon",
        };
        if (typeof window.gtag === "function") {
          window.gtag("event", "tiktok_hub_click", hubPayload);
        }
      }

      // 2b. Rakuten / A8 Affiliate Click Tracking
      if (!isRakutenAffiliateUrl(href)) return;

      var destHost = "";
      try {
        destHost = new URL(href, window.location.origin).hostname.toLowerCase();
      } catch (_e2) {}

      var payload = {
        article_slug: getArticleSlug(),
        link_text: linkText || "(no-text)",
        destination_host: destHost || "rakuten.co.jp",
        target_url: href.slice(0, 500),
        transport_type: "beacon",
      };

      if (typeof window.gtag === "function") {
        window.gtag("event", "rakuten_affiliate_click", payload);
      }
    },
    true
  );
})();
