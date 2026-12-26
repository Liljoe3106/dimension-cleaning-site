/* Preselect a service from ?service= without changing quote calculation. */
(function () {
  function param(name) {
    var m = new RegExp('[?&]' + name + '=([a-z0-9-]{1,40})(?:&|$)', 'i').exec(window.location.search || '');
    return m ? m[1].toLowerCase() : '';
  }
  function tick(id) {
    var el = document.getElementById(id);
    if (!el || el.checked) return;
    el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function note(text, beforeId) {
    if (document.getElementById('funnel-preselect-note')) return;
    var p = document.createElement('p');
    p.id = 'funnel-preselect-note';
    p.className = 'quote-helper';
    p.textContent = text;
    var block = document.getElementById(beforeId);
    var label = block && block.closest ? block.closest('label') : null;
    var anchor = label || block;
    var parent = anchor && anchor.parentNode;
    if (parent) parent.insertBefore(p, anchor);
  }
  function apply() {
    var service = param('service');
    if (!service) return;
    if (service === 'gutter' || service === 'gutters') tick('svc-gutter');
    else if (service === 'care' || service === 'care-plan') tick('svc-care');
    else if (service === 'fascias' || service === 'soffits') tick('svc-fascias');
    else if (service === 'roof') tick('svc-roof');
    else if (service === 'drive' || service === 'drive-patio') {
      note('Drive and patio: pick the surface below. Leave the size blank if you want it measured on site. The guide price is confirmed after measuring.', 'drive-block');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
