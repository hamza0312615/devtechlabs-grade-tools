// Final grade calculator — pure maths first (node-testable), DOM wiring below.
function requiredScore(current, weight, target) {
  if (!(weight > 0)) return NaN;
  return (target - current * (1 - weight / 100)) / (weight / 100);
}
function finalGrade(current, weight, exam) {
  return current * (1 - weight / 100) + exam * (weight / 100);
}
function pointsRequired(earned, possibleSoFar, finalPoints, targetPct) {
  var total = possibleSoFar + finalPoints;
  var needPoints = targetPct / 100 * total - earned;
  return { total: total, needPoints: needPoints,
           needPct: finalPoints > 0 ? needPoints / finalPoints * 100 : NaN,
           currentPct: possibleSoFar > 0 ? earned / possibleSoFar * 100 : NaN };
}
function letterFor(pct) {
  if (pct >= 90) return 'A'; if (pct >= 80) return 'B';
  if (pct >= 70) return 'C'; if (pct >= 60) return 'D'; return 'F';
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { requiredScore, finalGrade, pointsRequired, letterFor };
}
if (typeof document !== 'undefined') (function () {
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n, d) { return isFinite(n) ? n.toFixed(d == null ? 1 : d).replace(/\.0$/, '') : '—'; };
  var KEY = 'grade-planner-v1';
  function mode() { return document.querySelector('input[name=mode]:checked').value; }
  function read() {
    return { mode: mode(), name: $('classname').value.trim(),
      current: parseFloat($('current').value), weight: parseFloat($('weight').value),
      target: parseFloat($('target').value), questions: parseInt($('questions').value, 10),
      earned: parseFloat($('earned').value), possible: parseFloat($('possible').value),
      finalPoints: parseFloat($('finalpoints').value) };
  }
  function stateHTML(req) {
    if (req <= 0) return '<div class="state good">Already secured: even a 0 on the final keeps you at or above your target. Still show up — some schools require sitting the exam.</div>';
    if (req > 100) return '<div class="state bad">Not reachable on the exam alone: you would need more than 100%. Ask about extra credit, a curve, or dropping a low score — and aim for the best grade still possible below.</div>';
    if (req > 90) return '<div class="state warn">Possible, but tight: this needs a near-perfect final. Plan revision around the highest-weight topics first.</div>';
    return '<div class="state good">Reachable: a solid, realistic final score gets you there.</div>';
  }
  function calc() {
    var v = read(), m = v.mode;
    $('percent-fields').hidden = m !== 'percent';
    $('points-fields').hidden = m !== 'points';
    var req, curPct, weightPct, best, worst, extra = '';
    if (m === 'percent') {
      if (![v.current, v.weight, v.target].every(isFinite) || v.weight <= 0 || v.weight > 100) {
        $('result').innerHTML = '<p>Enter your current grade, the final&rsquo;s weight (1–100%) and your target.</p>'; return;
      }
      curPct = v.current; weightPct = v.weight;
      req = requiredScore(v.current, v.weight, v.target);
      best = finalGrade(v.current, v.weight, 100);
      worst = finalGrade(v.current, v.weight, 0);
    } else {
      if (![v.earned, v.possible, v.finalPoints, v.target].every(isFinite) || v.possible <= 0 || v.finalPoints <= 0) {
        $('result').innerHTML = '<p>Enter points earned, points possible so far, points on the final, and your target.</p>'; return;
      }
      var p = pointsRequired(v.earned, v.possible, v.finalPoints, v.target);
      curPct = p.currentPct; weightPct = v.finalPoints / p.total * 100; req = p.needPct;
      best = (v.earned + v.finalPoints) / p.total * 100;
      worst = v.earned / p.total * 100;
      extra = '<div class="stat"><b>' + fmt(Math.max(p.needPoints, 0)) + ' pts</b><span>points needed on the final (of ' + fmt(v.finalPoints, 0) + ')</span></div>' +
              '<div class="stat"><b>' + fmt(curPct) + '%</b><span>your grade so far (' + fmt(v.earned, 0) + ' / ' + fmt(v.possible, 0) + ')</span></div>';
    }
    var qHTML = '';
    if (isFinite(v.questions) && v.questions > 0 && req > 0 && req <= 100) {
      var needQ = Math.ceil(req / 100 * v.questions);
      qHTML = '<div class="stat"><b>' + needQ + ' / ' + v.questions + '</b><span>questions to answer correctly (you can miss ' + (v.questions - needQ) + ')</span></div>';
    } else if (isFinite(v.questions) && v.questions > 0 && req <= 0) {
      qHTML = '<div class="stat"><b>0 / ' + v.questions + '</b><span>questions needed — target already secured</span></div>';
    }
    var rows = [['A', 90], ['B', 80], ['C', 70], ['D', 60]].map(function (r) {
      var need = requiredScore(curPct, weightPct, r[1]);
      var txt = need <= 0 ? 'Already secured' : need > 100 ? 'Not reachable (' + fmt(need) + '% needed)' : fmt(need) + '%';
      return '<tr><td>' + r[0] + ' (' + r[1] + '%+)</td><td class="num">' + txt + '</td></tr>';
    }).join('');
    $('result').innerHTML =
      '<p class="big">You need ' + (req <= 0 ? '0' : fmt(req)) + '% on the final</p>' +
      '<p>to finish at ' + fmt(v.target) + '% (' + letterFor(v.target) + ') from a current ' + fmt(curPct) + '% with the final worth ' + fmt(weightPct) + '% of the grade.</p>' +
      stateHTML(req) +
      '<div class="result-grid">' + extra + qHTML +
      '<div class="stat"><b>' + fmt(best) + '% (' + letterFor(best) + ')</b><span>best possible — 100% on the final</span></div>' +
      '<div class="stat"><b>' + fmt(worst) + '% (' + letterFor(worst) + ')</b><span>worst possible — 0% on the final</span></div></div>' +
      '<h3>Letter-grade table</h3><div class="tablewrap"><table><thead><tr><th>Final letter</th><th class="num">Score needed on the final</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small">Letter cut-offs use the common 90/80/70/60 scale. Your syllabus may differ, and rounding (for example 89.5 → A) is your teacher&rsquo;s call, not this calculator&rsquo;s.</p>';
  }
  // Saved multi-class planner (localStorage only — nothing uploaded)
  function loadPlanner() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function savePlanner(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  function renderPlanner() {
    var list = loadPlanner(), el = $('planner-list');
    if (!list.length) { el.innerHTML = '<p class="small">No classes saved yet. Set up a class above, name it, and save it — then repeat for every subject. Your planner stays in this browser.</p>'; return; }
    el.innerHTML = '<ul>' + list.map(function (c, i) {
      var req = c.mode === 'points'
        ? pointsRequired(c.earned, c.possible, c.finalPoints, c.target).needPct
        : requiredScore(c.current, c.weight, c.target);
      var label = req <= 0 ? 'already secured' : req > 100 ? 'not reachable (' + fmt(req) + '% needed)' : 'need ' + fmt(req) + '% on the final';
      return '<li><span><strong>' + c.name.replace(/</g, '&lt;') + '</strong> — target ' + fmt(c.target) + '%: ' + label + '</span>' +
        '<span><button type="button" class="btn secondary small" data-load="' + i + '">Load</button> ' +
        '<button type="button" class="remove" data-del="' + i + '">Remove</button></span></li>';
    }).join('') + '</ul>';
    el.querySelectorAll('[data-load]').forEach(function (b) { b.addEventListener('click', function () {
      var c = loadPlanner()[+b.dataset.load]; if (!c) return;
      document.querySelector('input[name=mode][value=' + c.mode + ']').checked = true;
      $('classname').value = c.name || ''; $('current').value = c.current == null ? '' : c.current; $('weight').value = c.weight == null ? '' : c.weight;
      $('target').value = c.target; $('questions').value = c.questions || '';
      $('earned').value = c.earned == null ? '' : c.earned; $('possible').value = c.possible == null ? '' : c.possible; $('finalpoints').value = c.finalPoints == null ? '' : c.finalPoints;
      calc(); window.scrollTo({ top: 0, behavior: 'smooth' });
    }); });
    el.querySelectorAll('[data-del]').forEach(function (b) { b.addEventListener('click', function () {
      var list2 = loadPlanner(); list2.splice(+b.dataset.del, 1); savePlanner(list2); renderPlanner();
    }); });
  }
  $('save-class').addEventListener('click', function () {
    var v = read();
    if (!v.name) { $('classname').focus(); $('planner-msg').textContent = 'Give the class a name first, then save.'; return; }
    var list = loadPlanner().filter(function (c) { return c.name.toLowerCase() !== v.name.toLowerCase(); });
    list.push(v); savePlanner(list); renderPlanner();
    $('planner-msg').textContent = 'Saved “' + v.name + '” to your planner in this browser.';
  });
  $('clear-planner').addEventListener('click', function () { savePlanner([]); renderPlanner(); $('planner-msg').textContent = 'Saved planner cleared.'; });
  document.querySelectorAll('#final-form input').forEach(function (i) { i.addEventListener('input', calc); i.addEventListener('change', calc); });
  calc(); renderPlanner();
})();
