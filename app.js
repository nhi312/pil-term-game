(function () {
  "use strict";

  /* ---------- Data ---------- */
  var WEEKS = [
    { w: 1,  name: "Welcome & what is law",            color: "orange" },
    { w: 2,  name: "History & first concepts",         color: "green"  },
    { w: 4,  name: "Theories, personality & treaties", color: "blue"   },
    { w: 6,  name: "Custom, sovereignty & statehood",  color: "pink"   },
    { w: 8,  name: "States, the UN & the ICJ",         color: "yellow" },
    { w: 9,  name: "The use of force",                 color: "red"    },
    { w: 10, name: "Human rights & humanitarian law",  color: "green"  },
    { w: 11, name: "International criminal law",       color: "blue"   },
    { w: 12, name: "Refugees & the law of the sea",    color: "orange" },
    { w: 14, name: "Diplomatic law & state responsibility", color: "pink" }
  ];
  var OPT_COLORS = ["orange", "green", "blue", "pink"];
  var LET = ["a", "b", "c", "d", "e", "f"]; // the final exam labels its options (a)–(d)
  var TERMS = {}, QS = {}, INDEX = {};
  WEEKS.forEach(function (wk) {
    TERMS[wk.w] = (window.PIL_DATA[wk.w] || []).map(function (r, i) {
      var it = { kind: "term", id: "t-" + wk.w + "-" + i, w: wk.w, t: r.t, m: r.m, e: r.e, x: r.x, xe: r.xe || "" };
      INDEX[it.id] = it; return it;
    });
    QS[wk.w] = ((window.PIL_QUESTIONS || {})[wk.w] || []).map(function (r, i) {
      var it = { kind: "q", id: "q-" + wk.w + "-" + i, w: wk.w, k: r.k, q: r.q, o: r.o, a: r.a, why: r.why, eli: r.eli, ref: r.ref, src: r.src || null, drop: r.drop };
      INDEX[it.id] = it; return it;
    }).filter(function (it) { if (it.drop) delete INDEX[it.id]; return !it.drop; }); // apply.js drops memory questions

  });
  // Not exam format: course admin and slide-wording trivia. Listed in the question-bank PDF.
  var NOT_EXAM = ["1:1", "1:2", "1:15", "1:16", "1:17", "1:18", "2:3", "2:26", "8:2", "8:5", "10:10"];
  NOT_EXAM.forEach(function (k) {
    var p = k.split(":"), id = "q-" + p[0] + "-" + p[1];
    QS[p[0]] = (QS[p[0]] || []).filter(function (it) { return it.id !== id; });
    delete INDEX[id];
  });
  var ALL_TERMS = [].concat.apply([], WEEKS.map(function (wk) { return TERMS[wk.w]; }));
  var ALL_QS = [].concat.apply([], WEEKS.map(function (wk) { return QS[wk.w]; }));
  var GLOSS = {}; // example text -> plain explanation of what that example is
  ALL_TERMS.forEach(function (t) { if (t.xe && !GLOSS[t.x.toLowerCase()]) GLOSS[t.x.toLowerCase()] = t.xe; });
  // Articles: label (t), what it's about (m), what it says (s), like I'm 5 (e), slide example (x), slides (ref).
  var ARTS = (window.PIL_ARTICLES || []).map(function (r, i) {
    var weeks = (r.w.match(/W(\d+)/g) || []).map(function (x) { return +x.slice(1); });
    var it = { kind: "art", id: "a-" + i, g: r.g, weeks: weeks, w: weeks[0] || 8, t: r.l, m: r.ti, s: r.s, e: r.e, x: r.x, ref: r.w, note: r.note, key: !!r.k };
    INDEX[it.id] = it; return it;
  });
  function artsFor(w) { return ARTS.filter(function (a) { return a.weeks.indexOf(w) !== -1; }); }
  // "Apply the article": the article text is given (printed above the question, or quoted in the stem).
  function givesArticle(q) { return !!(q.src || /^Art(icle)?\.? [^:]{1,60}: ["“]/.test(q.q)); }
  var ART_QS = ALL_QS.filter(givesArticle);
  function srcBox(it) {
    if (!it.src || !it.src.length) return "";
    return '<div class="casefile artbox"><p class="cf-title">The article (given in the question)</p>' + it.src.map(function (s) {
      return '<p class="cf-facts"><b>' + esc(s[0]) + ':</b> “' + esc(s[1]) + '”</p>';
    }).join("") + "</div>";
  }
  // Case files: a situation solved in linked steps (issue → rule → apply → conclude).
  var FILES = (window.PIL_FILES || []).map(function (r, i) {
    var it = { kind: "file", id: "f-" + i, weeks: r.w, w: r.w[r.w.length - 1], t: r.title, facts: r.facts, steps: r.steps };
    INDEX[it.id] = it; return it;
  });
  function filesFor(w) { return FILES.filter(function (f) { return f.weeks.indexOf(w) !== -1; }); }

  /* ---------- Storage (optional; game works without it) ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem("pilgame:" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("pilgame:" + k, JSON.stringify(v)); } catch (e) {} }
  };
  var settings = store.get("settings", { mode: "mix", len: 10 });
  if (["mix", "one", "multi", "apply"].indexOf(settings.mode) === -1) settings.mode = "mix"; // older drill modes were removed
  var stats = store.get("stats", {});
  stats.answered = stats.answered || 0; stats.correct = stats.correct || 0;
  stats.bestStreak = stats.bestStreak || 0; stats.best = stats.best || {}; stats.miss = stats.miss || {};
  var MASTER_AFTER = 2; // correct answers in a row that clear an item from "Often wrong"

  /* ---------- Helpers ---------- */
  var app = document.getElementById("app");
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function low(s) { return String(s).toLowerCase(); }
  function weekMeta(w) { for (var i = 0; i < WEEKS.length; i++) if (WEEKS[i].w === w) return WEEKS[i]; return null; }
  function short(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }
  function itemLabel(it) { return it.kind === "q" ? it.q : it.t; }
  function correctText(it) { return it.kind === "term" ? it.m : answerText(it); }
  // "Choose one or more answers" items store a as an array of correct indices.
  function isMulti(it) { return Array.isArray(it.a); }
  function answerText(it) { return isMulti(it) ? it.a.map(function (i) { return it.o[i]; }).join("  ·  ") : it.o[it.a]; }
  function sameSet(a, b) { if (!a || !b || a.length !== b.length) return false; a = a.slice().sort(); b = b.slice().sort(); for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function chooseLine(multi) { return '<span class="choose">(' + (multi ? "Choose one or more answers" : "Choose one answer") + ")</span>"; }

  /* ---------- Often wrong ---------- */
  function oftenWrong(week) {
    return Object.keys(stats.miss).map(function (id) { return { id: id, rec: stats.miss[id], item: INDEX[id] }; })
      .filter(function (r) { return r.item && r.item.kind === "q" && r.rec.m > 0 && r.rec.s < MASTER_AFTER && (week == null || r.item.w === week); })
      .sort(function (a, b) { return (b.rec.m - a.rec.m) || (b.rec.at - a.rec.at); });
  }
  function tally(n) {
    var out = "", groups = Math.floor(n / 5), rest = n % 5, x = 0, i, j;
    var lines = [];
    for (i = 0; i < groups; i++) {
      for (j = 0; j < 4; j++) lines.push('<path d="M' + (x + j * 5 + 2) + ' 3 L ' + (x + j * 5 + 1) + ' 19"/>');
      lines.push('<path d="M' + (x - 1) + ' 16 L ' + (x + 20) + ' 5"/>');
      x += 27;
    }
    for (j = 0; j < rest; j++) lines.push('<path d="M' + (x + j * 5 + 2) + ' 3 L ' + (x + j * 5 + 1) + ' 19"/>');
    x += rest * 5;
    out = '<svg class="tally" viewBox="0 0 ' + Math.max(x + 4, 8) + ' 22" width="' + Math.max(x + 4, 8) + '" height="22" aria-hidden="true"><g fill="none" stroke="#e4502a" stroke-width="2" stroke-linecap="round">' + lines.join("") + "</g></svg>";
    return out + '<span class="sr">missed ' + n + " times</span>";
  }

  /* ---------- Hand-drawn bits ---------- */
  var SVG = {
    circle: function (color) {
      return '<svg class="mark circle" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path class="draw" vector-effect="non-scaling-stroke" d="M22 36 C 8 16, 70 4, 112 6 C 162 8, 197 18, 193 34 C 189 52, 122 58, 80 56 C 34 54, 5 46, 11 29 C 15 18, 42 10, 66 9" fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linecap="round"/></svg>';
    },
    strike: '<svg class="mark strike" viewBox="0 0 200 22" preserveAspectRatio="none" aria-hidden="true"><path class="draw" vector-effect="non-scaling-stroke" d="M2 13 L 28 7 L 55 15 L 88 6 L 122 15 L 158 7 L 198 12" fill="none" stroke="#e4502a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    uline: '<svg class="uline" viewBox="0 0 90 8" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5 Q 22 1 45 5 T 88 4" fill="none" stroke="#2a2418" stroke-width="2" stroke-linecap="round"/></svg>',
    squig: function (c) { return '<svg class="squig" viewBox="0 0 84 8" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5 q 6 -6 12 0 t 12 0 t 12 0 t 12 0 t 12 0 t 12 0" fill="none" stroke="var(--' + c + ')" stroke-width="2" stroke-linecap="round"/></svg>'; },
    arrow: '<svg viewBox="0 0 26 14" aria-hidden="true"><path d="M1 7 H 23 M 17 2 L 24 7 L 17 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    backArrow: '<svg width="28" height="16" viewBox="0 0 28 16" aria-hidden="true"><path d="M26 9 C 18 3, 10 4, 3 8 M 8 3 L 2 8 L 8 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    heart: '<svg viewBox="0 0 34 30" aria-hidden="true"><path d="M17 27 C 6 19, 2 13, 4 8 C 6 3, 13 2, 17 9 C 21 2, 29 3, 30 9 C 32 15, 25 21, 17 27 M 9 9 L 24 20 M 12 6 L 27 16 M 7 13 L 20 23" fill="none" stroke="#2a1520" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    doodles: [
      '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="20" fill="none" stroke="#fff" stroke-width="2"/><path d="M18 22h24M14 30h32M18 38h24" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 60 60"><path d="M30 8 C 46 18, 46 42, 30 52 C 14 42, 14 18, 30 8 Z M30 12 V 50" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>',
      '<svg viewBox="0 0 60 60"><g fill="none" stroke="#fff" stroke-width="2"><circle cx="30" cy="20" r="7"/><circle cx="20" cy="30" r="7"/><circle cx="40" cy="30" r="7"/><circle cx="30" cy="40" r="7"/><circle cx="30" cy="30" r="3"/></g></svg>',
      '<svg viewBox="0 0 60 60"><g fill="none" stroke="#fff" stroke-width="2"><circle cx="30" cy="30" r="18"/><path d="M12 30h36M30 12v36M17 18l26 24M43 18L17 42"/></g></svg>',
      '<svg viewBox="0 0 60 60"><path d="M10 40 C 20 20, 40 20, 50 40" fill="none" stroke="#fff" stroke-width="2"/><circle cx="30" cy="44" r="6" fill="none" stroke="#fff" stroke-width="2"/><path d="M42 12 l6 6 M48 12 l-6 6" stroke="#ef6a2b" stroke-width="2.4" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 60 60"><path d="M14 46 C 14 26, 26 14, 46 14 C 46 34, 34 46, 14 46 Z M14 46 L 40 20" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>'
    ],
    blockG: '<svg viewBox="0 0 60 60"><path d="M30 6 L 51 18 V 42 L 30 54 L 9 42 V 18 Z" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M22 20 V 40 M38 20 V 40 M22 30 H 38" stroke="#fff" stroke-width="2.4"/></svg>',
    blockB: '<svg viewBox="0 0 60 60"><circle cx="24" cy="24" r="14" fill="#f6f3ea"/><path d="M30 56 A 26 26 0 0 1 56 30 V 56 Z" fill="#f6f3ea"/><circle cx="46" cy="14" r="5" fill="#f6f3ea"/></svg>',
    blockO: '<svg viewBox="0 0 60 60"><g fill="none" stroke="#fff" stroke-width="2.4"><path d="M8 52 A 44 44 0 0 1 52 8"/><path d="M18 52 A 34 34 0 0 1 52 18"/><path d="M28 52 A 24 24 0 0 1 52 28"/><path d="M38 52 A 14 14 0 0 1 52 38"/></g></svg>'
  };

  /* ---------- Question generation ---------- */
  var ASK = {
    t2m: "What does this term mean?",
    m2t: "Which term matches this meaning?",
    e2t: "Explained like I'm 5. Which term is it?",
    x2t: "Real example. Which term does it show?",
    t2e: "Which plain-English version fits this term?",
    t2x: "Which real example shows this term?",
    pair: "Only one pair is matched correctly. Which?",
    mpair: "Which pairs are matched correctly?",
    multi: "Select every correct answer. No half marks.",
    scenario: "Apply it. What's the answer?",
    fill: "Fill in the blank.",
    not: "Which one does NOT fit?",
    "case": "Case check.",
    compare: "Spot the difference.",
    fact: "Quick fact."
  };
  var FORM_LABEL = { t2m: "term → meaning", m2t: "meaning → term", e2t: "like I'm 5 → term", x2t: "example → term", t2e: "term → like I'm 5", t2x: "term → example", pair: "matching pair", mpair: "correct pairs" };
  // Every term is asked in one of eight forms, picked at random each time it comes up.
  // All are in the final exam\'s format: options (a)–(d), "choose one" or "choose one or more".
  var TERM_FORMS = ["t2m", "m2t", "e2t", "x2t", "t2e", "t2x", "pair", "mpair"];
  function hasExample(it) { return !!it.xe && goodExample(it.x) && low(it.x).indexOf(low(it.t)) === -1; }
  function goodExample(x) { return x.length >= 6 && !/^s\.\s?\d/i.test(x) && !/^(Challenge|Week|Art\. 4 list)/.test(x); }
  function valid(type, it) {
    if (type === "t2m" || type === "pair" || type === "mpair") return true;
    if (type === "m2t") return low(it.m).indexOf(low(it.t)) === -1;
    if (type === "e2t") return it.e.length > 6 && low(it.e).indexOf(low(it.t)) === -1;
    if (type === "t2e") return it.e.length > 6 && low(it.e).indexOf(low(it.t)) === -1;
    if (type === "t2x") return hasExample(it);
    if (type === "x2t") return hasExample(it) && low(it.x + " " + it.xe).indexOf(low(it.t.split(/ \/ | \(/)[0])) === -1;
    return false;
  }
  function pickType(it) {
    var bag = TERM_FORMS.filter(function (t) { return valid(t, it); });
    return bag[Math.floor(Math.random() * bag.length)];
  }
  // Other terms to draw wrong answers from: same week first, topped up from other weeks if the week is small.
  function poolFor(it, keep) {
    var pool = shuffle(TERMS[it.w].filter(function (o) { return o.id !== it.id && (!keep || keep(o)); }));
    if (pool.length < 6) pool = pool.concat(shuffle(ALL_TERMS.filter(function (o) { return o.w !== it.w && (!keep || keep(o)); })).slice(0, 12));
    return pool;
  }
  function distractors(it, field, n, keep) {
    var correct = it[field], seen = {}, cands = [];
    seen[low(correct)] = 1;
    poolFor(it, keep).forEach(function (o) {
      if (cands.length < 10 && !seen[low(o[field])]) { seen[low(o[field])] = 1; cands.push(o[field]); }
    });
    cands.sort(function (a, b) { return Math.abs(a.length - correct.length) - Math.abs(b.length - correct.length); });
    return cands.slice(0, n);
  }
  var ART_FORMS = ["a2m", "m2a", "s2a", "e2a", "x2a", "apair", "ampair"];
  var ART_LABEL = { a2m: "article → what it's about", m2a: "topic → article", s2a: "what it says → article", e2a: "like I'm 5 → article", x2a: "example → article", apair: "matching pair", ampair: "correct pairs" };
  ASK.a2m = "What is this article about?"; ASK.m2a = "Which article is this about?"; ASK.s2a = "Which article says this?";
  ASK.e2a = "Explained like I'm 5. Which article is it?"; ASK.x2a = "Slide example. Which article applies?"; ASK.ampair = "Which articles are matched correctly?"; ASK.apair = "Only one pair is matched correctly. Which?";
  function numOf(label) { var m = label.match(/(Art(?:s)?\. [^ ]+|Chapter [VIX]+|Article \d+|Rules? [\d &]+|Preamble|Section \d)/); return m ? m[0] : label; }
  function artValid(type, a) {
    if (type === "x2a") return a.x.length > 6 && a.x.indexOf(numOf(a.t)) === -1;
    if (type === "s2a") return a.s.indexOf(numOf(a.t)) === -1;
    return true;
  }
  function artPool(a, keep) {
    var same = shuffle(ARTS.filter(function (o) { return o.id !== a.id && o.g === a.g && (!keep || keep(o)); }));
    var rest = shuffle(ARTS.filter(function (o) { return o.g !== a.g && (!keep || keep(o)); }));
    return same.concat(rest);
  }
  // "Choose one or more": four label → meaning pairs, 1–4 of them right. The asked item is always right.
  function multiPairs(it, others, label, meaning, prompt, type) {
    var seen = {}; seen[low(meaning(it))] = 1;
    others = others.filter(function (o) { var k = low(meaning(o)); if (seen[k]) return false; seen[k] = 1; return true; });
    var four = [it].concat(others.slice(0, 3)), spare = others.slice(3);
    var n = 1 + Math.floor(Math.random() * 3) + (Math.random() < 0.12 ? 1 : 0); // 1–3 right, sometimes all 4
    var right = [0].concat(shuffle([1, 2, 3]).slice(0, n - 1));
    var wrongs = four.filter(function (_, i) { return right.indexOf(i) === -1; });
    var opts = four.map(function (o, i) {
      if (right.indexOf(i) !== -1) return { text: label(o) + "  →  " + meaning(o), ok: true };
      // give a wrong item someone else's meaning: rotate among the wrong ones, or borrow a spare
      var k = wrongs.indexOf(o), other = wrongs.length > 1 ? wrongs[(k + 1) % wrongs.length] : spare[0] || four[(i + 1) % 4];
      return { text: label(o) + "  →  " + meaning(other), ok: false };
    });
    opts = shuffle(opts);
    var ans = []; opts.forEach(function (o, i) { if (o.ok) ans.push(i); });
    return { item: it, type: type, multi: true, prompt: prompt, options: opts.map(function (o) { return o.text; }), answer: ans };
  }
  function makeArtQuestion(a) {
    var forms = ART_FORMS.filter(function (f) { return artValid(f, a); });
    var type = forms[Math.floor(Math.random() * forms.length)], opts, correct;
    if (type === "ampair") return multiPairs(a, artPool(a), function (o) { return o.t; }, function (o) { return o.m; }, "Which of the following match an article with what it is about?", type);
    if (type === "apair") {
      var o = artPool(a).slice(0, 4), wrong = [];
      for (var i = 0; i < 3; i++) wrong.push(o[i].t + "  →  " + o[(i + 1) % 4].m);
      correct = a.t + "  →  " + a.m;
      opts = shuffle([correct].concat(wrong));
      return { item: a, type: type, prompt: "Match each article with what it's about.", options: opts, answer: opts.indexOf(correct) };
    }
    var field = type === "a2m" ? "m" : "t";
    var prompt = { a2m: a.t, m2a: a.m, s2a: a.s, e2a: a.e, x2a: a.x }[type];
    correct = a[field];
    var seen = {}; seen[correct] = 1; var cands = [];
    artPool(a).forEach(function (o) { if (cands.length < 3 && !seen[o[field]]) { seen[o[field]] = 1; cands.push(o[field]); } });
    opts = shuffle([correct].concat(cands));
    return { item: a, type: type, prompt: prompt, options: opts, answer: opts.indexOf(correct) };
  }
  function makeQuestion(it, forced) {
    if (it.kind === "art") return makeArtQuestion(it);
    if (it.kind === "file") {
      var fq = { item: it, type: "file", step: 0, picks: [], steps: it.steps.map(function (st) {
        var o = shuffle(st.o); return { tag: st.tag, q: st.q, options: o, answer: o.indexOf(st.o[0]), why: st.why, ref: st.ref };
      }) };
      fq.options = fq.steps[0].options; fq.answer = fq.steps[0].answer; fq.prompt = fq.steps[0].q;
      return fq;
    }
    if (it.kind === "q") {
      var opts0 = shuffle(it.o);
      if (isMulti(it)) return { item: it, type: "multi", multi: true, prompt: it.q.replace(/\s*\(Choose one or more answers\)\s*$/, ""), options: opts0,
        answer: it.a.map(function (i) { return opts0.indexOf(it.o[i]); }).sort() };
      return { item: it, type: it.k, prompt: it.q, options: opts0, answer: opts0.indexOf(it.o[it.a]) };
    }
    var type = forced || pickType(it), opts, correct;
    if (type === "mpair") return multiPairs(it, poolFor(it), function (o) { return o.t; }, function (o) { return o.m; }, "Which of the following match a term with its correct meaning?", type);
    if (type === "pair") {
      var others = poolFor(it, function (o) { return o.e.length > 6; }).slice(0, 6);
      var wrong = [];
      for (var i = 0; i < others.length && wrong.length < 3; i++) {
        var a = others[i], b = others[(i + 1) % others.length];
        if (low(b.e) !== low(a.e) && low(b.e) !== low(it.e)) wrong.push(a.t + "  →  " + b.e);
      }
      correct = it.t + "  →  " + it.e;
      opts = shuffle([correct].concat(wrong.slice(0, 3)));
      return { item: it, type: type, prompt: "Match each term with its plain-English meaning.", options: opts, answer: opts.indexOf(correct) };
    }
    var field = { t2m: "m", m2t: "t", e2t: "t", x2t: "t", t2e: "e", t2x: "x" }[type];
    var promptField = { t2m: "t", m2t: "m", e2t: "e", x2t: "x", t2e: "t", t2x: "t" }[type];
    var keep = type === "t2e" ? function (o) { return o.e.length > 6; } : type === "t2x" ? function (o) { return !!o.xe && goodExample(o.x); } : type === "x2t" ? function (o) { return low(o.x) !== low(it.x); } : null;
    correct = it[field];
    opts = shuffle([correct].concat(distractors(it, field, 3, keep)));
    var q = { item: it, type: type, prompt: it[promptField], options: opts, answer: opts.indexOf(correct) };
    if (type === "x2t") q.promptGloss = it.xe;
    if (type === "t2x") { q.gloss = {}; opts.forEach(function (o) { q.gloss[o] = o === it.x ? it.xe : (GLOSS[low(o)] || ""); }); }
    return q;
  }

  /* ---------- Examples, explained ---------- */
  function slideRef(x) {
    // "s.13" -> "Slide 13", "W1 s.12" -> "Week 1, slide 12"
    return String(x)
      .replace(/^W(\d+)\s+s\.\s?([\d–-]+)/i, function (_, w, n) { return "Week " + w + ", slide" + (/[–-]/.test(n) ? "s " : " ") + n; })
      .replace(/^s\.\s?([\d–-]+)/i, function (_, n) { return "Slide" + (/[–-]/.test(n) ? "s " : " ") + n; });
  }
  function exampleHtml(it) {
    if (it.xe) return '<span class="label">Real example</span><p class="ex"><b>' + esc(it.x) + '</b></p><p class="ex-gloss">' + esc(it.xe) + "</p>";
    return '<span class="label">Slide reference</span><p class="ex">' + esc(slideRef(it.x)) + "</p>";
  }
  function optText(q, o) {
    var g = q.gloss && q.gloss[o];
    return '<span class="txt">' + esc(o) + (g ? '<small class="gloss">' + esc(g) + "</small>" : "");
  }

  /* ---------- Decks ---------- */
  // "Mix it up" alternates a hand-written case/scenario question with a term question (itself in one of eight forms).
  function weave(qs, ts) {
    qs = shuffle(qs); ts = shuffle(ts);
    var out = [], i = 0;
    while (qs.length || ts.length) {
      var takeQ = qs.length && (!ts.length || i % 2 === 0);
      out.push(takeQ ? qs.shift() : ts.shift()); i++;
    }
    return out;
  }
  // Only exam-format questions are played: the hand-written bank plus the practice-paper questions.
  // Term and article drills and the multi-step case files were removed (terms stay as flip cards).
  function examQsFor(weeks) {
    var qs = [].concat.apply([], weeks.map(function (w) { return QS[w] || []; }));
    var xs = EXAM_ITEMS.filter(function (it) { return weeks.indexOf(it.w) !== -1 && (it.sec !== "C" || weeks.length > 1); });
    return qs.concat(xs);
  }
  function deckFor(weeks) {
    var all = examQsFor(weeks);
    if (settings.mode === "one") all = all.filter(function (it) { return !isMulti(it); });
    if (settings.mode === "multi") all = all.filter(isMulti);
    if (settings.mode === "apply") all = all.filter(function (it) { return it.k === "scenario" || it.k === "case" || it.facts; });
    return shuffle(all);
  }

  /* ---------- Game state ---------- */
  var game = null;
  function startGame(deck, label, key, origKey, fullLength) {
    flip = null; stopExamTimer(); exam = null;
    if (!fullLength && settings.len !== "all") deck = deck.slice(0, settings.len);
    game = { label: label, key: key, origKey: origKey !== undefined ? origKey : key, deck: deck, i: 0, q: null, picked: null, results: [], streak: 0, best: 0, score: 0, added: 0, cleared: 0 };
    nextQuestion();
  }
  function nextQuestion() {
    if (game.i >= game.deck.length) return renderResults();
    game.q = makeQuestion(game.deck[game.i]);
    game.picked = null; game.sel = []; game.note = "";
    renderQuiz();
  }
  function record(it, ok) {
    var r = stats.miss[it.id];
    if (!ok) {
      if (!r || r.s >= MASTER_AFTER) game.added++;
      r = r || { m: 0, s: 0, at: 0 };
      r.m++; r.s = 0; r.at = Date.now(); stats.miss[it.id] = r;
      game.note = r.m > 1 ? "missed " + r.m + "× so far: it's in Often wrong" : "added to Often wrong";
    } else if (r && r.m > 0 && r.s < MASTER_AFTER) {
      r.s++;
      if (r.s >= MASTER_AFTER) { game.cleared++; game.note = "cleared from Often wrong!"; }
      else game.note = "one more right and it leaves Often wrong";
    }
  }
  function answer(idx) {
    if (!game || game.picked !== null || idx >= game.q.options.length) return;
    if (game.q.multi) { // toggle; the answer is marked only when "Check answer" is pressed
      var at = game.sel.indexOf(idx);
      if (at === -1) game.sel.push(idx); else game.sel.splice(at, 1);
      game.focusOpt = idx; // keep focus and scroll on the option just toggled
      return renderQuiz();
    }
    settle(idx, idx === game.q.answer);
  }
  function checkMulti() {
    if (!game || game.picked !== null || !game.q.multi || !game.sel.length) return;
    settle(game.sel.slice().sort(), sameSet(game.sel, game.q.answer));
  }
  function settle(pick, ok) {
    game.picked = pick;
    if (game.q.type === "file") {
      game.q.picks.push(ok);
      if (game.q.step < game.q.steps.length - 1) return renderQuiz(); // more steps to go
      ok = game.q.picks.every(Boolean); // the case counts as right only if every step was right
    }
    game.results.push({ item: game.q.item, ok: ok });
    if (ok) { game.score++; game.streak++; game.best = Math.max(game.best, game.streak); } else { game.streak = 0; }
    stats.answered++; if (ok) stats.correct++;
    stats.bestStreak = Math.max(stats.bestStreak || 0, game.best);
    record(game.q.item, ok);
    store.set("stats", stats);
    renderQuiz();
  }
  function advance() {
    if (!game || game.picked === null) return;
    var q = game.q;
    if (q.type === "file" && q.step < q.steps.length - 1) {
      q.step++; var st = q.steps[q.step];
      q.options = st.options; q.answer = st.answer; q.prompt = st.q;
      game.picked = null; game.sel = []; game.note = "";
      return renderQuiz();
    }
    game.i++; nextQuestion();
  }

  /* ---------- Views ---------- */
  function chip(group, val, label) {
    return '<button class="chip" data-set="' + group + '" data-val="' + val + '" aria-pressed="' + (String(settings[group]) === String(val)) + '">' + label + "</button>";
  }

  function renderHome() {
    game = null; flip = null; stopExamTimer(); exam = null;
    document.title = "PIL Term Game";
    var acc = stats.answered ? Math.round(100 * stats.correct / stats.answered) + "%" : "–";
    var today = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
    var wrongAll = oftenWrong();
    var weeksHtml = WEEKS.map(function (wk) {
      var best = stats.best[wk.w];
      var bestHtml = best != null ? '<span class="best">' + best + "%" + (best >= 80 ? SVG.circle("#1b1b1b").replace("mark circle", "") : "") + "</span>" : "";
      var fix = oftenWrong(wk.w).length;
      return '<li class="week-item"><button data-week="' + wk.w + '">' + bestHtml +
        '<span class="num c-' + wk.color + '">' + pad(wk.w) + "</span>" +
        '<span class="name c-' + wk.color + '">' + esc(wk.name) + "</span>" + SVG.squig(wk.color) +
        '<span class="meta">' + examQsFor([wk.w]).length + " exam questions · " + examQsFor([wk.w]).filter(isMulti).length + " choose one or more" +
        (fix ? ' <span class="fix">' + fix + " to fix</span>" : "") + "</span></button></li>";
    }).join("");

    var wrongCard =
      '<section class="wrongcard paper white tilt-r" aria-labelledby="wrong-title">' +
        '<div class="wrong-head"><h2 class="light-title" id="wrong-title">Often wrong</h2>' +
        (wrongAll.length ? '<span class="count">' + wrongAll.length + "</span>" : "") + "</div>" +
        (wrongAll.length
          ? '<ol class="wrong-mini">' + wrongAll.slice(0, 4).map(function (r) {
              return "<li>" + tally(r.rec.m) + '<span class="wl"><b>W' + pad(r.item.w) + "</b> " + esc(short(itemLabel(r.item), 64)) + "</span></li>";
            }).join("") + "</ol>" +
            '<div class="wrong-actions"><button class="next small" data-wrong-play="all">Practise all ' + wrongAll.length + SVG.arrow + '</button><button class="ghost small" data-view="wrong">See all</button></div>'
          : '<p class="empty hand">Nothing yet. Every question you miss lands here, and leaves once you get it right twice in a row.</p>') +
      "</section>";

    var flipCard =
      '<section class="flipcard-home paper white tilt-l" aria-labelledby="flip-title">' +
        '<h2 class="light-title" id="flip-title">Flip cards</h2>' +
        '<p class="lede">Term on the front. Flip it for the like-I\'m-5 version, the official meaning and a real example, explained.</p>' +
        '<div class="chips"><button class="chip" data-flip-open="all">All ' + ALL_TERMS.length + "</button>" +
          WEEKS.map(function (wk) { return '<button class="chip" data-flip-open="' + wk.w + '">W' + pad(wk.w) + "</button>"; }).join("") + "</div>" +
        (knownIn(ALL_TERMS) ? '<p class="known-n">' + knownIn(ALL_TERMS) + " of " + ALL_TERMS.length + " marked “got it”</p>" : "") +
      "</section>";

    app.innerHTML =
      '<div class="home">' +
        '<section class="brief paper white holes tilt-l" aria-labelledby="title">' +
          '<div class="sticky"><span class="big">FINAL</span>' + SVG.uline + '<span class="small">exam prep</span></div>' +
          '<h1 class="display" id="title">Public International Law<span class="blue">Term Game</span></h1>' +
          '<p class="lede">Every question is in the final exam\'s format: options (a)–(d), marked “Choose one answer” or “Choose one or more answers”. Cases, scenarios, articles and every term from Weeks 1–14, one week at a time, each answer explained.</p>' +
          '<ul class="week-list">' + weeksHtml + "</ul>" +
        "</section>" +

        '<div class="side">' +
          '<section class="examcard paper white tilt-l" aria-labelledby="examc-title">' +
            '<div class="sticky"><span class="big">EXAM</span>' + SVG.uline + "</div>" +
            '<p class="mono">PRACTICE FINAL · WEEKS 1–14</p>' +
            '<h2 class="light-title" id="examc-title">Final exam mode</h2>' +
            '<p class="lede">The real format: ' + EXAM_N + ' questions, (a)–(d), ' + EXAM_MIN + ' minutes. Some say “choose one answer”, others “choose one or more”, with no half marks. A fresh paper every time, weighted by topic.</p>' +
            ((stats.exam && stats.exam.attempts) ? '<p class="exam-hist hand">best ' + stats.exam.best + "% · last " + stats.exam.last + "%</p>" : "") +
            '<div class="exam-btns"><button class="next small" data-week="exam">Sit the exam' + SVG.arrow + "</button>" +
            '<button class="ghost small" data-week="multi">Drill “choose one or more” (' + MULTI_QS.length + ")</button></div>" +
          "</section>" +
          wrongCard +
          flipCard +
          '<section class="portfolio paper tab tilt-l" aria-labelledby="mixed-title">' +
            '<div class="sticky pink"><span class="small">all weeks!</span></div>' +
            '<h2 class="light-title" id="mixed-title">Mixed deck</h2>' +
            '<p class="lede">Every week shuffled together, for the final exam.</p>' +
            '<button class="mixed-btn" data-week="all" aria-label="Play the mixed deck">' +
              '<div class="mixed-art"><div class="y"><svg aria-hidden="true"><rect width="100%" height="100%" fill="url(#maze)"/></svg><span class="label">Play all ' + examQsFor(WEEKS.map(function (wk) { return wk.w; })).length + "</span></div>" +
              '<div class="bl"><svg aria-hidden="true"><rect width="100%" height="100%" fill="url(#waves)"/></svg></div></div>' +
            "</button>" +
          "</section>" +
          '<section class="artcard paper white tilt-r" aria-labelledby="art-title">' +
            '<h2 class="light-title" id="art-title">Apply the article</h2>' +
            '<p class="lede">' + ART_QS.length + ' questions that give you the article text and a set of facts, like the final. It is not a memory test: you never have to name an article number, only read the text and apply it.</p>' +
            '<div class="art-tabs" aria-hidden="true">' + ["2(4)", "51", "42", "25", "38(1)", "26", "CA 3"].map(function (x, i) { return '<span class="c' + i + '">' + x + "</span>"; }).join("") + "</div>" +
            '<button class="next small" data-week="arts">Play them' + SVG.arrow + "</button>" +
          "</section>" +
          '<section class="email paper white tilt-r" aria-label="Your progress">' +
            '<p class="mono"><b>From:</b> Term Game<br><b>To:</b> You<br><b>Subject:</b> Re: Your progress<br><b>Date:</b> ' + esc(today) + "</p><hr>" +
            '<div class="stat"><span>Exam-format questions</span><b>' + examQsFor(WEEKS.map(function (wk) { return wk.w; })).length + "</b></div>" +
            '<div class="stat"><span>Questions answered</span><b>' + stats.answered + "</b></div>" +
            '<div class="stat"><span>Accuracy</span><b>' + acc + "</b></div>" +
            '<div class="stat"><span>Best streak</span><b>' + (stats.bestStreak || 0) + "</b></div>" +
            '<div class="stat"><span>Flip cards got it</span><b>' + knownIn(ALL_TERMS) + "</b></div>" +
            '<p class="privacy">Saved only on this device. Nobody else sees it, and other devices start from zero.</p>' +
            (hasProgress() ? '<button class="ghost small" data-reset-all>Reset my progress</button>' : "") +
          "</section>" +
          '<aside class="doodle-card tilt-xl">' +
            '<span class="mono" style="color:#9d988d">PIL · Weeks 1–14</span>' +
            '<span class="hand">pick a week, circle the right answer</span>' +
            "<p>Exam-format questions only: (a)–(d), choose one or choose one or more. Situations, cases, article text to apply, odd one out and key rules. Terms are on the flip cards.</p>" +
            '<div class="doodle-grid" aria-hidden="true">' + SVG.doodles.join("") + "</div>" +
            '<div class="blocks" aria-hidden="true"><div class="g">' + SVG.blockG + '</div><div class="b">' + SVG.blockB + '</div><div class="o">' + SVG.blockO + "</div></div>" +
          "</aside>" +
        "</div>" +

        '<section class="settings paper tilt-r" aria-label="Game settings">' +
          '<div class="setting"><h3>Question style</h3><div class="chips">' +
            chip("mode", "mix", "All exam questions") + chip("mode", "one", "Choose one") + chip("mode", "multi", "Choose one or more") + chip("mode", "apply", "Situations only") +
          "</div></div>" +
          '<div class="setting"><h3>Round length</h3><div class="chips">' +
            chip("len", 10, "10 questions") + chip("len", 20, "20 questions") + chip("len", "all", "Whole week") +
          "</div></div>" +
        "</section>" +
        '<p class="footer-note">Progress, your Often wrong list and your Got it cards are saved in this browser on this device only. There are no accounts, so nothing is shared between devices or people.</p>' +
      "</div>";
  }

  function renderWrong() {
    game = null; flip = null; stopExamTimer(); exam = null;
    document.title = "Often wrong · PIL Term Game";
    var all = oftenWrong();
    var weekChips = WEEKS.map(function (wk) {
      var n = oftenWrong(wk.w).length;
      return n ? '<button class="chip" data-wrong-play="' + wk.w + '">Week ' + pad(wk.w) + " (" + n + ")</button>" : "";
    }).join("");
    var groups = WEEKS.map(function (wk) {
      var rows = all.filter(function (r) { return r.item.w === wk.w; });
      if (!rows.length) return "";
      return '<h3 class="wk-h c-' + wk.color + '"><span>' + pad(wk.w) + "</span> " + esc(wk.name) + "</h3><ol>" + rows.map(function (r) {
        var it = r.item;
        var body = it.kind === "file"
          ? "<b>Case file: " + esc(it.t) + "</b><span>" + esc(it.facts) + "</span>" + it.steps.map(function (st) { return "<span><strong>" + esc(st.tag) + ":</strong> " + esc(st.o[0]) + "</span>"; }).join("")
          : it.kind === "art"
          ? "<b>" + esc(it.t) + ": " + esc(it.m) + "</b><span>" + esc(it.s) + "</span><em>" + esc(it.e) + "</em>"
          : it.kind === "term"
          ? "<b>" + esc(it.t) + "</b><span>" + esc(it.m) + "</span><em>" + esc(it.e) + "</em>"
          : "<b>" + esc(it.q) + '</b><span><strong>' + (isMulti(it) ? "Answers" : "Answer") + ":</strong> " + esc(answerText(it)) + "</span><span class=\"why\">" + esc(it.why) + "</span>" + (it.eli ? "<em>" + esc(it.eli) + "</em>" : "");
        return "<li>" + '<div class="tl">' + tally(r.rec.m) + (r.rec.s ? '<span class="prog">' + r.rec.s + "/" + MASTER_AFTER + " right</span>" : "") + "</div><div>" + body + "</div></li>";
      }).join("") + "</ol>";
    }).join("");

    app.innerHTML =
      '<div class="wrongpage">' +
        '<div class="topbar"><button class="back" data-home>' + SVG.backArrow + "desk</button><span></span></div>" +
        '<section class="brief paper white holes tilt-l wrong-brief" aria-labelledby="wtitle">' +
          '<div class="sticky pink"><span class="big">fix me</span>' + SVG.uline + "</div>" +
          '<h1 class="display" id="wtitle">Often<span class="red">wrong</span></h1>' +
          '<p class="lede">Every question you miss is listed here with a tally of how often you missed it. Get it right ' + MASTER_AFTER + " times in a row and it leaves the list.</p>" +
          (all.length
            ? '<div class="wrong-actions"><button class="next" data-wrong-play="all">Practise all ' + all.length + SVG.arrow + "</button>" + weekChips + "</div>" +
              '<div class="wrong-list">' + groups + "</div>" +
              '<button class="ghost small clear" data-clear-wrong>Clear the list</button>'
            : '<p class="empty hand big">Nothing here yet. Play a week and anything you miss will show up.</p>') +
        "</section>" +
      "</div>";
    window.scrollTo({ top: 0 });
  }

  /* ---------- Flip cards ---------- */
  // Front: the term. Back: like-I'm-5 first, then the official meaning and a real example, explained.
  var known = store.get("known", {});
  var flip = null;
  function flipPool(key) { return key === "all" ? ALL_TERMS : (TERMS[+key] || []); }
  function hasProgress() {
    return stats.answered > 0 || Object.keys(stats.miss).length > 0 || Object.keys(stats.best).length > 0 || Object.keys(known).length > 0;
  }
  function knownIn(pool) { return pool.filter(function (t) { return known[t.id]; }).length; }
  function buildFlipDeck() {
    var pool = flipPool(flip.key);
    if (flip.hideKnown) pool = pool.filter(function (t) { return !known[t.id]; });
    flip.deck = flip.shuffled ? shuffle(pool) : pool.slice();
    flip.i = 0; flip.flipped = false;
  }
  function openFlip(key) {
    game = null;
    var prefs = store.get("flipPrefs", {});
    flip = { key: String(key), shuffled: !!prefs.shuffled, hideKnown: !!prefs.hideKnown };
    buildFlipDeck(); renderFlip();
  }
  function toggleFlip() {
    var c = app.querySelector("[data-flip]");
    if (!c) return;
    flip.flipped = !flip.flipped;
    c.classList.toggle("is-flipped", flip.flipped);
    c.setAttribute("aria-pressed", String(flip.flipped));
    c.querySelector(".fc-front").setAttribute("aria-hidden", String(flip.flipped));
    c.querySelector(".fc-back").setAttribute("aria-hidden", String(!flip.flipped));
  }
  function navFlip(d) {
    var n = flip.i + d;
    if (n < 0 || n > flip.deck.length) return;
    flip.i = n; flip.flipped = false; renderFlip();
  }
  function markCard(ok) {
    var it = flip.deck[flip.i];
    if (!it) return;
    if (ok) known[it.id] = 1; else delete known[it.id];
    store.set("known", known);
    if (ok && flip.hideKnown) flip.deck.splice(flip.i, 1); else flip.i++;
    flip.flipped = false; renderFlip();
  }

  /* "Got it" has to be earned: 5 questions on this term, all right.
     Only forms where the term is given and you pick what it means (asking "which term?" would give it away). */
  var CHECK_N = 5;
  var CHECK_FORMS = ["t2m", "m2t", "t2e", "t2x", "pair"];
  function startCheck() {
    var it = flip.deck[flip.i];
    if (!it) return;
    if (known[it.id]) return markCard(true); // already proven earlier
    var forms = shuffle(CHECK_FORMS.filter(function (t) { return valid(t, it); }));
    var pad_ = ["m2t", "pair", "t2m"], k = 0;
    while (forms.length < CHECK_N) forms.push(pad_[k++ % pad_.length]);
    flip.check = { it: it, qs: forms.slice(0, CHECK_N).map(function (t) { return makeQuestion(it, t); }), i: 0, picked: null, done: null };
    renderFlip();
  }
  function checkAnswer(idx) {
    var c = flip.check;
    if (!c || c.picked !== null || idx >= c.qs[c.i].options.length) return;
    c.picked = idx;
    if (idx !== c.qs[c.i].answer) {
      c.done = "fail";
      delete known[c.it.id]; store.set("known", known);
      var r = stats.miss[c.it.id] || { m: 0, s: 0, at: 0 };
      r.m++; r.s = 0; r.at = Date.now(); stats.miss[c.it.id] = r; store.set("stats", stats);
    } else if (c.i === c.qs.length - 1) {
      c.done = "pass";
      known[c.it.id] = 1; store.set("known", known);
    }
    renderFlip();
  }
  function checkNext() {
    var c = flip.check;
    if (!c || c.picked === null) return;
    if (c.done === "pass") {
      flip.check = null;
      if (flip.hideKnown) flip.deck.splice(flip.i, 1); else flip.i++;
      flip.flipped = false; return renderFlip();
    }
    if (c.done === "fail") { flip.check = null; flip.flipped = true; return renderFlip(); } // back to the card, answer side up
    c.i++; c.picked = null; renderFlip();
  }
  function cancelCheck() { if (flip.check && !flip.check.done) { flip.check = null; renderFlip(); } }

  function renderCheck() {
    var c = flip.check, q = c.qs[c.i], it = c.it, wk = weekMeta(it.w), answered = c.picked !== null, ok = answered && c.picked === q.answer;
    var promptLong = !(q.type === "t2m" || q.type === "t2e" || q.type === "t2x");
    var dots = c.qs.map(function (_, i) {
      var cls = i < c.i || (i === c.i && ok) ? "ok" : (i === c.i && answered ? "no" : (i === c.i ? "now" : ""));
      return '<i class="' + cls + '"></i>';
    }).join("");
    var opts = q.options.map(function (o, i) {
      var cls = "opt", extra = "", mark = "";
      if (answered) {
        if (i === q.answer) mark = SVG.circle("#1b1b1b") + '<span class="tag c-green">' + (ok ? "yes!" : "this one") + "</span>";
        else if (i === c.picked) { mark = SVG.strike; cls += " dim"; }
        else cls += " dim";
        extra = " disabled";
      }
      return '<li><button class="' + cls + '" data-check-opt="' + i + '"' + extra + ' aria-label="Option ' + (i + 1) + ": " + esc(o) + '">' +
        '<span class="n c-' + OPT_COLORS[i] + '">(' + LET[i] + ")</span>" + optText(q, o) + mark + "</span></button></li>";
    }).join("");
    var foot;
    if (!answered) {
      foot = '<button class="ghost small" data-check-cancel>Not now, back to the card</button>';
    } else if (c.done === "pass") {
      foot = '<p class="check-msg hand c-green">5 out of 5! Marked “got it” ✓</p>' +
        '<button class="next got" data-check-next>Next card' + SVG.arrow + "</button>";
    } else if (c.done === "fail") {
      foot = '<p class="check-msg hand c-red">Not yet. It stays in Still learning and goes on your Often wrong list.</p>' +
        (q.swappedFrom ? '<p class="swap">The meaning shown belongs to <b>' + esc(q.swappedFrom.t) + "</b>.</p>" : "") +
        '<div class="eli">' + SVG.heart + '<span class="label">Like I\'m 5</span><p>' + esc(it.e) + "</p></div>" +
        '<button class="next" data-check-next>Back to the card' + SVG.arrow + "</button>";
    } else {
      var left = c.qs.length - c.i - 1;
      foot = '<p class="check-msg hand c-green">Right! ' + left + " to go</p>" +
        '<button class="next" data-check-next>Next question' + SVG.arrow + "</button>";
    }
    return '<section class="qcard check paper white holes tilt-l" aria-labelledby="cprompt">' +
        '<div class="sticky pink"><span class="small">prove it!</span></div>' +
        '<div class="meta-row"><span class="mono"><b>Got it?</b> Get all ' + c.qs.length + " right</span>" +
          '<span class="mono">Question ' + pad(c.i + 1) + " / " + pad(c.qs.length) + "</span></div>" +
        '<div class="check-dots" aria-hidden="true">' + dots + "</div>" +
        '<p class="ask c-' + wk.color + '">' + ASK[q.type] + '<span class="kind">' + esc(FORM_LABEL[q.type]) + "</span></p>" +
        '<h2 class="prompt' + (promptLong ? " long" : "") + '" id="cprompt" tabindex="-1">' + esc(q.prompt) + "</h2>" +
        (q.promptGloss ? '<p class="prompt-gloss"><span class="label">What this is</span>' + esc(q.promptGloss) + "</p>" : "") +
        '<ol class="options' + (q.options.length === 2 ? " two" : "") + '">' + opts + "</ol>" +
        '<div class="check-foot" aria-live="polite">' + foot + "</div>" +
      "</section>" +
      '<p class="hint">Keys: <kbd>1</kbd>–<kbd>' + q.options.length + "</kbd> to answer, <kbd>Enter</kbd> for next, <kbd>Esc</kbd> back to the card.</p>";
  }

  function renderFlip() {
    var pool = flipPool(flip.key), kn = knownIn(pool), left = pool.length - kn;
    document.title = "Flip cards · PIL Term Game";
    var weekChips = '<button class="chip" data-flip-week="all" aria-pressed="' + (flip.key === "all") + '">All weeks</button>' +
      WEEKS.map(function (wk) {
        return '<button class="chip" data-flip-week="' + wk.w + '" aria-pressed="' + (flip.key === String(wk.w)) + '">Week ' + pad(wk.w) + "</button>";
      }).join("");
    var optChips =
      '<button class="chip" data-flip-opt="shuffled" aria-pressed="' + flip.shuffled + '">Shuffle</button>' +
      '<button class="chip" data-flip-opt="hideKnown" aria-pressed="' + flip.hideKnown + '">Hide the ones I know</button>';

    var it = flip.deck[flip.i], body;
    if (flip.check) {
      body = renderCheck();
    } else if (!it) {
      var allKnown = flip.hideKnown && left === 0;
      body =
        '<section class="flip-done paper white tilt-l">' +
          '<p class="hand">' + (allKnown ? "You know all " + pool.length + " cards here!" : "That's the end of the deck.") + "</p>" +
          '<p class="mono">' + kn + " of " + pool.length + " marked “got it”</p>" +
          '<div class="actions">' +
            (allKnown ? "" : '<button class="next" data-flip-again>Go again' + SVG.arrow + "</button>") +
            (!flip.hideKnown && left && kn ? '<button class="ghost" data-flip-opt="hideKnown">Just the ' + left + " still learning</button>" : "") +
            (flip.hideKnown ? '<button class="ghost" data-flip-opt="hideKnown">Show all cards</button>' : "") +
            (kn ? '<button class="ghost" data-flip-reset>Forget what I know</button>' : "") +
          "</div>" +
        "</section>";
    } else {
      var wk = weekMeta(it.w), isKnown = !!known[it.id], last = flip.i === flip.deck.length - 1;
      body =
        '<div class="flipwrap tilt-l">' +
          '<div class="flipcard' + (flip.flipped ? " is-flipped" : "") + '" data-flip role="button" tabindex="0" aria-pressed="' + flip.flipped + '" aria-label="Flip card: ' + esc(it.t) + '">' +
            '<div class="face fc-front paper white holes" aria-hidden="' + flip.flipped + '">' +
              '<div class="sticky' + (isKnown ? " green" : "") + '"><span class="small">' + (isKnown ? "got it ✓" : "Week " + pad(it.w)) + "</span></div>" +
              '<span class="mono fc-meta">' + pad(flip.i + 1) + " / " + pad(flip.deck.length) + "</span>" +
              '<h2 class="fc-term">' + esc(it.t) + "</h2>" + SVG.squig(wk.color) +
              '<p class="fc-hint hand">tap to flip</p>' +
            "</div>" +
            '<div class="face fc-back paper white" aria-hidden="' + !flip.flipped + '">' +
              '<p class="mono fc-meta"><b>Week ' + pad(it.w) + "</b> · " + esc(wk.name) + "</p>" +
              '<p class="fc-small">' + esc(it.t) + "</p>" +
              '<div class="eli fc-eli">' + SVG.heart + '<span class="label">Like I\'m 5</span><p>' + esc(it.e) + "</p></div>" +
              '<span class="label">Official meaning</span><p class="def">' + esc(it.m) + "</p>" +
              exampleHtml(it) +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="flip-ctrl">' +
          '<button class="round prev" data-flip-nav="-1" aria-label="Previous card"' + (flip.i === 0 ? " disabled" : "") + ">" + SVG.arrow + "</button>" +
          '<button class="ghost light" data-flip-mark="0">Still learning</button>' +
          '<button class="next got" data-flip-mark="1">Got it</button>' +
          '<button class="round" data-flip-nav="1" aria-label="' + (last ? "Finish deck" : "Next card") + '">' + SVG.arrow + "</button>" +
        "</div>" +
        '<p class="hint">Keys: <kbd>Space</kbd> flip, <kbd>←</kbd> <kbd>→</kbd> move, <kbd>1</kbd> still learning, <kbd>2</kbd> got it, <kbd>Esc</kbd> back to the desk. On a phone, swipe left or right.</p>';
    }

    app.innerHTML =
      '<div class="flippage">' +
        '<div class="topbar"><button class="back" data-home>' + SVG.backArrow + 'desk</button><span class="fc-count">' + kn + " / " + pool.length + " got it</span></div>" +
        '<section class="flip-bar paper" aria-label="Flip card settings">' +
          '<div class="setting"><h3>Deck</h3><div class="chips">' + weekChips + "</div></div>" +
          '<div class="setting"><h3>Options</h3><div class="chips">' + optChips + "</div></div>" +
        "</section>" + body +
      "</div>";
    var c = app.querySelector("[data-check-next]") || app.querySelector("#cprompt") || app.querySelector("[data-flip]") || app.querySelector("[data-flip-again]");
    if (c) c.focus({ preventScroll: true });
    if (flip.check) {
      var target = flip.check.picked !== null ? app.querySelector(".check-foot") : app.querySelector(".check");
      if (target) target.scrollIntoView({ block: "nearest" });
    }
  }

  function renderQuiz() {
    var q = game.q, wk = weekMeta(q.item.w), it = q.item;
    var total = game.deck.length, n = game.i + 1;
    document.title = "Question " + n + " of " + total + " · PIL Term Game";
    var answered = game.picked !== null;
    var ok = answered && (q.multi ? sameSet(game.picked, q.answer) : game.picked === q.answer);
    var isFile = q.type === "file", lastStep = !isFile || q.step === q.steps.length - 1;
    var promptLong = !((it.kind === "term" && (q.type === "t2m" || q.type === "t2e" || q.type === "t2x")) || (it.kind === "art" && q.type === "a2m"));

    var dots = game.deck.map(function (_, i) {
      var cls = i < game.results.length ? (game.results[i].ok ? "ok" : "no") : (i === game.i ? "now" : "");
      return '<i class="' + cls + '"></i>';
    }).join("");

    var opts = q.options.map(function (o, i) {
      var c = OPT_COLORS[i], extra = "", cls = "opt", mark = "";
      var isAns = q.multi ? q.answer.indexOf(i) !== -1 : i === q.answer;
      var mine = q.multi ? (answered ? game.picked : game.sel).indexOf(i) !== -1 : i === game.picked;
      if (answered) {
        if (isAns) mark = SVG.circle("#1b1b1b") + '<span class="tag c-green">' + (q.multi ? (mine ? "right" : "missed") : ok ? "yes!" : "this one") + "</span>";
        else if (mine) { mark = SVG.strike; cls += " dim"; }
        else cls += " dim";
        extra = " disabled";
      } else if (q.multi && mine) { cls += " picked"; mark = SVG.circle("#2d6bea"); }
      if (q.multi && !answered) extra += ' aria-pressed="' + mine + '"';
      return '<li><button class="' + cls + '" data-opt="' + i + '"' + extra + ' aria-label="Option ' + LET[i] + ": " + esc(o) + '">' +
        '<span class="n c-' + c + '">(' + LET[i] + ")</span>" + optText(q, o) + mark + "</span></button></li>";
    }).join("");

    var feedback = "";
    if (answered) {
      var body;
      if (isFile) {
        var st = q.steps[q.step];
        body =
          '<span class="label">Answer</span><p class="term">' + esc(st.options[st.answer]) + "</p>" +
          '<span class="label">Why</span><p class="def">' + esc(st.why) + "</p>" +
          (st.ref ? '<span class="label">Slide reference</span><p class="ex">' + esc(slideRef(st.ref)) + "</p>" : "") +
          (lastStep ? '<p class="casesum">Case result: ' + q.picks.filter(Boolean).length + " of " + q.steps.length + " steps right" + (q.picks.every(Boolean) ? ". Case solved!" : ". Missed steps send this case to Often wrong.") + "</p>" : "");
      } else if (it.kind === "art") {
        body =
          '<p class="term">' + esc(it.t) + "</p>" +
          (q.swappedFrom ? '<p class="swap">That description belongs to <b>' + esc(q.swappedFrom.t) + "</b>.</p>" : "") +
          '<span class="label">What it is about</span><p class="def"><b>' + esc(it.m) + "</b></p>" +
          '<span class="label">What it says</span><p class="def">' + esc(it.s) + "</p>" +
          '<div class="eli">' + SVG.heart + '<span class="label">Like I\'m 5</span><p>' + esc(it.e) + "</p></div>" +
          (it.x ? '<span class="label">Example</span><p class="ex">' + esc(it.x) + "</p>" : "") +
          (it.note ? '<p class="swap">Check this: ' + esc(it.note) + "</p>" : "") +
          '<span class="label">From the slides</span><p class="ex">' + esc(it.ref) + "</p>";
      } else if (it.kind === "term") {
        body =
          '<p class="term">' + esc(it.t) + "</p>" +
          (q.swappedFrom ? '<p class="swap">The meaning shown belongs to <b>' + esc(q.swappedFrom.t) + "</b>.</p>" : "") +
          '<span class="label">Official meaning</span><p class="def">' + esc(it.m) + "</p>" +
          '<div class="eli">' + SVG.heart + '<span class="label">Like I\'m 5</span><p>' + esc(it.e) + "</p></div>" +
          exampleHtml(it);
      } else {
        body =
          '<span class="label">' + (isMulti(it) ? "Correct answers" : "Answer") + '</span><p class="term">' + esc(answerText(it)) + "</p>" +
          '<span class="label">Why</span><p class="def">' + esc(it.why) + "</p>" +
          (it.eli ? '<div class="eli">' + SVG.heart + '<span class="label">Like I\'m 5</span><p>' + esc(it.eli) + "</p></div>" : "") +
          (it.ref ? '<span class="label">Slide reference</span><p class="ex">' + esc(slideRef(it.ref)) + "</p>" : "");
      }
      feedback =
        '<section class="feedback paper white tilt-r" aria-live="polite">' +
          '<p class="mono"><b>Week ' + pad(it.w) + "</b> · " + esc(wk.name) + "</p>" +
          '<p class="verdict ' + (ok ? "ok" : "no") + '">' + (ok ? "Correct" : "Not quite") + "</p>" +
          (q.multi && !ok ? '<p class="swap">On the exam this scores zero: you need every correct option and none of the wrong ones. The circled options are the right set.</p>' : "") +
          (game.note && lastStep ? '<p class="wnote hand ' + (q.picks && !q.picks.every(Boolean) ? "c-red" : ok ? "c-green" : "c-red") + '">' + esc(game.note) + "</p>" : "") +
          body +
          '<button class="next" data-next>' + (!lastStep ? "Next step" : game.i + 1 >= total ? "See results" : "Next question") + SVG.arrow + "</button>" +
        "</section>";
    }

    var side =
      '<div class="qside">' +
        '<section class="scorecard paper tilt-l" aria-label="Score">' +
          '<span class="label mono">Score</span>' +
          '<div class="big">' + game.score + "<small> / " + game.results.length + "</small></div>" +
          '<div class="streak">' + (game.streak >= 3 ? "streak ×" + game.streak + ", on a roll!" : "streak ×" + game.streak) + "</div>" +
        "</section>" +
        feedback +
        (answered ? "" : '<p class="hint">Keys: <kbd>A</kbd>–<kbd>D</kbd> or <kbd>1</kbd>–<kbd>4</kbd> to ' + (q.multi ? "select, <kbd>Enter</kbd> to check" : "answer, <kbd>Enter</kbd> for next") + ", <kbd>Esc</kbd> back to the desk.</p>") +
      "</div>";

    var kindTag = isFile ? '<span class="kind">case file · step ' + (q.step + 1) + " of " + q.steps.length + "</span>" : it.kind === "q" ? '<span class="kind">' + esc(isMulti(it) ? "choose one or more" : it.k === "not" ? "odd one out" : it.k) + "</span>" : it.kind === "art" ? '<span class="kind">article · ' + esc(ART_LABEL[q.type]) + "</span>" : '<span class="kind">term · ' + esc(FORM_LABEL[q.type] || "drill") + "</span>";

    app.innerHTML =
      '<div class="quiz">' +
        '<div class="topbar"><button class="back" data-home>' + SVG.backArrow + "desk</button>" +
          '<div class="progress" aria-label="Question ' + n + " of " + total + '">' + dots + "</div></div>" +
        '<section class="qcard paper white holes tilt-l" aria-labelledby="qprompt">' +
          '<div class="meta-row"><span class="mono"><b>' + esc(game.label) + "</b></span>" +
            '<span class="mono">Question ' + pad(n) + " / " + pad(total) + "</span></div>" +
          (!isFile && it.facts ? '<div class="casefile"><p class="cf-title">Problem question facts</p><p class="cf-facts">' + esc(it.facts) + "</p></div>" : "") +
          (isFile ? '<div class="casefile"><p class="cf-title">' + esc(it.t) + '</p><p class="cf-facts">' + esc(it.facts) + "</p>" +
            '<ol class="cf-steps">' + q.steps.map(function (st, i) { return '<li class="' + (i < q.picks.length ? (q.picks[i] ? "ok" : "no") : i === q.step ? "now" : "") + '">' + esc(st.tag) + "</li>"; }).join("") + "</ol></div>" : "") +
          (!isFile ? srcBox(it) : "") +
          '<p class="ask c-' + wk.color + '">' + (isFile ? esc(q.steps[q.step].tag) + ". Apply the law." : ASK[q.type]) + kindTag + "</p>" +
          '<h2 class="prompt' + (promptLong ? " long" : "") + '" id="qprompt" tabindex="-1">' + esc(q.prompt) + " " + chooseLine(q.multi) + "</h2>" +
          (q.promptGloss ? '<p class="prompt-gloss"><span class="label">What this is</span>' + esc(q.promptGloss) + "</p>" : "") +
          '<ol class="options' + (q.options.length === 2 ? " two" : "") + '">' + opts + "</ol>" +
          (q.multi && !answered ? '<div class="multi-check"><button class="next small" data-check-multi' + (game.sel.length ? "" : " disabled") + ">Check answer" + SVG.arrow + '</button><span class="mono">' + game.sel.length + " selected · all-or-nothing, like the exam</span></div>" : "") +
        "</section>" + side +
      "</div>";

    if (answered) {
      var nb = app.querySelector("[data-next]");
      if (nb) {
        nb.focus({ preventScroll: true });
        if (window.innerWidth <= 1060) {
          var fb = app.querySelector(".feedback");
          if (fb) fb.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        }
      }
    } else if (game.focusOpt != null) {
      var fo = app.querySelector('[data-opt="' + game.focusOpt + '"]'); game.focusOpt = null;
      if (fo) fo.focus({ preventScroll: true });
    } else { var h = document.getElementById("qprompt"); if (h) h.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }
  }

  function renderResults() {
    var total = game.results.length, pct = total ? Math.round(100 * game.score / total) : 0;
    if (game.key != null) {
      var prev = stats.best[game.key];
      if (prev == null || pct > prev) stats.best[game.key] = pct;
      store.set("stats", stats);
    }
    var missed = game.results.filter(function (r) { return !r.ok; });
    var msg = pct >= 90 ? "Exam ready." : pct >= 70 ? "Nearly there!" : pct >= 50 ? "Halfway. Review the pink notes." : "Read the guide, then try again.";
    document.title = "Results · PIL Term Game";
    var list = missed.length
      ? "<ol>" + missed.map(function (r) {
          var it = r.item;
          return it.kind === "file"
            ? "<li><b>Case file: " + esc(it.t) + "</b><span>" + esc(it.facts) + "</span>" + it.steps.map(function (st) { return "<span><strong>" + esc(st.tag) + ":</strong> " + esc(st.o[0]) + "</span>"; }).join("") + "</li>"
            : it.kind === "art"
            ? "<li><b>" + esc(it.t) + ": " + esc(it.m) + "</b><span>" + esc(it.s) + "</span><em>" + esc(it.e) + "</em></li>"
            : it.kind === "term"
            ? "<li><b>" + esc(it.t) + "</b><span>" + esc(it.m) + "</span><em>" + esc(it.e) + "</em></li>"
            : "<li><b>" + esc(it.q) + "</b><span><strong>Answer:</strong> " + esc(it.o[it.a]) + "</span><span>" + esc(it.why) + "</span>" + (it.eli ? "<em>" + esc(it.eli) + "</em>" : "") + "</li>";
        }).join("") + "</ol>"
      : '<p class="none">Nothing to review. Every one circled!</p>';
    var wrongN = oftenWrong().length;
    var notes = [];
    if (missed.length) notes.push(missed.length + " missed → in your Often wrong list");
    if (game.cleared) notes.push(game.cleared + " cleared from Often wrong");

    app.innerHTML =
      '<div class="results">' +
        '<div class="topbar" style="grid-column:1/-1"><button class="back" data-home>' + SVG.backArrow + "desk</button><span></span></div>" +
        '<section class="result-card paper tab tilt-l" aria-labelledby="rtitle">' +
          '<div class="sticky"><span class="big">FINAL</span>' + SVG.uline + "</div>" +
          '<div class="head"><h2 class="light-title" id="rtitle">' + esc(game.label) + " results</h2>" +
            '<span class="mono">' + total + " questions · best streak " + game.best + "</span></div>" +
          '<div class="result-art"><div class="y"><svg class="pat" aria-hidden="true"><rect width="100%" height="100%" fill="url(#maze)"/></svg>' +
            '<div class="score">' + pct + '<small>%</small></div><div class="msg">' + msg + "</div></div>" +
            '<div class="bl"><svg class="pat" aria-hidden="true"><rect width="100%" height="100%" fill="url(#waves)"/></svg></div></div>' +
          (notes.length ? '<p class="rnote hand">' + esc(notes.join(" · ")) + "</p>" : "") +
          '<div class="actions">' +
            (missed.length ? '<button class="next" data-retry>Retry the ' + missed.length + " missed" + SVG.arrow + "</button>" : "") +
            '<button class="ghost" data-again>Play again</button>' +
            (wrongN ? '<button class="ghost" data-view="wrong">Often wrong (' + wrongN + ")</button>" : "") +
            '<button class="ghost" data-home>Back to the desk</button>' +
          "</div>" +
        "</section>" +
        '<section class="review paper white tilt-r" aria-labelledby="rv">' +
          '<h3 class="display" id="rv" style="font-size:26px">To review <span class="c-pink hand" style="font-size:26px">(' + missed.length + ")</span></h3>" +
          list +
        "</section>" +
      "</div>";
    window.scrollTo({ top: 0 });
    var first = app.querySelector("[data-retry]") || app.querySelector("[data-again]");
    if (first) first.focus({ preventScroll: true });
  }

  /* ---------- Events ---------- */
  function playWeek(key) {
    if (key === "all") return startGame(deckFor(WEEKS.map(function (wk) { return wk.w; })), "Mixed deck", "all");
    if (key === "wrong") return playWrong("all");
    if (key === "arts") return startGame(shuffle(ART_QS), "Apply the article", "arts");
    if (key === "multi") return playMulti();
    var w = +key, wk = weekMeta(w);
    startGame(deckFor([w]), "Week " + pad(w) + " · " + wk.name, w);
  }
  function playWrong(which) {
    var week = which === "all" ? null : +which;
    var items = oftenWrong(week).map(function (r) { return r.item; });
    if (!items.length) return renderWrong();
    // most-missed first, but shuffled within the round so the order isn't memorised
    startGame(shuffle(items), week == null ? "Often wrong" : "Often wrong · Week " + pad(week), null, "wrong", true);
  }
  /* ---------- Exam mode: a 60-question paper in the final's format ---------- */
  // Format from the Final Examination instructions page: 60 multiple-choice questions, options (a)–(d),
  // 90 minutes (about 90 seconds a question). Each question says "Choose one answer" or "Choose one or
  // more answers"; for the second, every correct option must be chosen, and there are no half marks.
  // Every attempt draws a fresh paper, with questions spread roughly by the time spent on each topic.
  var EXAM_MIN = 90, EXAM_N = 60;
  var EXAM_QUOTA = [ // week, questions, of which "choose one or more"
    [1, 2, 1], [2, 4, 1], [4, 6, 2], [6, 7, 2], [8, 6, 2], [9, 8, 2], [10, 8, 3], [11, 7, 2], [12, 6, 2], [14, 6, 2]
  ];
  var EXAM_ITEMS = (window.PIL_EXAM || []).map(function (r, i) {
    var it = { kind: "q", exam: true, id: "x-" + i, w: r.w, sec: r.sec, k: r.sec === "C" ? "case" : r.sec === "B" ? "scenario" : "fact",
      q: r.q, o: r.o, a: r.a || 0, why: r.why, ref: r.ref, facts: r.sec === "C" ? window.PIL_EXAM_FACTS : "", t: r.sec === "C" ? "Problem question" : "", src: r.src || null, drop: r.drop };
    INDEX[it.id] = it; return it;
  }).filter(function (it) { if (it.drop) delete INDEX[it.id]; return !it.drop; });
  var MULTI_QS = ALL_QS.filter(isMulti);
  function examPool(w) {
    var written = EXAM_ITEMS.filter(function (it) { return it.w === w; });
    var bank = (QS[w] || []).filter(function (it) { return !isMulti(it) && it.o.length === 4; });
    return { written: shuffle(written), bank: shuffle(bank), multi: shuffle((QS[w] || []).filter(isMulti)) };
  }
  function drawPaper() {
    var paper = [];
    EXAM_QUOTA.forEach(function (row) {
      var w = row[0], n = row[1], m = row[2], P = examPool(w), picked = [];
      picked = picked.concat(P.multi.slice(0, m));
      // single-answer questions: alternate between exam-style items and the week's case/scenario bank
      var i = 0;
      while (picked.length < n && (P.written.length || P.bank.length)) {
        var from = (i++ % 2 === 0 && P.written.length) || !P.bank.length ? P.written : P.bank;
        picked.push(from.shift());
      }
      while (picked.length < n && P.multi.length > m) picked.push(P.multi.splice(m, 1)[0]);
      paper = paper.concat(shuffle(picked)); // topic order across the paper, shuffled within a topic
    });
    return paper.slice(0, EXAM_N);
  }
  var exam = null;
  function fmtTime(s) { s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60), r = s % 60; return m + ":" + (r < 10 ? "0" : "") + r; }
  function examGrade(p) { return p >= 85 ? "A" : p >= 75 ? "B" : p >= 65 ? "C" : p >= 50 ? "D (pass)" : "F (fail)"; }
  function hasPick(p) { return p !== null && (!Array.isArray(p) || p.length > 0); }
  function examCover() {
    game = null; flip = null; stopExamTimer();
    exam = { phase: "cover", timed: exam ? exam.timed : true };
    var hist = stats.exam || {};
    document.title = "Practice exam · PIL Term Game";
    app.innerHTML =
      '<div class="exampage">' +
        '<div class="topbar"><button class="back" data-home>' + SVG.backArrow + "desk</button><span></span></div>" +
        '<section class="exam-cover paper white holes tilt-l" aria-labelledby="ex-title">' +
          '<div class="sticky"><span class="big">FINAL</span>' + SVG.uline + '<span class="small">practice run</span></div>' +
          '<p class="mono">PUBLIC INTERNATIONAL LAW · PRACTICE FINAL EXAMINATION · WEEKS 1–14</p>' +
          '<h1 class="display" id="ex-title">Final exam<span class="blue">practice paper</span></h1>' +
          '<table class="exam-rules"><tbody>' +
            '<tr><th>Questions</th><td>' + EXAM_N + ' multiple-choice questions with answers (a), (b), (c) and (d). A fresh paper is drawn every attempt.</td></tr>' +
            '<tr><th>Choose one answer</th><td>Pick the one correct (or best) answer. Picking more than one scores nothing.</td></tr>' +
            '<tr><th>Choose one or more answers</th><td>There could be more than one correct answer: pick <b>all</b> the correct ones. Missing one, or adding a wrong one, scores nothing. No half scores.</td></tr>' +
            '<tr><th>Time</th><td>' + EXAM_MIN + ' minutes, about 90 seconds a question. If timed, the paper submits itself when time runs out.</td></tr>' +
            '<tr><th>Treaties</th><td>When a question turns on a treaty, the text of the article is given in the question. It is not a memory test: read the text and apply it.</td></tr>' +
            '<tr><th>Scope</th><td>Lecture topics, weighted by the time spent on each, from the international legal order to diplomatic law and state responsibility.</td></tr>' +
          "</tbody></table>" +
          '<div class="chips" role="group" aria-label="Timing">' +
            '<button class="chip" data-exam="timed" aria-pressed="' + exam.timed + '">Timed (' + EXAM_MIN + ' min)</button>' +
            '<button class="chip" data-exam="untimed" aria-pressed="' + !exam.timed + '">Untimed</button>' +
          "</div>" +
          (hist.attempts ? '<p class="exam-hist hand">Attempts: ' + hist.attempts + " · best " + hist.best + "% · last " + hist.last + "%</p>" : "") +
          '<button class="next" data-exam="start">Turn the page and start' + SVG.arrow + "</button>" +
          '<p class="small-note">Written to match the format on the instructions page; these aren\'t real past exam questions. International environmental law is on the topic list but wasn\'t in the slides given to the game, so it isn\'t covered here. Everything you miss goes to Often wrong.</p>' +
        "</section>" +
      "</div>";
    window.scrollTo({ top: 0 });
  }
  function startExam() {
    var qs = drawPaper().map(function (it) {
      var o = shuffle(it.o);
      return isMulti(it)
        ? { item: it, multi: true, options: o, answer: it.a.map(function (i) { return o.indexOf(it.o[i]); }).sort() }
        : { item: it, multi: false, options: o, answer: o.indexOf(it.o[it.a]) };
    });
    exam = { phase: "paper", timed: exam.timed, qs: qs, picks: qs.map(function (q) { return q.multi ? [] : null; }), flags: qs.map(function () { return false; }), i: 0,
      start: Date.now(), limit: EXAM_MIN * 60, confirm: false };
    if (exam.timed) exam.timer = setInterval(tickExam, 1000);
    renderExam();
  }
  function stopExamTimer() { if (exam && exam.timer) { clearInterval(exam.timer); exam.timer = null; } }
  function examLeft() { return exam.limit - (Date.now() - exam.start) / 1000; }
  function tickExam() {
    if (!exam || exam.phase !== "paper") return stopExamTimer();
    var el = document.getElementById("ex-clock");
    var left = examLeft();
    if (el) { el.textContent = fmtTime(left); el.classList.toggle("low", left < 300); }
    if (left <= 0) submitExam(true);
  }
  function examPick(v) {
    var q = exam.qs[exam.i], p = exam.picks[exam.i];
    if (q.multi) { var at = p.indexOf(v); if (at === -1) p.push(v); else p.splice(at, 1); }
    else exam.picks[exam.i] = p === v ? null : v;
  }
  function renderExam(focusOpt) {
    var q = exam.qs[exam.i], it = q.item, n = exam.i + 1, total = exam.qs.length, pick = exam.picks[exam.i];
    var answered = exam.picks.filter(hasPick).length;
    document.title = "Exam " + n + "/" + total + " · PIL Term Game";
    var nav = exam.qs.map(function (x, i) {
      var cls = (hasPick(exam.picks[i]) ? "done" : "") + (exam.flags[i] ? " flag" : "") + (i === exam.i ? " now" : "") + (x.multi ? " multi" : "");
      return '<button class="' + cls + '" data-exam-go="' + i + '" aria-label="Question ' + (i + 1) + (x.multi ? ", choose one or more" : "") + (hasPick(exam.picks[i]) ? ", answered" : "") + (exam.flags[i] ? ", flagged" : "") + '">' + (i + 1) + "</button>";
    }).join("");
    var opts = q.options.map(function (o, i) {
      var sel = q.multi ? pick.indexOf(i) !== -1 : pick === i;
      return '<li><button class="opt' + (sel ? " picked" : "") + '" data-exam-pick="' + i + '" aria-pressed="' + sel + '"><span class="n c-' + OPT_COLORS[i] + '">(' + LET[i] +
        ')</span><span class="txt">' + esc(o) + (sel ? SVG.circle("#1b1b1b") : "") + "</span></button></li>";
    }).join("");
    var confirmBox = exam.confirm
      ? '<div class="exam-confirm" role="alertdialog" aria-label="Submit the paper?"><p><b>Submit your paper?</b> ' + answered + " of " + total + " answered" +
        (answered < total ? ", " + (total - answered) + " left blank (marked wrong)" : "") + ".</p>" +
        '<button class="next small" data-exam="submit">Submit' + SVG.arrow + '</button> <button class="ghost small" data-exam="cancel">Keep working</button></div>'
      : "";
    app.innerHTML =
      '<div class="exam">' +
        '<div class="topbar"><button class="back" data-exam="quit">' + SVG.backArrow + "leave exam</button>" +
          '<div class="exam-meta"><span class="mono">' + answered + "/" + total + " answered</span>" +
          (exam.timed ? '<span class="clock" id="ex-clock">' + fmtTime(examLeft()) + "</span>" : '<span class="mono">untimed</span>') + "</div></div>" +
        '<section class="qcard paper white holes tilt-l exam-card" aria-labelledby="qprompt">' +
          '<div class="meta-row"><span class="mono"><b>Question ' + n + "</b></span><span class=\"mono\">" + n + " / " + total + "</span></div>" +
          (it.facts ? '<div class="casefile"><p class="cf-title">Problem question: read the facts</p><p class="cf-facts">' + esc(it.facts) + "</p></div>" : "") +
          srcBox(it) +
          '<h2 class="prompt long" id="qprompt" tabindex="-1">' + esc(q.multi ? it.q.replace(/\s*\(Choose one or more answers\)\s*$/, "") : it.q) + " " + chooseLine(q.multi) + "</h2>" +
          '<ol class="options">' + opts + "</ol>" +
          '<div class="exam-actions">' +
            '<button class="ghost small" data-exam="prev"' + (exam.i === 0 ? " disabled" : "") + ">← Previous</button>" +
            '<button class="ghost small' + (exam.flags[exam.i] ? " on" : "") + '" data-exam="flag" aria-pressed="' + exam.flags[exam.i] + '">' + (exam.flags[exam.i] ? "Flagged" : "Flag for review") + "</button>" +
            (exam.i < total - 1 ? '<button class="next small" data-exam="next">Next' + SVG.arrow + "</button>" : '<button class="next small" data-exam="ask">Finish and submit' + SVG.arrow + "</button>") +
          "</div>" + confirmBox +
        "</section>" +
        '<aside class="exam-side paper tilt-r" aria-label="Question navigator">' +
          '<p class="mono"><b>Navigator</b> · underlined = choose one or more</p><div class="exam-nav">' + nav + "</div>" +
          '<p class="legend-row"><i class="done"></i>answered <i class="flag"></i>flagged</p>' +
          '<button class="ghost small" data-exam="ask">Submit paper</button>' +
          '<p class="hint dark">Keys: <kbd>A</kbd>–<kbd>D</kbd> or <kbd>1</kbd>–<kbd>4</kbd> circle an answer (again to undo) · <kbd>←</kbd> <kbd>→</kbd> move · <kbd>F</kbd> flag</p>' +
        "</aside>" +
      "</div>";
    var f = focusOpt != null ? app.querySelector('[data-exam-pick="' + focusOpt + '"]') : document.getElementById("qprompt");
    if (f) f.focus({ preventScroll: true });
  }
  function submitExam(auto) {
    stopExamTimer();
    var res = exam.qs.map(function (q, i) {
      var p = exam.picks[i];
      return { q: q, pick: p, ok: q.multi ? sameSet(p, q.answer) : p === q.answer };
    });
    res.forEach(function (r) { stats.answered++; if (r.ok) stats.correct++; recordExam(r.q.item, r.ok); });
    var score = res.filter(function (r) { return r.ok; }).length, pct = Math.round(100 * score / res.length);
    var h = stats.exam || { attempts: 0, best: 0, last: 0 };
    h.attempts++; h.last = pct; h.best = Math.max(h.best || 0, pct); stats.exam = h;
    store.set("stats", stats);
    exam = { phase: "results", timed: exam.timed, res: res, score: score, pct: pct, auto: !!auto, used: Math.round((Date.now() - exam.start) / 1000), filter: "wrong" };
    renderExamResults();
  }
  function recordExam(it, ok) {
    var r = stats.miss[it.id];
    if (!ok) { r = r || { m: 0, s: 0, at: 0 }; r.m++; r.s = 0; r.at = Date.now(); stats.miss[it.id] = r; }
    else if (r && r.m > 0 && r.s < MASTER_AFTER) r.s++;
  }
  function pickText(q, p) {
    if (!hasPick(p)) return '<em class="blank">blank</em>';
    var list = Array.isArray(p) ? p.slice().sort() : [p];
    return list.map(function (i) { return "(" + LET[i] + ") " + esc(q.options[i]); }).join("<br>");
  }
  function renderExamResults() {
    var E = exam, res = E.res;
    document.title = "Exam results · PIL Term Game";
    function bar(label, list) {
      var ok = list.filter(function (r) { return r.ok; }).length, p = list.length ? Math.round(100 * ok / list.length) : 0;
      return '<div class="bar-row"><span class="bl-label">' + label + '</span><span class="bl-track"><span style="width:' + p + '%"></span></span><span class="bl-val">' + ok + "/" + list.length + "</span></div>";
    }
    var kinds = bar("Choose one answer", res.filter(function (r) { return !r.q.multi; })) + bar("Choose one or more", res.filter(function (r) { return r.q.multi; }));
    var weeks = WEEKS.map(function (wk) {
      var l = res.filter(function (r) { return r.q.item.w === wk.w; });
      return l.length ? bar("Week " + pad(wk.w) + " · " + esc(wk.name), l) : "";
    }).join("");
    var weakest = WEEKS.map(function (wk) {
      var l = res.filter(function (r) { return r.q.item.w === wk.w; });
      return { wk: wk, n: l.length, p: l.length ? l.filter(function (r) { return r.ok; }).length / l.length : 1 };
    }).filter(function (x) { return x.n; }).sort(function (a, b) { return a.p - b.p; }).slice(0, 2);
    var multiMiss = res.filter(function (r) { return r.q.multi && !r.ok && hasPick(r.pick); });
    var partial = multiMiss.filter(function (r) { return r.pick.some(function (i) { return r.q.answer.indexOf(i) !== -1; }); }).length;
    var shown = res.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return E.filter === "all" || !x.r.ok; });
    var review = shown.length ? shown.map(function (x) {
      var r = x.r, it = r.q.item;
      return '<li class="' + (r.ok ? "ok" : "no") + '"><span class="rv-n">' + (x.i + 1) + "</span><div><b>" + esc(it.q) + (r.q.multi && !/Choose one or more/.test(it.q) ? " (Choose one or more answers)" : "") + "</b>" +
        "<span>Your answer: " + pickText(r.q, r.pick) + "</span>" +
        (r.ok ? "" : '<span class="right">Correct: ' + pickText(r.q, r.q.answer) + "</span>") +
        '<span class="why">' + esc(it.why) + ' <span class="ref">' + esc(it.ref) + "</span></span></div></li>";
    }).join("") : '<li class="none hand">Nothing wrong. Full marks!</li>';
    app.innerHTML =
      '<div class="results exam-results">' +
        '<div class="topbar" style="grid-column:1/-1"><button class="back" data-home>' + SVG.backArrow + "desk</button><span></span></div>" +
        '<section class="result-card paper tab tilt-l" aria-labelledby="ertitle">' +
          '<div class="sticky"><span class="big">' + esc(examGrade(E.pct).split(" ")[0]) + "</span>" + SVG.uline + "</div>" +
          '<div class="head"><h2 class="light-title" id="ertitle">Practice final: your result</h2>' +
            '<span class="mono">' + (E.auto ? "time ran out · " : "") + "time used " + fmtTime(E.used) + "</span></div>" +
          '<div class="result-art"><div class="y"><svg class="pat" aria-hidden="true"><rect width="100%" height="100%" fill="url(#maze)"/></svg>' +
            '<div class="score">' + E.score + "<small>/" + res.length + "</small></div><div class=\"msg\">" + E.pct + "% · grade " + esc(examGrade(E.pct)) + "</div></div>" +
            '<div class="bl"><svg class="pat" aria-hidden="true"><rect width="100%" height="100%" fill="url(#waves)"/></svg></div></div>' +
          '<div class="exam-bars"><h3>By question type</h3>' + kinds + "<h3>By week</h3>" + weeks + "</div>" +
          (partial ? '<p class="rnote hand">' + partial + " “choose one or more” " + (partial === 1 ? "answer was" : "answers were") + " partly right, which scores zero on the real paper.</p>" : "") +
          (weakest.length && weakest[0].p < 1 ? '<p class="rnote hand">Revise first: ' + weakest.map(function (x) { return "Week " + x.wk.w; }).join(" and ") + "</p>" : "") +
          '<div class="actions"><button class="next" data-exam="cover">New paper' + SVG.arrow + "</button>" +
            (res.some(function (r) { return !r.ok; }) ? '<button class="ghost" data-view="wrong">Often wrong</button>' : "") +
            '<button class="ghost" data-home>Back to the desk</button></div>' +
          '<p class="small-note">Grades use a common scale (A 85+, B 75+, C 65+, D 50+); your course may mark differently.</p>' +
        "</section>" +
        '<section class="review paper white tilt-r exam-review" aria-labelledby="erv">' +
          '<h3 class="display" id="erv" style="font-size:26px">Review</h3>' +
          '<div class="chips"><button class="chip" data-exam="f-wrong" aria-pressed="' + (E.filter === "wrong") + '">Wrong and blank (' + res.filter(function (r) { return !r.ok; }).length + ')</button>' +
          '<button class="chip" data-exam="f-all" aria-pressed="' + (E.filter === "all") + '">All ' + res.length + "</button></div>" +
          "<ol>" + review + "</ol>" +
        "</section>" +
      "</div>";
    window.scrollTo({ top: 0 });
  }
  function examClick(b) {
    var a = b.dataset.exam;
    if (b.dataset.examGo != null) { exam.i = +b.dataset.examGo; exam.confirm = false; return renderExam(); }
    if (b.dataset.examPick != null) { var v = +b.dataset.examPick; examPick(v); return renderExam(v); }
    if (a === "timed" || a === "untimed") { exam.timed = a === "timed"; return examCover(); }
    if (a === "start") return startExam();
    if (a === "cover") return examCover();
    if (a === "next" && exam.i < exam.qs.length - 1) { exam.i++; exam.confirm = false; return renderExam(); }
    if (a === "prev" && exam.i > 0) { exam.i--; exam.confirm = false; return renderExam(); }
    if (a === "flag") { exam.flags[exam.i] = !exam.flags[exam.i]; return renderExam(); }
    if (a === "ask") { exam.confirm = true; return renderExam(); }
    if (a === "cancel") { exam.confirm = false; return renderExam(); }
    if (a === "submit") return submitExam(false);
    if (a === "quit") { exam.confirm = false; if (window.confirm("Leave the exam? Your answers on this attempt will be lost.")) { stopExamTimer(); exam = null; renderHome(); } return; }
    if (a === "f-wrong" || a === "f-all") { exam.filter = a === "f-all" ? "all" : "wrong"; return renderExamResults(); }
  }
  function examKey(e) {
    if (!exam || exam.phase !== "paper" || e.metaKey || e.ctrlKey || e.altKey) return false;
    var k = e.key, map = { a: 0, b: 1, c: 2, d: 3, A: 0, B: 1, C: 2, D: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
    if (map[k] != null) { e.preventDefault(); examPick(map[k]); renderExam(); return true; }
    if (k === "ArrowRight" && exam.i < exam.qs.length - 1) { e.preventDefault(); exam.i++; renderExam(); return true; }
    if (k === "ArrowLeft" && exam.i > 0) { e.preventDefault(); exam.i--; renderExam(); return true; }
    if (k === "f" || k === "F") { e.preventDefault(); exam.flags[exam.i] = !exam.flags[exam.i]; renderExam(); return true; }
    return true; // swallow other keys during the exam (e.g. Escape doesn't drop the paper)
  }
  /* "Choose one or more" drill: every multi-answer question, all-or-nothing marking. */
  function playMulti() { startGame(shuffle(MULTI_QS), "Choose one or more", "multi"); }

  app.addEventListener("click", function (e) {
    if (flip && e.target.closest("[data-flip]")) return toggleFlip();
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.exam != null || b.dataset.examGo != null || b.dataset.examPick != null) return examClick(b);
    if (b.dataset.week === "exam") return examCover();
    if (b.dataset.flipOpen) return openFlip(b.dataset.flipOpen);
    if (flip) {
      if (b.dataset.flipWeek || b.dataset.flipOpt) flip.check = null;
      if (b.dataset.flipWeek) { flip.key = b.dataset.flipWeek; buildFlipDeck(); return renderFlip(); }
      if (b.dataset.flipNav) return navFlip(+b.dataset.flipNav);
      if (b.dataset.flipMark) return markCard(b.dataset.flipMark === "1");
      if (b.dataset.checkOpt != null) return checkAnswer(+b.dataset.checkOpt);
      if (b.hasAttribute("data-check-next")) return checkNext();
      if (b.hasAttribute("data-check-cancel")) return cancelCheck();
      if (b.dataset.flipOpt) {
        flip[b.dataset.flipOpt] = !flip[b.dataset.flipOpt];
        store.set("flipPrefs", { shuffled: flip.shuffled, hideKnown: flip.hideKnown });
        buildFlipDeck(); return renderFlip();
      }
      if (b.hasAttribute("data-flip-again")) { buildFlipDeck(); return renderFlip(); }
      if (b.hasAttribute("data-flip-reset")) {
        if (window.confirm("Forget which cards you marked “got it” in this deck?")) {
          flipPool(flip.key).forEach(function (t) { delete known[t.id]; }); store.set("known", known);
        }
        buildFlipDeck(); return renderFlip();
      }
    }
    if (b.dataset.week) return playWeek(b.dataset.week);
    if (b.dataset.wrongPlay) return playWrong(b.dataset.wrongPlay);
    if (b.dataset.view === "wrong") return renderWrong();
    if (b.dataset.set) {
      var v = b.dataset.val; settings[b.dataset.set] = (b.dataset.set === "len" && v !== "all") ? +v : v;
      store.set("settings", settings); return renderHome();
    }
    if (b.dataset.opt != null) return answer(+b.dataset.opt);
    if (b.hasAttribute("data-check-multi")) return checkMulti();
    if (b.hasAttribute("data-next")) return advance();
    if (b.hasAttribute("data-home")) return renderHome();
    if (b.hasAttribute("data-reset-all")) {
      if (window.confirm("Reset all your progress on this device? Scores, Often wrong and Got it cards will be wiped. This can't be undone.")) {
        stats.answered = 0; stats.correct = 0; stats.bestStreak = 0; stats.best = {}; stats.miss = {};
        store.set("stats", stats);
        Object.keys(known).forEach(function (k) { delete known[k]; });
        store.set("known", known);
      }
      return renderHome();
    }
    if (b.hasAttribute("data-clear-wrong")) {
      if (window.confirm("Clear your Often wrong list? Your scores stay.")) { stats.miss = {}; store.set("stats", stats); }
      return renderWrong();
    }
    if (b.hasAttribute("data-again")) return playWeek(String(game.origKey));
    if (b.hasAttribute("data-retry")) {
      var missed = game.results.filter(function (r) { return !r.ok; }).map(function (r) { return r.item; });
      var base = game.label.replace(/ · retry$/, "");
      return startGame(shuffle(missed), base + " · retry", null, game.origKey, true);
    }
  });
  document.addEventListener("keydown", function (e) {
    if (exam && exam.phase === "paper" && examKey(e)) return;
    if (flip && flip.check && !game && !e.metaKey && !e.ctrlKey && !e.altKey) {
      var ck = flip.check;
      if (e.key === "Escape") return cancelCheck();
      if (ck.picked === null && /^[1-4]$/.test(e.key)) { e.preventDefault(); return checkAnswer(+e.key - 1); }
      if (ck.picked !== null && (e.key === "Enter" || e.key === "ArrowRight")) {
        if (document.activeElement && document.activeElement.matches("[data-check-next]") && e.key === "Enter") return;
        e.preventDefault(); return checkNext();
      }
      return;
    }
    if (flip && !game && !e.metaKey && !e.ctrlKey && !e.altKey) {
      var onBtn = document.activeElement && document.activeElement.tagName === "BUTTON";
      if (e.key === "Escape") return renderHome();
      if ((e.key === " " || e.key === "Enter") && !onBtn) { e.preventDefault(); return toggleFlip(); }
      if (e.key === "ArrowRight") { e.preventDefault(); return navFlip(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); return navFlip(-1); }
      if (e.key === "1") return markCard(false);
      if (e.key === "2") return markCard(true);
      return;
    }
    if (!game || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") return renderHome();
    if (!game.q || game.i >= game.deck.length) return;
    var keyIdx = /^[1-4]$/.test(e.key) ? +e.key - 1 : /^[a-dA-D]$/.test(e.key) ? "abcd".indexOf(e.key.toLowerCase()) : -1;
    if (game.picked === null && keyIdx !== -1) { e.preventDefault(); return answer(keyIdx); }
    if (game.picked === null && game.q.multi && e.key === "Enter" && game.sel.length) {
      if (document.activeElement && document.activeElement.matches("[data-opt]")) return; // Enter on an option toggles it
      e.preventDefault(); return checkMulti();
    }
    if (game.picked !== null && (e.key === "Enter" || e.key === "ArrowRight")) {
      if (document.activeElement && document.activeElement.matches("[data-next]") && e.key === "Enter") return;
      e.preventDefault(); advance();
    }
  });

  var touchX = null, touchY = null;
  app.addEventListener("touchstart", function (e) {
    if (!flip || flip.check || !e.target.closest("[data-flip]")) { touchX = null; return; }
    touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
  }, { passive: true });
  app.addEventListener("touchend", function (e) {
    if (touchX == null || !flip) return;
    var dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { e.preventDefault(); navFlip(dx < 0 ? 1 : -1); }
  });

  renderHome();
})();
