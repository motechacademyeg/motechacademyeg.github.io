/* =========================================================
   اسم الشركة: مكان واحد بس.
   غيّر الاسم هنا، وهيتغير في كل صفحات الموقع لوحده.
   ========================================================= */
const BRAND = { name: "مو تك", nameAr: "أكاديمية مو تك", nameEn: "Mo Tech Academy" };

/* =========================================================
   التحليلات: كام واحد دخل، وأنهي صفحة درس اتفتحت.
   GoatCounter: من غير كوكيز ومن غير بيانات شخصية، وملف واحد
   صغير (حوالي 3 كيلوبايت) بيتحمّل بعد ما الصفحة تظهر، فمش
   بيأخر أول رسم.
   ========================================================= */
(function () {
  try {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://gc.zgo.at/count.js";
    s.setAttribute("data-goatcounter", "https://motechacademy.goatcounter.com/count");
    document.head.appendChild(s);
  } catch (e) {}
})();

/* =========================================================
   التقدم: دلوقتي بيتحفظ على جهاز الزائر (localStorage).
   لما التسجيل يفتح، بدّل الدوال اللي تحت دي بس (load/save)
   بنداءات لخدمة الحسابات، وباقي الصفحات مش هتحتاج أي تغيير.
   ========================================================= */
const PROGRESS_KEY = "kod-progress-v1";

function todayKey() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + day;
}

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
    return {
      done: Array.isArray(raw.done) ? raw.done : [],
      days: Array.isArray(raw.days) ? raw.days : [],
      /* التمارين اللي اتحلت: { l2e1: true } */
      solved: (raw.solved && typeof raw.solved === "object") ? raw.solved : {},
      /* نتيجة اختبار كل وحدة: { u1: { score: 6, total: 7, need: 6, at: "..." } } */
      quiz: (raw.quiz && typeof raw.quiz === "object") ? raw.quiz : {},
      /* درجات التمارين جوه صفحات الدروس: { html-1: { score, total, need, at } } */
      lessons: (raw.lessons && typeof raw.lessons === "object") ? raw.lessons : {},
      /* المشاريع اللي سلّمها: { "python:u1": { code, notes, at } } */
      projects: (raw.projects && typeof raw.projects === "object") ? raw.projects : {},
      /* المسار اللي المتعلم شغال عليه: "python" أو "js" */
      track: typeof raw.track === "string" ? raw.track : null
    };
  } catch (e) {
    return { done: [], days: [], solved: {}, quiz: {}, lessons: {}, projects: {} };
  }
}

/* القفل: الدرس الجاي بيتفتح لما تمرين الدرس ده يتحل.
   ده تذكير مش حماية: الصفحات كلها مفتوحة في المتصفح. */
function isSolved(id) {
  if (!id) return true;
  return !!loadProgress().solved[id];
}

function saveProgress(p) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch (e) {
    /* التصفح الخاص بيمنع الحفظ. الصفحة بتفضل شغالة، التقدم مش بيتسجل. */
  }
}

function streakDays(p) {
  if (!p.days.length) return 0;
  const set = new Set(p.days);
  const d = new Date();
  if (!set.has(todayKey())) d.setDate(d.getDate() - 1);
  let n = 0;
  for (;;) {
    const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    if (!set.has(k)) break;
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/* الأرقام في النصوص كلها لاتينية: 2027، 30، 10 */
function num(n) {
  return String(n);
}

document.addEventListener("DOMContentLoaded", function () {
  /* اسم اللغة في الشرائح بيتقرا من course.js، مش مكتوب في كل صفحة */
  try {
    if (window.Course) {
      document.querySelectorAll("[data-lang-chip]").forEach(function (el) {
        el.textContent = Course.track().name;
      });
    }
  } catch (e) {}
  /* --- الاسم والعلامة --- */
  document.querySelectorAll("[data-brand]").forEach(function (el) {
    el.textContent = BRAND.name;
  });
  document.querySelectorAll("[data-brand-ar]").forEach(function (el) {
    el.textContent = BRAND.nameAr;
  });
  document.querySelectorAll("[data-brand-en]").forEach(function (el) {
    el.textContent = BRAND.nameEn;
  });

  /* --- نسخ الكود بضغطة --- */
  document.querySelectorAll(".code").forEach(function (box) {
    const btn = box.querySelector(".copy");
    const code = box.querySelector("pre");
    if (!btn || !code) return;
    btn.addEventListener("click", function () {
      const text = code.innerText;
      const ok = function () {
        btn.textContent = "اتنسخ ✓";
        btn.classList.add("ok");
        setTimeout(function () {
          btn.textContent = "انسخ";
          btn.classList.remove("ok");
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, function () { fallback(); });
      } else {
        fallback();
      }
      function fallback() {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); ok(); } catch (e) { btn.textContent = "انسخ بنفسك"; }
        document.body.removeChild(ta);
      }
    });
  });

  /* --- إظهار حل التمرين --- */
  document.querySelectorAll("[data-reveal]").forEach(function (btn) {
    const target = document.getElementById(btn.getAttribute("data-reveal"));
    if (!target) return;
    btn.addEventListener("click", function () {
      const hidden = target.hasAttribute("hidden");
      if (hidden) target.removeAttribute("hidden");
      else target.setAttribute("hidden", "");
      btn.setAttribute("aria-expanded", String(hidden));
      btn.textContent = hidden ? "اخفي الحل" : "شوف الحل";
    });
  });

  /* --- قائمة الدروس: علامات الإنجاز والستريك --- */
  const rows = document.querySelectorAll("[data-lesson]");
  const countEl = document.getElementById("prog-count");
  const streakEl = document.getElementById("prog-streak");
  if (rows.length || countEl) {
    const p = loadProgress();
    rows.forEach(function (row) {
      const id = row.getAttribute("data-lesson");
      if (p.done.indexOf(id) !== -1) {
        row.classList.add("done");
        const end = row.querySelector(".end");
        if (end) end.innerHTML = '<span class="tick" aria-label="خلصته">✓</span>';
      }
    });
    if (countEl) countEl.textContent = "خلّصت " + num(p.done.length) + " من " + num(rows.length);
    if (streakEl) streakEl.textContent = "ستريك: " + num(streakDays(p)) + " يوم";
  }

  /* --- حركة الواجهة: الكارت المايل مع السكرول، والظهور التدريجي --- */
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* طبقة الأشكال الهندسية: بتتضاف بعد ما الصفحة تظهر، عشان أول رسم يبقى نضيف */
  const amb = document.createElement("div");
  amb.className = "amb";
  amb.setAttribute("aria-hidden", "true");
  amb.innerHTML = '<i class="a1"></i><i class="a2"></i><i class="a3"></i><i class="a4"></i>';
  if (!reduced && !document.body.hasAttribute("data-quiet")) document.body.appendChild(amb);
  const stage = document.querySelector("[data-tilt]");
  if (stage && !reduced) {
    let raf = 0;
    const update = function () {
      raf = 0;
      const span = 420;
      const y = Math.min(window.scrollY || window.pageYOffset || 0, span);
      const t = y / span;
      stage.style.setProperty("--rx", (12 - 12 * t).toFixed(2) + "deg");
      stage.style.setProperty("--ry", (-7 + 7 * t).toFixed(2) + "deg");
    };
    window.addEventListener("scroll", function () {
      if (!raf) raf = requestAnimationFrame(update);
    }, { passive: true });
    update();
  }
  if (!reduced && document.querySelector(".amb")) {
    let praf = 0;
    const shift = function () {
      praf = 0;
      const y = window.scrollY || window.pageYOffset || 0;
      const layer = document.querySelector(".amb");
      if (layer) layer.style.setProperty("--py", (y * 0.07).toFixed(1) + "px");
    };
    window.addEventListener("scroll", function () {
      if (!praf) praf = requestAnimationFrame(shift);
    }, { passive: true });
    shift();
  }
  if (!reduced && "IntersectionObserver" in window) {
    document.documentElement.classList.add("motion-ok");
    const io = new IntersectionObserver(function (entries) {
      let n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty("--d", (n * 70) + "ms");
        n += 1;
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  }

  /* --- زر خلّصت الدرس --- */
  const mark = document.getElementById("mark-done");
  if (mark) {
    const id = mark.getAttribute("data-lesson");
    const state = document.getElementById("done-state");
    const render = function (p) {
      const isDone = p.done.indexOf(id) !== -1;
      mark.textContent = isDone ? "خلصت الدرس ✓" : "علّمه كمخلص";
      mark.classList.toggle("btn-primary", !isDone);
      mark.classList.toggle("btn-ghost", isDone);
      mark.setAttribute("aria-pressed", String(isDone));
      const chip = document.getElementById("done-chip");
      if (chip) chip.hidden = !isDone;
      if (state) {
        var signedIn = !!(window.MT && window.MT.signedIn && window.MT.signedIn());
        var streak = streakDays(p) ? "ستريكك: " + num(streakDays(p)) + " يوم." : "";
        state.textContent = isDone
          ? (signedIn ? "محفوظ في حسابك. " : "محفوظ على الجهاز. ") + streak
          : (signedIn
              ? "التقدم بيتحفظ في حسابك."
              : "سجّل دخول من «حسابي» عشان تقدمك يتحفظ في حسابك.");
      }
    };
    render(loadProgress());
    mark.addEventListener("click", function () {
      const p = loadProgress();
      const i = p.done.indexOf(id);
      if (i === -1) {
        p.done.push(id);
        const t = todayKey();
        if (p.days.indexOf(t) === -1) p.days.push(t);
      } else {
        p.done.splice(i, 1);
      }
      saveProgress(p);
      render(p);
      /* حدث للتحليلات: كام واحد علّم الدرس ده كمخلص */
      if (window.goatcounter && window.goatcounter.count) {
        window.goatcounter.count({ path: "done/lesson-" + id, event: true });
      }
    });
  }

  /* --- القفل: الدرس الجاي مقفول لحد ما التمرين يتحل --- */
  const gateLinks = document.querySelectorAll("[data-gate]");
  const gateRows = document.querySelectorAll("[data-gate-row]");
  if (gateLinks.length || gateRows.length) {
    const p = loadProgress();
    /* البوابة بتطلب تمرينين على الأقل من تمارين الدرس اللي قبله (أو كلهم لو أقل من اتنين) */
    const gateNeed = function (exId) {
      const C = window.Course;
      const out = { need: 1, got: p.solved[exId] ? 1 : 0, total: 1 };
      if (!C || !C.allLessons) return out;
      let owner = null;
      C.allLessons().forEach(function (x) {
        C.exsOf(x.lesson).forEach(function (e) { if (e.id === exId) owner = x.lesson; });
      });
      const exs = owner ? C.exsOf(owner) : [];
      if (!exs.length) return out;
      out.total = exs.length;
      out.need = Math.min(2, exs.length);
      const unsolved = exs.filter(function (e) { return !p.solved[e.id]; });
      out.got = exs.length - unsolved.length;
      out.next = unsolved[0] || null;
      return out;
    };
    /* رقم التمرين من اللينك (?n=2) عشان الرسالة تقول للمتعلم هو ناقصه إيه */
    const exNum = function (href) {
      const m = /[?&]n=(\d+)/.exec(href || "");
      return m ? m[1] : null;
    };
    gateLinks.forEach(function (link) {
      const exId = link.getAttribute("data-gate");
      const g = gateNeed(exId);
      if (g.got >= g.need) return;
      const href = link.getAttribute("data-ex") || "lessons.html";
      const k = link.querySelector(".nav-k");
      const t = link.querySelector(".nav-t");
      link.classList.remove("btn-primary");
      link.classList.add("btn-ghost", "locked");
      link.setAttribute("href", href);
      if (k) k.textContent = "مقفول";
      if (t) t.textContent = g.need > 1 ? "افتحه بتمارين الدرس ده" : "افتحه بتمرين الدرس ده";
      const note = document.createElement("p");
      note.className = "lock-note";
      const lockIcon = document.createElement("span");
      lockIcon.setAttribute("aria-hidden", "true");
      lockIcon.textContent = "🔒";
      const noteText = document.createElement("span");
      const left = Math.max(0, g.need - g.got);
      const nextNum = g.next ? exNum(g.next.href) : null;
      noteText.appendChild(document.createTextNode(g.need > 1
        ? "الدرس الجاي مقفول لحد ما تحل تمرينين من تمارين الدرس ده. محلول " + g.got + " من " + g.need +
          "، وناقصك " + (left === 1 ? "تمرين واحد" : left + " تمارين") +
          (nextNum ? " (اللي بعده تمرين " + nextNum + ")" : "") + ". "
        : "الدرس الجاي مقفول لحد ما تحل تمرين الدرس ده. "));
      const a = document.createElement("a");
      a.href = (g.next && g.next.href) ? g.next.href : href;
      const numForLink = g.next ? exNum(g.next.href) : null;
      a.textContent = numForLink ? "افتح تمرين " + numForLink : "افتح التمرين";
      noteText.appendChild(a);
      noteText.appendChild(document.createTextNode(g.need > 1 ? "، وأول ما تحل التمرينين بيتفتح لوحده." : "، وأول ما يتحل بيتفتح لوحده."));
      note.appendChild(lockIcon);
      note.appendChild(noteText);
      link.insertAdjacentElement("afterend", note);
    });
    gateRows.forEach(function (row) {
      const exId = row.getAttribute("data-gate-row");
      const g = gateNeed(exId);
      if (g.got >= g.need) return;
      const end = row.querySelector(".end");
      if (end) {
        end.textContent = "";
        const chip = document.createElement("span");
        chip.className = "lock-chip";
        chip.textContent = "مقفول";
        end.appendChild(chip);
      }
      row.classList.add("gated");
    });
  }

  /* --- كمّل من هنا: أول درس لسه ما خلصش --- */
  const resume = document.getElementById("resume");
  if (resume) {
    const p = loadProgress();
    const rows = document.querySelectorAll("[data-lesson]");
    let next = null;
    rows.forEach(function (row) {
      if (next) return;
      if (p.done.indexOf(row.getAttribute("data-lesson")) === -1) next = row;
    });
    if (next && p.done.length > 0) {
      const title = next.querySelector(".t");
      const link = resume.querySelector("a");
      if (title) resume.querySelector(".t").textContent = title.textContent;
      if (link) link.setAttribute("href", next.getAttribute("href"));
      resume.hidden = false;
    }
  }

  /* --- المحرر الحر في آخر كل درس --- */
  if (document.body.hasAttribute("data-lesson") && document.getElementById("editor")) {
    const main = document.getElementById("main");
    if (main && !document.getElementById("lab-nudge")) {
      const sec = document.createElement("section");
      sec.className = "wrap sec";
      sec.id = "lab-nudge";
      sec.innerHTML = '<div class="card">' +
        '<h2 class="card-h" style="font-size:19px;margin:0 0 6px">جرّب الحاجة اللي لسه اتعلمتها هنا</h2>' +
        '<p class="card-s" style="margin:0 0 14px">المحرر الحر: اكتب أي كود وشغّله وشوف الناتج، من غير ما تسيب الدرس.</p>' +
        '<a class="btn btn-primary" href="#editor">افتح المحرر</a></div>';
      main.appendChild(sec);
    }
  }

  /* --- قايمة الانتظار: تأكيد بعد ما الفورم يترسل --- */
  const wlOk = document.getElementById("wl-ok");
  if (wlOk && new URLSearchParams(window.location.search).get("ok") === "1") {
    wlOk.hidden = false;
    const wlForm = document.getElementById("waitlist");
    if (wlForm) wlForm.hidden = true;
  }
});

/* ---------- عنوان الـWorker ----------
   الموقع الحقيقي بيتكلم مع worker الإنتاج، والتجارب المحلية مع worker
   التطوير. تقدر تجبر واحد منهم بالسويتش ?w=prod أو ?w=dev. */
(function () {
  var PROD = "https://motech-grading.motechacademyeg.workers.dev";
  var DEVW = "https://motech-grading-dev.motechacademyeg.workers.dev";
  var pick = (location.search.match(/[?&]w=(prod|dev)(&|$)/) || [])[1];
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  window.MT_WORKER = pick ? (pick === "prod" ? PROD : DEVW) : (local ? DEVW : PROD);
})();

/* ---------- درجات الاختبارات من السيرفر ----------
   الدرجة الحقيقية بقت عند الـWorker، مش على الجهاز. بنقراها عند فتح أي صفحة
   عشان قفل الوحدات يبقى مبني عليها، وأي درجة محفوظة محليًا بتتشال. */
(function () {
  var W = window.MT_WORKER;
  function sync() {
    if (!window.MT || !MT.signedIn || !MT.signedIn() || !MT.token) return;
    MT.token().then(function (t) {
      return fetch(W + "/scores", { headers: { authorization: "Bearer " + t } });
    }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.scores) return;
      var p = loadProgress();
      p.quiz = {};
      Object.keys(j.scores).forEach(function (id) {
        var s = j.scores[id];
        p.quiz[id] = { score: s.score, total: s.total, need: s.need, at: s.at, server: true };
      });
      saveProgress(p);
    }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync);
  else sync();
})();

/* أي صورة بتفشل تختفي بدل ما تكسر الشكل */
document.addEventListener("error", function (e) {
  var t = e.target;
  if (t && t.tagName === "IMG") {
    t.style.display = "none";
    if (t.parentNode) t.parentNode.classList.add("img-failed");
  }
}, true);

/* أرقام الموقع كلها عربي-هندي في النص الظاهر، وأرقام الكود تفضل لاتيني */
(function () {
  var AR = "٠١٢٣٤٥٦٧٨٩";
  var SKIP = "script,style,code,pre,kbd,samp,textarea,input,select,option,.code,.mono,.editor,[contenteditable]";
  function conv(t) {
    return t.replace(/(^|[^\p{L}\p{N}_.\/\-])(\d+)(?![\p{N}])/gu, function (m, pre, run) { return pre + run; });
  }
  function digits(t) {
    return t.replace(/(^|[^A-Za-z0-9_.\/\-])(\d+)(?!\d)(?!\.\d)(?!\.\p{L})/gu, function (m, pre, run) {
      return pre + run.replace(/[0-9]/g, function (d) { return AR[+d]; });
    });
  }
  function fixNode(node) {
    var p = node.parentNode;
    if (!p || !p.closest) return;
    if (p.closest(SKIP)) return;
    var v = node.nodeValue;
    if (!v || !/[0-9]/.test(v)) return;
    var nv = digits(v);
    if (nv !== v) node.nodeValue = nv;
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { fixNode(root); return; }
    if (root.nodeType !== 1) return;
    if (root.closest && root.closest(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fixNode);
  }
  function start() {
    walk(document.body);
    if (window.MutationObserver) {
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          if (m.type === "characterData") fixNode(m.target);
          else Array.prototype.forEach.call(m.addedNodes, walk);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }
  window.arDigits = digits;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
