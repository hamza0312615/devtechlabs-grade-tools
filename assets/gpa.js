// GPA calculator — pure maths first (node-testable), DOM wiring below.
var LETTER_POINTS = { 'A+': 4.0, 'A': 4.0, 'A-': 3.7, 'B+': 3.3, 'B': 3.0, 'B-': 2.7,
                      'C+': 2.3, 'C': 2.0, 'C-': 1.7, 'D+': 1.3, 'D': 1.0, 'D-': 0.7, 'F': 0.0 };
function percentToPoints(p) {
  if (p >= 93) return 4.0; if (p >= 90) return 3.7; if (p >= 87) return 3.3;
  if (p >= 83) return 3.0; if (p >= 80) return 2.7; if (p >= 77) return 2.3;
  if (p >= 73) return 2.0; if (p >= 70) return 1.7; if (p >= 67) return 1.3;
  if (p >= 63) return 1.0; if (p >= 60) return 0.7; return 0.0;
}
function gpaCalc(courses, priorGpa, priorCredits) {
  var credits = 0, points = 0;
  courses.forEach(function (c) {
    if (isFinite(c.credits) && c.credits > 0 && isFinite(c.points)) {
      credits += c.credits; points += c.credits * c.points;
    }
  });
  var sem = credits > 0 ? points / credits : NaN;
  var cum = (isFinite(priorGpa) && isFinite(priorCredits) && priorCredits > 0 && credits > 0)
    ? (priorGpa * priorCredits + points) / (priorCredits + credits) : NaN;
  return { credits: credits, qualityPoints: points, semesterGpa: sem, cumulativeGpa: cum };
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LETTER_POINTS, percentToPoints, gpaCalc };
}
if (typeof document !== 'undefined') (function () {
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n, d) { return isFinite(n) ? n.toFixed(d == null ? 2 : d) : '—'; };
  var letters = Object.keys(LETTER_POINTS);
  function addRow(name, credits, grade) {
    var div = document.createElement('div'); div.className = 'rowcard';
    var opts = letters.map(function (l) {
      return '<option value="' + l + '"' + (l === grade ? ' selected' : '') + '>' + l + ' (' + LETTER_POINTS[l].toFixed(1) + ')</option>';
    }).join('') + '<option value="pct">Percent…</option>';
    div.innerHTML = '<div class="rowgrid gpa">' +
      '<div class="field"><label>Course</label><input type="text" class="r-name" value="' + (name || '') + '" placeholder="e.g. Biology"></div>' +
      '<div class="field"><label>Credits</label><input type="number" class="r-credits" inputmode="decimal" min="0" max="30" step="any" value="' + (credits == null ? '' : credits) + '"></div>' +
      '<div class="field"><label>Grade</label><select class="r-grade">' + opts + '</select></div>' +
      '<div class="field"><label>Percent</label><input type="number" class="r-pct" inputmode="decimal" min="0" max="100" step="any" placeholder="only if Percent" disabled></div>' +
      '<button type="button" class="remove">Remove</button></div>';
    var sel = div.querySelector('.r-grade'), pct = div.querySelector('.r-pct');
    sel.addEventListener('change', function () { pct.disabled = sel.value !== 'pct'; if (!pct.disabled) pct.focus(); calc(); });
    div.querySelector('.remove').addEventListener('click', function () { div.remove(); calc(); });
    div.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', calc); });
    $('rows').appendChild(div);
  }
  function readCourses() {
    return Array.prototype.map.call(document.querySelectorAll('#rows .rowcard'), function (d) {
      var g = d.querySelector('.r-grade').value;
      var pts = g === 'pct' ? percentToPoints(parseFloat(d.querySelector('.r-pct').value)) : LETTER_POINTS[g];
      if (g === 'pct' && !isFinite(parseFloat(d.querySelector('.r-pct').value))) pts = NaN;
      return { name: d.querySelector('.r-name').value.trim() || 'Course',
               credits: parseFloat(d.querySelector('.r-credits').value), points: pts, grade: g };
    });
  }
  function calc() {
    var courses = readCourses();
    var r = gpaCalc(courses, parseFloat($('prior-gpa').value), parseFloat($('prior-credits').value));
    if (!isFinite(r.semesterGpa)) { $('result').innerHTML = '<p>Add at least one course with credits and a grade.</p>'; return; }
    var table = courses.filter(function (c) { return isFinite(c.credits) && isFinite(c.points); }).map(function (c) {
      return '<tr><td>' + c.name.replace(/</g, '&lt;') + '</td><td class="num">' + c.credits + '</td><td class="num">' + c.points.toFixed(1) + '</td><td class="num">' + (c.credits * c.points).toFixed(1) + '</td></tr>';
    }).join('');
    var cum = isFinite(r.cumulativeGpa)
      ? '<div class="stat"><b>' + fmt(r.cumulativeGpa) + '</b><span>projected cumulative GPA</span></div>' : '';
    $('result').innerHTML =
      '<p class="big">Semester GPA: ' + fmt(r.semesterGpa) + '</p>' +
      '<div class="result-grid">' +
      '<div class="stat"><b>' + r.credits + '</b><span>credits this semester</span></div>' +
      '<div class="stat"><b>' + fmt(r.qualityPoints, 1) + '</b><span>quality points earned</span></div>' + cum + '</div>' +
      '<h3>Course breakdown</h3><div class="tablewrap"><table><thead><tr><th>Course</th><th class="num">Credits</th><th class="num">Grade points</th><th class="num">Quality points</th></tr></thead><tbody>' + table + '</tbody></table></div>' +
      '<p class="small">Quality points = credits × grade points. GPA = total quality points ÷ total credits, on the common 4.0 scale. Some schools weight honours/AP courses above 4.0 — check your handbook.</p>';
  }
  $('add-row').addEventListener('click', function () { addRow('', 3, 'A'); });
  ['prior-gpa', 'prior-credits'].forEach(function (id) { $(id).addEventListener('input', calc); });
  addRow('Course 1', 3, 'A'); addRow('Course 2', 4, 'B');
  calc();
})();
