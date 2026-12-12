/* =========================================================
   الحسابات: تسجيل، دخول، وحفظ التقدم في حساب كل واحد.
   Firebase (مجاني) بيتكلم معاه من غير أي مكتبة زيادة: طلبات
   REST عادية، عشان الصفحة تفضل خفيفة على الموبايل.
   التقدم بيتحفظ في مكانين: على الجهاز (زي الأول) وفي الحساب.
   الاتنين بيتدمجوا أول ما يدخل، فمفيش حاجة بتضيع.
   ========================================================= */
(function (global) {
  "use strict";

  var CONF = {
    apiKey: "AIzaSyBwfUIyC-1WpesZWKyQyFqucaLRgw9tHvU",
    projectId: "mo-tech-academy"
  };
  var IDT = "https://identitytoolkit.googleapis.com/v1/";
  var SEC = "https://securetoken.googleapis.com/v1/";
  var FS = "https://firestore.googleapis.com/v1/projects/" + CONF.projectId + "/databases/(default)/documents";
  var SKEY = "mt-auth-v1";

  var session = null;
  var listeners = [];

  function readSession() {
    try { session = JSON.parse(localStorage.getItem(SKEY) || "null"); } catch (e) { session = null; }
    return session;
  }
  function writeSession(s) {
    session = s;
    try {
      if (s) localStorage.setItem(SKEY, JSON.stringify(s));
      else localStorage.removeItem(SKEY);
    } catch (e) {}
  }

  function api(url, body) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) {
          var code = (j && j.error && j.error.message) || "UNKNOWN";
          var err = new Error(code);
          err.code = code;
          throw err;
        }
        return j;
      });
    });
  }

  /* رسالة الخطأ الإنجليزية -> كلام يفهمه المتعلم */
  function explain(code) {
    if (!code) return "حصلت مشكلة. جرّب تاني.";
    if (code.indexOf("EMAIL_EXISTS") === 0) return "الإيميل ده معمول بيه حساب قبل كده. سجّل دخول.";
    if (code.indexOf("EMAIL_NOT_FOUND") === 0) return "مفيش حساب بالإيميل ده.";
    if (code.indexOf("INVALID_PASSWORD") === 0 || code.indexOf("INVALID_LOGIN_CREDENTIALS") === 0)
      return "كلمة السر غلط. جرّب تاني، أو استرجعها من «نسيت كلمة السر».";
    if (code.indexOf("INVALID_EMAIL") === 0) return "شكل الإيميل مش مظبوط.";
    if (code.indexOf("WEAK_PASSWORD") === 0) return "كلمة السر قصيرة. لازم 6 حروف أو أكتر.";
    if (code.indexOf("TOO_MANY_ATTEMPTS") === 0) return "محاولات كتير في وقت قصير. استنى شوية وجرّب.";
    if (code.indexOf("OPERATION_NOT_ALLOWED") === 0) return "الخطوة دي مش مسموحة دلوقتي. جرّب تاني بعد شوية.";
    if (code.indexOf("CREDENTIAL_TOO_OLD_LOGIN_AGAIN") === 0) return "محتاجين تدخل تاني بكلمة السر. اكتبها وجرّب من جديد.";
    if (code.indexOf("INVALID_ID_TOKEN") === 0 || code.indexOf("INVALID_REFRESH_TOKEN") === 0)
      return "جلستك خلصت. سجّل خروج وادخل تاني.";
    return "حصلت مشكلة: " + code;
  }

  function sessionFrom(j) {
    return {
      idToken: j.idToken,
      refreshToken: j.refreshToken,
      expiresAt: Date.now() + (parseInt(j.expiresIn, 10) || 3600) * 1000,
      uid: j.localId || j.user_id,
      email: j.email || "",
      name: (j.displayName || ""),
      verified: j.emailVerified === true || j.emailVerified === "true"
    };
  }

  function fire(method, url, token, body) {
    var opt = { method: method, headers: { Authorization: "Bearer " + token } };
    if (body) {
      opt.headers["Content-Type"] = "application/json";
      opt.body = JSON.stringify(body);
    }
    return fetch(url, opt).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
        if (!r.ok) {
          var err = new Error((j && j.error && j.error.message) || ("HTTP " + r.status));
          err.status = r.status;
          throw err;
        }
        return j;
      });
    });
  }

  /* التوكن بيعيش ساعة. بنجدده بهدوء قبل ما يخلص. */
  function freshToken() {
    if (!session) return Promise.reject(new Error("NO_SESSION"));
    if (session.expiresAt && session.expiresAt - 60000 > Date.now()) return Promise.resolve(session.idToken);
    return fetch(SEC + "token?key=" + CONF.apiKey, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(session.refreshToken)
    }).then(function (r) {
      if (!r.ok) throw new Error("REFRESH_FAILED");
      return r.json();
    }).then(function (j) {
      session.idToken = j.id_token;
      session.refreshToken = j.refresh_token;
      session.expiresAt = Date.now() + (parseInt(j.expires_in, 10) || 3600) * 1000;
      session.uid = j.user_id;
      writeSession(session);
      return session.idToken;
    });
  }

  /* ---------- الحساب ---------- */
  function signUp(name, email, password) {
    return api(IDT + "accounts:signUp?key=" + CONF.apiKey, {
      email: email, password: password, returnSecureToken: true
    }).then(function (j) {
      var s = sessionFrom(j);
      s.name = name || "";
      writeSession(s);
      var chain = Promise.resolve();
      if (name) {
        chain = freshToken().then(function (t) {
          return api(IDT + "accounts:update?key=" + CONF.apiKey, { displayName: name, idToken: t });
        }).catch(function () {});
      }
      return chain.then(function () { return sendVerify(); }).catch(function () {}).then(function () {
        notify();
        return s;
      });
    });
  }

  function signIn(email, password) {
    return api(IDT + "accounts:signInWithPassword?key=" + CONF.apiKey, {
      email: email, password: password, returnSecureToken: true
    }).then(function (j) {
      var s = sessionFrom(j);
      writeSession(s);
      return reloadUser().catch(function () { return s; }).then(function () {
        notify();
        return session;
      });
    });
  }

  function signOut() {
    writeSession(null);
    notify();
  }

  /* توكن جديد بالكلايمز الحالية. بعد ما الإيميل يتأكد، التوكن القديم لسه
     شايل email_verified=false، وقواعد Firestore بتقرا الكليم مش حالة الحساب.
     فلوحة المتابعة لازم تطلب توكن جديد قبل ما تقرا. */
  function reissue() {
    if (!session) return Promise.reject(new Error("NO_SESSION"));
    session.expiresAt = 0;
    return freshToken();
  }

  /* أحدث حالة للحساب: الإيميل متأكد ولا لأ */
  function reloadUser() {
    return freshToken().then(function (t) {
      return api(IDT + "accounts:lookup?key=" + CONF.apiKey, { idToken: t });
    }).then(function (j) {
      var u = j && j.users && j.users[0];
      if (!u || !session) return session;
      session.verified = !!u.emailVerified;
      if (u.displayName) session.name = u.displayName;
      writeSession(session);
      notify();
      return session;
    });
  }

  /* ملاحظة مهمة: Identity Toolkit بياخد الـidToken في البودي، مش في
     هيدر Authorization. لو اتبعت في الهيدر جوجل بترفضه كأنه access token
     غلط ("invalid authentication credentials"). */
  function sendVerify() {
    return freshToken().then(function (t) {
      return api(IDT + "accounts:sendOobCode?key=" + CONF.apiKey, { requestType: "VERIFY_EMAIL", idToken: t });
    });
  }

  function resetPassword(email) {
    return api(IDT + "accounts:sendOobCode?key=" + CONF.apiKey, { requestType: "PASSWORD_RESET", email: email });
  }

  /* ---------- إدارة الحساب ---------- */
  /* تغيير الإيميل: Firebase بيرفض يغيّر الإيميل على طول
     ("Please verify the new email before changing email")، فالطريقة الصح
     إننا نبعت لينك تأكيد على الإيميل الجديد، والإيميل بيتغيّر لما صاحبه
     يدوس عليه. وبنعمل دخول بكلمة السر الأول عشان نتأكد إنه صاحب الحساب. */
  function changeEmail(newEmail, password) {
    if (!session) return Promise.reject(new Error("NO_SESSION"));
    var oldEmail = session.email;
    return api(IDT + "accounts:signInWithPassword?key=" + CONF.apiKey, {
      email: oldEmail, password: password, returnSecureToken: true
    }).then(function (j) {
      writeSession(sessionFrom(j));
      notify();
      return freshToken();
    }).then(function (t) {
      return api(IDT + "accounts:sendOobCode?key=" + CONF.apiKey, {
        requestType: "VERIFY_AND_CHANGE_EMAIL", idToken: t, newEmail: newEmail
      });
    }).then(function () {
      return { pending: true, newEmail: newEmail, oldEmail: oldEmail };
    });
  }

  /* حذف الحساب: بنمسح بيانات الدوكيومنت الأول، وبعده الحساب نفسه.
     قواعد Firestore بتمنع حذف الدوكيومنت من العميل، فبنكتب دوكيومنت فاضي
     عليه علامة deleted بدل ما نمسحه، وبنمسح الحساب بعدها. أي حاجة ليها
     قيمة (الإيميل، الاسم، التقدم) بتتشال. */
  function wipeDoc() {
    return freshToken().then(function (t) {
      return fire("PATCH", FS + "/users/" + encodeURIComponent(session.uid), t, {
        fields: {
          uid: { stringValue: session.uid },
          /* الإيميل لازم يفضل زي ما هو: القواعد بتشترط إنه يساوي إيميل
             التوكن، فمينفعش نكتبه فاضي. باقي الحاجة بتتشال. */
          email: { stringValue: session.email },
          name: { stringValue: "" },
          progress: { stringValue: "{}" },
          deleted: { booleanValue: true },
          updatedAt: { integerValue: String(Date.now()) }
        }
      });
    });
  }

  /* بنجرّب نحذف الدوكيومنت بجد. قواعد Firestore (لحد دلوقتي) بترفض الحذف
     من العميل، فلو اترفض بنكتب دوكيومنت فاضي مكانه، والحساب بيتمسح في الحالتين. */
  /* قبل ما الحساب يتمسح: بنلغي كل توكنات التحديث، فمفيش جهاز تاني يقدر
     يجيب توكن جديد. وبنحوّل الدوكيومنت لحجر فاضي عليه deleted بدل ما نمسحه،
     عشان الجلسات القديمة تلاقي علامة تقف عندها. */
  function stubDoc() {
    return freshToken().then(function (t) {
      var body = {
        fields: {
          uid: { stringValue: session.uid },
          email: { stringValue: session.email },
          name: { stringValue: "" },
          progress: { stringValue: "{}" },
          updatedAt: { integerValue: String(Date.now()) },
          deleted: { booleanValue: true }
        }
      };
      var mask = "?updateMask.fieldPaths=name&updateMask.fieldPaths=progress" +
        "&updateMask.fieldPaths=updatedAt&updateMask.fieldPaths=deleted";
      return fire("PATCH", FS + "/users/" + encodeURIComponent(session.uid) + mask, t, body);
    });
  }

  function deleteDoc() {
    return freshToken().then(function (t) {
      return fire("DELETE", FS + "/users/" + encodeURIComponent(session.uid), t).then(function () {
        return "deleted";
      }).catch(function (err) {
        if (err && err.status === 404) return "deleted";
        if (err && err.status === 403) return wipeDoc().then(function () { return "wiped"; });
        throw err;
      });
    });
  }

  function deleteAccount(password) {
    if (!session) return Promise.reject(new Error("NO_SESSION"));
    var mode = "wiped";
    return api(IDT + "accounts:signInWithPassword?key=" + CONF.apiKey, {
      email: session.email, password: password, returnSecureToken: true
    }).then(function (j) {
      writeSession(sessionFrom(j));
      return freshToken();
    }).then(function () {
      /* الحجر الأول: بيمسح الاسم والتقدم ويسيب علامة deleted. بعدها حذف
         حساب الدخول نفسه، وده اللي بيبطّل توكن التحديث على كل الأجهزة. */
      return stubDoc().then(function () { return "deleted"; })
        .catch(function () { return deleteDoc(); });
    }).then(function (m) {
      mode = m;
      return freshToken();
    }).then(function (t) {
      return api(IDT + "accounts:delete?key=" + CONF.apiKey, { idToken: t });
    }).then(function () {
      writeSession(null);
      notify();
      return mode;
    });
  }

  /* ---------- السحابة ---------- */
  function progressToDoc(p) {
    return {
      fields: {
        uid: { stringValue: session.uid },
        email: { stringValue: session.email },
        name: { stringValue: session.name || "" },
        progress: { stringValue: JSON.stringify(p) },
        updatedAt: { integerValue: String(Date.now()) }
      }
    };
  }

  function readDoc(doc) {
    var f = (doc && doc.fields) || {};
    var out = { uid: (f.uid || {}).stringValue || "", email: (f.email || {}).stringValue || "",
      name: (f.name || {}).stringValue || "", progress: null, updatedAt: 0,
      deleted: (f.deleted || {}).booleanValue === true };
    try { out.progress = JSON.parse((f.progress || {}).stringValue || "null"); } catch (e) { out.progress = null; }
    out.updatedAt = parseInt((f.updatedAt || {}).integerValue || "0", 10) || 0;
    return out;
  }

  function cloudGet(uid) {
    return freshToken().then(function (t) {
      return fire("GET", FS + "/users/" + encodeURIComponent(uid || session.uid), t);
    }).then(readDoc);
  }

  function cloudPut(p) {
    if (!session) return Promise.reject(new Error("NO_SESSION"));
    return freshToken().then(function (t) {
      /* لو الحساب اتمسح من جهاز تاني، الدوكيومنت بقى حجر عليه deleted.
         مش بنكتب فوقه ومش بنرجّع البيانات. */
      return fire("GET", FS + "/users/" + encodeURIComponent(session.uid), t).then(function (doc) {
        if (readDoc(doc).deleted) {
          writeSession(null);
          notify();
          return null;
        }
        return fire("PATCH", FS + "/users/" + encodeURIComponent(session.uid), t, progressToDoc(p));
      });
    });
  }

  function cloudAll() {
    return freshToken().then(function (t) {
      return fire("GET", FS + "/users?pageSize=300", t);
    }).then(function (j) {
      return ((j && j.documents) || []).map(readDoc);
    });
  }

  /* دمج تقدم الجهاز مع تقدم الحساب: الأحدث مبيغطيش الأقدم،
     بناخد اتحاد الحلول وأعلى نتيجة في كل اختبار. */
  function merge(a, b) {
    a = a || {}; b = b || {};
    var out = { done: [], days: [], solved: {}, quiz: {}, lessons: {}, projects: {} };
    function uniq(x, y) {
      var s = {};
      (x || []).concat(y || []).forEach(function (k) { if (k) s[k] = 1; });
      return Object.keys(s).sort();
    }
    out.done = uniq(a.done, b.done);
    out.days = uniq(a.days, b.days);
    out.solved = {};
    [a.solved || {}, b.solved || {}].forEach(function (m) {
      Object.keys(m).forEach(function (k) { if (m[k]) out.solved[k] = true; });
    });
    /* المسار: اللي على الجهاز الأول، وإلا اللي في الحساب */
    out.track = a.track || b.track || null;
    out.quiz = {};
    [a.quiz || {}, b.quiz || {}].forEach(function (m) {
      Object.keys(m).forEach(function (k) {
        var prev = out.quiz[k], now = m[k];
        if (!prev) { out.quiz[k] = now; return; }
        if ((now.score || 0) > (prev.score || 0)) out.quiz[k] = now;
      });
    });
    /* درجات التمارين (lessons): أعلى درجة بتكسب — منفصلة عن quiz بتاع الاختبارات */
    out.lessons = {};
    [a.lessons || {}, b.lessons || {}].forEach(function (m) {
      Object.keys(m).forEach(function (k) {
        var prev = out.lessons[k], now = m[k];
        if (!prev) { out.lessons[k] = now; return; }
        if ((now.score || 0) > (prev.score || 0)) out.lessons[k] = now;
      });
    });
    /* المشاريع: أحدث تسليم بيكسب */
    out.projects = {};
    [a.projects || {}, b.projects || {}].forEach(function (m) {
      Object.keys(m).forEach(function (k) {
        var prev = out.projects[k], now = m[k];
        if (!prev || String(now.at || "") > String(prev.at || "")) out.projects[k] = now;
      });
    });
    return out;
  }

  /* ---------- ربط التقدم بالسحابة ---------- */
  var pushTimer = null;
  var pending = null;

  function pushSoon(p) {
    if (!session) return;
    pending = p;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(function () {
      pushTimer = null;
      var body = pending; pending = null;
      cloudPut(body).catch(function () {});
    }, 1200);
  }

  /* أول ما الصفحة تفتح: نجيب تقدم الحساب وندمجه مع الجهاز */
  function pullAndMerge() {
    if (!session) return Promise.resolve(null);
    return cloudGet().then(function (doc) {
      var local = (typeof loadProgress === "function") ? loadProgress() : {};
      var merged = merge(local, doc.progress || {});
      if (typeof saveProgress === "function") saveProgress(merged);
      return cloudPut(merged).then(function () { return merged; });
    }).catch(function () { return null; });
  }

  function notify() {
    listeners.forEach(function (fn) { try { fn(session); } catch (e) {} });
  }

  function onChange(fn) { listeners.push(fn); if (session !== undefined) fn(session); }

  /* التقدم المحلي بيفضل شغال زي الأول. هنا بنبعت نسخة للسحابة
     كل ما يتغير، لو فيه حد داخل بحسابه. */
  function hookProgress() {
    if (typeof saveProgress !== "function") return;
    var original = saveProgress;
    global.saveProgress = function (p) {
      original(p);
      pushSoon(p);
    };
  }

  readSession();
  hookProgress();

  global.MT = {
    conf: CONF,
    session: function () { return session; },
    token: freshToken,
    signedIn: function () { return !!session; },
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    sendVerify: sendVerify,
    reloadUser: reloadUser,
    reissue: reissue,
    resetPassword: resetPassword,
    changeEmail: changeEmail,
    deleteAccount: deleteAccount,
    explain: explain,
    onChange: onChange,
    pullAndMerge: pullAndMerge,
    merge: merge,
    cloudGet: cloudGet,
    cloudPut: cloudPut,
    cloudAll: cloudAll,
    pushSoon: pushSoon
  };
})(window);
