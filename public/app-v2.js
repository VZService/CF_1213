(function () {
  const hero = document.getElementById('hero');
  const heroVideo = document.getElementById('heroVideo');
  const heroContent = document.getElementById('heroContent');
  const scrollHint = document.getElementById('scrollHint');
  const enterOverlay = document.getElementById('enterOverlay');

  let scrollLocked = false;
  let heroSettled = false;

  function blockTouch(e) {
    if (scrollLocked) e.preventDefault();
  }

  function lockScroll() {
    scrollLocked = true;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.addEventListener('touchmove', blockTouch, { passive: false });
    window.addEventListener('wheel', blockWheel, { passive: false });
  }

  function blockWheel(e) {
    if (scrollLocked) e.preventDefault();
  }

  function unlockScroll() {
    scrollLocked = false;
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    window.removeEventListener('touchmove', blockTouch, { passive: false });
    window.removeEventListener('wheel', blockWheel, { passive: false });
  }

  function settleHero() {
    if (heroSettled) return;
    heroSettled = true;
    try {
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
    } catch (e) {}
    hero.classList.add('settled');
    heroContent.hidden = false;
    scrollHint.hidden = false;
    enterOverlay.hidden = true;
    unlockScroll();
    window.scrollTo(0, 0);
  }

  function requestFullscreen() {
    const el = heroVideo;
    try {
      if (el.webkitEnterFullscreen) el.webkitEnterFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch(function () {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    } catch (e) {}
  }

  if (heroVideo) {
    lockScroll();
    heroVideo.addEventListener('ended', settleHero);
    heroVideo.addEventListener('error', settleHero);
    heroVideo.addEventListener('timeupdate', function () {
      if (heroVideo.duration && heroVideo.currentTime >= heroVideo.duration - 0.25) settleHero();
    });
    heroVideo.addEventListener('webkitendfullscreen', settleHero);
    enterOverlay.addEventListener('click', function () {
      heroVideo.muted = false;
      heroVideo.currentTime = 0;
      enterOverlay.hidden = true;
      requestFullscreen();
      const p = heroVideo.play();
      if (p && p.catch) p.catch(function () { settleHero(); });
    });
    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement && heroVideo.ended) settleHero();
    });
  }

  const form = document.getElementById('messageForm');
  const input = document.getElementById('messageInput');
  const counter = document.getElementById('charCount');
  const status = document.getElementById('statusLine');
  const btn = document.getElementById('submitBtn');

  function setStatus(text, isError) {
    status.textContent = text || '';
    status.classList.toggle('error', !!isError);
  }

  input.addEventListener('input', function () {
    counter.textContent = String(input.value.length);
    if (status.textContent) setStatus('');
  });

  let allowed = true;
  fetch('/api/status')
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d && typeof d.allow_submit === 'boolean') {
        allowed = d.allow_submit;
        if (!allowed) {
          btn.disabled = true;
          input.disabled = true;
          setStatus('当前暂不接受留言，请稍后再来。', true);
        }
      }
    })
    .catch(function () {});

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!allowed) { setStatus('当前暂不接受留言。', true); return; }
    const content = input.value.trim();
    if (!content) { setStatus('请先写下你想说的话。', true); return; }
    if (content.length > 1000) { setStatus('留言不能超过 1000 字。', true); return; }

    btn.disabled = true;
    setStatus('正在寄出……', false);
    fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (res.data.ok) {
          input.value = '';
          counter.textContent = '0';
          setStatus('寄语已寄出。愿逝者安息，愿山河无恙。', false);
        } else {
          setStatus(res.data.error || '提交失败，请稍后重试。', true);
        }
      })
      .catch(function () { setStatus('网络异常，请稍后重试。', true); })
      .finally(function () { btn.disabled = !allowed; });
  });
})();
