/* ذاكرة وطن · Illustrated study edition. Only the six public stops live here.
   The book index is built from the signed-in reader, after the account check. */
window.ForlabAtlas = (() => {
  const folder = 'memory/atlas/';
  const image = (key,small=false) => folder+(small?'thumb/':'')+key+'.webp';
  const covers = {
    military:'قبّعة عسكرية ومنظار وخريطة',
    wheat:'حقول القمح وقناة ريّ عند أطراف المدينة',
    homeland:'العلم الأردني فوق عمّان',
    chamber:'منصّة الخطاب في قاعة نيابية',
    density:'الأحياء السكنية وشبكة الطرق في المدينة',
    rift:'الجبال ومجرى النهر في الغور',
    justice:'ميزان العدالة في أروقة المحكمة',
    classroom:'مقاعد الدراسة في مدرسة ريفية',
    epilogue:'كتاب وغصن زيتون يطلّان على عمّان'
  };
  const plates = ['amman1940','capital','valley','military','wheat','homeland','chamber',
    'density','rift','amman1946','justice','port','classroom','epilogue'];
  const plate = (i,small) => !small&&covers[plates[i]]?responsive(plates[i]).src:image(plates[i],small);
  function responsive(k) {
    const src='memory/page/'+k+'.webp';
    const width=covers[k]&&k!=='epilogue'?1254:1360;
    return {src,thumb:image(k,true),srcset:'memory/mobile/'+k+'.webp 840w, '+src+' '+width+'w'};
  }
  window.LECTURE_META.photos=plates.map(responsive);
  const captions = {
    rail:'قطار على سكة الحجاز قرب عمّان',
    market:'ميزان في سوق عمّان',
    ballot:'صندوق اقتراع في قاعة انتخابية',
    mosque:'مسجد الملك عبد الله الأول في عمّان',
    law:'كتاب قانون وقلم على مكتب',
    capital:'جبل القلعة وبيوت عمّان',
    palace:'قصر يعلوه العلم الأردني',
    valley:'بساتين الزيتون في شمال الأردن',
    wadi:'جبال وادي رم',
    port:'ميناء العقبة'
  };
  const photos = {
    amman1921:['اجتماعات في عمّان، نيسان 1921','Meetings_of_British,_Arab,_and_Bedouin_officials_in_Amman,_Transjordan,_April_1921.png'],
    amman1946:['الملك عبد الله الأول يوم الاستقلال، 25 أيار 1946','King_Abdullah_on_Jordan_Independence_day,_25_May_1946.jpg'],
    amman1940:['عمّان عام 1940','Amman,_Transjordan_in_1940.jpg']
  };
  const chapters = [
    {art:'rail', title:'قيام إمارة شرق الأردن', heading:'بدايات العمل السياسي',
      media:['amman1921','map'], key:'البناء السياسي',
      prompt:'كيف ارتبط العمل الحزبي بنشأة الدولة؟',
      answer:'سار النشاط الحزبي بالتوازي مع بناء مؤسسات الدولة منذ قيام الإمارة في نيسان 1921.'},
    {art:'palace',title:'استقلال المملكة',heading:'من الاستقلال إلى البرلمان',
      media:['independence','amman1946','treaty'],key:'التسلسل الزمني',
      prompt:'أيّهما سبق، إعلان الاستقلال أم صدور دستور 1947؟',
      answer:'أُعلن الاستقلال في أيار 1946، ثم صدر الدستور في العام التالي ونصّ على إقامة برلمان من مجلسين.'},
    {art:'market',title:'أزمة الدينار',heading:'البعد الاقتصادي للأمن الوطني',
      key:'فكّر في الأثر',excerpt:'بقيت ميزانية الأسرة عشرة دنانير. هل تكفي السلّة نفسها إذا ارتفعت الأسعار؟',
      action:'جرّب سلة المشتريات',prompt:'ما الذي أعقب انهيار الدينار؟',
      answer:'دخل الأردن في برامج للتصحيح الاقتصادي بالشراكة مع صندوق النقد الدولي والبنك الدولي.'},
    {art:'ballot',title:'الانتخابات النيابية',heading:'عودة الحياة النيابية',
      key:'ما الذي تلاها؟',excerpt:'1989 · انتخابات البرلمان الحادي عشر|1990 · صدور الميثاق الوطني',action:'جرّب الاقتراع',
      prompt:'أيّ مجلس انتُخب في عام 1989، وما الإجراء الآخر الذي شهده العام نفسه؟',
      answer:'انتُخب البرلمان الحادي عشر وجُمّد العمل بالأحكام العرفية.'},
    {art:'mosque',title:'رسالة عمّان',heading:'حقيقة الإسلام في الرسالة',
      key:'موضوع الرسالة',excerpt:'«هذا بيان للناس، لإخوتنا في ديار الإسلام، وفي أرجاء العالم…»',action:'اقرأ مطلع الرسالة',
      prompt:'ما الغاية من إصدار رسالة عمّان؟',
      answer:'توضيح حقيقة الإسلام للعالم وتنقيتها ممّا علق بها من مغالطات.'},
    {art:'law',title:'التعديلات الدستورية',heading:'المؤسسات الدستورية',
      key:'انتبه للفرق',excerpt:'45 مادة عُدّلت|15 مادة جديدة أُضيفت',action:'قارن نصّي المادة 71',
      prompt:'ما الفرق بين عامي 2011 و2012 فيما يتعلّق بالهيئة المستقلة للانتخاب؟',
      answer:'نصّت التعديلات على إنشائها في 2011، ثم تأسست بموجب قانون في 2012.'}
  ];
  const glyphs = {
    pin:'M6 21V4q0-1 1-1h10q1 0 1 1v17l-6-4z',
    tick:'M4 12l5 5L20 6',focus:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M8 9h8m-8 6h8',
    note:'M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M17 3l4 4-10 10H7v-4zM15 5l4 4',
    type:'M3 19 9 4l6 15M5 14h8M17 9h5m-2.5 0v10',
    recall:'M9 18h6M10 21h4M8 15c0-3-3-3-3-7a7 7 0 1 1 14 0c0 4-3 4-3 7z',
    archive:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M16 8h.1',
    exit:'M8 3v5H3M16 3v5h5M3 16h5v5m8 0v-5h5'
  };
  const key='forlab:3400100:journey:';
  const drafts=new Map();
  function read(k) {
    if(drafts.has(k))return drafts.get(k);
    try{return localStorage.getItem(key+k)||'';}catch{return '';}
  }
  function write(k,value) {
    try{localStorage.setItem(key+k,value);drafts.delete(k);return true;}
    catch{drafts.set(k,value);return false;}
  }

  // Keep section IDs and source order stable for saved progress and notes.
  const pages = [[1,1],[2,2],[2,3],[3,5],[6,8],[9,11],[12,15],[15,19],[19,23],[24,27],[27,28],[28,30],[30,31],[1,31]];
  const titles=[
    ['نشأة الأمن الوطني','نشأة الأمن الوطني وتطوّره في الأردن'],
    ['المفهوم والأهداف','مفهوم الأمن الوطني وأهدافه ومحاوره'],
    ['مستويات الأمن','مستويات الأمن الوطني الثلاثة'],
    ['الأمن العسكري','البعد العسكري وحماية الحدود'],
    ['الاقتصاد والسياسة والمجتمع','الأبعاد الاقتصادية والسياسية والاجتماعية للأمن'],
    ['مرتكزات الأمن','مرتكزات الأمن الوطني الأردني'],
    ['التحديات السياسية والأمنية','التحديات السياسية والأمنية داخل الأردن'],
    ['الاقتصاد والمجتمع واللجوء','تحديات الاقتصاد والمجتمع واللجوء والثقافة'],
    ['التهديدات الخارجية','التهديدات الخارجية وأثرها على الأردن'],
    ['الإصلاح السياسي','مراحل الإصلاح السياسي في الأردن'],
    ['التشريعات والتدابير الأمنية','التشريعات والإجراءات الأمنية'],
    ['السياسات الاقتصادية','مواجهة التحديات الاقتصادية'],
    ['المجتمع والثقافة','مواجهة التحديات الاجتماعية والثقافية'],
    ['ملخص','ملخّص الوحدة وأهم التواريخ']
  ];
  const parts=[
    ['نشأة الأمن الوطني ومفهومه',0,3],
    ['أبعاد الأمن ومرتكزاته',3,6],
    ['التحديات والتهديدات',6,9],
    ['استجابة الدولة الأردنية',9,13]
  ];
  function directory(active=-1){
    function row(i){
      const [a,b]=pages[i];
      return `<button type="button" data-chapter="${i}" ${active===i?'aria-current="location"':''}>
        <b>${String(i+1).padStart(2,'0')}</b><span>${titles[i][1]}</span>
        <small>${i===13?'مراجعة':`ص <bdi dir="ltr">${a===b?a:a+'–'+b}</bdi>`}</small></button>`;
    }
    return '<div class="at-chapters">'+parts.map(([name,start,end],i)=>
      `<section><h3><img alt="" loading="lazy" src="${plate(start,true)}"><span>${name}</span></h3>
       ${titles.slice(start,end).map((_,k)=>row(start+k)).join('')}</section>`
    ).join('')+row(13)+'</div>';
  }
  function create({el,app,moments,icon,archives,show,signedIn,go,guide}) {
    const svg=k=>glyphs[k]?`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[k]}"/></svg>`:icon(k);
    const $=s=>el.querySelector(s);
    for(const [k,v] of Object.entries(covers))archives[k]=['page/'+k+'.webp',v];
    for(const [k,v] of Object.entries(photos))archives[k]=['atlas/'+k+'.webp',...v];
    for(const [k,v] of Object.entries(captions))archives[k]=['atlas/'+k+'.webp',v];
    let index=Math.max(0,moments.findIndex(m=>String(m.year)===read('current')));
    let paper=['ivory','white','night'].includes(read('paper'))?read('paper'):
      (['dark','midnight'].includes(document.documentElement.dataset.themed)?'night':'ivory');
    let size=Math.min(32,Math.max(18,Number(read('size'))||23));
    let font=read('font')==='naskh'?'naskh':'sans';
    let quiet=false;
    const tool=(action,glyph,name,label='')=>`<button type="button" class="at-tool" data-at="${action}" title="${name}" aria-label="${name}">${svg(glyph)}${label?'<span>'+label+'</span>':''}</button>`;
    const mediaButton=(k)=>`<button type="button" data-archive="${k}" aria-label="${archives[k][1]}">
      <img loading="lazy" src="memory/${archives[k][0]}" alt="${archives[k][1]}"><i>${icon('expand')}</i></button>`;
    function companion(ch){
      if(!ch.media)return `<div class="at-side-note">
        ${svg(ch.art==='mosque'?'book':'recall')}
        <p>${ch.excerpt.split('|').join('<br>')}</p>
        <button type="button" data-jump="${index}">${ch.action}${icon('left')}</button>
        </div>`;
      return `<figure class="at-print">${mediaButton(ch.media[0])}
        <figcaption>${archives[ch.media[0]][1]}</figcaption>
        <button class="at-gallery" data-at="gallery">${svg('archive')} أرشيف المحطة <b>${ch.media.length}</b></button>
      </figure>`;
    }
    function contents(){
      const done=moments.filter(m=>read(m.year+':done')==='1').length;
      return `<div class="at-index-head"><h2>${svg('book')} المحطات التاريخية</h2><span dir="ltr">${done} / 6</span></div>
        <progress value="${done}" max="6" aria-label="المحطات المكتملة"></progress>
        <button class="at-library" data-at="watan">أطلس وطن</button>
        <nav aria-label="المحطات التاريخية">${moments.map((m,i)=>`
          <button data-stop="${i}" aria-current="${i===index?'step':'false'}">
            <img loading="lazy" alt="" src="${image(chapters[i].art,true)}">
            <span><time>${m.year}</time><strong>${m.title}</strong></span>
            <i>${read(m.year+':done')==='1'?svg('tick'):read(m.year+':pin')==='1'?svg('pin'):i===index?svg('left'):''}</i>
          </button>`).join('')}</nav>
          <button class="at-library" ${signedIn?'data-at="book"':'data-action="reader"'}>${svg('book')} فهرس الوحدة ${svg('left')}</button>
          <button data-at="journal" class="at-journal">${svg('note')} دفتر الملاحظات</button>`;
    }
    function preferences(){
      return `<div class="at-prefs">
        <h3>إعدادات القراءة</h3>
        <div class="at-group" aria-label="حجم الخط"><button data-size="-2" aria-label="تصغير الخط">−</button><output>${size}</output><button data-size="2" aria-label="تكبير الخط">+</button></div>
        <div class="at-group"><button data-font="naskh">نسخ</button><button data-font="sans">حديث</button></div>
        <div class="at-group"><button data-paper="ivory">عاجي</button><button data-paper="white">أبيض</button><button data-paper="night">ليلي</button></div>
      </div>`;
    }
    function apply(){
      app.style.setProperty('--at-size',size+'px');
      app.style.setProperty('--at-type',font==='sans'?'"ForLab Arabic","Thmanyah Sans","IBM Plex Sans Arabic",var(--sans)':'AtlasNaskh,serif');
      app.dataset.paper=paper;
      app.classList.toggle('at-quiet',quiet);
      app.querySelectorAll('.at-group [data-paper],.at-group [data-font]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paper===paper||b.dataset.font===font)));
      for(const panel of app.querySelectorAll('.at-prefs')){
        panel.querySelector('output').textContent=size;
        panel.querySelector('[data-size="-2"]').disabled=size<=18;
        panel.querySelector('[data-size="2"]').disabled=size>=32;
      }
      const focus=$('[data-at=focus]');
      if(!focus)return;
      focus.setAttribute('aria-pressed',String(quiet));
      focus.title=quiet?'إنهاء التركيز':'وضع التركيز';
      focus.setAttribute('aria-label',focus.title);
      focus.innerHTML=svg(quiet?'exit':'focus');
    }
    function progress(){
      const year=moments[index].year;
      for(const act of ['mark','pin','done']){
        const b=$('[data-at="'+act+'"]'),on=read(year+':'+act)==='1';
        b.setAttribute('aria-pressed',String(on));
        if(act==='done') b.innerHTML=svg('tick')+(on?'أتممت المحطة':'أنهيت القراءة');
        if(act==='mark') $('.at-paragraph').classList.toggle('at-marked',on);
      }
    }
    function open(i=index){
      dismiss();
      index=i;
      write('current',String(moments[index].year));
      const m=moments[i],ch=chapters[i];
      window.ForlabFolio.discard(el);
      el.innerHTML=`<div class="at-layout">
        <div class="at-page">
          <div class="at-toolbar">
            ${tool('index','list','المحطات التاريخية','المحطات')}
            <div class="at-crumb">الوحدة الرابعة <i></i> <b>الأمن الوطني الأردني</b></div>
            <div class="at-tools">
              ${signedIn?tool('book','book','فهرس الوحدة','فهرس الوحدة'):''}
              ${tool('pin','pin','حفظ المحطة')}
              ${tool('notes','note','ملاحظاتي','ملاحظاتي')}
              ${tool('prefs','type','إعدادات القراءة')}
              ${tool('focus','focus','وضع التركيز')}
            </div>
            <div class="at-popup" hidden>${preferences()}</div>
          </div>
          <article class="at-article">
            <header class="at-cover">
              <img fetchpriority="high" srcset="${responsive(ch.art).srcset}" sizes="(max-width:990px) 100vw, 70vw" src="${responsive(ch.art).src}" alt="${captions[ch.art]}">
              <div>
                <span>${icon('star')} المحطة ${['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة'][i]}</span>
                <time>${m.year}</time>
                <h1>${ch.title}</h1>
              </div>
              <button data-archive="${ch.art}" aria-label="تكبير الصورة">${icon('expand')}</button>
            </header>
            <div class="at-body">
              <div class="at-copy">
                <h2>${ch.heading}</h2>
                <p class="at-paragraph"><span>${m.body}</span></p>
                <div class="at-insight"><b>${svg('recall')}${ch.key}</b><p>${m.note}</p></div>
                <div class="at-inline">
                  ${guide?tool('explain','book','اشرح لي','اشرح لي'):''}
                  ${tool('mark','mark','تظليل الفقرة','تظليل الفقرة')}
                  ${tool('notes','note','كتابة ملاحظة','كتابة ملاحظة')}
                </div>
              </div>
              <div class="at-companion">${companion(ch)}</div>
            </div>
            <div class="at-notes" hidden>
              <label for="at-note">ملاحظاتي عن ${m.title}</label>
              <textarea rows="4" id="at-note" maxlength="2000" placeholder="اكتب ما تريد تذكّره…"></textarea>
              <small>تُحفظ ملاحظات المحطات على هذا الجهاز.</small>
            </div>
            <div class="at-status" role="status"></div>
            <div class="at-recall">
              <div>${svg('recall')} اختبر فهمك</div>
              <h3>${ch.prompt}</h3>
              <details><summary><span>اكشف الإجابة</span><span>أخفِ الإجابة</span>${svg('down')}</summary><p>${ch.answer}</p></details>
            </div>
            <nav class="at-related" aria-label="للتوسّع">
              <button ${signedIn?'data-read="'+i+'"':'data-action="reader"'}>${svg('book')}${signedIn?'اقرأ الفصل المرتبط':'الكتاب الكامل'}</button>
              <button data-jump="${i}">${svg('cinema')}المشهد السينمائي</button>
            </nav>
            <div class="at-end">
              <button data-stop="${i-1}" ${!i?'hidden':''}>${svg('right')} السابقة</button>
              <button data-at="done"></button>
              ${i===5?'<button data-mode="2">ليلة الامتحان'+svg('left')+'</button>':'<button data-stop="'+(i+1)+'">المحطة التالية'+svg('left')+'</button>'}
            </div>
          </article>
        </div>
      </div>`;
      window.ForlabFolio.station(el,i,m,ch);
      const note=$('#at-note');
      note.value=read(m.year);
      if(note.value)$('.at-notes').hidden=false;
      note.oninput=()=>{
        const saved=write(m.year,note.value);
        $('.at-status').textContent=saved?'حُفظت الملاحظة على هذا الجهاز.':'تعذّر الحفظ. ستبقى الملاحظة حتى مغادرة الصفحة فقط.';
      };
      progress();
      apply();
    }
    function popup(html){
      show(`<div class="at-dialog">${html}</div>`);
    }
    function journal(){
      const saved=moments.map((m,i)=>({m,i,pin:read(m.year+':pin')==='1',note:read(m.year),mark:read(m.year+':mark')==='1'})).filter(s=>s.note||s.pin||s.mark);
      popup(`<h2>دفتر الملاحظات</h2>${saved.length?saved.map(({m,i,pin,mark})=>`
        <button data-stop="${i}">${pin?svg('pin'):''} ${m.year} · ${m.title}
        ${mark?'<mark>'+m.body+'</mark>':''}<span data-entry="${i}"></span></button>`).join(''):'<p>عندما تحفظ محطة أو تظلّل فقرة أو تكتب ملاحظة، ستجدها هنا.</p>'}`);
      // Notes are student text and never HTML.
      saved.forEach(s=>app.querySelector('[data-entry="'+s.i+'"]').textContent=s.note);
    }
    function library(active=-1){
      if(!signedIn)return;
      show('<div class="at-dialog at-directory"><h2>فهرس الوحدة الرابعة</h2>'+directory(active)+'</div>',true);
      const current=app.querySelector('.at-directory [aria-current]');
      if(current)current.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    function dismiss(){
      const pop=$('.at-popup');
      if(pop)pop.hidden=true;
      $('[data-at=prefs]')?.setAttribute('aria-expanded','false');
    }
    app.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!e.target.closest('.at-popup,[data-at=prefs]'))dismiss();
      if(!b || !b.closest('.mw-study,.at-dialog'))return;
      const {at,stop,size:step,font:face,paper:tone,chapter}=b.dataset;
      if(stop!=null){
        open(+stop);
        window.scrollTo({top:0,behavior:'instant'});
        const title=$('.at-cover h1');
        title.tabIndex=-1;
        title.focus({preventScroll:true});
      }
      if(chapter!=null) go(document.getElementById('s'+(+chapter+1)));
      if(at==='prefs'){
        const pop=$('.at-popup');
        pop.hidden=!pop.hidden;
        b.setAttribute('aria-expanded',String(!pop.hidden));
      }
      if(at==='focus'){quiet=!quiet;apply();}
      if(at==='index')popup('<div class="at-index">'+contents()+'</div>');
      if(at==='journal')journal();
      if(at==='book')library();
      if(at==='explain')guide.station(moments[index]);
      if(at==='gallery')popup('<h2>أرشيف المحطة</h2>'+chapters[index].media.map(k=>'<div class="at-object">'+mediaButton(k)+'<p>'+archives[k][1]+'</p></div>').join(''));
      if(at==='notes'){
        const box=$('.at-notes');
        box.hidden=false;
        $('#at-note').focus({preventScroll:true});
        box.scrollIntoView({block:'center',behavior:'instant'});
      }
      if(['pin','mark','done'].includes(at)){
        const k=moments[index].year+':'+at;
        const saved=write(k,read(k)==='1'?'0':'1');
        progress();
        $('.at-status').textContent=saved?'':'تعذّر الحفظ على الجهاز.';
      }
      if(step||face||tone){
        if(step){size=Math.max(18,Math.min(32,size+Number(step)));write('size',String(size));}
        if(face){font=face;write('font',font);}
        if(tone){paper=tone;write('paper',paper);}
        apply();
      }
    });
    app.addEventListener('keydown',e=>{
      if(e.key==='Escape' && $('.at-popup') && !$('.at-popup').hidden){dismiss();$('[data-at=prefs]').focus();}
    });
    function enlarge(i){
      const k=plates[i],src=archives[k];
      show(`<button data-action="zoom" class="mw-zoom" aria-label="تكبير الصورة أو تصغيرها"><img src="${plate(i)}" alt="${src[1]}"></button>
        <p>${src[1]}</p>${src[2]?'<a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:'+src[2]+'">ويكيميديا كومنز ↗</a>':''}`,true);
    }
    const syncPaper=()=>{
      if(read('paper'))return;
      paper=['dark','midnight'].includes(document.documentElement.dataset.themed)?'night':'ivory';
      apply();
    };
    new MutationObserver(syncPaper).observe(document.documentElement,{attributes:true,attributeFilter:['data-themed']});
    apply();
    return {open,enlarge,library,settings(){
      popup(preferences());
      apply();
    }};
  }
  return {create,plate,pages,titles,directory,parts,read,write};
})();
