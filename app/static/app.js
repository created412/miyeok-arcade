// ---- 메인: 시대 칩 필터 ----
const chips = document.getElementById('eraChips');
if (chips) {
  chips.addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    chips.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === b));
    const era = b.dataset.era;
    document.querySelectorAll('.era-section').forEach(s => s.hidden = era && s.dataset.era !== era);
    history.replaceState(null, '', era ? '?era=' + era : '/');
  });
  const q = new URLSearchParams(location.search).get('era');
  if (q) chips.querySelector(`[data-era="${q}"]`)?.click();
}

// ---- 표지 생성 중인 카드 폴링 ----
function pollProcessing() {
  const items = [...document.querySelectorAll('[data-status="processing"]')];
  if (!items.length) return;
  items.forEach(async el => {
    try {
      const g = await (await fetch('/api/games/' + el.dataset.id)).json();
      if (g.status === 'processing') return;
      el.dataset.status = g.status;
      el.classList.remove('processing');
      el.querySelectorAll('img').forEach(img => img.src = `/thumb/${g.id}.jpg?v=${g.thumb_version}&t=${Date.now()}`);
      el.querySelector('.making')?.remove();
      const st = el.querySelector('.status');
      if (st) { st.className = 'status s-' + g.status; st.textContent = g.status === 'ready' ? '준비됨' : '표지 실패'; }
      if (g.error && el.querySelector('.mi-text') && !el.querySelector('.err-inline')) {
        const s = document.createElement('small'); s.className = 'err-inline'; s.textContent = g.error; el.querySelector('.mi-text').append(s);
      }
    } catch {}
  });
  setTimeout(pollProcessing, 3000);
}
pollProcessing();

// ---- 업로드 폼: 시대 자동 추천, 링크/HTML 전환 ----
const form = document.getElementById('uploadForm');
if (form && window.ERAS) {
  const norm = s => (s || '').replace(/\s+/g, '').toLowerCase();
  const title = document.getElementById('fTitle'), desc = document.getElementById('fDesc');
  const sel = document.getElementById('fEra'), hint = document.getElementById('eraHint');
  function suggest() {
    const t = norm(title.value), d = norm(desc.value);
    let best = null, bestScore = 0, total = 0;
    for (const e of ERAS) {
      if (e.id === 'general') continue;
      let s = 0;
      for (const kw of e.keywords) { const k = norm(kw); if (t.includes(k)) s += 3 + k.length * .2; if (d.includes(k)) s += 1 + k.length * .1; }
      total += s; if (s > bestScore) { bestScore = s; best = e; }
    }
    if (!best) { hint.textContent = '제목에 시대·인물 이름을 넣으면 시대를 추천해 드려요.'; hint.style.color = ''; return; }
    const conf = Math.round(bestScore / total * 100);
    hint.innerHTML = `추천 시대: <b style="color:${best.color}">${best.name}</b> (신뢰도 ${conf}%) — 다르면 직접 골라 주세요.`;
    if (sel.value === 'auto') sel.dataset.suggested = best.id;
  }
  title.addEventListener('input', suggest); desc.addEventListener('input', suggest);

  form.querySelectorAll('input[name=kind]').forEach(r => r.addEventListener('change', () => {
    form.querySelectorAll('.kind-pane').forEach(p => p.hidden = p.dataset.kind !== r.value);
    document.getElementById('fUrl').required = r.value === 'link';
  }));
  document.getElementById('fUrl').required = true;
  form.addEventListener('submit', () => {
    const b = document.getElementById('submitBtn'); b.disabled = true; b.textContent = '올리는 중…';
  });
}

// 방금 올린 항목 펼치기
document.querySelector('.manage-item.fresh')?.setAttribute('open', '');
