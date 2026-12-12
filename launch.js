/* موعد الافتتاح — مصدر واحد لكل الصفحات.
   قبل الموعد: الموقع بيوري صفحة الأكاديمية/العدّاد.
   بعد الموعد: الموقع الحقيقي، من غير أي تعديل بالإيد يوم الافتتاح.
   ملاحظة: ده تنظيم للعرض بس. الحماية الحقيقية للدروس على الوركر. */
(function () {
  var AT = new Date("2027-01-01T00:00:00+02:00").getTime();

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
