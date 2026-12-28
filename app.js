(() => {
  'use strict';

  const DESTINATION_EMAIL = 'drarviv@medspa-institute.com';
  const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${DESTINATION_EMAIL}`;
  const PAGE_LOADED_AT = Date.now();

  // 1. Site Feature Flag (1-line clean hide/remove of Joint Owners Block if unconfirmed)
  const cfg = window.TALI_SITE_CONFIG || {};
  if (cfg.showJointOwnersProgram === false) {
    document.querySelectorAll('[data-joint-owners-only]').forEach((el) => {
      el.hidden = true;
      el.style.display = 'none';
    });
  }

  // 2. Optional Analytics Loader (GA4 & Meta Pixel via window.TALI_SITE_CONFIG)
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

  // 3. Solid Sticky Header Elevation
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 4. Sticky Mobile Bottom Bar (auto-hides when Apply form is in view so it never overlaps Submit)
  const stickyBar = document.getElementById('mobileStickyBar');
  const applySection = document.getElementById('apply');
  if (stickyBar && applySection && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        const formInView = entries.some((entry) => entry.isIntersecting);
        stickyBar.classList.toggle('is-hidden', formInView);
      },
      { threshold: 0.15 }
    );
    obs.observe(applySection);
  }

  // 5. Accessible Mobile Drawer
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

  // 6. Click-to-Play Video Players (Both YouTube Facade & Direct/Local MP4)
  document.querySelectorAll('.video-player').forEach((player) => {
    const btn = player.querySelector('.video-play-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const ytId = player.getAttribute('data-yt-id');
      const mp4Src = player.getAttribute('data-mp4-src');
      const title = player.getAttribute('data-video-title') || 'Video with Dr. Tali Arviv, MD';

      if (ytId) {
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`;
        iframe.title = title;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        player.innerHTML = '';
        player.appendChild(iframe);
        trackEvent('video_play', { video_type: 'youtube', video_id: ytId, video_title: title });
      } else if (mp4Src) {
        const video = document.createElement('video');
        video.src = mp4Src;
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('aria-label', title);
        player.innerHTML = '';
        player.appendChild(video);
        video.play().catch(() => {});
        trackEvent('video_play', { video_type: 'mp4', video_src: mp4Src, video_title: title });
      }
    });
  });

  // 7. Role & Program Pre-selection Sync
  const form = document.getElementById('trainingForm');
  const roleRadios = document.querySelectorAll('input[name="role"]');
  const programGroup = document.getElementById('programFieldGroup');
  const programSelect = document.getElementById('leadProgram');
  const ownerNoteBox = document.getElementById('ownerNoteBox');
  const formHeading = document.getElementById('formHeading');
  const formSubcopy = document.getElementById('formSubcopy');
  const submitBtn = document.getElementById('submitBtn');

  function syncRoleUI(roleKey) {
    const isOwner = roleKey === 'owner' && cfg.showJointOwnersProgram !== false;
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
    if (roleKey === 'owner' && cfg.showJointOwnersProgram === false) {
      roleKey = 'provider';
    }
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

  // 8. US Phone Live Formatting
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

  // 9. Form Validation, Anti-Spam & Email Submission + Auto-Confirmation to Applicant
  const formError = document.getElementById('formError');
  const formSuccess = document.getElementById('formSuccess');
  const successHeading = document.getElementById('successHeading');
  const successBody = document.getElementById('successBody');
  const successSummary = document.getElementById('successSummary');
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

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      // Anti-spam check 1: hidden honeypot field
      const honey = form.querySelector('input[name="_honey"]');
      if (honey && honey.value.trim() !== '') {
        return;
      }

      // Anti-spam check 2: minimum human interaction time (1.2s)
      if (Date.now() - PAGE_LOADED_AT < 1200) {
        showError('Please take a moment to review your details and submit again.');
        return;
      }

      const name = document.getElementById('leadName').value.trim();
      const phone = document.getElementById('leadPhone').value.trim();
      const email = document.getElementById('leadEmail').value.trim();
      const checkedRole = form.querySelector('input[name="role"]:checked');
      const roleKey = (checkedRole && cfg.showJointOwnersProgram !== false) ? checkedRole.dataset.roleKey : 'provider';
      const roleTag = roleKey === 'owner' ? 'Clinic / MedSpa Owner' : 'Medical Provider';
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
        ? `[Clinic / MedSpa Owner] Joint Program Inquiry — ${name}`
        : `[Provider Training] ${program} — ${name}`;

      const autoResponseText = roleKey === 'owner'
        ? `Thank you, ${name}. We received your Clinic / MedSpa Owner inquiry regarding the joint program with Dr. Tali Arviv, MD and Dr. Larisa Berdnikova, MD (MedBusinessAcademy). Our team will follow up within one business day. For immediate questions, call (813) 918-8888.`
        : `Thank you, ${name}. We received your training inquiry for "${program}" with Dr. Tali Arviv, MD at MedSpa Institute. Our admissions team will send upcoming Tampa & Miami dates and prerequisites within one business day. For immediate questions, call (813) 918-8888.`;

      const bodyLines = [
        `Applicant Type: ${roleTag}`,
        `Name: ${name}`,
        `Program: ${program}`,
        `Phone: ${phone}`,
        `Email: ${email}`,
        `Source: Dr. Tali Arviv Training Landing Page (${window.location.href})`
      ];

      const mailtoUrl = `mailto:${DESTINATION_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
      if (mailtoFallback) mailtoFallback.href = mailtoUrl;

      let deliveredViaAjax = false;
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 6000) : null;

      try {
        let endpoint = FORMSUBMIT_ENDPOINT;
        let payload = {
          applicant_type: roleTag,
          name,
          program,
          phone,
          email,
          _replyto: email,
          _subject: subject,
          _template: 'table',
          _captcha: 'false',
          _autoresponse: autoResponseText,
          source_url: window.location.href
        };

        if (cfg.customFormEndpoint) {
          endpoint = cfg.customFormEndpoint;
        } else if (cfg.web3formsKey) {
          endpoint = 'https://api.web3forms.com/submit';
          payload = {
            access_key: cfg.web3formsKey,
            subject,
            from_name: 'Dr. Tali Arviv Training Site',
            replyto: email,
            applicant_type: roleTag,
            name,
            program,
            phone,
            email,
            autoresponse: autoResponseText,
            source_url: window.location.href
          };
        }

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data.success === 'true' || data.success === true) {
            deliveredViaAjax = true;
          }
        }
      } catch {
        deliveredViaAjax = false;
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }

      trackEvent('generate_lead', { role: roleTag, program });

      form.hidden = true;
      if (formSuccess) formSuccess.hidden = false;

      if (successHeading) {
        successHeading.textContent = deliveredViaAjax
          ? `Thank you, ${name} — inquiry received`
          : `Thank you, ${name} — your inquiry is ready`;
      }
      if (successBody) {
        successBody.textContent = deliveredViaAjax
          ? `Your inquiry has been sent to Dr. Arviv's team at ${DESTINATION_EMAIL}, and a confirmation email has been dispatched to ${email}. We will follow up within one business day.`
          : `Your inquiry details are ready below. Click "Open Copy in Email App" to send directly to ${DESTINATION_EMAIL}, or call our training line at (813) 918-8888.`;
      }
      if (successSummary) {
        successSummary.innerHTML = `
          <div><dt>Applicant type</dt><dd>${escapeHtml(roleTag)}</dd></div>
          <div><dt>Program</dt><dd>${escapeHtml(program)}</dd></div>
          <div><dt>Phone</dt><dd>${escapeHtml(phone)}</dd></div>
          <div><dt>Email</dt><dd>${escapeHtml(email)}</dd></div>
        `;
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
