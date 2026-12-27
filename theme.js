(() => {
  "use strict";
  const root = document.documentElement;
  const KEY = "jd-theme-choice";
  let chosen = "dark";
  try { if (localStorage.getItem(KEY) === "light") chosen = "light"; } catch {}
  root.dataset.theme = chosen;
  let changing = false;
  function setTheme(next) {
    root.dataset.theme = next;
    chosen = next;
    try { localStorage.setItem(KEY, next); } catch {}
    document.querySelectorAll(".theme-toggle").forEach(updateButton);
  }
  function updateButton(button) {
    const label = chosen === "light" ? "Switch to dark theme" : "Switch to light theme";
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
    button.setAttribute("aria-pressed", String(chosen === "light"));
  }
  async function switchTheme(event, button) {
    if (changing) return;
    const next = chosen === "light" ? "dark" : "light";
    const rect = button.getBoundingClientRect();
    const x = event.detail ? event.clientX : rect.left + rect.width / 2;
    const y = event.detail ? event.clientY : rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !document.startViewTransition) {
      setTheme(next);
      return;
    }
    changing = true;
    try {
      const transition = document.startViewTransition(() => setTheme(next));
      await transition.ready;
      root.animate({
        clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"]
      }, {duration:650, easing:"cubic-bezier(.22,.8,.2,1)", pseudoElement:"::view-transition-new(root)"});
      await transition.finished;
    } catch { if (chosen !== next) setTheme(next); }
    finally { changing = false; }
  }
  function install() {
    const host = document.querySelector(".site-header") || document.querySelector(".partner-login-page .top");
    if (!host || host.querySelector(".theme-toggle")) return;
    const button = document.createElement("button");
    button.type = "button";button.className = "theme-toggle";
    button.innerHTML = '<svg class="theme-icon-light" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg><svg class="theme-icon-dark" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 15.3A9 9 0 0 1 8.7 3.2 9.2 9.2 0 1 0 20.8 15.3Z"/></svg>';
    updateButton(button);
    button.addEventListener("click", event => switchTheme(event, button));
    const logout = host.querySelector("#logout");
    if (logout) host.insertBefore(button, logout); else host.appendChild(button);
    // One delegated magnet for actual buttons and CTA links, including dynamically opened dialogs.
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const controls = 'button, .button, .text-link, .nav-cta, .industry-card__link, .partner-entry__action, .auth-back, .media-admin-link, [role="button"]';
    let active = null, motionFrame = 0, pending = null;
    const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
    function clearMagnet() {
      if(active) { active.style.setProperty('--jd-mag-x','0px'); active.style.setProperty('--jd-mag-y','0px'); }
      active = null;
    }
    function moveMagnet(event) {
      if (!fine.matches || reduce.matches || event.pointerType !== 'mouse') { clearMagnet(); return; }
      const el = event.target instanceof Element && event.target.closest(controls);
      if (!el || el.disabled || el.matches('[aria-disabled="true"], [hidden], .hero__motion-toggle, .password-visibility')) { clearMagnet(); return; }
      if (active !== el) { clearMagnet(); active = el; el.classList.add('jd-magnetic'); }
      const b = el.getBoundingClientRect();
      // Correct for its current rendered translation, so repeated movement never chases a moving center.
      const shift = getComputedStyle(el).translate.split(/\s+/).map(Number.parseFloat);
      const dx = event.clientX - b.left - b.width / 2 + (shift[0] || 0);
      const dy = event.clientY - b.top - b.height / 2 + (shift[1] || 0);
      el.style.setProperty('--jd-mag-x',clamp(dx * .23, -9, 9).toFixed(2)+'px');
      el.style.setProperty('--jd-mag-y',clamp(dy * .32, -6, 6).toFixed(2)+'px');
    }
    const portal = document.body.classList.contains('partner-login-page');
    function lightNode(host, className) {
      let node = host.querySelector(':scope > .' + className);
      if (!node) { node = document.createElement('div'); node.className = className; node.setAttribute('aria-hidden','true'); host.append(node); }
      return node;
    }
    const portalLight = portal ? lightNode(document.body, 'jd-portal-spotlight') : null;
    let dialogLight = null;
    function clearLights() { portalLight?.classList.remove('is-active'); dialogLight?.classList.remove('is-active'); }
    function moveLight(event) {
      if (!fine.matches || reduce.matches || event.pointerType !== 'mouse') { clearLights(); return; }
      const dialog = document.querySelector('dialog.partner-entry[open]');
      if (dialog) { dialogLight = lightNode(dialog, 'jd-dialog-spotlight'); const rect = dialog.getBoundingClientRect();
        dialogLight.style.setProperty('--jd-light-x',event.clientX-rect.left+'px'); dialogLight.style.setProperty('--jd-light-y',event.clientY-rect.top+'px'); dialogLight.classList.add('is-active'); }
      else dialogLight?.classList.remove('is-active');
      if(portalLight) { portalLight.style.setProperty('--jd-light-x',event.clientX+'px');portalLight.style.setProperty('--jd-light-y',event.clientY+'px');portalLight.classList.add('is-active'); }
    }
    document.addEventListener('pointermove',event=>{pending=event;if(!motionFrame)motionFrame=requestAnimationFrame(()=>{motionFrame=0;moveMagnet(pending);moveLight(pending);});},{passive:true});
    document.addEventListener('pointerout',event=>{if(!event.relatedTarget){clearMagnet();clearLights();}});
    document.addEventListener('pointercancel',()=>{clearMagnet();clearLights();});
    document.addEventListener('focusout',event=>{if(event.target===active)clearMagnet();});
    window.addEventListener('blur',()=>{clearMagnet();clearLights();});
    reduce.addEventListener('change',()=>{clearMagnet();clearLights();});
    // A passive boundary hint only; native wheel/touch scrolling stays in control.
    if (document.body.classList.contains("partner-login-page")) {
      const last = new WeakMap();
      document.addEventListener("wheel", event => {
        if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) < 3 ||
          matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const list = event.target instanceof Element && event.target.closest("#dashboard .items, #dashboard .partner-review-list, #dashboard #jd-text-cms");
        if (!list || !list.animate || getComputedStyle(list).transform !== "none") return;
        const scrolling = document.scrollingElement;
        const max = scrolling.scrollHeight - scrolling.clientHeight;
        if (max <= 0) return;
        const top = scrolling.scrollTop <= 1 && event.deltaY < 0;
        const bottom = scrolling.scrollTop >= max - 1 && event.deltaY > 0;
        if (!top && !bottom) return;
        const now = performance.now();
        if (now - (last.get(list) || -1000) < 380) return;
        last.set(list, now);
        list.animate([{transform:"translateY(0)"},{transform:"translateY("+(top?5:-5)+"px)",offset:.33},{transform:"translateY(0)"}],
          {duration:340,easing:"cubic-bezier(.22,.8,.2,1)"});
      }, {passive:true});
    }

  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, {once:true});
  else install();
})();