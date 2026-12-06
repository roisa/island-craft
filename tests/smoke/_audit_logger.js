(() => {
  const log = window.__log = []; const t0 = performance.now();
  const T = () => { const G = window.__game; const ps = G && G.stats && G.stats.play ? G.stats.play.sec.toFixed(0) : '-'; return ((performance.now() - t0) / 1000).toFixed(1) + 's/play' + ps; };
  const op = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { try { const s = this.currentSrc || this.src || ''; if (/voice\//.test(s)) log.push([T(), 'VOICE', s.split('/').pop()]); } catch {} return op.call(this); };
  if (window.speechSynthesis) { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { log.push([T(), 'TTS(no clip)', u.text.slice(0, 90)]); try { sp(u); } catch {} }; }
  const prev = {};
  const vis = el => el && !el.classList.contains('hidden') && getComputedStyle(el).display !== 'none' && el.offsetParent !== null;
  setInterval(() => {
    const cur = {};
    const b = document.querySelector('#bubble'); if (b && b.classList.contains('on')) cur.SAY = document.querySelector('#bubbleTxt')?.textContent;
    const to = document.querySelector('#toast'); if (to && to.classList.contains('on')) cur.TOAST = to.textContent;
    const tu = document.querySelector('#tut'); if (vis(tu)) cur.TUT = tu.innerText.replace(/\s+/g, ' ');
    const w = document.querySelector('#wordCard'); if (vis(w)) cur.WORD = w.innerText.replace(/\s+/g, ' ');
    const dz = document.querySelector('#dzikir'); if (vis(dz)) cur.DZIKIR = dz.innerText.replace(/\s+/g, ' ');
    const ph = document.querySelector('#phraseCard'); if (vis(ph)) cur.PHRASE = ph.innerText.replace(/\s+/g, ' ');
    const am = document.querySelector('.amalChip'); if (am) cur.AMAL = am.innerText.replace(/\s+/g, ' ');
    const vs = [...document.querySelectorAll('.veil.on')]; if (vs.length) cur.MODAL = vs.map(v => v.innerText.replace(/\s+/g, ' ').slice(0, 150)).join(' || ');
    for (const k of new Set([...Object.keys(cur), ...Object.keys(prev)])) if (cur[k] !== prev[k] && cur[k]) log.push([T(), k, cur[k].slice(0, 230)]);
    for (const k of Object.keys(prev)) delete prev[k]; Object.assign(prev, cur);
  }, 250);
})();
