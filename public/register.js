// The payment part of the registration form (src/components/guest/PayBox.tsx): the sum follows the number of persons, only the
// chosen method is shown, and large photos are made smaller. The form also works without this; the Worker checks everything again.
(() => {
  const box = document.querySelector('[data-pay]'), form = box?.closest('form');
  if (!form) return;
  const bangla = document.documentElement.lang === 'bn', fee = Number(box.dataset.fee), get = name => form.elements.namedItem(name);
  const persons = get('persons'), amount = get('pay-amount'), way = get('pay-method'), ref = get('pay-ref'), proof = get('pay-proof');
  const latin = s => s.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)), local = s => (bangla ? String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : String(s));
  const money = n => local(`৳${n.toLocaleString('en-IN')}`), round = n => Math.round(n * 100) / 100, put = (name, text) => { for (const x of form.querySelectorAll(`[data-sum="${name}"]`)) x.textContent = text; };
  const count = () => Math.max(1, Number(persons ? persons.value : box.dataset.persons) || 1), least = () => round(count() * fee);
  const typed = () => { const v = latin(amount.value).replace(/[৳,\s]/g, ''); return /^\d{1,8}(\.\d{1,2})?$/.test(v) ? Number(v) : NaN; };
  // Without methods to pay there is only the sum.
  if (!amount) {
    const show = () => { put('persons', local(count())); put('total', money(least())); };
    persons?.addEventListener('change', show); addEventListener('pageshow', show);
    return show();
  }
  let before = least();

  const sum = () => {
    const min = least(), paid = typed(), ok = paid >= min;
    put('persons', local(count())); put('least', money(min)); put('extra', money(ok ? round(paid - min) : 0)); put('total', money(ok ? paid : min));
    amount.setCustomValidity(ok ? '' : box.dataset.low.replace('{least}', money(min)));
  };
  // What somebody gives on top stays when the number of persons changes.
  persons?.addEventListener('change', () => { const paid = typed(), extra = paid > before ? round(paid - before) : 0; before = least(); amount.value = String(round(before + extra)); sum(); });
  amount.addEventListener('input', sum);

  const choose = () => {
    const cash = way.selectedOptions[0]?.dataset.cash === '1';
    for (const x of form.querySelectorAll('[data-way]')) x.hidden = x.dataset.way !== way.value;
    ref.required = Boolean(way.value) && !cash; ref.closest('[data-ref]').hidden = cash;
  };
  way.addEventListener('change', choose);

  const MOST = Number(proof.dataset.most), note = form.querySelector('[data-proof-note]');
  let work = 0;
  const smaller = async file => {
    const picture = await createImageBitmap(file), canvas = document.createElement('canvas');
    for (const [side, quality] of [[2000, 0.85], [1500, 0.75], [1100, 0.6]]) {
      const k = Math.min(1, side / Math.max(picture.width, picture.height));
      canvas.width = Math.round(picture.width * k); canvas.height = Math.round(picture.height * k);
      const pen = canvas.getContext('2d'); pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', quality));
      if (blob && blob.size <= MOST) return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
    }
    return file;
  };
  proof.addEventListener('change', async () => {
    const mine = ++work; let file = proof.files[0];
    proof.setCustomValidity(''); note.textContent = file ? file.name : '';
    if (!file) return;
    if (/^image\/(jpeg|png)$/.test(file.type) && file.size > MOST) {
      proof.setCustomValidity(box.dataset.wait);
      try { file = await smaller(file); } catch { /* Not a picture after all: refused below. */ }
      if (mine !== work) return;
      const list = new DataTransfer(); list.items.add(file); proof.files = list.files;
    }
    proof.setCustomValidity(!/^(image\/(jpeg|png)|application\/pdf)$/.test(file.type) || file.size > MOST ? box.dataset.file : '');
  });

  const button = form.querySelector('[data-send]'), words = button?.textContent;
  form.addEventListener('submit', () => { if (button) { button.textContent = box.dataset.sending; button.closest('button').setAttribute('aria-busy', 'true'); } });
  addEventListener('pageshow', () => { if (button) { button.textContent = words; button.closest('button').removeAttribute('aria-busy'); } choose(); sum(); });
  choose(); sum();
})();
