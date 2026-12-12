/* موعد الافتتاح — مصدر واحد لكل الصفحات.
   قبل الموعد: الموقع بيوري صفحة الأكاديمية/العدّاد.
   بعد الموعد: الموقع الحقيقي، من غير أي تعديل بالإيد يوم الافتتاح.
   ملاحظة: ده تنظيم للعرض بس. الحماية الحقيقية للدروس على الوركر. */
(function () {
  var AT = new Date("2027-01-01T00:05:00+02:00").getTime();

  /* الأكاديمية نفسها. الرابط بيظهر بعد الافتتاح بس، والوركر نفسه محمي بالتاريخ. */
  var LESSONS = "https://motech-lessons.motechacademyeg.workers.dev/";

  function isOpen(ts) {
    return (typeof ts === "number" ? ts : Date.now()) >= AT;
  }

  function apply(ts) {
    var open = isOpen(ts);
    var i, el;
    document.documentElement.setAttribute("data-launch", open ? "open" : "closed");

    var texts = document.querySelectorAll("[data-open-text]");
    for (i = 0; i < texts.length; i++) {
      el = texts[i];
      if (!el.hasAttribute("data-closed-text")) {
        el.setAttribute("data-closed-text", el.textContent);
      }
      el.textContent = open ? el.getAttribute("data-open-text") : el.getAttribute("data-closed-text");
    }

    var hides = document.querySelectorAll("[data-open-hide]");
    for (i = 0; i < hides.length; i++) {
      if (open) hides[i].hidden = true;
    }

    var tracks = document.querySelectorAll("a[data-launch-track]");
    for (i = 0; i < tracks.length; i++) {
      el = tracks[i];
      el.href = open ? LESSONS + "track/" + encodeURIComponent(el.getAttribute("data-launch-track")) + "/" : "/wait/";
    }

    /* زرار الأكاديمية: مفيش أي لينك في الصفحة قبل الافتتاح */
    var slots = document.querySelectorAll("[data-launch-cta]");
    for (i = 0; i < slots.length; i++) {
      el = slots[i];
      var have = el.querySelector(".launch-cta");
      if (open && !have) {
        var a = document.createElement("a");
        a.className = "btn btn-primary launch-cta";
        a.href = LESSONS;
        a.textContent = el.getAttribute("data-launch-cta") || "ادخل الأكاديمية";
        el.appendChild(a);
      } else if (!open && have) {
        have.parentNode.removeChild(have);
      }
    }
  }

  window.MO_LAUNCH_AT = AT;
  window.moIsOpen = isOpen;
  window.moApplyLaunchState = apply;

  /* البوابة: الصفحة الرئيسية قبل الافتتاح تروح على صفحة الأكاديمية */
  var p = location.pathname;
  if ((p === "/" || p === "/index.html") && !isOpen()) {
    location.replace("/wait/");
    return;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { apply(); });
  } else {
    apply();
  }
})();
