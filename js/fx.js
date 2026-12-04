/* Delegated 3D cursor tilt, spring-back physics, glare tracking, and click ripples */
(function () {
  var BTN_SEL = [
    '[data-tg="modes"] button',
    '[data-tg="sw"]',
    '[data-tg="btn"]',
    '.tg-regrow-btn',
    '.tg-preset-btn',
    '.tg-palette-card',
    '.tg-export-primary',
    '.tg-export-secondary',
    '.tg-menu-btn',
    '.tg-menu-item',
    '.tg-effect-btn',
    '.tg-surprise-btn',
    '[data-tg="app"] a'
  ].join(',');

  var GROUP_SEL = [
    '[data-tg="modes"]',
    '[data-tg="pal"]',
    '.tg-preset-grid',
    '.tg-palette-grid',
    '.tg-export-section',
    '[data-tg="pcanvas"]'
  ].join(',');

  var rmQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var hoverNoneQuery = window.matchMedia ? window.matchMedia('(hover: none)') : null;

  var states = new WeakMap();
  var animating = new Set();
  var activeBtn = null;
  var activeGrp = null;
  var pressedBtn = null;
  var rafId = 0;
  var lastTime = 0;

  function reducedMotion() {
    return !!(rmQuery && rmQuery.matches);
  }

  function tiltDisabled(pointerType) {
    if (reducedMotion()) return true;
    if (pointerType && pointerType !== 'mouse') return true;
    if (hoverNoneQuery && hoverNoneQuery.matches) return true;
    return false;
  }

  function getState(el, isGroup) {
    var s = states.get(el);
    if (!s) {
      s = {
        el: el,
        isGroup: isGroup,
        maxDeg: isGroup ? (el.matches('[data-tg="pcanvas"]') ? 5 : 4) : 11,
        lift: isGroup ? 0 : -3,
        hoverScale: isGroup ? 1 : 1.07,
        rx: 0, ry: 0, ty: 0, sc: 1,
        vrx: 0, vry: 0, vty: 0, vsc: 0,
        trx: 0, try: 0, tty: 0, tsc: 1,
        hover: false,
        down: false,
        baseRect: null
      };
      states.set(el, s);
    }
    return s;
  }

  function clearBaseRects() {
    if (activeBtn) getState(activeBtn, false).baseRect = null;
    if (activeGrp) getState(activeGrp, true).baseRect = null;
    animating.forEach(function (el) {
      var s = states.get(el);
      if (s) s.baseRect = null;
    });
  }

  function ensureRect(el, s) {
    if (!s.baseRect) {
      s.baseRect = el.getBoundingClientRect();
    }
    return s.baseRect;
  }

  function applyVars(el, s) {
    var st = el.style;
    st.setProperty('--fx-rx', s.rx.toFixed(2) + 'deg');
    st.setProperty('--fx-ry', s.ry.toFixed(2) + 'deg');
    st.setProperty('--fx-ty', s.ty.toFixed(2) + 'px');
    st.setProperty('--fx-sc', s.sc.toFixed(4));
  }

  function clearVars(el) {
    var st = el.style;
    st.removeProperty('--fx-rx');
    st.removeProperty('--fx-ry');
    st.removeProperty('--fx-ty');
    st.removeProperty('--fx-sc');
    st.removeProperty('--fx-ga');
  }

  function wake(el) {
    animating.add(el);
    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function stepSpring(val, vel, target, stiffness, damping, dt) {
    var force = (target - val) * stiffness;
    vel = (vel + force * dt) * Math.exp(-damping * dt);
    val += vel * dt;
    return [val, vel];
  }

  function tick(now) {
    var dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    animating.forEach(function (el) {
      if (!el.isConnected) {
        animating.delete(el);
        return;
      }
      var s = states.get(el);
      if (!s) {
        animating.delete(el);
        return;
      }

      var stiff = s.down ? 460 : (s.hover ? 360 : 240);
      var damp = s.down ? 28 : (s.hover ? 24 : 18);

      var r1 = stepSpring(s.rx, s.vrx, s.trx, stiff, damp, dt);
      var r2 = stepSpring(s.ry, s.vry, s.try, stiff, damp, dt);
      var r3 = stepSpring(s.ty, s.vty, s.tty, stiff, damp, dt);
      var r4 = stepSpring(s.sc, s.vsc, s.tsc, stiff, damp, dt);

      s.rx = r1[0]; s.vrx = r1[1];
      s.ry = r2[0]; s.vry = r2[1];
      s.ty = r3[0]; s.vty = r3[1];
      s.sc = r4[0]; s.vsc = r4[1];

      applyVars(el, s);

      var settled =
        Math.abs(s.rx - s.trx) < 0.02 && Math.abs(s.vrx) < 0.08 &&
        Math.abs(s.ry - s.try) < 0.02 && Math.abs(s.vry) < 0.08 &&
        Math.abs(s.ty - s.tty) < 0.02 && Math.abs(s.vty) < 0.08 &&
        Math.abs(s.sc - s.tsc) < 0.0005 && Math.abs(s.vsc) < 0.005;

      if (settled) {
        s.rx = s.trx; s.ry = s.try; s.ty = s.tty; s.sc = s.tsc;
        s.vrx = 0; s.vry = 0; s.vty = 0; s.vsc = 0;
        if (!s.hover && !s.down) {
          clearVars(el);
          s.baseRect = null;
        } else {
          applyVars(el, s);
        }
        animating.delete(el);
      }
    });

    if (animating.size > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function updateHoverTarget(el, isGroup, clientX, clientY, scaleTilt) {
    var s = getState(el, isGroup);
    if (!s.hover && Math.abs(s.rx) < 0.05 && Math.abs(s.ry) < 0.05) {
      s.baseRect = null;
    }
    s.hover = true;
    var rect = ensureRect(el, s);
    if (rect.width <= 0 || rect.height <= 0) return;

    var lx = clientX - rect.left;
    var ly = clientY - rect.top;
    var nx = Math.max(-1, Math.min(1, (lx / rect.width) * 2 - 1));
    var ny = Math.max(-1, Math.min(1, (ly / rect.height) * 2 - 1));
    var deg = s.maxDeg * (scaleTilt || 1);

    // Tilt surface normal toward the cursor
    s.trx = -ny * deg;
    s.try = nx * deg;

    if (!s.down) {
      s.tty = s.lift;
      s.tsc = s.hoverScale;
    }

    if (!isGroup) {
      el.style.setProperty('--fx-gx', lx.toFixed(1) + 'px');
      el.style.setProperty('--fx-gy', ly.toFixed(1) + 'px');
      el.style.setProperty('--fx-ga', '1');
    }

    wake(el);
  }

  function leaveEl(el, isGroup) {
    if (!el) return;
    var s = getState(el, isGroup);
    s.hover = false;
    s.trx = 0;
    s.try = 0;
    if (!s.down) {
      s.tty = 0;
      s.tsc = 1;
    }
    if (!isGroup) {
      el.style.setProperty('--fx-ga', '0');
    }
    wake(el);
  }

  function spawnRipple(btn, clientX, clientY) {
    if (reducedMotion()) return;
    var s = getState(btn, false);
    var rect = s.baseRect || btn.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    var hasCoords = clientX !== 0 || clientY !== 0;
    var x = hasCoords ? clientX - rect.left : rect.width / 2;
    var y = hasCoords ? clientY - rect.top : rect.height / 2;
    var size = Math.max(rect.width, rect.height) * 2.2;

    var rip = document.createElement('span');
    rip.className = 'tg-ripple';
    rip.setAttribute('aria-hidden', 'true');
    rip.style.width = size + 'px';
    rip.style.height = size + 'px';
    rip.style.left = x + 'px';
    rip.style.top = y + 'px';

    var removed = false;
    var clean = function () {
      if (removed) return;
      removed = true;
      rip.remove();
    };
    rip.addEventListener('animationend', clean);
    setTimeout(clean, 560);
    btn.appendChild(rip);
  }

  function releasePressed() {
    if (!pressedBtn) return;
    var btn = pressedBtn;
    pressedBtn = null;
    var s = getState(btn, false);
    s.down = false;
    if (s.hover && !tiltDisabled('mouse')) {
      s.tty = s.lift;
      s.tsc = s.hoverScale;
    } else {
      s.tty = 0;
      s.tsc = 1;
    }
    wake(btn);
  }

  document.addEventListener('pointermove', function (e) {
    if (tiltDisabled(e.pointerType)) return;
    var target = e.target && e.target.closest ? e.target : null;
    var btn = target ? target.closest(BTN_SEL) : null;
    if (btn && btn.disabled) btn = null;
    var grp = target ? target.closest(GROUP_SEL) : null;

    if (activeBtn && activeBtn !== btn) {
      leaveEl(activeBtn, false);
    }
    if (activeGrp && activeGrp !== grp) {
      leaveEl(activeGrp, true);
    }

    activeBtn = btn;
    activeGrp = grp;

    if (grp) {
      // Soften group tilt slightly when hovering an inner button so combined tilt stays balanced
      updateHoverTarget(grp, true, e.clientX, e.clientY, btn ? 0.65 : 1);
    }
    if (btn) {
      updateHoverTarget(btn, false, e.clientX, e.clientY, 1);
    }
  }, { passive: true });

  document.addEventListener('pointerdown', function (e) {
    if (e.button && e.button !== 0) return;
    var target = e.target && e.target.closest ? e.target : null;
    var btn = target ? target.closest(BTN_SEL) : null;
    if (!btn || btn.disabled) return;

    if (pressedBtn && pressedBtn !== btn) releasePressed();
    pressedBtn = btn;

    if (!reducedMotion()) {
      var s = getState(btn, false);
      s.down = true;
      s.tty = 1;
      s.tsc = 0.95;
      wake(btn);
    }
    spawnRipple(btn, e.clientX, e.clientY);
  }, { passive: true });

  document.addEventListener('pointerup', releasePressed, { passive: true });
  document.addEventListener('pointercancel', releasePressed, { passive: true });

  document.addEventListener('pointerleave', function () {
    if (activeBtn) { leaveEl(activeBtn, false); activeBtn = null; }
    if (activeGrp) { leaveEl(activeGrp, true); activeGrp = null; }
    releasePressed();
  }, { passive: true });

  window.addEventListener('blur', function () {
    if (activeBtn) { leaveEl(activeBtn, false); activeBtn = null; }
    if (activeGrp) { leaveEl(activeGrp, true); activeGrp = null; }
    releasePressed();
  });

  window.addEventListener('resize', clearBaseRects, { passive: true });
  document.addEventListener('scroll', clearBaseRects, { capture: true, passive: true });
})();
