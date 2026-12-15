/* National Culture, Unit 4. Enhance only the lesson the engine has already opened. */
(() => {
  const app = document.getElementById('app');
  const watch = new MutationObserver(mount);
  watch.observe(app, {childList:true});
  mount();

  function mount() {
    const unit = window.LECTURE;
    const sections = [...app.querySelectorAll('main > .scene')];
    const board = app.querySelector('.cb');
    if (!unit || !board || !sections.length || sections.length !== unit.scenes.length) return;
    watch.disconnect();
    const pages = [[1,1],[2,2],[2,3],[3,5],[6,8],[9,11],[12,15],[15,19],[19,23],[24,27],[27,28],[28,30],[30,31],[1,31]];
    const pad = n => String(n).padStart(2,'0');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const scroll = target => target.scrollIntoView({behavior:reduce.matches?'instant':'smooth',block:'start'});
    const art = (i,thumb=false) => '../art/' + (thumb?'thumb/':'') + unit.scenes[i].art;
    const node = (tag, cls, html='') => {
      const n = document.createElement(tag);
      n.className = cls;
      n.innerHTML = html;
      return n;
    };
    const shapes = {
      book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
      left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',
      close:'M5 5l14 14M5 19 19 5',expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
      layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
      play:'M6 3l14 9-14 9z',check:'M4 12l5 5L20 6',
      star:'M12 1l2.5 6 6-2-3 6 5 4-6.5.8-.2 6.2L12 17l-4.5 5 .2-6.2L1 15l5.5-4-3-6 6 2z'
    };
    const icon = k => '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[k]+'"/></svg>';
    const button = (name,ico,fn) => {
      const b = node('button','uj-btn',icon(ico));
      b.type = 'button';
      b.setAttribute('aria-label',name);
      b.title = name;
      b.onclick = fn;
      return b;
    };
    const intro = node('section','uj-intro',
      '<div class="uj-sky"><img alt="" fetchpriority="high" src="amman.webp"></div>'+
      '<div class="uj-title"><div class="uj-eyeline">'+icon('star')+' الثقافة الوطنية <i></i> الوحدة الرابعة</div>'+
      '<h1>الأمن الوطني <span>الأردني</span></h1>'+
      '<div class="uj-actions"></div></div>'+
      '<nav class="uj-menu" aria-label="أقسام الوحدة"><div class="uj-label"><strong>فصول الوحدة</strong><span>١٣ قسمًا وملخّص</span></div><div class="uj-reel"></div></nav>');
    const hero = app.querySelector('main .hero');
    const start = hero.querySelector('#startBtn');
    const actions = intro.querySelector('.uj-actions');
    const book = bookReader();
    const read = button('صفحات الكتاب','book',()=>book(1));
    read.append('الكتاب الأصلي');
    start.classList.add('uj-start');
    actions.append(start,read);
    const reel = intro.querySelector('.uj-reel');
    unit.scenes.forEach((s,i)=>{
      const link = node('a','uj-frame','<img alt="" src="'+art(i,true)+'"><b>'+pad(i+1)+'</b><strong></strong>');
      link.lastChild.textContent = s.nav;
      link.href = '#s'+(i+1);
      link.title = s.title;
      reel.append(link);
    });
    const nudge = dir => reel.scrollBy({left:dir * Math.max(160,reel.clientWidth*.79),behavior:reduce.matches?'instant':'smooth'});
    const back = button('الأقسام السابقة','right',()=>nudge(1));
    const next = button('الأقسام التالية','left',()=>nudge(-1));
    const label = intro.querySelector('.uj-label');
    label.append(back,next);
    function bounds() {
      back.disabled = reel.scrollLeft >= -2;
      next.disabled = reel.scrollWidth - reel.clientWidth + reel.scrollLeft < 2;
    }
    reel.addEventListener('scroll', bounds, {passive:true});
    new ResizeObserver(bounds).observe(reel);
    const tour = button('جولة مصوّرة','play',()=>{
      board.classList.toggle('uj-show');
      tour.setAttribute('aria-expanded',String(board.classList.contains('uj-show')));
      window.dispatchEvent(new Event('resize'));
      if (board.classList.contains('uj-show')) scroll(board);
    });
    tour.append('جولة مصوّرة');
    tour.setAttribute('aria-expanded','false');
    actions.append(tour);
    board.before(intro);
    const overview = node('details','uj-about','<summary>عن الوحدة وأهدافها</summary>');
    hero.prepend(overview);
    for(const child of [...hero.children]) {
      if(child !== overview && !child.matches('.cta')) overview.append(child);
    }
    hero.querySelector('.cta').prepend(overview);
    // Keep existing quiz, notes, recall, XP and the section IDs intact.
    const bar = node('nav','uj-now','<button type="button" class="uj-topic"></button><div class="uj-meter"><i></i></div>');
    bar.setAttribute('aria-label','أدوات القسم');
    const topic = bar.firstChild;
    topic.onclick = ()=>document.getElementById('menuBtn').click();
    const meter = bar.querySelector('i');
    let current = -1;
    const source = button('صفحات القسم','book',()=>book(pages[current][0]));
    const practice = button('تدرّب','layers',()=>{
      const section = sections[current];
      scroll(section.querySelector('.uj-practice') || document.getElementById('quiz'));
    });
    practice.append('تدرّب');
    bar.append(source,practice);
    bar.hidden = true;
    app.append(bar);
    sections.forEach((section,i)=>{
      const scene = unit.scenes[i];
      const blocks = [...section.querySelectorAll(':scope > .block')];
      const [a,b] = pages[i];
      const caption = section.querySelector('.sc-cap');
      const paper = button('افتح صفحات الكتاب','book',()=>book(a));
      paper.append(a===b?'صفحة '+a:'الصفحات '+a+' إلى '+b);
      caption.append(paper);
      const rail = node('aside','uj-rail','<div class="uj-still"><img loading="lazy" alt="" src="'+art(i)+'"><b>'+pad(i+1)+'</b></div><strong></strong>');
      rail.querySelector('strong').textContent = scene.nav;
      const list = node('div','uj-stops');
      const stops = [];
      blocks.forEach((block,j)=>{
        const item = scene.blocks[j];
        block.dataset.kind = item.t;
        if(item.t==='drill') block.classList.add('uj-practice');
        if(!['sub','drill','order','sort','hook','timeline'].includes(item.t)) return;
        const name = {order:'رتّب الأحداث',sort:'صنّف',drill:'عدّد وعلّل',timeline:'الخط الزمني',hook:'ملقط ذاكرة'}[item.t];
        if(item.t==='hook' && scene.blocks.some(b=>b.t==='sub')) return;
        const stop = node('button','uj-stop');
        stop.textContent = name || block.querySelector('h3')?.textContent || block.textContent;
        stop.onclick = ()=>scroll(block);
        list.append(stop);
        stops.push({block,stop});
      });
      const column = node('div','uj-column');
      if(stops.length) rail.append(list);
      rail.append(node('a','uj-sheet',icon('layers')+' ورقة الحفظ والتدريب'));
      rail.lastChild.href='study/';
      const spread = node('div','uj-spread');
      section.querySelector('.scene-cover').after(spread);
      spread.append(rail,column);
      const map = section.querySelector('.sc-map');
      if(map) column.append(map);
      column.append(...blocks,section.querySelector('.sec-end'));
      section.journey = {stops,rail};
    });
    document.documentElement.classList.add('journey');
    const sky = intro.querySelector('.uj-sky img');
    let pending=false;
    function paint(){
      pending=false;
      if(!reduce.matches && scrollY < intro.offsetHeight+200)
        sky.style.transform='translateY('+scrollY*.16+'px)';
      const edge = Math.min(215,innerHeight*.32);
      const i = sections.findLastIndex(s=>s.getBoundingClientRect().top < edge);
      if(i<0 || sections[i].getBoundingClientRect().bottom < edge) {
        bar.hidden = true;
        return;
      }
      const s = sections[i], rect=s.getBoundingClientRect();
      bar.hidden = false;
      if(current!==i){
        current=i;
        const [a,b] = pages[i];
        source.innerHTML=icon('book')+' ص '+(a===b?a:'<bdi dir="ltr">'+a+'–'+b+'</bdi>');
        topic.textContent=pad(i+1)+'  ·  '+unit.scenes[i].nav;
      }
      const fraction = Math.max(0,Math.min(1,(edge-rect.top)/rect.height));
      meter.style.transform='scaleX('+fraction+')';
      const {stops,rail}=s.journey;
      if(rail.offsetWidth){
        rail.style.setProperty('--step',fraction);
        const selected = stops.findLastIndex(t=>t.block.getBoundingClientRect().top<=edge);
        if(rail.selected!==selected){
          rail.selected=selected;
          stops.forEach(({stop},k)=>stop.classList.toggle('uj-live',k===selected));
          if(selected>=0) {
            const el=stops[selected].stop;
            el.parentNode.scrollTop=el.offsetTop-el.parentNode.clientHeight/2;
          }
        }
      }
    }
    function schedule(){ if(!pending){pending=true;requestAnimationFrame(paint);} }
    addEventListener('scroll',schedule,{passive:true});
    addEventListener('resize',schedule);
    schedule();

    function bookReader(){
      const modal=node('dialog','uj-book','<header><b>الوحدة الرابعة</b><select aria-label="رقم الصفحة"></select></header><div class="uj-page" tabindex="0"><p role="status"></p><img hidden alt=""></div><footer></footer>');
      modal.setAttribute('aria-label','صفحات الكتاب الأصلي');
      const head=modal.firstChild, foot=modal.lastChild, sheet=modal.querySelector('.uj-page');
      const select=head.querySelector('select'), img=sheet.querySelector('img'), status=sheet.querySelector('p');
      for(let i=1;i<=31;i++) select.add(new Option('صفحة '+i+' من 31',i));
      const zoom=button('تكبير الصفحة','expand',()=>{
        const large=sheet.classList.toggle('uj-large');
        zoom.setAttribute('aria-pressed',String(large));
        zoom.lastChild.textContent=large?'تصغير':'تكبير';
      });
      zoom.append('تكبير');
      const close=button('إغلاق','close',()=>modal.close());
      const prev=button('الصفحة السابقة','right',()=>openPage(+select.value-1));
      const next=button('الصفحة التالية','left',()=>openPage(+select.value+1));
      prev.append('السابقة');
      next.prepend('التالية');
      head.append(close);
      foot.append(prev,zoom,next);
      document.body.append(modal);
      select.onchange=()=>openPage(+select.value);
      let version=0;
      modal.onclose=()=>{version++;img.removeAttribute('src');};
      modal.addEventListener('keydown', e=>{
        e.stopPropagation();
        if(e.target===select || sheet.classList.contains('uj-large')) return;
        if(e.key==='ArrowLeft') next.click();
        if(e.key==='ArrowRight') prev.click();
      });
      async function openPage(n){
        if(!modal.open) modal.showModal();
        const id=++version;
        select.value=n;
        prev.disabled=n===1;
        next.disabled=n===31;
        sheet.scrollTop=0;
        sheet.scrollLeft=0;
        img.hidden=true;
        status.hidden=false;
        status.textContent='جارٍ فتح الصفحة…';
        try {
          const r=await window.ForlabAccount.call('GET','/api/lectures/3400100/4.1/pages/'+n);
          if(id!==version)return;
          if(!r.ok || !r.json.image) throw Error();
          img.src='data:image/webp;base64,'+r.json.image;
          await img.decode();
          if(id!==version)return;
          img.alt='الوحدة الرابعة، صفحة '+n;
          img.hidden=false;
          status.hidden=true;
        } catch {
          if(id!==version)return;
          status.textContent='تعذّر فتح الصفحة. ';
          const retry=node('button','uj-btn','حاول مجددًا');
          retry.onclick=()=>openPage(n);
          status.append(retry);
        }
      }
      return openPage;
    }
  }
})();
