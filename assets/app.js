(function(){
  "use strict";
  var CFG = window.QS_CFG || {};
  var fmt = function(n){ return Math.round(Number(n)).toLocaleString("en-US"); };

  // القائمة على الجوال
  var mb = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  if (mb && nav) mb.addEventListener("click", function(){
    var o = nav.classList.toggle("open"); mb.setAttribute("aria-expanded", o ? "true" : "false");
  });

  // تبويبات الأسعار
  document.querySelectorAll("[role=tablist]").forEach(function(list){
    var tabs = list.querySelectorAll("[role=tab]");
    function sel(t){
      tabs.forEach(function(x){
        var on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on;
      });
    }
    tabs.forEach(function(t, i){
      t.addEventListener("click", function(){ sel(t); });
      t.addEventListener("keydown", function(e){
        var k = e.key, n = null;
        if (k === "ArrowLeft") n = tabs[(i + 1) % tabs.length];
        if (k === "ArrowRight") n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (n) { e.preventDefault(); n.focus(); sel(n); }
      });
    });
  });

  // فيديو آراء الزبائن: لا يحمّل فيسبوك إلا عند الضغط
  var rb = document.querySelector(".reel button");
  if (rb) rb.addEventListener("click", function(){
    var f = document.createElement("iframe");
    f.src = "https://www.facebook.com/plugins/video.php?height=560&show_text=false&href=" + encodeURIComponent(rb.dataset.href);
    f.title = "فيديو آراء الزبائن"; f.allow = "autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen = true;
    rb.parentNode.appendChild(f); rb.remove();
  });

  // رابط واتساب برسالة جاهزة
  function waLink(name, price){
    var msg = "السلام عليكم، نبي نطلب اشتراك: " + name + (price ? " (السعر المعروض " + price + " د.ل)" : "");
    return "https://wa.me/" + CFG.wa + "?text=" + encodeURIComponent(msg);
  }

  // الأسعار اللحظية من نفس مصدر البوت
  function applyPrices(rows){
    var any = false, rate = null, at = null, stale = false;
    rows.forEach(function(r){
      var els = document.querySelectorAll('[data-code="' + r.code + '"]');
      els.forEach(function(el){
        var priceEl = el.querySelector(".js-price") || (el.classList.contains("js-price") ? el : null);
        var ok = r.price_lyd != null && !r.rate_is_stale;
        if (priceEl) {
          if (ok) { priceEl.classList.remove("ask"); priceEl.innerHTML = (priceEl.dataset.from ? '<span class="from">من</span>' : "") + '<span class="num">' + fmt(r.price_lyd) + '</span><span class="cur">د.ل</span>'; }
          else { priceEl.classList.add("ask"); priceEl.textContent = "اسأل عن سعر اليوم"; }
        }
        var a = el.querySelector("a.js-order");
        if (a) a.href = waLink(a.dataset.name, ok ? fmt(r.price_lyd) : null);
      });
      if (r.rate_used) { any = true; rate = r.rate_used; at = r.rate_fetched_at; stale = stale || r.rate_is_stale; }
    });
    // أقل سعر لكل خدمة في لوحة الأسعار
    document.querySelectorAll("[data-min-of]").forEach(function(el){
      var codes = el.dataset.minOf.split(","), min = null;
      rows.forEach(function(r){ if (codes.indexOf(r.code) > -1 && r.price_lyd != null && !r.rate_is_stale) min = min == null ? r.price_lyd : Math.min(min, r.price_lyd); });
      if (min != null) el.querySelector(".num").textContent = fmt(min);
    });
    var live = document.querySelectorAll(".js-live");
    live.forEach(function(l){
      l.classList.add("on");
      var t = l.querySelector("span");
      if (t) t.textContent = stale ? "أسعار الدولار تتحدث، اسألنا" : "الأسعار محدّثة الآن";
    });
    if (any && at) {
      var d = new Date(at);
      var s = d.toLocaleString("ar-LY", {timeZone:"Africa/Tripoli", weekday:"long", hour:"numeric", minute:"2-digit"});
      document.querySelectorAll(".js-rate").forEach(function(el){
        el.textContent = stale ? "أسعار الاشتراكات المرتبطة بالدولار تتحدث حالياً." : "آخر تحديث لسعر الدولار: " + s + ".";
      });
    }
  }

  if (CFG.sb && window.fetch && document.querySelector("[data-code]")) {
    var ctl = window.AbortController ? new AbortController() : null;
    if (ctl) setTimeout(function(){ ctl.abort(); }, 8000);
    fetch(CFG.sb.url + "/rest/v1/rpc/" + CFG.sb.rpc, {
      method: "POST",
      headers: {"apikey": CFG.sb.key, "Content-Type": "application/json"},
      body: "{}", signal: ctl ? ctl.signal : undefined
    }).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(rows){ if (Array.isArray(rows) && rows.length) applyPrices(rows); })
      .catch(function(){ /* تبقى الأسعار الثابتة المكتوبة في الصفحة */ });
  }

  // نموذج الطلب
  var form = document.getElementById("order-form");
  if (form && CFG.formOn) form.addEventListener("submit", function(e){
    e.preventDefault();
    var fd = new FormData(form);
    var msg = "السلام عليكم، نبي نطلب: " + fd.get("product") + "\nالاسم: " + (fd.get("name") || "") + "\nطريقة الدفع: " + (fd.get("pay") || "") + (fd.get("notes") ? "\nملاحظات: " + fd.get("notes") : "");
    window.location.href = "https://wa.me/" + CFG.wa + "?text=" + encodeURIComponent(msg);
  });
})();
