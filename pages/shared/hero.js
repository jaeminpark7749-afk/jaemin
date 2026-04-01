/* ========================================================
   hero.js  — 이미지 슬라이더 모듈
   - 드래그: 슬라이드 팔로우 + snap (무한 루프)
   - 자동재생: fade 전환
   - 도트: fade 전환
   사용: <div id="module-hero"></div>
   ======================================================== */
(function () {

  var SLIDE_TEXTS = [
    {
      title: 'GOOD CHOICE OF MAIN TRADERS',
      desc: '고객 행복 가치를 추구하고 수준 높은 서비스 제공을 위해 노력하는 기업'
    },
    {
      title: 'WHY US',
      sub: 'Broaden Your<br>Investment Horizons',
      subSize: 36,
      mobileSubSize: 24,
      desc: '전문성을 바탕으로 한 도전과 혁신으로 금융업의 새로운 이정표를 제시합니다.'
    },
    {
      title: 'OUR PRODUCT',
      sub: 'Find Valuable<br>Opportunities',
      subSize: 36,
      mobileSubSize: 24,
      desc: '가치있는 투자기회를 찾아 고객의 믿음에 만족스러운 성과로 보답하겠습니다.'
    }
  ];

  /* 무한루프용: 앞뒤에 clone 슬라이드 포함 — [clone3, 1, 2, 3, clone1]
     실제 DOM 순서:  slide-3(clone) | slide-1 | slide-2 | slide-3 | slide-1(clone)
     인덱스:              0             1         2         3           4
     cur는 항상 1~3 사이를 가리킴 (실제 슬라이드 idx = 1,2,3) */

  function renderHero() {
    return '' +
      '<section id="hero">' +
      '  <div class="slide-track">' +
      '    <div class="slide slide-3 slide-clone-prev"></div>' +
      '    <div class="slide slide-1"></div>' +
      '    <div class="slide slide-2"></div>' +
      '    <div class="slide slide-3"></div>' +
      '    <div class="slide slide-1 slide-clone-next"></div>' +
      '  </div>' +
      '  <div class="hero-body">' +
      '    <h1></h1>' +
      '    <p class="hero-sub"></p>' +
      '    <p class="hero-desc"></p>' +
      '  </div>' +
      '  <div class="slide-dots">' +
      '    <button class="slide-dot active" data-n="0" type="button"></button>' +
      '    <button class="slide-dot" data-n="1" type="button"></button>' +
      '    <button class="slide-dot" data-n="2" type="button"></button>' +
      '  </div>' +
      '</section>';
  }

  function initHero() {
    var el = document.getElementById('module-hero');
    if (!el) return;

    el.innerHTML = renderHero();

    var section    = el.querySelector('#hero');
    var track      = el.querySelector('.slide-track');
    var dots       = el.querySelectorAll('.slide-dot');
    var heroTitle  = el.querySelector('.hero-body h1');
    var heroSub    = el.querySelector('.hero-body .hero-sub');
    var heroDesc   = el.querySelector('.hero-body .hero-desc');
    var TOTAL      = 5;   /* clone포함 총 슬라이드 수 */
    var COUNT      = 3;   /* 실제 슬라이드 수 */

    /* cur: 1~3 (실제 슬라이드 위치) */
    var cur        = 1;
    var autoTimer  = null;
    var isFading   = false;

    /* ─── 헤더 스크롤 상태 ─── */
    function syncHeaderState() {
      if (window.scrollY > 10) document.body.classList.add('header-scrolled');
      else                     document.body.classList.remove('header-scrolled');
    }
    window.addEventListener('scroll', syncHeaderState, { passive: true });
    syncHeaderState();

    /* ─── 텍스트 동기화 ─── */
    function syncText(idx) {
      /* idx: 0~2 */
      var d = SLIDE_TEXTS[idx] || SLIDE_TEXTS[0];
      var isMobile = window.matchMedia('(max-width: 768px)').matches;
      var subSize = isMobile ? (d.mobileSubSize || d.subSize || 24) : (d.subSize || 43);
      var descSize = isMobile ? (d.mobileDescSize || d.descSize || 13) : (d.descSize || 16);
      heroTitle.textContent   = d.title || '';
      heroSub.innerHTML       = d.sub   || '';
      heroSub.style.display   = d.sub   ? '' : 'none';
      heroSub.style.fontSize  = subSize + 'px';
      heroDesc.textContent    = d.desc  || '';
      heroDesc.style.fontSize = descSize + 'px';
    }

    function dotIdx(trackPos) {
      /* trackPos 1~3 → dot 0~2 */
      return trackPos - 1;
    }

    function activateDot(trackPos) {
      dots.forEach(function(d) { d.classList.remove('active'); });
      var d = dots[dotIdx(trackPos)];
      if (d) d.classList.add('active');
    }

    /* ─── 슬라이드 이동 (드래그/도트용) ─── */
    function snapTo(pos, animate) {
      track.style.transition = animate
        ? 'transform 0.42s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        : 'none';
      track.style.transform = 'translateX(' + (-(pos * 100 / TOTAL)) + '%)';
    }

    /* clone 경계에서 순간이동 (무한루프) */
    function onTransitionEnd() {
      if (cur === 0) {        /* clone-prev → 실제 3 */
        cur = COUNT;
        snapTo(cur, false);
      } else if (cur === 4) { /* clone-next → 실제 1 */
        cur = 1;
        snapTo(cur, false);
      }
    }
    track.addEventListener('transitionend', onTransitionEnd);

    /* ─── FADE 전환 (자동재생 전용) ─── */
    function fadeToNext(nextPos) {
      if (isFading) return;
      isFading = true;

      var nextReal = ((nextPos - 1 + COUNT) % COUNT); /* 0~2 */
      var slides   = track.querySelectorAll('.slide');
      var nextSlide = slides[nextPos]; /* clone 포함 1~3 위치 */

      /* 다음 슬라이드를 current 위에 투명하게 올리고 fade-in */
      var overlay = document.createElement('div');
      overlay.style.cssText = [
        'position:absolute', 'inset:0', 'z-index:2',
        'opacity:0',
        'transition:opacity 0.9s ease',
        'background-size:cover',
        'background-position:center'
      ].join(';');

      /* 배경 복사 */
      var computed = window.getComputedStyle(nextSlide);
      overlay.style.backgroundImage    = computed.backgroundImage;
      overlay.style.backgroundSize     = computed.backgroundSize;
      overlay.style.backgroundPosition = computed.backgroundPosition;
      overlay.style.backgroundRepeat   = computed.backgroundRepeat;
      section.appendChild(overlay);

      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          overlay.style.opacity = '1';
          /* 페이드 절반 지점(450ms)에 텍스트·도트 동기화 — 이미지와 함께 자연스럽게 전환 */
          setTimeout(function() {
            var realPos = nextPos;
            if (realPos >= TOTAL) realPos = 1;
            if (realPos <= 0)    realPos = COUNT;
            syncText(dotIdx(realPos));
            activateDot(realPos);
          }, 450);
        });
      });

      overlay.addEventListener('transitionend', function() {
        cur = nextPos;
        if (cur === 4) { cur = 1; }
        if (cur === 0) { cur = COUNT; }
        snapTo(cur, false);
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        isFading = false;
      }, { once: true });
    }

    /* ─── 초기 위치 ─── */
    snapTo(cur, false);
    syncText(0);
    activateDot(1);

    /* ─── 자동재생 (fade) ─── */
    function startAuto() {
      clearInterval(autoTimer);
      autoTimer = setInterval(function() {
        var next = (cur >= COUNT) ? 1 : cur + 1;
        fadeToNext(next);
      }, 5000);
    }
    startAuto();

    /* ─── 도트 클릭 (슬라이드 이동) ─── */
    dots.forEach(function(dot) {
      dot.addEventListener('click', function() {
        var n = Number(dot.dataset.n) + 1; /* dot 0~2 → trackPos 1~3 */
        if (isFading) return;
        cur = n;
        snapTo(cur, true);
        syncText(dotIdx(cur));
        activateDot(cur);
        startAuto();
      });
    });

    window.addEventListener('resize', function() { syncText(dotIdx(cur)); });

    /* ─── 드래그 (슬라이드 팔로우 + snap, 무한루프) ─── */
    var dragStartX = 0;
    var dragCurX   = 0;
    var isDrag     = false;
    var baseOffPct = 0;
    var slideW     = 0;   /* 슬라이드 한 칸 px */
    var THRESHOLD  = 50;

    var resistFn = function(delta, max) {
      /* 경계 저항: 실제 이동량의 25% */
      return delta > 0 ? Math.min(delta, max) + (delta - Math.min(delta, max)) * 0.25
                       : Math.max(delta, -max) + (delta - Math.max(delta, -max)) * 0.25;
    };

    function startDrag(x) {
      if (isFading) return;
      clearInterval(autoTimer);
      isDrag     = true;
      dragStartX = x;
      dragCurX   = x;
      slideW     = track.offsetWidth / TOTAL;
      baseOffPct = -(cur * 100 / TOTAL);
      track.style.transition = 'none';
      track.style.userSelect = 'none';
      if (track.style.transform === '') snapTo(cur, false);
    }

    function moveDrag(x) {
      if (!isDrag) return;
      dragCurX = x;
      var deltaPx  = x - dragStartX;
      var deltaPct = deltaPx / slideW * (100 / TOTAL);
      var proposed = baseOffPct + deltaPct;
      /* 경계 저항: clone 영역 바깥 */
      var minPct = -((TOTAL - 1) * 100 / TOTAL);  /* -80%: clone-next 너머 */
      var maxPct = 0;                               /* 0%: clone-prev 너머 */
      if (proposed > maxPct)  proposed = (deltaPct - (maxPct - baseOffPct)) * 0.25 + maxPct;
      if (proposed < minPct)  proposed = minPct + (proposed - minPct) * 0.25;
      track.style.transform = 'translateX(' + proposed + '%)';
    }

    function endDrag(x) {
      if (!isDrag) return;
      isDrag = false;
      track.style.userSelect = '';
      var dx = x - dragStartX;
      var destPos = cur;
      if (Math.abs(dx) >= THRESHOLD) {
        destPos = dx < 0 ? cur + 1 : cur - 1;
      }
      /* clone 경계 밖으로는 나가지 않도록 */
      if (destPos < 0)         destPos = 0;
      if (destPos > TOTAL - 1) destPos = TOTAL - 1;
      cur = destPos;
      snapTo(cur, true);   /* clone pos이면 onTransitionEnd가 real pos으로 점프 */
      /* dot·텍스트: real position 기준으로 업데이트 */
      var realPos = cur;
      if (realPos <= 0)      realPos = COUNT;
      if (realPos >= TOTAL)  realPos = 1;
      syncText(dotIdx(realPos));
      activateDot(realPos);
      startAuto();
    }

    section.addEventListener('mousedown',    function(e) { if (e.button !== 0) return; startDrag(e.clientX); e.preventDefault(); });
    window.addEventListener('mousemove',     function(e) { moveDrag(e.clientX); });
    window.addEventListener('mouseup',       function(e) { if (isDrag) endDrag(e.clientX); });
    section.addEventListener('touchstart',   function(e) { startDrag(e.touches[0].clientX); },        { passive: true });
    section.addEventListener('touchmove',    function(e) { if (isDrag) moveDrag(e.touches[0].clientX); }, { passive: true });
    section.addEventListener('touchend',     function(e) { endDrag(e.changedTouches[0].clientX); },   { passive: true });

    /* 클릭이 드래그로 처리되는 것 방지 */
    section.addEventListener('click', function(e) {
      if (Math.abs(dragCurX - dragStartX) > 5) e.stopPropagation();
    }, true);

    window.__MRZ_HERO_ACTIVE = true;
  }

  initHero();
})();
