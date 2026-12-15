(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Cards: the glow follows the pointer.
  document.querySelectorAll('.spot').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // Buttons lean a few pixels toward the pointer.
  if (finePointer && !reduce) {
    document.querySelectorAll('.pill').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) / r.width * 6}px, ${(e.clientY - r.top - r.height / 2) / r.height * 5}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  // Contact form: each message is saved as a response in the team's Google Form.
  const form = document.getElementById('contact-form');
  const FIELDS = { name: 'entry.614648029', email: 'entry.1412051678', company: 'entry.588093152', message: 'entry.1890710485' };
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(form);
      const note = form.querySelector('.form-note');
      const button = form.querySelector('button');
      if (!f.get('name') || !f.get('email') || !form.querySelector('[name=email]').checkValidity()) {
        note.textContent = 'Add your name and a valid work email, then send again.';
        return;
      }
      if (f.get('website')) return; // filled only by bots
      const body = new URLSearchParams();
      for (const [k, entry] of Object.entries(FIELDS)) body.append(entry, f.get(k) || '');
      button.disabled = true;
      note.textContent = 'Sending…';
      try {
        // Google Forms sends no CORS headers, so the reply can't be read; a network failure still throws.
        await fetch(form.dataset.endpoint, { method: 'POST', mode: 'no-cors', body });
        form.reset();
        button.textContent = 'Thanks, we\'ll be in touch';
        note.textContent = '';
      } catch {
        button.disabled = false;
        note.textContent = 'That didn\'t go through. Check your connection and send again.';
      }
    });
  }

  // Problem tiles and the pipeline play once they scroll into view.
  document.querySelectorAll('.tiles, .pipeline').forEach(el => {
    el.querySelectorAll('.mini-grid i.seen').forEach((c, i) => c.style.setProperty('--d', i * 70));
    if (reduce || !('IntersectionObserver' in window)) { el.classList.add('seen'); return; }
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { el.classList.add('seen'); io.disconnect(); } }, { threshold: .3 });
    io.observe(el);
  });
})();
