(function () {
  'use strict';
  if (!('PerformanceObserver' in window)) return;

  const records = [];
  let total = 0;
  let lastPaintTime = performance.now();

  function selectorFor(node) {
    if (!node || node.nodeType !== 1) return '(unknown node)';
    const parts = [];
    let current = node;
    while (current && current.nodeType === 1 && parts.length < 5) {
      let part = current.tagName.toLowerCase();
      if (current.id) {
        part += '#' + current.id;
        parts.unshift(part);
        break;
      }
      if (current.classList && current.classList.length) {
        part += '.' + Array.from(current.classList).slice(0, 3).join('.');
      }
      parts.unshift(part);
      current = current.parentElement;
    }
    return parts.join(' > ');
  }

  const panel = document.createElement('section');
  panel.id = 'cls-diagnostic-panel';
  panel.style.cssText = 'position:fixed;z-index:2147483647;left:8px;right:8px;bottom:8px;max-height:42vh;overflow:auto;background:#171717;color:#fff;border:2px solid #ffcc00;border-radius:8px;padding:10px;font:12px/1.45 monospace;box-shadow:0 2px 18px #0008;contain:content;';
  const heading = document.createElement('div');
  heading.textContent = 'CLS DIAGNOSTIC — এই প্যানেল শুধু পরীক্ষার জন্য';
  heading.style.cssText = 'font-weight:bold;color:#ffdf65;margin-bottom:6px';
  const summary = document.createElement('div');
  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:8px 0';
  const output = document.createElement('pre');
  output.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;margin:0';
  function button(label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.style.cssText = 'padding:7px 10px;border:0;border-radius:5px;background:#ffdf65;color:#111;font-weight:bold';
    el.addEventListener('click', action);
    controls.appendChild(el);
  }
  function render() {
    summary.textContent = 'মোট CLS: ' + total.toFixed(4) + ' | Shift ঘটনা: ' + records.length + ' | সময়: ' + (performance.now()/1000).toFixed(1) + 's';
    output.textContent = records.length ? records.slice(-12).map((r, i) =>
      '#' + (records.length - Math.min(records.length, 12) + i + 1) + '  +' + r.value.toFixed(4) + ' at ' + r.time.toFixed(0) + 'ms' +
      (r.hadRecentInput ? ' (recent input)' : '') + '\n' +
      r.sources.map(s => '  • ' + s.selector + '\n    from ' + s.from + '\n    to   ' + s.to).join('\n')
    ).join('\n\n') : 'এখনো কোনো layout shift ধরা পড়েনি। পেজটি ২০–৩০ সেকেন্ড খোলা রাখুন।';
  }
  button('রিপোর্ট কপি', async function () {
    const data = JSON.stringify({url:location.href,totalCLS:total,records}, null, 2);
    try { await navigator.clipboard.writeText(data); this.textContent='কপি হয়েছে'; }
    catch (_) { output.textContent = data; }
  });
  button('রিপোর্ট ডাউনলোড', function () {
    const blob = new Blob([JSON.stringify({url:location.href,totalCLS:total,records}, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download='madhupur-cls-report.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  button('প্যানেল বন্ধ', function () { panel.remove(); });
  panel.append(heading, summary, controls, output);
  document.body.appendChild(panel);

  try {
    const observer = new PerformanceObserver(function (list) {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) total += entry.value;
        const sources = (entry.sources || []).map(source => {
          const rect = r => r ? [r.x,r.y,r.width,r.height].map(n => Math.round(n*10)/10).join(', ') : 'n/a';
          return {
            selector: selectorFor(source.node),
            from: rect(source.previousRect),
            to: rect(source.currentRect)
          };
        });
        records.push({time:Math.round(entry.startTime),value:entry.value,hadRecentInput:entry.hadRecentInput,sources});
      }
      render();
    });
    observer.observe({type:'layout-shift', buffered:true});
    render();
  } catch (error) {
    output.textContent = 'Layout Shift API পাওয়া যায়নি: ' + error.message;
  }
})();