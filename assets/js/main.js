(function () {
  'use strict';

  // GoatCounter events (cookie-free). Event path carries the page path so town pages can be compared.
  function dimTrack(name) {
    try {
      var page = window.location.pathname || '/';
      var payload = { path: name + ' ' + page, title: name + ' on ' + page, event: true };
      if (window.goatcounter && typeof window.goatcounter.count === 'function') {
        window.goatcounter.count(payload);
      } else {
        // count.js loads async; queue until it is ready
        var tries = 0;
        var t = setInterval(function () {
          tries++;
          if (window.goatcounter && typeof window.goatcounter.count === 'function') {
            clearInterval(t);
            window.goatcounter.count(payload);
          } else if (tries > 20) {
            clearInterval(t);
          }
        }, 250);
      }
    } catch (err) { /* never break the page for analytics */ }
  }
  window.dimTrack = dimTrack;

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0) dimTrack('call');
    else if (href.indexOf('mailto:') === 0) dimTrack('email');
    else if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|(www\.)?whatsapp\.com)\//i.test(href)) dimTrack('whatsapp');
    else if (/^\/(get-a-quote|gutter-round)\/?(\?|#|$)/.test(href) && a.matches('.btn, .mb-quote')) dimTrack('quote-cta');
  }, true);

  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) {
        document.querySelectorAll('.nav-dropdown.open').forEach(function (d) {
          d.classList.remove('open');
          var btn = d.querySelector('button');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }

  document.querySelectorAll('.nav-dropdown > button').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var parent = btn.parentElement;
      var willOpen = !parent.classList.contains('open');
      document.querySelectorAll('.nav-dropdown.open').forEach(function (d) {
        if (d !== parent) {
          d.classList.remove('open');
          var b = d.querySelector('button');
          if (b) b.setAttribute('aria-expanded', 'false');
        }
      });
      parent.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-dropdown')) {
      document.querySelectorAll('.nav-dropdown.open').forEach(function (d) {
        d.classList.remove('open');
        var b = d.querySelector('button');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.nav-dropdown.open').forEach(function (d) {
        d.classList.remove('open');
        var b = d.querySelector('button');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (nav && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      }
    }
  });

  // Contact form → Web3Forms (with mailto fallback)
  var form = document.getElementById('contact-form');
  if (form) {
    var PLACEHOLDER_KEY = 'YOUR_WEB3FORMS_ACCESS_KEY';
    function contactAccessKey() {
      var key = (form.getAttribute('data-access-key') || '').trim();
      if (!key || key === PLACEHOLDER_KEY) return '';
      return key;
    }
    function contactMailto(name, phone, email, postcode, service, message) {
      var subject = 'Quote request' + (service ? ' — ' + service : '') + (postcode ? ' (' + postcode + ')' : '');
      var body = [
        'Name: ' + name,
        'Phone: ' + phone,
        'Email: ' + email,
        'Postcode: ' + postcode,
        'Service: ' + service,
        '',
        'Message:',
        message
      ].join('\n');
      return (
        'mailto:joe@dimensioncleaning.co.uk' +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body)
      );
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (form.querySelector('[name="name"]') || {}).value || '';
      var phone = (form.querySelector('[name="phone"]') || {}).value || '';
      var email = (form.querySelector('[name="email"]') || {}).value || '';
      var postcode = (form.querySelector('[name="postcode"]') || {}).value || '';
      var service = (form.querySelector('[name="service"]') || {}).value || '';
      var message = (form.querySelector('[name="message"]') || {}).value || '';
      var success = document.getElementById('form-success');
      var key = contactAccessKey();
      var btn = form.querySelector('[type="submit"]');

      function showMailtoFallback() {
        if (success) {
          success.textContent = 'Your email app should open… If it doesn’t, email joe@dimensioncleaning.co.uk or call 07494 503865.';
          success.classList.add('is-visible');
        }
        window.location.href = contactMailto(name, phone, email, postcode, service, message);
      }

      if (!key) {
        showMailtoFallback();
        return;
      }

      if (btn) btn.disabled = true;
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: key,
          subject: 'Contact form' + (service ? ' — ' + service : '') + (postcode ? ' (' + postcode + ')' : ''),
          from_name: name || 'Website contact',
          name: name,
          phone: phone,
          email: email,
          postcode: postcode,
          service: service,
          message: message
        })
      })
        .then(function (res) { return res.json().then(function (data) { return { ok: res.ok, data: data }; }); })
        .then(function (result) {
          if (btn) btn.disabled = false;
          if (result.ok && result.data && result.data.success) {
            if (success) {
              success.textContent = 'Thanks — your message is with Joe. He’ll reply soon, or call 07494 503865.';
              success.classList.add('is-visible');
            }
            dimTrack('contact-submit');
            form.reset();
          } else {
            showMailtoFallback();
          }
        })
        .catch(function () {
          if (btn) btn.disabled = false;
          showMailtoFallback();
        });
    });
  }

  // Before/after gallery sliders
  function initGallerySliders() {
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mq = window.matchMedia('(min-width: 641px)');

    document.querySelectorAll('[data-gallery-slider]').forEach(function (root) {
      var track = root.querySelector('.gallery-slider__track');
      var slides = Array.prototype.slice.call(root.querySelectorAll('.gallery-slider__slide'));
      var dotsWrap = root.querySelector('.gallery-slider__dots');
      var prevBtn = root.querySelector('.gallery-slider__btn--prev');
      var nextBtn = root.querySelector('.gallery-slider__btn--next');
      if (!track || !slides.length || !dotsWrap) return;

      if (reduced) root.classList.add('is-reduced');

      var page = 0;
      var pageSize = 1;

      function computePageSize() {
        return mq.matches ? 2 : 1;
      }

      function maxPage() {
        return Math.max(0, Math.ceil(slides.length / pageSize) - 1);
      }

      function applyTransform() {
        var gap = 16; // matches 1rem gap in CSS
        var slideWidth = slides[0].getBoundingClientRect().width;
        var offset = page * pageSize * (slideWidth + gap);
        track.style.transform = 'translateX(-' + offset + 'px)';
      }

      function updateDots() {
        var buttons = dotsWrap.querySelectorAll('.gallery-slider__dot');
        buttons.forEach(function (btn, i) {
          var active = i === page;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
          btn.tabIndex = active ? 0 : -1;
        });
      }

      function buildDots() {
        dotsWrap.innerHTML = '';
        var pageCount = maxPage() + 1;
        if (pageCount <= 1) {
          dotsWrap.hidden = true;
          return;
        }
        dotsWrap.hidden = false;
        for (var i = 0; i < pageCount; i++) {
          (function (idx) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gallery-slider__dot';
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-label', 'Show photo page ' + (idx + 1));
            btn.addEventListener('click', function () {
              goTo(idx);
            });
            dotsWrap.appendChild(btn);
          })(i);
        }
        updateDots();
      }

      function goTo(next) {
        var pageCount = maxPage() + 1;
        if (pageCount <= 0) return;
        page = ((next % pageCount) + pageCount) % pageCount;
        applyTransform();
        updateDots();
      }

      function refresh() {
        pageSize = computePageSize();
        if (page > maxPage()) page = maxPage();
        buildDots();
        applyTransform();
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          goTo(page - 1);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          goTo(page + 1);
        });
      }

      root.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goTo(page - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goTo(page + 1);
        }
      });

      var touchStartX = null;
      var touchStartY = null;
      root.addEventListener('touchstart', function (e) {
        if (!e.changedTouches || !e.changedTouches.length) return;
        touchStartX = e.changedTouches[0].clientX;
        touchStartY = e.changedTouches[0].clientY;
      }, { passive: true });
      root.addEventListener('touchend', function (e) {
        if (touchStartX == null || !e.changedTouches || !e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - touchStartX;
        var dy = e.changedTouches[0].clientY - touchStartY;
        touchStartX = null;
        touchStartY = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < 0) goTo(page + 1);
        else goTo(page - 1);
      }, { passive: true });

      var resizeTimer = null;
      window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(refresh, 120);
      });
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', refresh);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(refresh);
      }

      root.querySelectorAll('img').forEach(function (img) {
        if (!img.complete) {
          img.addEventListener('load', function () {
            applyTransform();
          });
        }
      });

      refresh();
    });
  }

// Gallery lightbox
  function initGalleryLightbox() {
    var overlay = null;
    var lastFocus = null;

    function ensureOverlay() {
      if (overlay) return overlay;
      overlay = document.createElement('div');
      overlay.className = 'lightbox';
      overlay.hidden = true;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Photo viewer');
      overlay.innerHTML =
        '<div class="lightbox__backdrop" data-lightbox-close></div>' +
        '<div class="lightbox__panel" role="document">' +
        '<button type="button" class="lightbox__close" aria-label="Close photo" data-lightbox-close>&times;</button>' +
        '<div class="lightbox__media"></div>' +
        '<p class="lightbox__caption"></p>' +
        '</div>';
      document.body.appendChild(overlay);
      overlay.addEventListener('click', function (e) {
        if (e.target.closest('[data-lightbox-close]')) closeLightbox();
      });
      return overlay;
    }

    function trapFocus(e) {
      if (!overlay || overlay.hidden || e.key !== 'Tab') return;
      var focusables = overlay.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function closeLightbox() {
      if (!overlay || overlay.hidden) return;
      overlay.hidden = true;
      document.body.classList.remove('lightbox-open');
      document.removeEventListener('keydown', onKey);
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
      lastFocus = null;
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
        return;
      }
      trapFocus(e);
    }

    function openFromButton(btn) {
      var figure = btn.closest('figure');
      var captionEl = figure ? figure.querySelector('figcaption span, figcaption') : null;
      var caption = captionEl ? captionEl.textContent.trim() : (btn.getAttribute('aria-label') || '');
      var pictures = btn.querySelectorAll('picture, img');
      var media = ensureOverlay().querySelector('.lightbox__media');
      var cap = overlay.querySelector('.lightbox__caption');
      media.innerHTML = '';
      media.className = 'lightbox__media' + (pictures.length > 1 ? ' lightbox__media--pair' : '');

      function addImg(node) {
        var img = node.tagName === 'IMG' ? node : node.querySelector('img');
        if (!img) return;
        var clone = document.createElement('img');
        clone.src = img.currentSrc || img.src;
        clone.alt = img.alt || caption;
        clone.loading = 'eager';
        media.appendChild(clone);
      }

      if (pictures.length) {
        pictures.forEach(addImg);
      }
      cap.textContent = caption;
      lastFocus = document.activeElement;
      overlay.hidden = false;
      document.body.classList.add('lightbox-open');
      document.addEventListener('keydown', onKey);
      var closeBtn = overlay.querySelector('.lightbox__close');
      if (closeBtn) closeBtn.focus();
    }

    document.querySelectorAll('.gallery-zoom').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        // Avoid fighting slider swipe: ignore if moved a lot after pointerdown
        e.preventDefault();
        openFromButton(btn);
      });
    });
  }


  // Compact before/after grid: category chips + Show more
  function initGalleryBrowse() {
    var desktopMq = window.matchMedia('(min-width: 641px)');

    document.querySelectorAll('[data-gallery-browse]').forEach(function (root) {
      var items = Array.prototype.slice.call(root.querySelectorAll('.gallery-grid__item'));
      var chips = Array.prototype.slice.call(root.querySelectorAll('.gallery-chip'));
      var moreBtn = root.querySelector('[data-gallery-more]');
      var meta = root.querySelector('[data-gallery-meta]');
      if (!items.length) return;

      var filter = 'all';
      var expanded = false;

      function limit() {
        var desktop = desktopMq.matches;
        var raw = desktop ? root.getAttribute('data-visible-desktop') : root.getAttribute('data-visible-mobile');
        var n = parseInt(raw, 10);
        return n > 0 ? n : (desktop ? 8 : 6);
      }

      function matchedItems() {
        if (filter === 'all') return items.slice();
        return items.filter(function (item) {
          return item.getAttribute('data-category') === filter;
        });
      }

      function updateMeta() {
        if (!meta) return;
        var active = chips.filter(function (c) {
          return c.getAttribute('data-filter') === filter;
        })[0];
        if (!active || filter === 'all') {
          meta.hidden = true;
          meta.innerHTML = '';
          return;
        }
        var blurb = active.getAttribute('data-blurb') || '';
        var href = active.getAttribute('data-href') || '';
        var link = active.getAttribute('data-link') || '';
        var bits = [];
        if (blurb) bits.push(blurb);
        if (href && link) {
          var a = document.createElement('a');
          a.href = href;
          a.textContent = link;
          bits.push(a.outerHTML);
        }
        if (!bits.length) {
          meta.hidden = true;
          meta.innerHTML = '';
          return;
        }
        meta.innerHTML = bits.join(' · ');
        meta.hidden = false;
      }

      function apply() {
        var matched = matchedItems();
        var max = expanded ? matched.length : limit();
        items.forEach(function (item) {
          item.hidden = true;
        });
        matched.forEach(function (item, i) {
          item.hidden = i >= max;
        });
        if (moreBtn) {
          var needs = matched.length > limit();
          moreBtn.hidden = !needs;
          moreBtn.textContent = expanded ? 'Show fewer photos' : 'Show more photos';
        }
        updateMeta();
      }

      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          filter = chip.getAttribute('data-filter') || 'all';
          expanded = false;
          chips.forEach(function (c) {
            var on = c === chip;
            c.classList.toggle('is-active', on);
            c.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          apply();
        });
      });

      if (moreBtn) {
        moreBtn.addEventListener('click', function () {
          expanded = !expanded;
          apply();
          if (!expanded) {
            root.scrollIntoView({ block: 'nearest' });
          }
        });
      }

      var resizeTimer = null;
      function onResize() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(apply, 120);
      }
      window.addEventListener('resize', onResize);
      if (typeof desktopMq.addEventListener === 'function') {
        desktopMq.addEventListener('change', apply);
      } else if (typeof desktopMq.addListener === 'function') {
        desktopMq.addListener(apply);
      }

      apply();
    });
  }

  // Gutter-round booking lines: swap by calendar month so the copy does not
  // go stale between deploys. December says "from January"; January and
  // February say "booking now". HTML already has the December wording as the
  // no-JS default. window.dimApplySeasonalLines(date) is a test hook.
  var SEASONAL_LINES = {
    'home-round': {
      autumn: 'The autumn gutter round is booking now.',
      'winter-from': 'Now booking the winter gutter round from January.',
      'winter-now': 'The winter gutter round is booking now.',
      spring: 'The spring gutter round is booking now.'
    },
    'round-subhead': {
      autumn: "I'm booking the autumn gutter round now.",
      'winter-from': "I'm now booking the winter gutter round from January.",
      'winter-now': "I'm booking the winter gutter round now.",
      spring: "I'm booking the spring gutter round now."
    },
    'round-areas': {
      autumn: "I'm booking the autumn round in S2, S8, S9, S10, S13 and S20, plus Aston and Mosborough, now. Book before it fills and you're on the next run.",
      'winter-from': "I'm now booking the winter round in S2, S8, S9, S10, S13 and S20, plus Aston and Mosborough, from January. Book before it fills and you're on the next run.",
      'winter-now': "I'm booking the winter round in S2, S8, S9, S10, S13 and S20, plus Aston and Mosborough, now. Book before it fills and you're on the next run.",
      spring: "I'm booking the spring round in S2, S8, S9, S10, S13 and S20, plus Aston and Mosborough, now. Book before it fills and you're on the next run, with the winter muck out before the growing season."
    },
    'round-cta': {
      autumn: "Tell me your house size and postcode and you'll get a guide price straight away. I'll confirm your slot on the autumn round.",
      'winter-from': "Tell me your house size and postcode and you'll get a guide price straight away. I'll confirm your slot on the winter round from January.",
      'winter-now': "Tell me your house size and postcode and you'll get a guide price straight away. I'll confirm your slot on the winter round.",
      spring: "Tell me your house size and postcode and you'll get a guide price straight away. I'll confirm your slot on the spring round."
    }
  };

  function seasonalKey(date) {
    var month = date.getMonth();
    if (month >= 8 && month <= 10) return 'autumn';
    if (month === 11) return 'winter-from';
    if (month === 0 || month === 1) return 'winter-now';
    return 'spring';
  }

  function applySeasonalLines(date) {
    var when = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
    var key = seasonalKey(when);
    document.querySelectorAll('[data-seasonal]').forEach(function (el) {
      var id = el.getAttribute('data-seasonal');
      var map = SEASONAL_LINES[id];
      if (!map || !map[key]) return;
      el.textContent = map[key];
    });
  }
  window.dimApplySeasonalLines = applySeasonalLines;

  function boot() {
    applySeasonalLines(new Date());
    initGallerySliders();
    initGalleryBrowse();
    initGalleryLightbox();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
