"use strict";
/* GPA goal planner maths — pure functions, Node-testable.
   Cumulative GPA is credit-weighted: quality points = GPA x credits.
   Required semester GPA for target t after n new credits:
     req = (t*(c+n) - g*c) / n
   Semesters k at pace a (n credits each) to reach t:
     (g*c + a*n*k) >= t*(c+n*k)  =>  k >= c*(t-g) / (n*(a-t)), needs a > t. */
var GpaGoal = {
  required: function (g, c, t, n) { return (t * (c + n) - g * c) / n; },
  after: function (g, c, a, n) { return (g * c + a * n) / (c + n); },
  semesters: function (g, c, t, n, a) {
    if (g >= t) return 0;
    if (!(a > t)) return Infinity;
    return Math.ceil(c * (t - g) / (n * (a - t)) - 1e-9);
  },
  creditsAtPace: function (g, c, t, a) {
    if (g >= t) return 0;
    if (!(a > t)) return Infinity;
    return Math.ceil(c * (t - g) / (a - t) - 1e-9);
  }
};
if (typeof module !== "undefined") module.exports = GpaGoal;
if (typeof document !== "undefined") (function () {
  var ids = ["cur-gpa", "cur-credits", "target-gpa", "next-credits", "pace-gpa", "scale-max"];
  function fmt(x, d) { return x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function val(id) { return parseFloat(document.getElementById(id).value); }
  function save() {
    try { var o = {}; ids.forEach(function (id) { o[id] = document.getElementById(id).value; });
      localStorage.setItem("dtl-gpa-goal", JSON.stringify(o)); } catch (e) {}
  }
  function calc() {
    save();
    var g = val("cur-gpa"), c = val("cur-credits"), t = val("target-gpa"),
        n = val("next-credits"), a = val("pace-gpa"), max = val("scale-max") || 4.0;
    var out = document.getElementById("result"), tbl = document.getElementById("scenarios");
    if (!(g >= 0) || !(c > 0) || !(t > 0) || !(n > 0) || !(a >= 0)) {
      out.innerHTML = "<p>Enter your current GPA, completed credits, target GPA, credits next semester and a realistic semester GPA.</p>";
      tbl.innerHTML = ""; return;
    }
    var req = GpaGoal.required(g, c, t, n);
    var html = "";
    if (g >= t) {
      html += "<p class=\"big\">Already there — " + fmt(g, 2) + " ≥ " + fmt(t, 2) + "</p>" +
        "<p>Your current GPA already meets the target. To stay at or above " + fmt(t, 2) +
        " after " + fmt(n, 0) + " more credits you need a semester GPA of at least <strong>" +
        fmt(Math.max(req, 0), 2) + "</strong>.</p>";
    } else if (req <= max) {
      html += "<p class=\"big\">You need a " + fmt(req, 2) + " semester GPA</p>" +
        "<p>That is reachable in one semester of " + fmt(n, 0) + " credits on a " + fmt(max, 1) +
        " scale: (" + fmt(t, 2) + " × " + fmt(c + n, 0) + " − " + fmt(g, 2) + " × " + fmt(c, 0) +
        ") ÷ " + fmt(n, 0) + " = " + fmt(req, 2) + ".</p>";
    } else {
      var best = GpaGoal.after(g, c, max, n);
      html += "<p class=\"big\">Not in one semester — you would need " + fmt(req, 2) + "</p>" +
        "<p>That is above the " + fmt(max, 1) + " maximum, so no single " + fmt(n, 0) +
        "-credit semester can reach " + fmt(t, 2) + " from " + fmt(g, 2) + " over " + fmt(c, 0) +
        " credits. Even a perfect semester only lifts you to <strong>" + fmt(best, 2) +
        "</strong>. The target is a multi-semester project — see the pace table below.</p>";
    }
    var k = GpaGoal.semesters(g, c, t, n, a);
    if (g < t) {
      if (k === Infinity) {
        html += "<p>At a pace of " + fmt(a, 2) + " per semester you never reach " + fmt(t, 2) +
          ": your average can only climb toward your semester GPA, so the pace itself must be above the target.</p>";
      } else {
        html += "<p>At <strong>" + fmt(a, 2) + " every semester</strong> (" + fmt(n, 0) +
          " credits each) you reach " + fmt(t, 2) + " in <strong>" + k + " semester" +
          (k === 1 ? "" : "s") + "</strong> — about " + fmt(GpaGoal.creditsAtPace(g, c, t, a), 0) +
          " more credits at that pace. After next semester alone you would be at " +
          fmt(GpaGoal.after(g, c, a, n), 2) + ".</p>";
      }
    }
    out.innerHTML = html;
    var rows = [3.0, 3.3, 3.7, max].filter(function (x, i, arr) { return x <= max && arr.indexOf(x) === i; })
      .map(function (p) {
        var kk = GpaGoal.semesters(g, c, t, n, p);
        return "<tr><td>" + fmt(p, 2) + "</td><td class=\"num\">" + fmt(GpaGoal.after(g, c, p, n), 2) +
          "</td><td class=\"num\">" + (g >= t ? "already there" : kk === Infinity ? "never (pace ≤ target)" : kk) + "</td></tr>";
      }).join("");
    tbl.innerHTML = "<div class=\"tablewrap\"><table><thead><tr><th>Semester GPA pace</th>" +
      "<th class=\"num\">Cumulative after next semester</th><th class=\"num\">Semesters to " + fmt(t, 2) +
      "</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
    document.getElementById("copy-plan").onclick = function () {
      var text = "GPA goal plan: current " + fmt(g, 2) + " over " + fmt(c, 0) + " credits, target " +
        fmt(t, 2) + ". Required next-semester GPA (" + fmt(n, 0) + " credits): " + fmt(req, 2) +
        (req > max ? " (not reachable in one semester)" : "") + ". At " + fmt(a, 2) +
        " per semester: " + (k === Infinity ? "never reaches target" : k + " semesters") + ".";
      if (navigator.clipboard) navigator.clipboard.writeText(text);
      this.textContent = "Copied ✓";
      var b = this; setTimeout(function () { b.textContent = "Copy my plan"; }, 1600);
    };
  }
  try {
    var saved = JSON.parse(localStorage.getItem("dtl-gpa-goal") || "null");
    if (saved) ids.forEach(function (id) { if (saved[id]) document.getElementById(id).value = saved[id]; });
  } catch (e) {}
  ids.forEach(function (id) { document.getElementById(id).addEventListener("input", calc); });
  document.getElementById("clear-plan").addEventListener("click", function () {
    try { localStorage.removeItem("dtl-gpa-goal"); } catch (e) {}
    var d = { "cur-gpa": "2.80", "cur-credits": "60", "target-gpa": "3.20", "next-credits": "15", "pace-gpa": "3.70", "scale-max": "4.0" };
    ids.forEach(function (id) { document.getElementById(id).value = d[id]; });
    calc();
  });
  calc();
})();
