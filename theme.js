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
    // Restrained pointer-only magnet. Inputs are never moved.
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const magnets = [button];
      if (document.body.classList.contains("partner-login-page")) {
        magnets.push(...document.querySelectorAll(".login .submit, .login .login-switch"));
      }
      magnets.forEach(el => {
        el.classList.add("jd-magnetic");
        const reset = () => { el.style.setProperty("--jd-mag-x","0px"); el.style.setProperty("--jd-mag-y","0px"); };
        el.addEventListener("pointermove", event => {
          if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches || el.disabled) { reset(); return; }
          const b = el.getBoundingClientRect();
          el.style.setProperty("--jd-mag-x", Math.max(-3.5, Math.min(3.5,(event.clientX - b.left - b.width/2)*.075)) + "px");
          el.style.setProperty("--jd-mag-y", Math.max(-2.5, Math.min(2.5,(event.clientY - b.top - b.height/2)*.12)) + "px");
        }, {passive:true});
        el.addEventListener("pointerleave", reset);
        el.addEventListener("pointercancel", reset);
        el.addEventListener("blur", reset);
      });
    }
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