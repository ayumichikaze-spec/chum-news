/* =========================================================
   CHUM APARTMENT — News site
   Hash-routed static news list + detail.
   Data source: data/news.json (edit JSON + drop assets to add).
   ========================================================= */

(function () {
  "use strict";

  // ---- Category metadata (label + modifier class) ----
  var CATEGORIES = {
    media: { label: "メディア掲載", cls: "is-media" },
    press: { label: "プレスリリース", cls: "is-press" },
    news:  { label: "お知らせ",      cls: "is-news" }
  };

  // ---- DOM refs ----
  var $list    = document.getElementById("news-list");
  var $detail  = document.getElementById("news-detail");
  var $empty   = document.getElementById("empty-state");
  var $loading = document.getElementById("loading");
  var $error   = document.getElementById("error-state");
  var $tabs    = document.getElementById("cat-tabs");

  // Lightbox refs
  var $lb      = document.getElementById("lightbox");
  var $lbImg   = document.getElementById("lightbox-img");
  var $lbClose = document.getElementById("lightbox-close");
  var lbOpener = null;      // 拡大前にフォーカスしていた要素（閉じたら戻す）

  var ARTICLES = [];        // sorted, newest first
  var activeCat = "all";    // current list filter

  // ---- Helpers ----
  function escapeHTML(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function catLabel(cat) {
    return (CATEGORIES[cat] && CATEGORIES[cat].label) || cat;
  }
  function catClass(cat) {
    return (CATEGORIES[cat] && CATEGORIES[cat].cls) || "";
  }

  // "2026-04-07" -> "2026.04.07"
  function formatDate(iso) {
    if (!iso) return "";
    var parts = String(iso).split("-");
    return parts.length === 3 ? parts.join(".") : iso;
  }

  function nonEmpty(v) {
    return typeof v === "string" && v.trim() !== "";
  }

  function show(el)  { if (el) el.hidden = false; }
  function hide(el)  { if (el) el.hidden = true; }

  // ---- Rendering: list ----
  function renderList() {
    hide($detail);
    hide($error);
    $detail.innerHTML = "";

    var items = ARTICLES.filter(function (a) {
      return activeCat === "all" || a.category === activeCat;
    });

    // sync tab active state
    var tabs = $tabs.querySelectorAll(".tab");
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-cat") === activeCat;
      tabs[i].classList.toggle("is-active", on);
      tabs[i].setAttribute("aria-pressed", on ? "true" : "false");
    }

    if (!items.length) {
      hide($list);
      show($empty);
      return;
    }
    hide($empty);

    var html = items.map(function (a) {
      return (
        '<li class="news-row">' +
          '<a class="news-row-link" href="#/' + encodeURIComponent(a.id) + '">' +
            '<div class="news-row-meta">' +
              '<time class="news-date" datetime="' + escapeHTML(a.date) + '">' +
                escapeHTML(formatDate(a.date)) +
              '</time>' +
              '<span class="cat-tag ' + catClass(a.category) + '">' +
                escapeHTML(catLabel(a.category)) +
              '</span>' +
            '</div>' +
            '<div class="news-row-body">' +
              '<h2 class="news-title">' + escapeHTML(a.title) + '</h2>' +
              (nonEmpty(a.summary)
                ? '<p class="news-summary">' + escapeHTML(a.summary) + '</p>'
                : '') +
            '</div>' +
            '<span class="news-row-arrow" aria-hidden="true">→</span>' +
          '</a>' +
        '</li>'
      );
    }).join("");

    $list.innerHTML = html;
    show($list);
    window.scrollTo(0, 0);
  }

  // ---- Rendering: detail ----
  function renderDetail(id) {
    var a = null;
    for (var i = 0; i < ARTICLES.length; i++) {
      if (ARTICLES[i].id === id) { a = ARTICLES[i]; break; }
    }

    hide($list);
    hide($empty);
    hide($error);

    if (!a) {
      // Unknown id — fall back to list.
      activeCat = "all";
      renderList();
      return;
    }

    document.title = a.title + " | CHUM APARTMENT ニュース";

    var imgs = Array.isArray(a.images) ? a.images.filter(nonEmpty) : [];
    var imagesHTML = imgs.map(function (src, i) {
      var alt = a.title + (imgs.length > 1 ? "（画像" + (i + 1) + "）" : "");
      return '<button type="button" class="detail-figure" ' +
               'data-full="' + escapeHTML(src) + '" data-alt="' + escapeHTML(alt) + '" ' +
               'aria-label="' + escapeHTML(alt) + ' を拡大表示">' +
               '<img src="' + escapeHTML(src) + '" alt="' + escapeHTML(alt) + '" loading="lazy">' +
               '<span class="detail-figure-hint" aria-hidden="true">クリックで拡大</span>' +
             '</button>';
    }).join("");

    // body: split on blank lines into paragraphs
    var paras = String(a.body || "").split(/\n{2,}/).map(function (p) {
      return '<p>' + escapeHTML(p).replace(/\n/g, "<br>") + '</p>';
    }).join("");

    var buttons = "";
    if (nonEmpty(a.link)) {
      buttons += '<a class="detail-btn btn-link" href="' + escapeHTML(a.link) + '" ' +
                 'target="_blank" rel="noopener">' +
                 escapeHTML(nonEmpty(a.linkLabel) ? a.linkLabel : "元記事を見る") + ' <span aria-hidden="true">↗</span></a>';
    }
    if (nonEmpty(a.pdf)) {
      buttons += '<a class="detail-btn btn-pdf" href="' + escapeHTML(a.pdf) + '" ' +
                 'target="_blank" rel="noopener" download>原本PDFをダウンロード <span aria-hidden="true">↓</span></a>';
    }
    var buttonsHTML = buttons
      ? '<div class="detail-actions">' + buttons + '</div>'
      : "";

    $detail.innerHTML =
      '<a class="back-link" href="#/">← 一覧へ戻る</a>' +
      '<header class="detail-head">' +
        '<div class="detail-meta">' +
          '<time class="news-date" datetime="' + escapeHTML(a.date) + '">' +
            escapeHTML(formatDate(a.date)) +
          '</time>' +
          '<span class="cat-tag ' + catClass(a.category) + '">' +
            escapeHTML(catLabel(a.category)) +
          '</span>' +
        '</div>' +
        '<h1 class="detail-title">' + escapeHTML(a.title) + '</h1>' +
      '</header>' +
      '<div class="detail-body">' + paras + '</div>' +
      (imagesHTML ? '<div class="detail-images">' + imagesHTML + '</div>' : '') +
      buttonsHTML +
      '<a class="back-link back-link-bottom" href="#/">← 一覧へ戻る</a>';

    show($detail);
    window.scrollTo(0, 0);
  }

  // ---- Lightbox ----
  function openLightbox(src, alt) {
    if (!$lb || !nonEmpty(src)) return;
    $lbImg.setAttribute("src", src);
    $lbImg.setAttribute("alt", alt || "");
    lbOpener = document.activeElement;
    show($lb);
    document.body.classList.add("no-scroll");
    if ($lbClose) $lbClose.focus();
  }

  function closeLightbox() {
    if (!$lb || $lb.hidden) return;
    hide($lb);
    $lbImg.setAttribute("src", "");
    $lbImg.setAttribute("alt", "");
    document.body.classList.remove("no-scroll");
    // 拡大前に押した画像へフォーカスを戻す（キーボード操作の迷子を防ぐ）
    if (lbOpener && typeof lbOpener.focus === "function") lbOpener.focus();
    lbOpener = null;
  }

  // 記事本文は毎回描き直すので、個々の画像ではなく親に1回だけ委譲する
  $detail.addEventListener("click", function (e) {
    var fig = e.target.closest(".detail-figure");
    if (!fig) return;
    openLightbox(fig.getAttribute("data-full"), fig.getAttribute("data-alt"));
  });

  if ($lb) {
    $lb.addEventListener("click", function (e) {
      // 画像そのもの以外（背景・閉じるボタン）を押したら閉じる
      if (!e.target.closest(".lightbox-img")) closeLightbox();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.key === "Esc") closeLightbox();
  });

  // ---- Routing ----
  function parseHash() {
    // "#/<id>" -> id ; "#/" or "" -> null (list)
    var h = window.location.hash || "";
    var m = h.match(/^#\/(.+)$/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  function route() {
    closeLightbox();
    document.title = "ニュース | CHUM APARTMENT チャムアパートメント";
    var id = parseHash();
    if (id) {
      renderDetail(id);
    } else {
      renderList();
    }
  }

  // ---- Tab events ----
  $tabs.addEventListener("click", function (e) {
    var btn = e.target.closest(".tab");
    if (!btn) return;
    activeCat = btn.getAttribute("data-cat") || "all";
    // Ensure we are on the list view.
    if (parseHash()) {
      window.location.hash = "#/";   // triggers route() -> renderList()
    } else {
      renderList();
    }
  });

  window.addEventListener("hashchange", route);

  // ---- Boot ----
  fetch("data/news.json", { cache: "no-cache" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      ARTICLES = (Array.isArray(data) ? data : []).slice().sort(function (a, b) {
        // newest first; ties broken by id for stability
        if (a.date < b.date) return 1;
        if (a.date > b.date) return -1;
        return a.id < b.id ? 1 : -1;
      });
      hide($loading);
      route();
    })
    .catch(function (err) {
      hide($loading);
      hide($list);
      show($error);
      // Surface the cause for local debugging.
      if (window.console) console.error("news.json load failed:", err);
    });
})();
