(() => {
  const config = window.JD_CONFIG || {};
  const menuToggle = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".primary-nav");
  const header = document.querySelector(".site-header");

  document.querySelector("#current-year").textContent = new Date().getFullYear();

  if (config.siteUrl) {
    try {
      const siteUrl = new URL(config.siteUrl);
      if (siteUrl.protocol !== "https:" || siteUrl.search || siteUrl.hash) {
        throw new Error("The site URL must be an HTTPS URL without a query or fragment.");
      }
      if (!siteUrl.pathname.endsWith("/")) siteUrl.pathname += "/";
      const canonical = document.querySelector('link[rel="canonical"]');
      const page = new URL(canonical.href).pathname.split("/").pop();
      canonical.href = new URL(page, siteUrl).href;
      document.querySelector('meta[property="og:url"]').content = canonical.href;
      document.querySelector('meta[property="og:image"]').content = new URL("assets/brand-board.png", siteUrl).href;
      document.querySelector('meta[name="twitter:image"]').content = new URL("assets/brand-board.png", siteUrl).href;
    } catch (error) {
      console.error("Configure a valid HTTPS site URL.", error);
    }
  }

  const updateHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    navigation.classList.toggle("is-open", !isOpen);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      navigation.classList.remove("is-open");
    }
  });

  const emailLink = document.querySelector(".contact-email");
  if (emailLink && config.contactEmail) {
    emailLink.href = `mailto:${config.contactEmail}`;
    emailLink.textContent = config.contactEmail;
  }

  const phoneLink = document.querySelector(".contact-phone");
  if (phoneLink && config.telephoneNumber) {
    const phone = config.telephoneNumber.replace(/[^\d+]/g, "");
    phoneLink.href = `tel:${phone}`;
    phoneLink.textContent = config.telephoneNumber;
  }

  const whatsappLink = document.querySelector(".contact-whatsapp");
  if (whatsappLink && config.whatsappNumber) {
    const number = config.whatsappNumber.replace(/\D/g, "");
    if (number) {
      whatsappLink.href = `https://wa.me/${number}`;
      whatsappLink.target = "_blank";
      whatsappLink.rel = "noopener noreferrer";
    }
  }

  const socialLinks = config.socialLinks || {};
  let hasSocialLink = false;
  document.querySelectorAll(".social-link").forEach((link) => {
    const url = socialLinks[link.dataset.social];
    if (!url) return;

    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== "https:") return;
      link.href = parsedUrl.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.hidden = false;
      hasSocialLink = true;
    } catch (error) {
      console.error(`Invalid URL configured for ${link.dataset.social}.`, error);
    }
  });
  if (hasSocialLink) document.querySelector(".social-unconfigured").hidden = true;

  const endpointUrl = (action) => {
    const endpoint = new URL(config.formEndpoint);
    endpoint.searchParams.set("action", action);
    return endpoint;
  };

  // A public entry point never handles passwords; secure sign-in stays on the portal origin.
  const partnerStyle = document.createElement("link");
  partnerStyle.rel = "stylesheet";
  partnerStyle.href = "partner-portal.css";
  document.head.append(partnerStyle);
  const partnerScript = document.createElement("script");
  partnerScript.src = "partner-portal.js";
  partnerScript.defer = true;
  document.head.append(partnerScript);

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove("is-pending");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0 });
    revealItems.forEach((item) => {
      if (item.getBoundingClientRect().top >= window.innerHeight) {
        item.classList.add("is-pending");
        observer.observe(item);
      }
    });
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  if (config.mediaAdminUrl || config.formEndpoint) {
    try {
      const imageEndpoint = new URL(config.mediaAdminUrl || config.formEndpoint);
      imageEndpoint.searchParams.set("action", "images");
      if (imageEndpoint.protocol !== "https:") throw new Error("The image catalogue endpoint must use HTTPS.");
      fetch(imageEndpoint.href, { headers: { "Accept": "application/json" } })
        .then((response) => {
          if (!response.ok) throw new Error(`Image catalogue request failed (${response.status}).`);
          return response.json();
        })
        .then((result) => {
          if (!Array.isArray(result.images)) throw new Error("Image catalogue response is invalid.");
          const imageMap = new Map(result.images.filter((image) => image.managed === true).map((image) => [image.image_key, image]));
          document.querySelectorAll("[data-image-key]").forEach((element) => {
            const image = imageMap.get(element.dataset.imageKey);
            if (!image || typeof image.public_url !== "string" || !image.public_url.startsWith("https://")) return;
            if (element instanceof HTMLImageElement) {
              element.src = image.public_url;
              if (image.alt_text) element.alt = image.alt_text;
            } else {
              element.style.backgroundImage = `url("${image.public_url.replace(/["\\\n\r]/g, "")}")`;
            }
          });
        })
        .catch((error) => console.error("Could not load managed website images.", error));
    } catch (error) {
      console.error("Configure a valid HTTPS image catalogue endpoint.", error);
    }
  }
  const contentScript=document.createElement("script");
  contentScript.src="site-content.js";
  document.head.append(contentScript);
})();
