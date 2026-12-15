/* Lecture 4.1 — the dial follows the reader's scroll. */
(() => {
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const root = document.getElementById('app');
  const plates = [
    ['Decimal', 'عشري', 10, 'The ledger', 'Read 255 by place value. The first 5 stands for fifty. The last 5 stands for five.', '2 × 100 + 5 × 10 + 5'],
    ['Binary', 'ثنائي', 2, 'The switchboard', 'Eight switches, eight bits. Start with all eight on, then tap a switch to subtract its value. Tap again to add it back.', '128 + 64 + 32 + 16 + 8 + 4 + 2 + 1'],
    ['Octal', 'ثماني', 8, 'The register', 'Group the bits in threes from the right. The first group has only two bits. Its value is 3.', '11 · 111 · 111 → 3 · 7 · 7'],
    ['Hexadecimal', 'ست عشري', 16, 'The pixel', 'Four bits make one hex digit. Each 1111 is F, or 15. In #FF4F1F the first pair sets red to 255.', 'FF · 4F · 1F → 255 · 79 · 31']
  ];
  const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('');
  // Engraved scales share a centre, but turn at different rates.
  function dial(base) {
    return `<svg class="nd-wheel" viewBox="-260 -260 520 520" aria-hidden="true" fill="none" stroke="currentColor">
      <circle r="248" opacity=".45"/><circle r="239"/><circle r="233" stroke-width="3"/>
      <g class="nd-outer">${repeat(120,i => `<path transform="rotate(${i*3})" d="M0 -229v${i%5?7:16}" stroke-width="${i%5?1:3}"/>`)}</g>
      <circle r="208"/><circle r="164"/><circle r="159" stroke-width="3"/>
      <g class="nd-inner">${repeat(base,i => `<g transform="rotate(${360*i/base})"><text y="-178" stroke="none" fill="currentColor" text-anchor="middle" font-family="Georgia,serif" font-size="24">${i.toString(16).toUpperCase()}</text><path transform="rotate(${180/base})" d="M0 -192l4 6-4 6-4-6Z"/></g>`)}</g>
      <g class="nd-outer" opacity=".55">${repeat(48,i=>`<ellipse rx="68" ry="154" transform="rotate(${i*3.75})"/>`)}</g>
      <circle r="121" fill="var(--face)"/><circle r="114"/>
      <path fill="currentColor" d="M-9 -250H9L0 -219Z"/>
    </svg>`;
  }
  function mount() {
    const hero = root.querySelector('main .hero');
    const gate = root.querySelector('#gateIn')?.closest('.gate-card');
    if (gate?.querySelector('.nd-cover')) return;
    if (!gate && (!hero || !root.querySelector('#s1'))) return;
    const cover = document.createElement('div');
    cover.className = 'nd-cover';
    cover.innerHTML = `<div><small>4.1　/　NUMBER SYSTEMS</small>
      <strong>One number.<br><i>Four lives.</i></strong>
      <button type="button">Explore 255　↗</button></div>
      <div class="nd-art" aria-hidden="true">${dial(10)}<b>255</b></div>`;
    // Keep the account controls intact. Only preview the four dial faces.
    // Stay subscribed until the engine renders the signed-in lecture.
    if (gate) {
      const button = cover.querySelector('button');
      const number = cover.querySelector('b');
      const caption = cover.querySelector('small');
      caption.setAttribute('aria-live', 'polite');
      let index = 0;
      function paint() {
        const [name,,base] = plates[index];
        const value = (255).toString(base).toUpperCase();
        caption.textContent = name + ' · Base ' + base;
        caption.setAttribute('aria-label', name + ' ' + value);
        number.textContent = value;
        number.style.setProperty('--digits', Math.max(3,value.length));
        button.textContent = 'Turn dial ↻';
        button.setAttribute('aria-label', 'Turn dial to ' + plates[(index+1)%4][0]);
      }
      button.onclick = () => {
        index = (index+1)%4;
        cover.querySelector('svg').outerHTML = dial(plates[index][2]);
        paint();
      };
      paint();
      gate.prepend(cover);
      gate.classList.add('nd-entry');
      return;
    }
    observer.disconnect();
    const tour = document.createElement('dialog');
    tour.className = 'nd-tour';
    tour.setAttribute('aria-label','One number. Four lives.');
    tour.innerHTML = `<div class="nd-head"><small>4.1　/　255</small><button type="button" autofocus>Back to lecture　×</button></div>
      <div class="nd-scroll" tabindex="0" aria-label="Scroll through four number systems">
      ${plates.map(([name,ar,base,era,copy,sum],i) => `
        <article style="--tone:${['#b57a24','#248674','#8761bb','#ff4f1f'][i]}">
          <div class="nd-art" aria-hidden="true">${dial(base)}<b style="--digits:${base===2?8:3}">${(255).toString(base).toUpperCase()}</b></div>
          <div class="nd-text"><small>0${i+1}　/　${era.toUpperCase()}</small>
          <h2>${name}</h2><div class="nd-base">Base ${base}　·　<span lang="ar" dir="rtl">${ar}</span></div>
          <span class="nd-sr">255 in base ${base} is ${(255).toString(base).toUpperCase()}.</span>
          <p>${copy}</p><code>${sum}</code>
          ${i===1?`<div class="nd-bits" role="group" aria-label="Toggle bits to change the value">
            ${repeat(8,j=>`<button type="button" aria-label="Bit worth ${128>>j}" aria-pressed="true">1</button>`)}</div>
            <output aria-live="polite">11111111₂ = 255₁₀</output>`:''}
          ${i===3?'<div class="nd-swatch">#FF4F1F</div>':''}
          <button type="button" data-go="${i+1}">${i===3?'Continue studying　↗':'Next　↓'}</button></div>
        </article>`).join('')}</div>
      <div class="nd-nav">${plates.map(([name,,base],i)=>`<button type="button" data-go="${i}" aria-label="${name}">Base ${base}</button>`).join('')}</div>`;
    document.body.append(tour);
    const scroll = tour.querySelector('.nd-scroll');
    const pages = [...scroll.children], tabs = [...tour.querySelector('.nd-nav').children];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    function draw() {
      frame = 0;
      const h = scroll.clientHeight;
      if (!h) return;
      let current = 0;
      pages.forEach((page,i) => {
        const offset = page.offsetTop - scroll.scrollTop;
        if (offset <= h * .5) current = i;
        if (offset > h || offset < -page.offsetHeight) return;
        const t = reduce.matches ? 0 : offset / h;
        page.style.setProperty('--turn', (t*65)+'deg');
        page.style.setProperty('--shift', (-t*12)+'%');
      });
      tabs.forEach((tab,i)=>tab.setAttribute('aria-current',String(i===current)));
    }
    function queue() { if (tour.open && !frame) frame = requestAnimationFrame(draw); }
    scroll.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',queue);
    reduce.addEventListener('change',queue);
    cover.querySelector('button').onclick = () => {
      tour.showModal();
      scroll.scrollTop = 0;
      queue();
    };
    tour.querySelector('.nd-head button').onclick = () => tour.close();
    tour.querySelectorAll('[data-go]').forEach(button => {
      button.onclick = () => {
        const page = pages[+button.dataset.go];
        if (!page) { tour.close(); return; }
        scroll.focus({preventScroll:true});
        scroll.scrollTo({top:page.offsetTop,behavior:reduce.matches?'instant':'smooth'});
      };
    });
    const bits = [...tour.querySelectorAll('.nd-bits button')];
    bits.forEach(bit => bit.onclick = () => {
      bit.textContent = bit.textContent === '1' ? '0' : '1';
      bit.setAttribute('aria-pressed', String(bit.textContent === '1'));
      const digits = bits.map(b => b.textContent).join('');
      tour.querySelector('output').textContent = digits + '₂ = ' + parseInt(digits,2) + '₁₀';
      pages[1].querySelector('.nd-art b').textContent = digits;
      pages[1].querySelector('code').textContent = bits.map((b,j) =>
        b.textContent === '1' ? 128 >> j : 0).join(' + ');
    });
    hero.prepend(cover);
    hero.classList.remove('op-wait');
    hero.classList.add('nd-ready');
  }
  const observer = new MutationObserver(mount);
  observer.observe(root,{childList:true,subtree:true});
  mount();
})();
