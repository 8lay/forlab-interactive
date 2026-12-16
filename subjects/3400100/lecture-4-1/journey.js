/* Unit 4 • ذاكرة وطن. The public timeline is separate from the account reader. */
(() => {
  const app = document.getElementById('app');
  const watch = new MutationObserver(mount);
  const moments = [
    {year:1921,title:'قيام الإمارة',section:7,body:'في أبريل 1921، قامت <em>إمارة شرق الأردن</em>. وسار العمل السياسي الحزبي بالتوازي مع بناء مؤسسات الدولة الناشئة في ظروف إقليمية وسياسية معقّدة.',note:'ارتبطت نشأة العمل الحزبي ببدايات بناء الدولة.',q:'متى قامت إمارة شرق الأردن؟'},
    {year:1946,title:'الاستقلال',section:10,body:'في مايو 1946 أُعلن <em>استقلال المملكة الأردنية الهاشمية</em>. وفي العام التالي صدر دستور نصّ على إقامة برلمان يتكوّن من مجلسين.',note:'يمثّل الاستقلال بداية المرحلة الأولى من الإصلاح السياسي في الوحدة.',q:'في أي عام أُعلن استقلال المملكة؟'},
    {year:1988,title:'أزمة الدينار',section:1,body:'أدّت الأزمة الاقتصادية إلى <em>انهيار الدينار الأردني</em>، وتبعتها برامج للتصحيح الاقتصادي بالشراكة مع صندوق النقد الدولي والبنك الدولي.',note:'إذا بقي دخل الأسرة ثابتًا وارتفعت الأسعار، فماذا تستطيع أن تشتري؟',q:'في أي عام وقعت الأزمة الاقتصادية التي أدّت إلى انهيار الدينار؟'},
    {year:1989,title:'الانتخابات النيابية',section:5,body:'عاد الأردنيون إلى صناديق الاقتراع لانتخاب <em>البرلمان الحادي عشر</em>. وشهد هذا العام تجميد العمل بالأحكام العرفية.',note:'تلا الانتخابات صدور الميثاق الوطني في 9 أبريل 1990.',q:'متى أُجريت انتخابات البرلمان الحادي عشر؟'},
    {year:2004,title:'رسالة عمّان',section:11,body:'في <em>9 نوفمبر 2004</em>، أصدر جلالة الملك عبد الله الثاني ابن الحسين رسالة عمّان لبيان حقيقة الإسلام وتنقيتها ممّا علق بها من مغالطات.',note:'تميّز الرسالة بين الأعمال التي تُمثّل الإسلام وتلك التي لا تُمثّله.',q:'في أي عام صدرت رسالة عمّان؟'},
    {year:2011,title:'التعديلات الدستورية',section:10,body:'شملت المراجعة الدستورية تعديل <em>45 مادة</em> ووضع 15 مادة جديدة. ونصّت على إنشاء محكمة دستورية وهيئة مستقلة للانتخاب.',note:'فرّق بين النص على إنشاء الهيئة في 2011 وتأسيسها بقانون في 2012.',q:'متى نصّت التعديلات على إنشاء هيئة مستقلة للانتخاب؟'}
  ];
  const paths = {
    cinema:'M3 7h18v13H3zM3 7V4l18-3v4L3 8M7 4l3 3m3-4 3 3M3 12h18M7 8l3 4m3-4 3 4',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
    menu:'M3 6h18M3 12h18M3 18h18',
    sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 5q7 7 0 14',
    mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
    expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
    shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
    play:'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
    list:'M4 6h11M4 12h11M4 18h11M19 6h1m-1 6h1m-1 6h1',
    pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',close:'M5 5l14 14M5 19 19 5',
    down:'M6 9l6 6 6-6',mark:'M4 15 17 2l5 5L9 20H4v-5ZM2 22h12M7 12l5 5',
    star:'M12 0l2.45 6.9L21.4 4.5l-3.9 6.2 6.2 4-7.3.8 1 7.3-5.4-5-5.4 5 1-7.3-7.3-.8 6.2-4-3.9-6.2 6.95 2.4Z'
  };
  const icon = key => `<svg class="mw-${key}" aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key]}"/></svg>`;
  const pad = i => String(i+1).padStart(2,'0');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.min(1,Math.max(0,value));
  function go(el) {
    if(!el)return;
    const far=Math.abs(el.getBoundingClientRect().top)>innerHeight*2;
    if(el.matches('.scene') && location.hash!=='#'+el.id)
      history.replaceState(null,'','#'+el.id);
    const image=el.querySelector('.scene-art img');
    if(image){image.fetchPriority='high';image.loading='eager';}
    el.scrollIntoView({block:'start',behavior:reduce.matches||far?'instant':'smooth'});
  }
  const archives = {
    map:['map.webp','خريطة بريطانية للمنطقة عام 1921','Middle_East_in_1921,_UK_Government_map,_Cab24-120-cp21-2607_(cropped).jpg'],
    independence:['independence.jpg','الملك عبد الله الأول يوم إعلان الاستقلال، 25 مايو 1946','King_Abdullah_I_of_Jordan_declaring_independence,_25_May_1946.jpg'],
    treaty:['treaty.webp','غلاف معاهدة التحالف بين بريطانيا وشرق الأردن، 22 مارس 1946','Treaty_of_Alliance_between_His_Majesty_in_respect_of_the_United_Kingdom_and_His_Highness_the_Amir_of_Trans-Jordan,_cmd._6779.pdf'],
    city:['city.webp','عمّان القديمة · مشهد افتتاحي تخيّلي مولّد بالذكاء الاصطناعي']
  };

  function historyWalk(cover, signedIn) {
    const root=document.createElement('div');
    root.className='mw';
    const round=(key,title)=>`<button class="mw-round" data-action="${key}" aria-label="${title}" title="${title}">${icon(key)}</button>`;
    const modes=['التجربة السينمائية','وضع الدراسة','ليلة الامتحان'];
    const index=moments.map((m,i)=>`<button data-jump="${i}"><time>${m.year}</time><i></i><span>${m.title}</span></button>`).join('');
    root.innerHTML=`
      <header class="mw-top">
        <div class="mw-brand"><a dir="ltr" href="https://forlab.me">For<span>Lab</span><i></i></a><a href="../">الثقافة الوطنية</a></div>
        <nav aria-label="وضع العرض">${modes.map((name,i)=>`<button data-mode="${i}">${icon(['cinema','book','bolt'][i])}${name}</button>`).join('')}</nav>
        <div class="mw-tools">${round('menu','القائمة')}${round('expand','ملء الشاشة')}${round('mute','تشغيل الموسيقى')}</div>
      </header>
      <div class="mw-film">
        <section class="mw-opening" aria-label="ذاكرة وطن">
          <div class="mw-frame">
            <div class="mw-shot" aria-hidden="true"><img loading="lazy" src="memory/city.webp" alt=""></div>
            <div class="mw-heading">
              <div class="mw-kicker">${icon('star')} الوحدة الرابعة <i></i> الأمن الوطني الأردني</div>
              <h1>ذَاكِرَةُ وَطَن</h1>
              <p>رحلة تفاعلية عبر ست محطات في تاريخ الأردن، من قيام الإمارة عام 1921 إلى التعديلات الدستورية عام 2011.</p>
              <div class="mw-actions">
                <button class="mw-cta" data-jump="0">${icon('play')}ابدأ الرحلة</button>
                <button data-action="index">${icon('list')}فهرس الوحدة</button>
              </div>
            </div>
            <div class="mw-shot mw-front" aria-hidden="true"><img loading="lazy" src="memory/city.webp" alt=""></div>
            <button class="mw-location" data-archive="city">${icon('pin')}عمّان القديمة</button>
            <nav class="mw-strip" aria-label="الخط الزمني">${index}</nav>
            <button class="mw-scroll" data-jump="0"><i></i>مرّر للاستكشاف</button>
          </div>
        </section>
        <div class="mw-scenes">${moments.map((m,i)=>`
          <article class="mw-event mw-e${i}" aria-label="${m.title}">
            <div class="mw-text">
              <div class="mw-folio">${icon('star')} ذاكرة وطن <span> / </span> المحطة ${pad(i)}</div>
              <time>${m.year}</time><h2>${m.title}</h2>
              <p>${m.body}</p>
              <aside>${m.note}</aside>
              <div class="mw-actions"><button class="mw-cta" data-jump="${i+1}">${i===5?'وضع الدراسة':moments[i+1].title}${icon('left')}</button>
              <button data-read="${i}">${icon('book')} اقرأ في الوحدة</button></div>
            </div>
            <div class="mw-art">${sceneArt(i)}</div>
          </article>`).join('')}</div>
      </div>
      <section class="mw-study" hidden></section>
      <section class="mw-exam mw-sheet" hidden></section>
      <dialog aria-label="ذاكرة وطن"><div class="mw-modal"></div></dialog>`;
    cover.before(root);
    const $=q=>root.querySelector(q);
    const all=q=>[...root.querySelectorAll(q)];
    const dialog=$('dialog'), modal=$('.mw-modal'), opening=$('.mw-opening'), frame=$('.mw-frame');
    const film=$('.mw-film'),study=$('.mw-study'),exam=$('.mw-exam');
    const scenes=all('.mw-event'), buttons=all('[data-mode]');
    const fab=()=>document.getElementById('forlab-theme')?.shadowRoot?.querySelector('.fab');
    let mode=0, current=0, lastScroll=0, queued=false, inReader=false;
    let launcher;
    function syncLauncher(){
      launcher=launcher||fab();
      if(launcher) launcher.style.display=inReader?'':'none';
    }
    const atlas=window.ForlabAtlas.create({el:study,app,moments,icon,archives,show,signedIn,go});
    function setMode(n,at) {
      if(mode===0) lastScroll=scrollY;
      if(inReader && /^#s\d+$/.test(location.hash))
        history.replaceState(null,'',location.pathname+location.search);
      mode=n;
      app.classList.toggle("mw-reading",signedIn || mode===1);
      [film,study,exam].forEach((el,i)=>{
        el.hidden=i!==mode;
        buttons[i].setAttribute('aria-pressed',String(i===mode));
      });
      if(n===1) {
        sound.stop();
        atlas.open(at);
      }
      if(n===2 && !exam.children.length) review(exam,signedIn);
      window.scrollTo({top:n===0?lastScroll:0,behavior:'instant'});
      paint();
    }
    function show(content,wide=false) {
      dialog.classList.toggle('mw-wide',wide);
      modal.innerHTML=round('close','إغلاق')+content;
      dialog.showModal();
      dialog.scrollTop=0;
    }
    function openBook(i) {
      if(signedIn) {
        go(i==null?cover:document.getElementById('s'+moments[i].section));
      } else document.getElementById('gateIn').click();
    }
    const sound=soundtrack($('[data-action=mute]'));
    const full=$('[data-action=expand]');
    if(!document.fullscreenEnabled) full.hidden=true;
    document.addEventListener('fullscreenchange',()=>{
      full.innerHTML=icon(document.fullscreenElement?'shrink':'expand');
      full.title=document.fullscreenElement?'الخروج من ملء الشاشة':'ملء الشاشة';
      full.setAttribute('aria-label',full.title);
    });
    const menu={
      menu:()=>show(`<h2>ذاكرة وطن</h2><div class="mw-links">
        <button data-action="home">الافتتاحية</button><button data-action="index">فهرس الوحدة</button>
        <button data-action="reader">${signedIn?'الكتاب الكامل':'تسجيل الدخول لفتح الكتاب الكامل'}</button>
        <button data-action="settings">إعدادات ForLab والحساب</button><a href="../">كل الوحدات</a>
        <button data-action="sources">مصادر الصور والنصوص</button></div>`),
      index:()=>show(`<h2>فهرس الوحدة</h2><p>الأمن الوطني الأردني</p><div class="mw-links">${index}
        <button data-action="reader">${icon('book')} ${signedIn?'فصول الكتاب الكامل':'سجّل الدخول لقراءة الكتاب الكامل'}</button></div>`),
      sources:()=>show(`<h2>المصادر</h2><p>الثقافة الوطنية، الوحدة الرابعة · الأمن الوطني الأردني. تستعرض الرحلة ست محطات من الوحدة.</p>
        <p>${archives.city[1]}. الدينار والختم رسوم توضيحية، والأسعار افتراضية. أغلفة المحطات مشاهد مولّدة بالذكاء الاصطناعي لأغراض الشرح.</p>
        <div class="mw-links">${['map','independence','treaty','amman1921','amman1940','amman1946'].map(k=>`<button data-archive="${k}">${archives[k][1]}</button>`).join('')}
        <a href="https://www.constituteproject.org/constitution/Jordan_2011?lang=ar" target="_blank" rel="noopener">الدستور الأردني · المادة 71 ↗</a></div>`),
      settings:()=>window.ForlabUI.openSettings(),
      reader:()=>openBook(),
      home:()=>{lastScroll=0;if(mode===0) go(opening);else setMode(0);},
      expand:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(),
      mute:sound.toggle,
      zoom:()=>modal.querySelector('img').classList.toggle('mw-enlarged')
    };
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(e.target===dialog) dialog.close();
      if(!b)return;
      const {action,jump,archive,read,mode:n}=b.dataset;
      if(dialog.open && dialog.contains(b) && action!=='zoom' && !b.closest('.at-prefs')) dialog.close();
      if(n!=null) {if(+n===0 && mode===0) menu.home();else setMode(+n,mode===0 && scrollY>=frame.offsetHeight?current:undefined);}
      if(jump!=null){
        if(+jump===6) return setMode(1);
        if(mode!==0) setMode(0);
        go(scenes[jump]);
      }
      if(read!=null) signedIn?openBook(+read):setMode(1,+read);
      if(archive && archives[archive]) {
        const [file,caption,source]=archives[archive];
        show(`<button class="mw-zoom" aria-label="تكبير الصورة أو تصغيرها" data-action="zoom"><img src="memory/${file}" alt="${caption}"></button>
        <p>${caption}</p>${source?`<a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:${source}">ويكيميديا كومنز ↗</a>`:''}`,true);
      }
      menu[action]?.();
    });
    basket($('.mw-art .mw-basket'));
    const vote=$('.mw-vote');
    vote.onclick=()=>{
      const cast=vote.classList.toggle('mw-cast');
      vote.querySelector('span').textContent=cast?'أعد التجربة':'أودِع ورقة الاقتراع';
    };
    const compare=$('.mw-compare');
    const slider=compare.querySelector('input');
    compare.oninput=()=>{
      const ratio=slider.value/100;
      compare.style.setProperty('--split',ratio);
      const result=ratio===.5?'مجلس النواب ← القضاء':ratio<.5?'قبل التعديل · مجلس النواب':'بعد التعديل · القضاء';
      slider.setAttribute('aria-valuetext',result);
      compare.querySelector('output').textContent=result;
    };
    compare.oninput();
    function paint(){
      queued=false;
      const height=innerHeight;
      const next=root.getBoundingClientRect().bottom<=85;
      if(inReader!==next){
        inReader=next;
        if(next) sound.stop();
        syncLauncher();
      }
      app.classList.toggle('mw-active',!inReader);
      if(!launcher) syncLauncher();
      root.classList.toggle('mw-scrolled',mode!==0 || scrollY>24);
      if(mode===1 && !inReader && !reduce.matches){
        const top=study.querySelector('.at-cover');
        if(top && scrollY<height)top.style.setProperty('--fo-pan',Math.min(30,scrollY*.1)+'px');
      }
      if(mode || inReader)return;
      const progress=reduce.matches?0:clamp(scrollY/Math.max(1,opening.offsetHeight-frame.offsetHeight));
      frame.style.setProperty('--travel',progress);
      if(frame.inert!==(progress>.86)) frame.inert=progress>.86;
      if(scrollY<frame.offsetHeight) current=0;
      scenes.forEach((scene,i)=>{
        const rect=scene.getBoundingClientRect();
        if(rect.top<height*.54 && rect.bottom>=height*.54) current=i;
        if(rect.top>height || rect.bottom<0)return;
        const p=reduce.matches?1:clamp((height-rect.top)/(height+.35*rect.height));
        scene.style.setProperty('--p',p);
        scene.classList.toggle('mw-seen',reduce.matches || rect.top<height*.72);
      });
    }
    const queue=()=>{if(!queued){requestAnimationFrame(paint);queued=true;}};
    addEventListener('scroll',queue,{passive:true});
    addEventListener('resize',queue);
    addEventListener('load',queue);
    reduce.addEventListener('change',queue);
    if(signedIn) {
      const resume=document.createElement('button');
      resume.type='button';
      resume.className='uj-btn uj-resume';
      resume.innerHTML=icon('cinema')+' ذاكرة وطن';
      resume.onclick=menu.home;
      cover.querySelector('.uj-eyeline').append(resume);
      const back=document.createElement('button');
      back.type='button';
      back.className='uj-btn uj-library';
      back.title='العودة إلى وضع الدراسة';
      back.setAttribute('aria-label',back.title);
      back.innerHTML=icon('book')+'<span>وضع الدراسة</span>';
      back.onclick=()=>setMode(1);
      const settings=document.createElement('button');
      settings.className='uj-btn uj-type';
      settings.title='إعدادات القراءة';
      settings.setAttribute('aria-label',settings.title);
      settings.textContent='أ⁺';
      settings.onclick=atlas.settings;
      const bar=app.querySelector('.uj-now');
      bar.prepend(back);
      bar.append(settings);
    }
    const studyLink=new URLSearchParams(location.search).get('mode')==='study';
    if (!studyLink && !location.hash) {
      const opener=$('.mw-shot img');
      opener.fetchPriority='high';
      opener.loading='eager';
    }
    setMode(studyLink ? 1 : 0);
    // This page can already be read with its embedded previews. A slow
    // photograph must not keep the site-wide load screen above it.
    if(studyLink || signedIn && location.hash){
      requestAnimationFrame(()=>document.getElementById('forlab-loader')?.classList.add('fl-out'));
    }
    return atlas;
  }

  function sceneArt(i) {
    switch(i) {
      case 0: return `<button class="mw-map" data-archive="map" aria-label="تكبير خريطة 1921">
          <img loading="lazy" src="memory/map.webp" alt="خريطة للمنطقة عام 1921">
          <svg viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M45 38C31 33 23 59 33 62S55 34 41 38Q32 42 31 52" /></svg>
          <span>${icon('expand')} خريطة عام 1921</span></button>`;
      case 1: return `<div class="mw-album">
        <button data-archive="treaty"><img loading="lazy" src="memory/treaty.webp" alt="غلاف معاهدة التحالف">${icon('expand')}</button>
        <button data-archive="independence"><img loading="lazy" src="memory/independence.jpg" alt="إعلان الاستقلال">${icon('expand')}</button>
        <b>المملكة الأردنية الهاشمية<br>${icon('star')}<br>٢٥ أيار ١٩٤٦</b></div>`;
      case 2: return `<div class="mw-money" aria-hidden="true"><div class="mw-coin">
        ${Array.from({length:9},(_,j)=>`<i style="--z:${j-4}"></i>`).join('')}
        <div>الأردن<strong>١</strong>دينار واحد</div><div>دينار واحد<strong>${icon('star')}</strong>الأردن</div>
        </div></div><div class="mw-basket"></div>`;
      case 3: return `<button class="mw-vote"><i>${icon('star')}<br>ورقة اقتراع</i><b>${icon('star')}</b><span>أودِع ورقة الاقتراع</span></button>`;
      case 4: return `<div class="mw-letter">${icon('star')}<b>رسالة عمّان</b>
        <span>«هذا بيان للناس،</span><span>لإخوتنا في ديار الإسلام،</span><span>وفي أرجاء العالم…»</span>
        <small>9 نوفمبر 2004</small></div>
        <a class="mw-original" href="https://ammanmessage.com/رسالة-عمان/" target="_blank" rel="noopener">نصّ رسالة عمّان ↗</a>`;
      case 5: return `<div class="mw-compare"><h3>الدستور الأردني</h3><small>المادة 71 · مقتطفان</small>
        <div><b>قبل التعديل</b><p>«لمجلس النواب حق الفصل في صحة نيابة أعضائه»</p></div>
        <div><b>بعد التعديل</b><p>«يختص القضاء بحق الفصل في صحة نيابة أعضاء مجلس النواب»</p></div>
        <input aria-label="مقارنة النصين قبل التعديل وبعده" type="range" value="50" dir="ltr">
        <footer>قبل التعديل <span>بعد التعديل</span></footer><output></output></div>`;
    }
  }

  function basket(box) {
    const goods=[['خبز',1],['أرز',2],['زيت',3]];
    box.innerHTML=`<h3>ماذا تشتري بعشرة دنانير؟</h3><small>محاكاة تعليمية بأسعار افتراضية</small>
      ${goods.map(([label,cost])=>`<div><label>${label} · ${cost} د.أ</label>
      <button aria-label="أضف ${label}">+</button><b>1</b><button aria-label="أنقص ${label}">−</button></div>`).join('')}
      <label>ارتفاع الأسعار <b></b><input type="range" min="0" max="100" step="5" value="25"></label>
      <output aria-live="polite"></output>
      <p>عندما ترتفع الأسعار وتتراجع قدرة الأسر على تلبية احتياجاتها، يتّضح أثر الأمن الاقتصادي في استقرار المجتمع والأمن الوطني.</p>`;
    const rows=[...box.querySelectorAll('div')],range=box.querySelector('input');
    function update(){
      const before=rows.reduce((total,row,i)=>total+Number(row.querySelector('b').textContent)*goods[i][1],0);
      const after=before*(1+range.value/100);
      box.querySelector('label b').textContent=range.value+'%';
      box.querySelector('output').innerHTML=`قبل الارتفاع ${before} د.أ · بعده ${after.toFixed(2)} د.أ<br>${after>10?'ينقصك':'يتبقى لك'} ${Math.abs(10-after).toFixed(2)} د.أ`;
    }
    rows.forEach(row=>{
      const qty=row.querySelector('b'),[plus,minus]=row.querySelectorAll('button');
      function change(delta){
        const n=Number(qty.textContent)+delta;
        qty.textContent=n;
        minus.disabled=n===0;
        plus.disabled=n===10;
        update();
      }
      plus.onclick=()=>change(1);
      minus.onclick=()=>change(-1);
    });
    range.oninput=update;
    update();
  }

  function review(el,signedIn){
    el.innerHTML=`<div class="mw-paper"><div class="mw-folio">${icon('bolt')} ليلة الامتحان</div>
      <h2>اختبر ذاكرتك</h2><div class="mw-question"></div>
      <h3>التواريخ والملخّصات</h3>
      ${moments.map(m=>`<details><summary><time>${m.year}</time> ${m.title}</summary><p>${m.body} ${m.note}</p></details>`).join('')}
      ${signedIn?'<div class="mw-links"><a href="study/">ورقة الحفظ والتدريب</a><a href="#s14">ملخّص الوحدة</a><a href="#quiz">اختبار الوحدة</a></div>':''}
      <button class="mw-cta" data-action="reader">فتح الوحدة الكاملة ${icon('book')}</button></div>`;
    const panel=el.querySelector('.mw-question');
    let order,score,n;
    function start(){
      order=moments.slice();
      for(let j=5;j>0;j--){
        const k=Math.floor(Math.random()*(j+1));
        [order[j],order[k]]=[order[k],order[j]];
      }
      score=n=0;
      question();
    }
    function question(){
      const m=order[n];
      if(!m) {
        panel.innerHTML=`<p>نتيجتك ${score} من 6</p><button class="mw-cta">إعادة الاختبار</button>`;
        panel.querySelector('button').onclick=start;
        return;
      }
      panel.innerHTML=`<small>السؤال ${n+1} من 6</small><h3>${m.q}</h3>
        <nav>${moments.map(s=>`<button>${s.year}</button>`).join('')}</nav>
        <div role="status"></div><button class="mw-cta" hidden>${n===5?'النتيجة':'السؤال التالي'} ${icon('left')}</button>`;
      const next=panel.lastChild, choices=panel.querySelectorAll('nav button');
      choices.forEach((b,i)=>b.onclick=()=>{
        const correct=moments[i]===m;
        if(correct)score++;
        choices.forEach((c,j)=>{c.disabled=true;c.setAttribute('aria-pressed',String(moments[j]===m));});
        panel.querySelector('[role=status]').innerHTML=`<p>${correct?'إجابة صحيحة':'الإجابة الصحيحة '+m.year} · ${m.title}</p>${m.note}`;
        next.hidden=false;
      });
      next.onclick=()=>{n++;question();};
    }
    start();
  }

  // Quiet plucked notes, started exclusively by a user gesture.
  function soundtrack(button){
    let audio,timer,beat=0;
    function play(){
      const f=[196,293.66,311.13,392,293.66,233.08,196,146.83][beat++%8];
      [f,f/2,f*2].forEach((hz,i)=>{
        const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
        osc.frequency.value=hz;
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime([.065,.035,.012][i],t+.09);
        gain.gain.exponentialRampToValueAtTime(.0001,t+4);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);osc.stop(t+4);
      });
    }
    function label(on){
      button.innerHTML=icon(on?'sound':'mute');
      button.title=on?'كتم الموسيقى':'تشغيل الموسيقى';
      button.setAttribute('aria-label',button.title);
      button.setAttribute('aria-pressed',String(on));
    }
    function stop(){
      clearInterval(timer);
      audio?.close();audio=null;
      label(false);
    }
    function toggle(){
      if(audio)return stop();
      audio=new AudioContext();
      play();timer=setInterval(play,1600);label(true);
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    return {toggle,stop};
  }

  watch.observe(app,{childList:true});
  mount();
  function mount() {
    const gate=app.querySelector('#gateIn')?.closest('.gate');
    if(gate) {
      watch.disconnect();
      gate.hidden=true;
      historyWalk(gate,false);
      return;
    }
    const unit = window.LECTURE;
    const sections = [...app.querySelectorAll('main > .scene')];
    const board = app.querySelector('.cb');
    if (!unit || !board || !sections.length || sections.length !== unit.scenes.length) return;
    watch.disconnect();
    // The reader and the optional tour share the same photographic plates.
    const art=window.ForlabAtlas.plate;
    const folio=window.ForlabFolio;
    const pages = [[1,1],[2,2],[2,3],[3,5],[6,8],[9,11],[12,15],[15,19],[19,23],[24,27],[27,28],[28,30],[30,31],[1,31]];
    const pad = n => String(n).padStart(2,'0');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const scroll=go;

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
      '<div class="uj-title"><div class="uj-eyeline">'+icon('star')+' الثقافة الوطنية <i></i> الوحدة الرابعة</div>'+
      '<h2>الأمن الوطني الأردني</h2>'+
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
      const link = node('a','uj-frame','<img loading="lazy" alt=""><b>'+pad(i+1)+'</b><strong></strong>');
      link.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();go(sections[i]);}};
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
    folio.approach(intro,()=>{
      intro.classList.add('fo-near');
      reel.querySelectorAll('img').forEach((img,i)=>img.src=art(i,true));
    });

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
    topic.title='فهرس الفصل';
    topic.onclick=()=>sections[current].journey.rail.showModal();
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
      const view=button('عرض الصورة ومصدرها','expand',()=>atlas.enlarge(i));
      caption.append(paper,view);
      const rail=node('dialog','fo-index','<header><h2></h2></header>');
      rail.querySelector('h2').textContent=scene.nav;
      rail.querySelector('header').append(button('إغلاق','close',()=>rail.close()));
      rail.setAttribute('aria-label','فهرس الفصل');
      rail.onclick=e=>{if(e.target===rail)rail.close();};
      app.append(rail);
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
        stop.onclick = ()=>{rail.close();scroll(block);};
        list.append(stop);
        stops.push({block,stop});
      });
      const column = node('div','uj-column');
      rail.append(button('فصول الكتاب','book',()=>{rail.close();atlas.library();}));
      rail.lastChild.append('فصول الكتاب');
      if(stops.length) rail.append(list);
      rail.append(node('a','uj-sheet',icon('layers')+' ورقة الحفظ والتدريب'));
      rail.lastChild.href='study/';
      const spread = node('div','uj-spread');
      section.querySelector('.scene-cover').after(spread);
      spread.append(column);
      section.querySelector('.sc-map')?.remove();
      folio.compose(section,column,blocks,i,go);
      column.append(section.querySelector('.sec-end'));
      section.journey = {stops,rail};
    });
    document.documentElement.classList.add('journey');
    const atlas=historyWalk(intro,true);
    let pending=false;
    function paint(){
      pending=false;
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
      const selected = stops.findLastIndex(t=>t.block.getBoundingClientRect().top<=edge);
      if(rail.selected!==selected){
        rail.selected=selected;
        stops.forEach(({stop},k)=>stop.classList.toggle('uj-live',k===selected));
      }
      folio.update(s, reduce.matches);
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
