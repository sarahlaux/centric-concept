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

// Sliding photo gallery: duplicate the slides once so the loop is seamless
const track = document.querySelector('[data-gallery-track]');
if (track) {
  [...track.children].forEach((li) => {
    const copy = li.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    copy.querySelectorAll('img').forEach((img) => { img.alt = ''; });
    track.appendChild(copy);
  });
  const gallery = track.closest('.gallery');
  const toggle = document.querySelector('[data-gallery-toggle]');
  toggle && toggle.addEventListener('click', () => {
    const paused = gallery.classList.toggle('is-paused');
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.querySelector('[data-gallery-label]').textContent = paused ? 'Play' : 'Pause';
  });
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

// Contact form: placeholder until a form service is connected [CONFIRM]
const contactForm = document.querySelector('[data-contact-form]');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const status = contactForm.querySelector('[data-contact-status]');
    if (!contactForm.checkValidity()) {
      status.textContent = 'Please add a valid email so we can get back to you.';
      return;
    }
    status.textContent = 'Thanks! This is a preview, so the message wasn’t sent yet. For now, email mail@centricfitnessclub.com.';
    contactForm.reset();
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
