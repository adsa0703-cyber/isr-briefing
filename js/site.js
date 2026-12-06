/* 우주기반 감시정찰 브리핑 — 공통 스크립트 (라이트 리포트 테마) */
(function () {
  'use strict';

  /* ---------- 모바일 메뉴 ---------- */
  var topbar = document.querySelector('.topbar');
  var toggle = document.querySelector('.nav-toggle');
  if (topbar && toggle) {
    toggle.addEventListener('click', function () {
      var open = topbar.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      toggle.textContent = open ? '✕' : '☰';
    });
    topbar.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && topbar.classList.contains('open')) {
        topbar.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        topbar.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = '☰';
      });
    });
  }

  /* ---------- 화면 테마 전환 (라이트/다크) ---------- */
  (function theme() {
    var root = document.documentElement;
    var btn = document.getElementById('theme-toggle');

    function current() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

    function sync(mode) {
      root.setAttribute('data-theme', mode);
      if (!btn) return;
      var dark = mode === 'dark';
      btn.setAttribute('aria-pressed', String(dark));
      btn.setAttribute('aria-label', dark ? '화면 테마 전환: 라이트 모드로 보기' : '화면 테마 전환: 다크 모드로 보기');
      btn.setAttribute('title', dark ? '라이트 모드로 전환' : '다크 모드로 전환');
    }

    sync(current());
    if (!btn) return;

    btn.addEventListener('click', function () {
      var next = current() === 'dark' ? 'light' : 'dark';
      sync(next);
      try { localStorage.setItem('isr-theme', next); } catch (e) { /* 저장이 막힌 환경에서는 이번 화면만 전환 */ }
    });
  })();

  /* ---------- 공용 도우미 ---------- */
  window.ISR = window.ISR || {};

  window.ISR.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  window.ISR.num = function (n, dec) {
    if (n == null) return '—';
    return Number(n).toLocaleString('ko-KR', {
      minimumFractionDigits: dec == null ? 2 : dec,
      maximumFractionDigits: dec == null ? 2 : dec
    });
  };

  window.ISR.sourceLink = function (id, locator) {
    var a = document.createElement('a');
    a.className = 'srclink';
    a.href = 'archive.html?source=' + encodeURIComponent(id);
    a.textContent = id;
    if (locator) {
      a.title = locator;
      a.setAttribute('aria-label', id + ' 출처 열기 — ' + locator);
    } else {
      a.setAttribute('aria-label', id + ' 출처 열기');
    }
    return a;
  };

  /* ---------- 가로 막대: 화면에 들어오면 채움 ---------- */
  var fills = Array.prototype.slice.call(document.querySelectorAll('.hbar-fill[data-w]'));
  if (fills.length) {
    var painted = false;
    var paint = function () {
      if (painted) return;
      var host = fills[0].closest('.hbars') || fills[0];
      var r = host.getBoundingClientRect();
      if (r.top > (window.innerHeight || 800) * 0.95) return;
      painted = true;
      fills.forEach(function (f) { f.style.width = f.getAttribute('data-w') + '%'; });
      window.removeEventListener('scroll', paint);
    };
    window.addEventListener('scroll', paint, { passive: true });
    window.addEventListener('resize', paint);
    paint();
    setTimeout(paint, 400);
  }

  /* ---------- details 열림 시 막대 폭 재계산 ---------- */
  document.querySelectorAll('details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      d.querySelectorAll('.hbar-fill[data-w]').forEach(function (f) {
        f.style.width = f.getAttribute('data-w') + '%';
      });
    });
  });

  /* ---------- 페이지 내 이동(#id) 시 위치 보정 ---------- */
  window.addEventListener('hashchange', function () {
    var id = (location.hash || '').replace('#', '');
    if (!id) return;
    var el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ===================================================================
     2026-12-06 v4 — 읽기 진행 바 · 앵커 바 스크롤스파이 · 스크롤 리빌
     =================================================================== */
  (function reading() {
    var doc = document.documentElement;
    var bar = document.querySelector('.readbar > i');
    var abar = document.querySelector('.anchorbar');
    var links = abar ? Array.prototype.slice.call(abar.querySelectorAll('a[href^="#"]')) : [];
    var items = links.map(function (a) {
      var id = (a.getAttribute('href') || '').replace('#', '');
      var el = id ? document.getElementById(id) : null;
      return el ? { a: a, el: el } : null;
    }).filter(Boolean);
    var current = null;
    var raf = 0;

    function progress() {
      if (!bar) return;
      var max = doc.scrollHeight - doc.clientHeight;
      var y = window.pageYOffset || doc.scrollTop || 0;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      bar.style.width = (p * 100).toFixed(2) + '%';
    }

    function spy() {
      if (!items.length) return;
      var line = abar.getBoundingClientRect().bottom + 10;
      var next = null;
      items.forEach(function (it) {
        if (it.el.getBoundingClientRect().top - line <= 0) next = it;
      });
      // 문서 끝에서는 마지막 영역을 현재 위치로 둠
      if (window.innerHeight + (window.pageYOffset || 0) >= doc.scrollHeight - 8) {
        next = items[items.length - 1];
      }
      if (next === current) return;
      current = next;
      items.forEach(function (it) {
        var on = it === next;
        it.a.classList.toggle('on', on);
        if (on) it.a.setAttribute('aria-current', 'true');
        else it.a.removeAttribute('aria-current');
      });
    }

    function tick() { raf = 0; progress(); spy(); }
    function schedule() { if (!raf) raf = requestAnimationFrame(tick); }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('load', schedule);
    tick();
    setTimeout(schedule, 120);
    setTimeout(schedule, 600);

    /* ---------- 스크롤 리빌(0.35s 페이드업) ---------- */
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;

    var ALLOW = ['slide-head', 'grid', 'tbl-wrap', 'chart-box', 'compare', 'proc', 'recs',
      'firms', 'steps', 'micro', 'stairs', 'pipe', 'htl-scroll', 'gantt', 'verdict',
      'takeaway', 'note', 'callouts', 'stats', 'card', 'pipe-note', 'sum2', 'roles',
      'contrast', 'trendstrip', 'scen', 'plan-actual', 'keyfigs', 'cbar-box', 'panel',
      'linkcards', 'scope-six', 'flow', 'flowd', 'shift'];

    var els = [];
    Array.prototype.forEach.call(document.querySelectorAll('.section > .wrap > *'), function (el) {
      for (var i = 0; i < ALLOW.length; i++) {
        if (el.classList.contains(ALLOW[i])) { els.push(el); return; }
      }
    });
    if (!els.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });

    var vh = window.innerHeight || 800;
    Array.prototype.forEach.call(els, function (el) {
      // 접힌 details 안쪽은 나중에 열릴 때 보이도록 건드리지 않음
      var d = el.closest('details');
      if (d && !d.open) return;
      // 화면 안이거나 이미 지나간 요소는 바로 보이게 함
      if (el.getBoundingClientRect().top < vh) {
        el.classList.add('in');
        return;
      }
      el.classList.add('rv');
      io.observe(el);
    });
    doc.classList.add('js-reveal');

    // 펼친 details 안의 카드도 표시
    Array.prototype.forEach.call(document.querySelectorAll('details'), function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        Array.prototype.forEach.call(d.querySelectorAll('.rv:not(.in)'), function (n) {
          n.classList.add('in');
        });
      });
    });
  })();
})();
