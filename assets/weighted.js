// Weighted grade calculator — pure maths first (node-testable), DOM wiring below.
function weightedGrade(rows) {
  var wSum = 0, pts = 0;
  rows.forEach(function (r) {
    if (isFinite(r.score) && isFinite(r.weight) && r.weight > 0) { wSum += r.weight; pts += r.score * r.weight / 100; }
  });
  return { weightTotal: wSum, points: pts,
           grade: wSum > 0 ? pts / wSum * 100 : NaN,
           best: wSum < 100 ? pts + (100 - wSum) : NaN,
           worst: wSum < 100 ? pts : NaN };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { weightedGrade };
if (typeof document !== 'undefined') (function () {
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n, d) { return isFinite(n) ? n.toFixed(d == null ? 1 : d).replace(/\.0$/, '') : '—'; };
  function letterFor(p) { return p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F'; }
  var defaults = [['Homework', 90, 20], ['Quizzes', 80, 30], ['Exams', 85, 50]];
  function addRow(name, score, weight) {
    var div = document.createElement('div'); div.className = 'rowcard';
    div.innerHTML = '<div class="rowgrid">' +
      '<div class="field"><label>Category</label><input type="text" class="r-name" value="' + (name || '') + '" placeholder="e.g. Homework"></div>' +
      '<div class="field"><label>Score (%)</label><input type="number" class="r-score" inputmode="decimal" min="0" max="150" step="any" value="' + (score == null ? '' : score) + '"></div>' +
      '<div class="field"><label>Weight (%)</label><input type="number" class="r-weight" inputmode="decimal" min="0" max="100" step="any" value="' + (weight == null ? '' : weight) + '"></div>' +
      '<button type="button" class="remove">Remove</button></div>';
    div.querySelector('.remove').addEventListener('click', function () { div.remove(); calc(); });
    div.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', calc); });
    $('rows').appendChild(div);
  }
  function readRows() {
    return Array.prototype.map.call(document.querySelectorAll('#rows .rowcard'), function (d) {
      return { name: d.querySelector('.r-name').value.trim() || 'Category',
               score: parseFloat(d.querySelector('.r-score').value),
               weight: parseFloat(d.querySelector('.r-weight').value) };
    });
  }
  function calc() {
    var rows = readRows(), r = weightedGrade(rows);
    if (!isFinite(r.grade)) { $('result').innerHTML = '<p>Add at least one category with a score and a weight.</p>'; return; }
    var warn = '';
    if (Math.abs(r.weightTotal - 100) > 0.01) {
      warn = r.weightTotal < 100
        ? '<div class="state warn">Weights add up to ' + fmt(r.weightTotal) + '%, so ' + fmt(100 - r.weightTotal) + '% of the course is still to come. The grade below is your standing on the work done so far.</div>'
        : '<div class="state warn">Weights add up to ' + fmt(r.weightTotal) + '% — over 100%. Check your syllabus; the grade below is normalised to the weights entered.</div>';
    }
    var table = rows.filter(function (x) { return isFinite(x.score) && isFinite(x.weight); }).map(function (x) {
      return '<tr><td>' + x.name.replace(/</g, '&lt;') + '</td><td class="num">' + fmt(x.score) + '%</td><td class="num">' + fmt(x.weight) + '%</td><td class="num">' + fmt(x.score * x.weight / 100, 2) + '</td></tr>';
    }).join('');
    var range = isFinite(r.best)
      ? '<div class="stat"><b>' + fmt(r.best) + '%</b><span>best finish — 100% on everything left</span></div>' +
        '<div class="stat"><b>' + fmt(r.worst) + '%</b><span>worst finish — 0% on everything left</span></div>' : '';
    $('result').innerHTML =
      '<p class="big">Current grade: ' + fmt(r.grade, 2).replace(/0$/, '') + '% (' + letterFor(r.grade) + ')</p>' + warn +
      '<div class="result-grid">' +
      '<div class="stat"><b>' + fmt(r.points, 2) + ' pts</b><span>points earned toward the final grade</span></div>' +
      '<div class="stat"><b>' + fmt(r.weightTotal) + '%</b><span>total weight entered</span></div>' + range + '</div>' +
      '<h3>Contribution table</h3><div class="tablewrap"><table><thead><tr><th>Category</th><th class="num">Score</th><th class="num">Weight</th><th class="num">Points contributed</th></tr></thead><tbody>' + table + '</tbody></table></div>' +
      '<p class="small">Points contributed = score × weight ÷ 100. Add the contributions and divide by the total weight to check the grade yourself.</p>';
  }
  $('add-row').addEventListener('click', function () { addRow('', '', ''); });
  defaults.forEach(function (d) { addRow(d[0], d[1], d[2]); });
  calc();
})();
