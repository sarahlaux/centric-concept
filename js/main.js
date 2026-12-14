/* Centric Fitness Club: shared script */

/* PushPress trial booking link ($10, 7-day trial).
   Every "Try 7 days" / "Start your trial" button on the site uses it. */
const BOOKING_URL = 'https://xerbz9x.pushpress.com/landing/plans/plan_3659175978c644';

document.documentElement.classList.add('js');

// Point every trial button at the booking link
document.querySelectorAll('[data-book]').forEach((a) => {
  a.setAttribute('href', BOOKING_URL);
  if (/^https?:/.test(BOOKING_URL)) { a.target = '_blank'; a.rel = 'noopener'; }
});

/* PushPress membership plan links */
const PLAN_URLS = {
  monthly: 'https://xerbz9x.pushpress.com/landing/plans/plan_5d090a15b91f4c',
  'three-month': 'https://xerbz9x.pushpress.com/landing/plans/plan_2db5b2399d4645',
  annual: 'https://xerbz9x.pushpress.com/landing/plans/plan_ec015b3d70f842',
};
document.querySelectorAll('[data-plan]').forEach((a) => {
  const url = PLAN_URLS[a.dataset.plan] || BOOKING_URL;
  a.setAttribute('href', url);
  if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
});

// Header shadow once the page scrolls
const header = document.querySelector('[data-header]');
const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Mobile menu
const menuBtn = document.querySelector('[data-menu-btn]');
const menu = document.querySelector('[data-menu]');
if (menuBtn && menu) {
  const setOpen = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.menu-btn__label').textContent = open ? 'Close' : 'Menu';
    if (open) document.documentElement.style.setProperty('--menu-top', header.getBoundingClientRect().bottom + 'px');
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
  };
  menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); menuBtn.focus(); } });
  window.matchMedia('(min-width: 981px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}

// Gentle fade-in as sections scroll into view
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('is-in'));
}

// Photo gallery: swipe, or use the arrows to step one photo at a time
const track = document.querySelector('[data-gallery-track]');
if (track) {
  const prev = document.querySelector('[data-gallery-prev]');
  const next = document.querySelector('[data-gallery-next]');
  const count = document.querySelector('[data-gallery-count]');
  const slides = [...track.children];
  const step = () => (slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth);
  const update = () => {
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    const i = next.disabled ? slides.length - 1 : Math.min(slides.length - 1, Math.round(track.scrollLeft / step()));
    count.textContent = `${i + 1} of ${slides.length}`;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step() }));
  next.addEventListener('click', () => track.scrollBy({ left: step() }));
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  window.addEventListener('resize', update);
  update();
}

// Smooth open/close for the FAQ drop-downs
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.faq details').forEach((d) => {
  const summary = d.querySelector('summary');
  const body = d.querySelector('.faq__body');
  if (!summary || !body || !body.animate) return;
  let anim = null;
  summary.addEventListener('click', (e) => {
    if (reduceMotion.matches) return;
    e.preventDefault();
    if (anim) anim.cancel();
    const opening = !d.open;
    if (opening) d.open = true;
    const full = body.scrollHeight;
    anim = body.animate(
      opening
        ? [{ height: '0px', opacity: 0, transform: 'translateY(-6px)' }, { height: full + 'px', opacity: 1, transform: 'none' }]
        : [{ height: full + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
      { duration: opening ? 420 : 300, easing: 'cubic-bezier(.2,.7,.3,1)' }
    );
    anim.onfinish = () => { if (!opening) d.open = false; anim = null; };
  });
});

// Reviews: desktop/tablet show pages of 2 rows (6 or 4 cards); phones swipe two at a time
const revList = document.querySelector('[data-reviews]');
if (revList) {
  const prev = document.querySelector('[data-rev-prev]');
  const next = document.querySelector('[data-rev-next]');
  const count = document.querySelector('[data-rev-count]');
  const cards = [...revList.children];
  const phone = window.matchMedia('(max-width: 720px)');
  let pageIndex = 0;
  const perPage = () => getComputedStyle(revList).gridTemplateColumns.split(' ').length * 2;

  const renderPage = (animate) => {
    const size = perPage();
    const pages = Math.ceil(cards.length / size);
    pageIndex = Math.min(Math.max(pageIndex, 0), pages - 1);
    const start = pageIndex * size, end = Math.min(cards.length, start + size);
    cards.forEach((c, i) => { c.hidden = i < start || i >= end; });
    prev.disabled = pageIndex === 0;
    next.disabled = pageIndex >= pages - 1;
    count.textContent = `${start + 1}–${end} of ${cards.length}`;
    if (animate) { revList.classList.remove('is-turning'); void revList.offsetWidth; revList.classList.add('is-turning'); }
  };

  const stepPhone = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : revList.clientWidth) * 2;
  const updatePhone = () => {
    const w = stepPhone() / 2;
    const first = Math.round(revList.scrollLeft / w);
    const last = Math.min(cards.length, first + 2);
    prev.disabled = revList.scrollLeft <= 2;
    next.disabled = revList.scrollLeft + revList.clientWidth >= revList.scrollWidth - 2;
    count.textContent = `${first + 1}–${last} of ${cards.length}`;
  };

  const setMode = () => {
    if (phone.matches) { cards.forEach((c) => { c.hidden = false; }); updatePhone(); }
    else renderPage(false);
  };
  prev.addEventListener('click', () => {
    if (phone.matches) revList.scrollBy({ left: -stepPhone(), behavior: 'smooth' });
    else { pageIndex -= 1; renderPage(true); }
  });
  next.addEventListener('click', () => {
    if (phone.matches) revList.scrollBy({ left: stepPhone(), behavior: 'smooth' });
    else { pageIndex += 1; renderPage(true); }
  });
  revList.addEventListener('scroll', () => { if (phone.matches) requestAnimationFrame(updatePhone); }, { passive: true });
  window.addEventListener('resize', setMode);
  setMode();
}

// Contact form: sends through /api/contact (Vercel function using Resend)
const contactForm = document.querySelector('[data-contact-form]');
if (contactForm) {
  const status = contactForm.querySelector('[data-contact-status]');
  const btn = contactForm.querySelector('button[type="submit"]');
  const fallback = 'Something went wrong and your message wasn’t sent. Please email mail@centricfitnessclub.com or call us.';
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!contactForm.checkValidity()) {
      status.textContent = 'Please add a valid email so we can get back to you.';
      contactForm.querySelector('#c-email').focus();
      return;
    }
    const data = Object.fromEntries(new FormData(contactForm));
    btn.disabled = true;
    status.textContent = 'Sending…';
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const out = await r.json().catch(() => ({}));
      if (r.ok && out.ok) {
        status.textContent = 'Thanks! Your message was sent. We’ll get back to you soon.';
        contactForm.reset();
      } else {
        status.textContent = out.error && r.status === 400 ? out.error : fallback;
      }
    } catch {
      status.textContent = fallback;
    } finally {
      btn.disabled = false;
    }
  });
}

// Coaches slider: arrows scroll one card at a time
const coachList = document.querySelector('[data-coaches]');
if (coachList) {
  const prev = document.querySelector('[data-coach-prev]');
  const next = document.querySelector('[data-coach-next]');
  const count = document.querySelector('[data-coach-count]');
  const cards = [...coachList.children];
  const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : coachList.clientWidth);
  const update = () => {
    const first = Math.round(coachList.scrollLeft / step());
    const visible = Math.max(1, Math.round(coachList.clientWidth / step()));
    const last = Math.min(cards.length, first + visible);
    prev.disabled = coachList.scrollLeft <= 2;
    next.disabled = coachList.scrollLeft + coachList.clientWidth >= coachList.scrollWidth - 2;
    count.textContent = first + 1 === last ? `${last} of ${cards.length}` : `${first + 1}–${last} of ${cards.length}`;
    const nav = prev.parentElement;
    nav.hidden = coachList.scrollWidth <= coachList.clientWidth + 2;
  };
  prev.addEventListener('click', () => coachList.scrollBy({ left: -step() }));
  next.addEventListener('click', () => coachList.scrollBy({ left: step() }));
  coachList.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  window.addEventListener('resize', update);
  update();
}

// Gallery lightbox: click a photo to see it full size, then step through all of them
if (track) {
  const slides = [...track.querySelectorAll('.slide img')];
  const big = (img) => {
    const set = (img.getAttribute('srcset') || '').split(',').map((s) => s.trim().split(/\s+/)[0]);
    return set[set.length - 1] || img.src;
  };
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML = `
    <figure class="lightbox__figure"><img class="lightbox__img" alt=""></figure>
    <button class="lightbox__close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button class="lightbox__nav lightbox__nav--prev rev-nav__btn" type="button" aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="lightbox__nav lightbox__nav--next rev-nav__btn" type="button" aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    <p class="lightbox__count" aria-live="polite"></p>`;
  document.body.appendChild(box);
  const view = box.querySelector('.lightbox__img');
  const counter = box.querySelector('.lightbox__count');
  let at = 0;
  const show = (i) => {
    at = (i + slides.length) % slides.length;
    view.src = big(slides[at]);
    view.alt = slides[at].alt;
    counter.textContent = `${at + 1} of ${slides.length}`;
    // preload the neighbours so stepping feels instant
    [at - 1, at + 1].forEach((n) => { const im = new Image(); im.src = big(slides[(n + slides.length) % slides.length]); });
  };
  slides.forEach((img, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slide__open';
    btn.setAttribute('aria-label', `View larger: ${img.alt}`);
    btn.addEventListener('click', () => { show(i); box.showModal(); document.documentElement.classList.add('has-lightbox'); });
    img.parentElement.appendChild(btn);
  });
  box.querySelector('.lightbox__close').addEventListener('click', () => box.close());
  box.querySelector('.lightbox__nav--prev').addEventListener('click', () => show(at - 1));
  box.querySelector('.lightbox__nav--next').addEventListener('click', () => show(at + 1));
  box.addEventListener('click', (e) => { if (e.target === box || e.target.classList.contains('lightbox__figure')) box.close(); });
  box.addEventListener('close', () => {
    document.documentElement.classList.remove('has-lightbox');
    // leave the strip showing the photo they stopped on
    const li = slides[at].closest('.slide');
    track.scrollTo({ left: li.offsetLeft - slides[0].closest('.slide').offsetLeft });
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
  });
  let x0 = null;
  box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1));
    x0 = null;
  });
}
