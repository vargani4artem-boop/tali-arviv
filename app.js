(() => {
  'use strict';

  const DESTINATION_EMAIL = 'drarviv@medspa-institute.com';
  const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${DESTINATION_EMAIL}`;

  // 1. Optional Analytics Loader (GA4 & Meta Pixel via window.TALI_ANALYTICS_CONFIG)
  const cfg = window.TALI_ANALYTICS_CONFIG || {};
  if (cfg.ga4Id && /^G-[A-Z0-9]+$/i.test(cfg.ga4Id)) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4Id)}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', cfg.ga4Id);
  }
  if (cfg.metaPixelId && /^\d+$/.test(cfg.metaPixelId)) {
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', cfg.metaPixelId);
    window.fbq('track', 'PageView');
  }

  function trackEvent(eventName, params = {}) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
    if (typeof window.fbq === 'function') {
      const fbMap = { generate_lead: 'Lead', select_program: 'ViewContent' };
      window.fbq('trackCustom', fbMap[eventName] || eventName, params);
    }
  }

  // 2. Sticky Header Shadow
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 14);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 3. Accessible Mobile Drawer
  const drawer = document.getElementById('mobileDrawer');
  const menuToggle = document.getElementById('menuToggle');
  const setDrawer = (open) => {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    if (menuToggle) menuToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (menuToggle) {
    menuToggle.addEventListener('click', () => setDrawer(!drawer.classList.contains('is-open')));
  }
  document.querySelectorAll('[data-drawer-close]').forEach((el) => {
    el.addEventListener('click', () => setDrawer(false));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
      setDrawer(false);
    }
  });

  // 4. Lazy Click-to-Play YouTube Facade
  document.querySelectorAll('.video-player[data-yt-id]').forEach((player) => {
    const btn = player.querySelector('.video-play-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const id = player.getAttribute('data-yt-id');
      const title = player.getAttribute('data-yt-title') || 'Video interview with Dr. Tali Arviv, MD';
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
      iframe.title = title;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      player.innerHTML = '';
      player.appendChild(iframe);
      trackEvent('video_play', { video_id: id, video_title: title });
    });
  });

  // 5. Role & Program Pre-selection Sync
  const form = document.getElementById('trainingForm');
  const roleRadios = document.querySelectorAll('input[name="role"]');
  const programGroup = document.getElementById('programFieldGroup');
  const programSelect = document.getElementById('leadProgram');
  const ownerNoteBox = document.getElementById('ownerNoteBox');
  const formHeading = document.getElementById('formHeading');
  const formSubcopy = document.getElementById('formSubcopy');
  const submitBtn = document.getElementById('submitBtn');

  function syncRoleUI(roleKey) {
    const isOwner = roleKey === 'owner';
    if (programGroup) programGroup.hidden = isOwner;
    if (ownerNoteBox) ownerNoteBox.hidden = !isOwner;
    if (formHeading) {
      formHeading.textContent = isOwner
        ? 'Express interest in the joint owner program'
        : 'Apply for hands-on training';
    }
    if (formSubcopy) {
      formSubcopy.textContent = isOwner
        ? 'Leave your details to receive early information on the joint program with Dr. Tali Arviv & Dr. Larisa Berdnikova.'
        : 'Leave your details to receive upcoming Tampa & Miami training dates, prerequisites, and next steps.';
    }
    if (submitBtn) {
      submitBtn.textContent = isOwner
        ? 'Request Joint Program Details'
        : 'Request Training Details';
    }
  }

  roleRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (radio.checked) syncRoleUI(radio.dataset.roleKey);
    });
  });

  function selectRole(roleKey) {
    roleRadios.forEach((radio) => {
      if (radio.dataset.roleKey === roleKey) {
        radio.checked = true;
        syncRoleUI(roleKey);
      }
    });
  }

  document.querySelectorAll('[data-select-role]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      selectRole(trigger.getAttribute('data-select-role'));
    });
  });

  document.querySelectorAll('[data-select-program]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const prog = trigger.getAttribute('data-select-program');
      selectRole('provider');
      if (programSelect && prog) {
        programSelect.value = prog;
      }
      trackEvent('select_program', { program_name: prog });
    });
  });

  // 6. US Phone Live Formatting
  const phoneInput = document.getElementById('leadPhone');
  function formatUSPhone(raw) {
    let digits = raw.replace(/\D/g, '');
    if (digits.length > 10 && digits.startsWith('1')) digits = digits.slice(1);
    digits = digits.slice(0, 10);
    if (digits.length === 0) return '';
    if (digits.length <= 3) return `(${digits}`;
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      const formatted = formatUSPhone(phoneInput.value);
      if (formatted) phoneInput.value = formatted;
    });
  }

  // 7. Form Validation & Email Submission (FormSubmit AJAX + Mailto Failsafe)
  const formError = document.getElementById('formError');
  const formSuccess = document.getElementById('formSuccess');
  const successHeading = document.getElementById('successHeading');
  const successBody = document.getElementById('successBody');
  const mailtoFallback = document.getElementById('mailtoFallback');
  const resetFormBtn = document.getElementById('resetFormBtn');

  function showError(msg) {
    if (!formError) return;
    formError.textContent = msg;
    formError.hidden = false;
  }

  function clearError() {
    if (!formError) return;
    formError.textContent = '';
    formError.hidden = true;
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const honey = form.querySelector('input[name="_honey"]');
      if (honey && honey.value) return;

      const name = document.getElementById('leadName').value.trim();
      const phone = document.getElementById('leadPhone').value.trim();
      const email = document.getElementById('leadEmail').value.trim();
      const checkedRole = form.querySelector('input[name="role"]:checked');
      const roleKey = checkedRole ? checkedRole.dataset.roleKey : 'provider';
      const roleLabel = checkedRole ? checkedRole.value : 'Medical Provider';
      const program = roleKey === 'owner'
        ? 'Joint Program for Clinic Owners (Dr. Tali Arviv & Dr. Larisa Berdnikova)'
        : (programSelect ? programSelect.value : 'Provider Training');

      if (name.length < 2) {
        showError('Please enter your full name.');
        document.getElementById('leadName').focus();
        return;
      }

      const phoneDigits = phone.replace(/\D/g, '');
      if (phoneDigits.length < 10) {
        showError('Please enter a valid 10-digit phone number.');
        document.getElementById('leadPhone').focus();
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError('Please enter a valid email address.');
        document.getElementById('leadEmail').focus();
        return;
      }

      const originalBtnText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';

      const subject = roleKey === 'owner'
        ? `Joint Clinic Owner Program Inquiry — ${name}`
        : `Training Application (${program}) — ${name}`;

      const bodyLines = [
        `Name: ${name}`,
        `Role: ${roleLabel}`,
        `Program: ${program}`,
        `Phone: ${phone}`,
        `Email: ${email}`,
        `Source: Dr. Tali Arviv Training Landing Page (${window.location.href})`
      ];

      const mailtoUrl = `mailto:${DESTINATION_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
      if (mailtoFallback) mailtoFallback.href = mailtoUrl;

      let deliveredViaAjax = false;
      try {
        const res = await fetch(FORMSUBMIT_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({
            name,
            role: roleLabel,
            program,
            phone,
            email,
            _subject: subject,
            _template: 'table',
            _captcha: 'false',
            source_url: window.location.href
          })
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data.success === 'true' || data.success === true) {
            deliveredViaAjax = true;
          }
        }
      } catch {
        deliveredViaAjax = false;
      }

      trackEvent('generate_lead', { role: roleKey, program });

      form.hidden = true;
      if (formSuccess) formSuccess.hidden = false;

      if (successHeading) {
        successHeading.textContent = deliveredViaAjax
          ? `Thank you, ${name} — inquiry received`
          : `Thank you, ${name} — almost done`;
      }
      if (successBody) {
        successBody.textContent = deliveredViaAjax
          ? `Your request for "${program}" has been sent to Dr. Arviv's team at ${DESTINATION_EMAIL}. We will follow up by email or phone at ${phone} within one business day.`
          : `We prepared your request for "${program}". Click "Send Copy via Email App" below to dispatch it directly to ${DESTINATION_EMAIL}, or call our training line at (813) 918-8888.`;
      }

      submitBtn.disabled = false;
      submitBtn.textContent = originalBtnText;
    });
  }

  if (resetFormBtn && form && formSuccess) {
    resetFormBtn.addEventListener('click', () => {
      form.reset();
      selectRole('provider');
      formSuccess.hidden = true;
      form.hidden = false;
      clearError();
    });
  }
})();
