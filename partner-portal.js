(() => {
  const links = [...document.querySelectorAll(".media-admin-link")];
  if (!links.length) return;
  let secureUrl = null;
  try {
    const value = window.JD_CONFIG?.mediaAdminUrl;
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password ||
        !url.pathname.endsWith("/functions/v1/jd-portal")) throw new Error("Invalid portal endpoint");
    url.search = ""; url.hash = "";
    secureUrl = new URL("partner.html", document.baseURI).href;
  } catch {}
  const dialog = document.createElement("dialog");
  dialog.className = "partner-entry";
  dialog.setAttribute("aria-labelledby", "partner-entry-title");
  dialog.innerHTML = '<div class="partner-entry__halo" aria-hidden="true"></div><button type="button" class="partner-entry__close" aria-label="Close">×</button><div class="partner-entry__icon"><img src="assets/jd-portal-brand.png" alt="Johnson Digital"></div><h2 id="partner-entry-title">Partner Portal</h2><p class="partner-entry__description">A private space for authorised partners and the founder.</p><p class="partner-entry__availability" role="status"></p><a class="partner-entry__action" hidden>Open secure sign-in</a><p class="partner-entry__note">New partners request access through their verified account. Only the founder approves access.</p>';
  document.body.append(dialog);
  const action = dialog.querySelector(".partner-entry__action");
  const status = dialog.querySelector(".partner-entry__availability");
  const close = dialog.querySelector(".partner-entry__close");
  if (secureUrl) {
    status.textContent = window.JD_CONFIG?.partnerEnrollmentOnly ? "Founder account setup is ready. Partner access opens after founder verification." : "Continue to the secure email and password sign-in.";
    action.href = secureUrl;
    action.hidden = false;
    if (window.JD_CONFIG?.partnerEnrollmentOnly) action.firstChild.textContent = "Set up founder account ";
  } else {
    status.textContent = "Partner sign-in is not connected yet. No credentials are collected here.";
  }
  let trigger, savedScroll;
  for (const link of links) {
    link.textContent = "Partner Portal";
    link.hidden = false;
    link.href = secureUrl || "#partner-portal";
    link.removeAttribute("target");
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      event.preventDefault(); trigger = link;
      if (!dialog.open) {
        savedScroll = {left:window.scrollX,top:window.scrollY};
        dialog.showModal();
        window.scrollTo({...savedScroll,behavior:"instant"});
        requestAnimationFrame(() => { if(dialog.open && savedScroll) window.scrollTo({...savedScroll,behavior:"instant"}); });
      }
      close.focus({preventScroll:true});
    });
  }
  // A native top-layer dialog makes the page inert. Block only gestures on its backdrop,
  // keeping the original scroll geometry and native scrolling inside short viewports.
  function keepBackgroundStill(event) {
    if (!dialog.open) return;
    const point = event.touches?.[0] || event;
    const rect = dialog.getBoundingClientRect();
    const outside = point.clientX < rect.left || point.clientX > rect.right || point.clientY < rect.top || point.clientY > rect.bottom;
    const noRoom = dialog.scrollHeight <= dialog.clientHeight + 1;
    if ((outside || noRoom) && event.cancelable) event.preventDefault();
  }
  document.addEventListener('wheel', keepBackgroundStill, {capture:true,passive:false});
  document.addEventListener('touchmove', keepBackgroundStill, {capture:true,passive:false});
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => {
    trigger?.focus({preventScroll:true});
    if(savedScroll) window.scrollTo({...savedScroll,behavior:"instant"});
    savedScroll = null;
  });
})();
