(() => {
  const WHATSAPP_NUMBER = "5521998822396";

  const header = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileMenu = document.getElementById("menu-mobile");
  const bookingForm = document.getElementById("whatsapp-booking-form");
  const serviceCheckboxes = Array.from(
    document.querySelectorAll('input[name="service"]')
  );
  const clientNameInput = document.getElementById("client-name");
  const preferredDaySelect = document.getElementById("preferred-day");
  const preferredTimeSelect = document.getElementById("preferred-time");
  const bookingTotalEl = document.getElementById("booking-total");
  const messagePreviewEl = document.getElementById("message-preview");
  const comboTipEl = document.getElementById("combo-tip");
  const applyComboBtn = document.getElementById("apply-combo-btn");
  const addServiceButtons = document.querySelectorAll("[data-add-service]");
  const copyButtons = document.querySelectorAll("[data-copy]");
  const hoursStatusEl = document.getElementById("hours-status");
  const toastEl = document.getElementById("toast");
  const yearEl = document.getElementById("current-year");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Sticky header appearance
  const syncHeaderScroll = () => {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 24);
  };
  syncHeaderScroll();
  window.addEventListener("scroll", syncHeaderScroll, { passive: true });

  // Mobile drawer toggle
  if (menuToggle && mobileMenu) {
    const closeMenu = () => {
      menuToggle.setAttribute("aria-expanded", "false");
      mobileMenu.hidden = true;
    };

    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isExpanded));
      mobileMenu.hidden = isExpanded;
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    });
  }

  // Toast helper
  let toastTimeout;
  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  };

  // Copy to clipboard
  copyButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.getAttribute("data-copy");
      if (!value) return;

      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copiado: ${value}`);
      } catch {
        showToast("Não foi possível copiar automaticamente.");
      }
    });
  });

  // Opening hours badge (08:00 - 20:00)
  if (hoursStatusEl) {
    const now = new Date();
    const hour = now.getHours();
    const isOpen = hour >= 8 && hour < 20;
    hoursStatusEl.textContent = isOpen ? "Aberto agora • até 20:00" : "Horário: 08:00 – 20:00";
    hoursStatusEl.classList.toggle("is-open", isOpen);
  }

  // Format BRL
  const formatBRL = (value) => `R$ ${value}`;

  // Build WhatsApp message and sync summary
  const getSelectedServices = () =>
    serviceCheckboxes
      .filter((cb) => cb.checked)
      .map((cb) => ({
        id: cb.value,
        label: cb.dataset.label || cb.value,
        price: Number(cb.dataset.price || 0),
      }));

  const buildBookingMessage = () => {
    const selected = getSelectedServices();
    const name = clientNameInput?.value.trim() || "";
    const day = preferredDaySelect?.value || "Hoje";
    const time = preferredTimeSelect?.value || "Horário a combinar";

    const servicesText = selected.length
      ? selected.map((item) => `• ${item.label} (${formatBRL(item.price)})`).join("\n")
      : "• Gostaria de consultar os serviços disponíveis";

    const total = selected.reduce((sum, item) => sum + item.price, 0);

    const lines = [
      name
        ? `Olá! Me chamo ${name} e gostaria de agendar na Ferreira Barbearia:`
        : "Olá! Gostaria de agendar um horário na Ferreira Barbearia:",
      "",
      servicesText,
    ];

    if (selected.length > 0) {
      lines.push(`\nTotal estimado: ${formatBRL(total)}`);
    }

    lines.push(`Dia: ${day}`);
    lines.push(`Período/Horário: ${time}`);

    return {
      selected,
      total,
      message: lines.join("\n"),
    };
  };

  const syncBookingUI = () => {
    const { selected, total, message } = buildBookingMessage();
    const selectedIds = new Set(selected.map((s) => s.id));

    if (bookingTotalEl) {
      bookingTotalEl.textContent = selected.length ? formatBRL(total) : "A definir";
    }

    if (messagePreviewEl) {
      messagePreviewEl.textContent = message;
    }

    if (comboTipEl) {
      const hasBothIndividual =
        selectedIds.has("barba") && selectedIds.has("cabelo") && !selectedIds.has("combo");
      comboTipEl.hidden = !hasBothIndividual;
    }
  };

  serviceCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      // If user picks combo, uncheck standalone barba/cabelo to prevent accidental double selection
      if (checkbox.value === "combo" && checkbox.checked) {
        serviceCheckboxes.forEach((other) => {
          if (other.value === "barba" || other.value === "cabelo") {
            other.checked = false;
          }
        });
      }
      if ((checkbox.value === "barba" || checkbox.value === "cabelo") && checkbox.checked) {
        const comboCb = serviceCheckboxes.find((item) => item.value === "combo");
        if (comboCb) comboCb.checked = false;
      }
      syncBookingUI();
    });
  });

  if (applyComboBtn) {
    applyComboBtn.addEventListener("click", () => {
      serviceCheckboxes.forEach((cb) => {
        if (cb.value === "combo") cb.checked = true;
        if (cb.value === "barba" || cb.value === "cabelo") cb.checked = false;
      });
      syncBookingUI();
      showToast("Combo Corte de Cabelo e Barba aplicado (R$ 40)!");
    });
  }

  [clientNameInput, preferredDaySelect, preferredTimeSelect].forEach((field) => {
    field?.addEventListener("input", syncBookingUI);
    field?.addEventListener("change", syncBookingUI);
  });

  // Quick "+ Adicionar ao pedido" from service cards
  addServiceButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-add-service");
      if (!targetId) return;

      const targetCb = serviceCheckboxes.find((cb) => cb.value === targetId);
      if (targetCb) {
        targetCb.checked = true;
        targetCb.dispatchEvent(new Event("change"));
      }

      const bookingSection = document.getElementById("agendamento");
      bookingSection?.scrollIntoView({ behavior: "smooth" });
      showToast("Serviço adicionado ao seu agendamento.");
    });
  });

  // Submit opens WhatsApp with pre-filled message
  bookingForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const { message } = buildBookingMessage();
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });

  syncBookingUI();

  // Scroll reveal animation
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }
})();
