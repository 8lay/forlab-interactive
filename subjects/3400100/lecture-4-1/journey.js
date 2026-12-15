/* National Culture, Unit 4. Enhance only the lesson the engine has already opened. */
(() => {
  const app = document.getElementById('app');
  const watch = new MutationObserver(mount);
  watch.observe(app, {childList:true});
  mount();

  // A public historical introduction. The reader and its original pages stay account-only.
  function historyWalk(cover, signedIn) {
    const moments = [
      [1921,'قيام الإمارة','بدأت مع قيام إمارة شرق الأردن مرحلة بناء مؤسسات الدولة.',6,7],
      [1946,'استقلال المملكة','في أيار من هذا العام أُعلن استقلال المملكة الأردنية الهاشمية.',10,10],
      [1988,'أزمة الدينار','تراجعت قيمة الدينار الأردني. كيف تؤثر أزمة اقتصادية في الأمن الوطني؟',12,1],
      [1989,'عودة الانتخابات','في العام التالي للأزمة، عاد الأردنيون إلى صناديق الاقتراع لانتخاب مجلس النواب.',7,1],
      [2004,'رسالة عمّان','في التاسع من تشرين الثاني صدرت رسالة عمّان، إحدى المحطات التي تتناولها الوحدة في بُعدها الثقافي.',1,13],
      [2011,'التعديلات الدستورية','شملت المراجعة تعديل ٤٥ مادة دستورية وإضافة ١٥ مادة جديدة.',2,10]
    ];
    const walk = document.createElement('section');
    walk.className = 'jh-walk';
    walk.setAttribute('aria-label','محطات من تاريخ الأردن');
    walk.innerHTML = `<nav aria-label="اختر سنة"><div class="jh-line"></div>
      ${moments.map(([year,title],i)=>`<button type="button" aria-label="${year} · ${title}" data-index="${i}">${year}</button>`).join('')}
      </nav>
      ${moments.map(([year,title,body,image,section],i)=>`
        <article aria-label="${title}">
          <div class="jh-photo"><img loading="lazy" alt="" src="../art/s${String(image).padStart(2,'0')}.webp"></div>
          <div class="jh-copy">
            <div class="jh-kicker">تاريخ الأردن　 /　 0${i+1}　من　06</div>
            <time datetime="${year}">${year}</time>
            <h2>${title}</h2><p>${body}</p>
            ${signedIn?`<a href="#s${section}">اقرأ في الوحدة　←</a>`:''}
            ${i===moments.length-1?`<button type="button" class="jh-end">${signedIn?'ابدأ دراسة الوحدة':'سجّل الدخول لدراسة الوحدة'}　←</button>`:''}
          </div>
        </article>`).join('')}`;
    cover.after(walk);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const panels = [...walk.querySelectorAll('article')];
    const years = [...walk.querySelectorAll('nav button')];
    const go = target => target.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'});
    years.forEach((b,i)=>b.onclick=()=>go(panels[i]));
    walk.querySelector('.jh-end').onclick=()=>document.getElementById(signedIn?'startBtn':'gateIn').click();
    const launch = document.createElement('button');
    launch.className='jh-launch';
    launch.type='button';
    launch.textContent='رحلة عبر الزمن　↓';
    launch.onclick=()=>go(panels[0]);
    cover.querySelector(signedIn?'.uj-actions':'.gate-row').prepend(launch);
    const depth = document.createElement('div');
    depth.className='jh-depth';
    depth.setAttribute('aria-hidden','true');
    // Separate paper ridges and a hand-drawn contour rising over the panorama.
    depth.innerHTML=`<svg viewBox="0 0 1440 180" preserveAspectRatio="none">
      <path fill="#093f46" d="M0 42L92 48 177 77 295 61 375 87 503 107 636 82 744 105 866 112 1024 53 1189 69 1310 10 1440 38V180H0Z"/>
      <path fill="#052832" d="M0 53L120 84 190 78 265 89 338 120 482 99 534 127 653 93 756 127 904 116 1028 89 1192 122 1360 60 1440 55V180H0Z"/>
      <path stroke="#efbc79" stroke-width="1.2" fill="#031e26" d="M0 92Q188 80 388 138T775 138T1132 125T1440 88V180H0Z"/>
    </svg>`;
    cover.prepend(depth);
    let frame=0, active=-1;
    const controller=new AbortController();
    const draw=()=>{
      frame=0;
      if(!walk.isConnected){controller.abort();return;}
      const h=innerHeight, mid=h*.52;
      const pos=cover.getBoundingClientRect();
      cover.style.setProperty('--jh-y',reduce.matches?'0px':Math.min(h,Math.max(0,-pos.top))*.21+'px');
      let index=0, progress=0;
      panels.forEach((panel,i)=>{
        const r=panel.getBoundingClientRect();
        if(r.top<=mid)index=i;
        if(r.bottom<0||r.top>h)return;
        const t=(mid-r.top)/r.height;
        if(t>=0)progress=i+t-.5;
        panel.style.setProperty('--jh-photo',reduce.matches?'0%':((t-.5)*17)+'%');
      });
      if(active!==index){
        active=index;
        years.forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
      }
      walk.style.setProperty('--jh-progress',Math.min(1,Math.max(0,progress/(years.length-1))));
    };
    const queue=()=>{if(!frame)frame=requestAnimationFrame(draw)};
    const options={passive:true,signal:controller.signal};
    addEventListener('scroll',queue,options);
    addEventListener('resize',queue,options);
    reduce.addEventListener('change',queue,options);
    draw();
  }

  function mount() {
    const gate=app.querySelector('#gateIn')?.closest('.gate');
    if(gate && !gate.classList.contains('jh-entry')){
      gate.classList.add('jh-entry');
      gate.querySelector('h1').innerHTML='الأمن الوطني <span>الأردني</span>';
      gate.querySelector('.gate-k').textContent='الثقافة الوطنية　 /　 الوحدة الرابعة';
      gate.querySelector('p:not(.gate-k)').textContent='من قيام الإمارة إلى التعديلات الدستورية، تتبّع ست محطات في تاريخ الأردن. سجّل الدخول لقراءة الوحدة وحفظ تقدّمك.';
      historyWalk(gate,false);
    }
    const unit = window.LECTURE;
    const sections = [...app.querySelectorAll('main > .scene')];
    const board = app.querySelector('.cb');
    if (!unit || !board || !sections.length || sections.length !== unit.scenes.length) return;
    watch.disconnect();
    // Keep the art object-based in the reel, section covers and full-screen tour.
    const alternate = {'s05.webp':'s12.webp','s13.webp':'s01.webp'};
    unit.scenes.forEach(s=>{if(alternate[s.art])s.art=alternate[s.art]});
    app.querySelectorAll('img[src],img[data-src]').forEach(img=>{
      for(const attr of ['src','data-src']){
        const path=img.getAttribute(attr);
        if(path && path.includes('/art/'))img.setAttribute(attr,path.replace(/s(05|13)\.webp$/,key=>alternate[key]));
      }
    });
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
    historyWalk(intro,true);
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
