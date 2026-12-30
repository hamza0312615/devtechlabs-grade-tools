"use strict";
(function () {
  var SIMPLE = [["A", 90], ["B", 80], ["C", 70], ["D", 60], ["F", 0]];
  var PLUSMINUS = [["A+", 97], ["A", 93], ["A-", 90], ["B+", 87], ["B", 83], ["B-", 80],
    ["C+", 77], ["C", 73], ["C-", 70], ["D+", 67], ["D", 63], ["D-", 60], ["F", 0]];
  function letter(pct, scale) {
    for (var i = 0; i < scale.length; i++) if (pct >= scale[i][1]) return scale[i][0];
    return "F";
  }
  function fmt(n, d) {
    return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function mode() {
    var r = document.querySelector('input[name="mode"]:checked');
    return r ? r.value : "wrong";
  }
  function calc() {
    var total = parseFloat(document.getElementById("total").value);
    var count = parseFloat(document.getElementById("count").value);
    var scale = document.getElementById("scale").value === "plusminus" ? PLUSMINUS : SIMPLE;
    var m = mode();
    document.getElementById("count-label").firstChild.textContent =
      m === "wrong" ? "Number wrong" : "Number right";
    var out = document.getElementById("result");
    var chart = document.getElementById("chart");
    if (!(total > 0) || !isFinite(count) || count < 0) {
      out.innerHTML = "<p>Enter a total above zero and a count of zero or more.</p>";
      chart.innerHTML = "";
      return;
    }
    if (count > total) {
      out.innerHTML = "<p>That count is bigger than the total — check whether you meant number " +
        (m === "wrong" ? "right" : "wrong") + ", or whether bonus questions are inflating the count.</p>";
      chart.innerHTML = "";
      return;
    }
    var correct = m === "wrong" ? total - count : count;
    var wrong = total - correct;
    var pct = correct / total * 100;
    var each = 100 / total;
    var budgets = SIMPLE.slice(0, 4).map(function (g) {
      return { letter: g[0], floor: g[1], maxMiss: Math.floor(total * (1 - g[1] / 100) + 1e-9) };
    });
    var next = null;
    for (var i = scale.length - 1; i >= 0; i--) {
      if (scale[i][1] > pct) { next = scale[i]; break; }
    }
    var nextText = "";
    if (next) {
      var needCorrect = Math.ceil(next[1] / 100 * total - 1e-9);
      var more = needCorrect - correct;
      nextText = more > 0
        ? " The next grade up (" + next[0] + ", " + next[1] + "%) needed " + fmt(more, more % 1 ? 1 : 0) +
          " more correct — " + fmt(needCorrect, 0) + " of " + fmt(total, 0) + "."
        : "";
    }
    out.innerHTML =
      "<p class=\"big\">" + fmt(pct, 2) + "% — " + letter(pct, scale) + "</p>" +
      "<p>" + fmt(correct, correct % 1 ? 1 : 0) + " of " + fmt(total, 0) + " correct (" +
      fmt(wrong, wrong % 1 ? 1 : 0) + " wrong). Each question is worth " + fmt(each, 2) +
      " percentage points." + nextText + "</p>" +
      "<div class=\"result-grid\">" + budgets.map(function (b) {
        var spare = b.maxMiss - wrong;
        return "<div class=\"stat\"><b>" + b.maxMiss + " misses</b><span>at most for " + b.letter +
          " (" + b.floor + "%) — " + (spare >= 0 ? fmt(spare, spare % 1 ? 1 : 0) + " to spare" :
          fmt(-spare, (-spare) % 1 ? 1 : 0) + " over") + "</span></div>";
      }).join("") + "</div>";
    if (total <= 200 && total % 1 === 0) {
      var rows = "";
      for (var w = 0; w <= total; w++) {
        var p = (total - w) / total * 100;
        rows += "<tr" + (w === wrong ? " style=\"font-weight:800;background:#fffbeb\"" : "") +
          "><td class=\"num\">" + w + "</td><td class=\"num\">" + (total - w) + " / " + total +
          "</td><td class=\"num\">" + fmt(p, 1) + "%</td><td>" + letter(p, scale) + "</td></tr>";
      }
      chart.innerHTML = "<h3>Grading chart for " + fmt(total, 0) + " questions</h3>" +
        "<div class=\"tablewrap\"><table><thead><tr><th class=\"num\">Wrong</th><th class=\"num\">Score</th>" +
        "<th class=\"num\">Percent</th><th>Letter</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
    } else {
      chart.innerHTML = "<p class=\"small\">Grading chart is shown for whole-number totals up to 200; " +
        "your percent and miss budget above are exact for any total.</p>";
    }
  }
  ["total", "count", "scale"].forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener("input", calc);
    el.addEventListener("change", calc);
  });
  document.querySelectorAll('input[name="mode"]').forEach(function (r) {
    r.addEventListener("change", calc);
  });
  calc();
})();
