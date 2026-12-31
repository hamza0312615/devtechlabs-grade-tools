"use strict";
(function () {
  var KEY = "dtl-grade-attendance-v1";
  var rowsEl = document.getElementById("subjects");
  var targetEl = document.getElementById("target");
  var out = document.getElementById("result");
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(n, d) {
    return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : NaN; }
  // Exact whole-class maths. A percentage is never rounded up to the target:
  // 74.99% against a 75% rule is short, and the answer says so.
  function analyse(attended, held, targetPct, remaining, perWeek) {
    var t = targetPct / 100;
    var pct = attended / held * 100;
    var r = { pct: pct, ok: pct >= targetPct - 1e-9 };
    if (r.ok) {
      r.canMiss = t > 0 ? Math.max(0, Math.floor(attended / t - held + 1e-9)) : Infinity;
    } else if (t >= 1) {
      r.need = Infinity; // 100% cannot be recovered after any absence
    } else {
      r.need = Math.max(1, Math.ceil((t * held - attended) / (1 - t) - 1e-9));
      // Verify against the exact fraction; guard float edges both ways.
      while ((attended + r.need) / (held + r.need) < t - 1e-12) r.need++;
      while (r.need > 1 && (attended + r.need - 1) / (held + r.need - 1) >= t - 1e-12) r.need--;
    }
    if (isFinite(remaining) && remaining >= 0) {
      var finalHeld = held + remaining;
      r.bestFinal = finalHeld > 0 ? (attended + remaining) / finalHeld * 100 : pct;
      r.minAttendRemaining = Math.max(0, Math.ceil(t * finalHeld - attended - 1e-9));
      r.reachable = r.minAttendRemaining <= remaining;
      r.maxMissRemaining = r.reachable ? remaining - r.minAttendRemaining : 0;
    }
    if (!r.ok && isFinite(r.need) && perWeek > 0) r.weeks = Math.ceil(r.need / perWeek);
    return r;
  }
  function rowHTML(s, i) {
    return '<div class="rowcard"><div class="rowgrid">' +
      '<div class="field"><label for="name-' + i + '">Subject</label>' +
      '<input id="name-' + i + '" data-k="name" type="text" value="' + esc(s.name) + '" autocomplete="off"></div>' +
      '<div class="field"><label for="att-' + i + '">Attended</label>' +
      '<input id="att-' + i + '" data-k="attended" type="number" inputmode="numeric" min="0" step="1" value="' + esc(s.attended) + '"></div>' +
      '<div class="field"><label for="held-' + i + '">Held so far</label>' +
      '<input id="held-' + i + '" data-k="held" type="number" inputmode="numeric" min="0" step="1" value="' + esc(s.held) + '"></div>' +
      '<div class="field"><label for="rem-' + i + '">Left this term<span class="hint">Optional</span></label>' +
      '<input id="rem-' + i + '" data-k="remaining" type="number" inputmode="numeric" min="0" step="1" value="' + esc(s.remaining) + '"></div>' +
      '<div class="field"><label for="pw-' + i + '">Classes / week<span class="hint">Optional</span></label>' +
      '<input id="pw-' + i + '" data-k="perWeek" type="number" inputmode="numeric" min="0" step="1" value="' + esc(s.perWeek) + '"></div>' +
      '</div><button type="button" class="remove" data-remove="' + i + '">Remove subject</button></div>';
  }
  var subjects = [
    { name: "Mathematics", attended: 34, held: 48, remaining: 20, perWeek: 3 },
    { name: "Physics", attended: 41, held: 50, remaining: 18, perWeek: 2 }
  ];
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && Array.isArray(saved.subjects) && saved.subjects.length) {
      subjects = saved.subjects;
      if (saved.target) targetEl.value = saved.target;
    }
  } catch (e) { /* private mode: defaults still work */ }
  function render() {
    rowsEl.innerHTML = subjects.map(rowHTML).join("");
    rowsEl.querySelectorAll("input").forEach(function (el) {
      el.addEventListener("input", function () {
        var card = el.closest(".rowcard");
        var i = Array.prototype.indexOf.call(rowsEl.children, card);
        subjects[i][el.getAttribute("data-k")] = el.value;
        calc();
      });
    });
    rowsEl.querySelectorAll("[data-remove]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        subjects.splice(parseInt(btn.getAttribute("data-remove"), 10), 1);
        if (!subjects.length) subjects = [{ name: "", attended: "", held: "", remaining: "", perWeek: "" }];
        render(); calc();
      });
    });
  }
  function calc() {
    var target = num(targetEl.value);
    try { localStorage.setItem(KEY, JSON.stringify({ subjects: subjects, target: targetEl.value })); } catch (e) {}
    if (!(target > 0 && target <= 100)) {
      out.innerHTML = "<p>Enter a target between 1% and 100% — 75% is the most common exam-eligibility rule.</p>";
      return;
    }
    var totA = 0, totH = 0, cards = [], valid = 0, below = 0;
    subjects.forEach(function (s, i) {
      var a = num(s.attended), h = num(s.held), rem = num(s.remaining), pw = num(s.perWeek);
      var name = String(s.name || "").trim() || ("Subject " + (i + 1));
      if (!(h > 0) || !(a >= 0)) {
        cards.push('<div class="stat"><b>' + esc(name) + '</b><span>Enter attended and held-so-far to see this subject.</span></div>');
        return;
      }
      if (a > h) {
        cards.push('<div class="stat"><b>' + esc(name) + '</b><span>Attended (' + a + ') is more than held (' + h + ') — check the two numbers.</span></div>');
        return;
      }
      valid++; totA += a; totH += h;
      var r = analyse(a, h, target, rem, pw);
      if (!r.ok) below++;
      var line;
      if (r.ok) {
        line = "At or above your " + fmt(target, target % 1 ? 1 : 0) + "% target. You can miss <strong>" +
          r.canMiss + "</strong> class" + (r.canMiss === 1 ? "" : "es") + " in a row and stay at or above it (" +
          a + " of " + (h + r.canMiss) + ").";
      } else if (!isFinite(r.need)) {
        line = "Below a 100% target after an absence — 100% cannot be recovered, because every future class also adds to the total. Check whether your institution condones or excludes approved leave.";
      } else {
        line = "Below target. Attend the next <strong>" + r.need + "</strong> class" + (r.need === 1 ? "" : "es") +
          " in a row to reach it (" + (a + r.need) + " of " + (h + r.need) + " = " +
          fmt((a + r.need) / (h + r.need) * 100, 2) + "%)." +
          (r.weeks ? " At " + pw + " a week that is about <strong>" + r.weeks + " week" + (r.weeks === 1 ? "" : "s") + "</strong> of no absences." : "");
      }
      if (isFinite(rem) && rem >= 0) {
        if (r.reachable) {
          line += " With " + rem + " left this term: attend at least <strong>" + r.minAttendRemaining +
            "</strong> of them (you may miss up to " + r.maxMissRemaining + ").";
        } else {
          line += " With only " + rem + " left this term the target is <strong>no longer reachable</strong> — attending every remaining class finishes at " +
            fmt(r.bestFinal, 2) + "%. Talk to your department now about condonation or medical leave, not after results.";
        }
      }
      cards.push('<div class="stat"><b>' + esc(name) + ": " + fmt(r.pct, 2) + "%</b><span>" +
        a + " of " + h + " attended. " + line + "</span></div>");
    });
    var head = "";
    if (valid) {
      var overall = totA / totH * 100;
      head = '<p class="big">' + fmt(overall, 2) + "% overall</p><p>" + totA + " of " + totH +
        " classes across " + valid + " subject" + (valid === 1 ? "" : "s") + ". " +
        (below ? "<strong>" + below + " subject" + (below === 1 ? " is" : "s are") + " below your " +
          fmt(target, target % 1 ? 1 : 0) + "% target</strong> — most institutions judge each subject separately, so the overall figure does not rescue a short subject."
          : "Every subject is at or above your target.") + "</p>";
    }
    out.innerHTML = head + '<div class="result-grid">' + cards.join("") + "</div>" +
      '<p class="small">Saved in your browser only — reopen this page and your subjects are still here. Nothing is uploaded.</p>';
  }
  document.getElementById("add-subject").addEventListener("click", function () {
    subjects.push({ name: "", attended: "", held: "", remaining: "", perWeek: "" });
    render(); calc();
    var last = rowsEl.querySelectorAll('input[data-k="name"]');
    if (last.length) last[last.length - 1].focus();
  });
  document.getElementById("clear-subjects").addEventListener("click", function () {
    subjects = [{ name: "", attended: "", held: "", remaining: "", perWeek: "" }];
    try { localStorage.removeItem(KEY); } catch (e) {}
    render(); calc();
  });
  targetEl.addEventListener("input", calc);
  render(); calc();
})();
