'use strict';
// The supplementary text travels with the signed-in lecture. Source block
// positions survive the reader's reflow, including split lists of reforms.
window.ForlabExplain = function ({app,unit,sections,icon,go}) {
  const lessons=[];
  const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
  const make=(tag,cls,text)=>{
    const e=document.createElement(tag);
    e.className=cls;
    if(text)e.textContent=text;
    return e;
  };
  function button(cls,text,action,shape){
    const b=make('button',cls);
    b.type='button';
    if(shape)b.innerHTML=icon(shape);
    if(text)b.append(text);
    b.onclick=action;
    return b;
  }
  const interactive='button,a,summary,input,label,textarea,select,[role=button],[role=tab],[contenteditable],.mn,.fo-dot';
  sections.forEach((section,chapter)=>{
    const scene=unit.scenes[chapter];
    if(!scene.explain?.length)return;
    const {blocks,rail}=section.journey;
    const first=lessons.length;
    const starts=new Map();
    for(const [local,g] of scene.explain.entries()){
      const block=blocks[g.from];
      if(!block)continue;
      const start=g.item?block.querySelectorAll('.sl-point')[g.item]?.querySelector('.sl-t'):block;
      if(!start)continue;
      const index=lessons.length;
      const visual=window.ForlabFigures?.design(chapter,g);
      const trigger=button('gx-trigger','',()=>open(index),visual?'layers':'book');
      if(visual)trigger.classList.add('gf-launch');
      trigger.setAttribute('aria-label',(visual?'اشرح لي بالرسم':'اشرح لي')+' · '+g.title);
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.title=g.title;
      // Keep the textbook textContent unchanged for notes and search.
      if(block.dataset.kind==='sub')start.append(trigger);
      else start.prepend(trigger);
      // The in-page figures only launch a particular detail. All original
      // paragraphs stay in place for highlights, printing and search.
      if(['2:1','8:11','10:0','14:2'].includes((chapter+1)+':'+g.from)){
        const diagram=window.ForlabFigures?.build(chapter,g,n=>open(index,n),{inline:true});
        if(diagram){
          const inline=make('div','gf-inline');
          inline.append(diagram);
          trigger.after(inline);
        }
      }
      starts.set(start,index);
      lessons.push({g,chapter,local,scene,trigger});
    }
    if(lessons.length===first)return;
    const launch=button('uj-btn gx-chapter','شرح الفصل',()=>{rail.close();open(first);},'book');
    rail.querySelector('header').after(launch);
    let selected=first;
    for(const block of blocks){
      if(!block.closest('.fo-prose'))continue;
      const current=starts.get(block)??selected;
      selected=current;
      const targets=new Map();
      for(const line of block.querySelectorAll('.sl-point')){
        const index=starts.get(line.querySelector('.sl-t'));
        if(index!=null)selected=index;
        targets.set(line,selected);
      }
      block.addEventListener('click',e=>{
        if(e.defaultPrevented||e.target.closest(interactive)||!window.getSelection()?.isCollapsed)return;
        if(!e.target.closest('p,h3,.sl-point,.sl-count,.sl-head,.lead,.sl-tl,.sg,.sl-kn,.hk-t,.card'))return;
        const line=e.target.closest('.sl-point');
        const index=targets.get(line)??current;
        const source=blocks.indexOf(block);
        // Lists in the goals and political sections follow the diagram order.
        const direct=(chapter===1&&[1,3].includes(source))||(chapter===9&&source===1);
        open(index,direct&&line?[...targets.keys()].indexOf(line):0);
      });
    }
  });
  if(!lessons.length)return;

  const dialog=make('dialog','gx-reader');
  dialog.dir='rtl';
  dialog.setAttribute('aria-labelledby','gx-title');
  const top=make('div','gx-top'),foot=make('div','gx-foot');
  const scroll=make('div','gx-scroll');
  const title=make('h2','gx-title');
  title.id='gx-title';
  title.tabIndex=-1;
  const context=make('div','gx-context');
  const count=make('span','gx-count');
  const position=make('div','gx-position');
  const smaller=button('gx-type','أ−',()=>resize(-1));
  const larger=button('gx-type','أ+',()=>resize(1));
  const close=button('gx-close','',()=>dialog.close(),'close');
  smaller.setAttribute('aria-label','تصغير خط الشرح');
  larger.setAttribute('aria-label','تكبير خط الشرح');
  close.setAttribute('aria-label','إغلاق الشرح');
  const menu=button('gx-menu','فهرس الشرح',showIndex,'layers');
  const prev=button('gx-prev','السابق',()=>open(active-1),'right');
  const next=button('gx-next','التالي',()=>open(active+1),'left');
  const source=button('gx-source','ارجع للنص',()=>{
    dialog.close();
    const trigger=lessons[active].trigger;
    trigger.focus({preventScroll:true});
    go(trigger);
  },'book');
  top.append(menu,context,smaller,larger,close);
  foot.append(prev,position,source,next);
  dialog.append(top,scroll,foot);
  app.append(dialog);
  let active=0,scale=0;
  function resize(delta){
    scale=Math.max(-3,Math.min(scale+delta,7));
    dialog.style.setProperty('--gx-change',scale+'px');
    smaller.disabled=scale===-3;
    larger.disabled=scale===7;
  }
  function jump(el){
    el.focus({preventScroll:true});
    el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  }
  function addFigure(route,list,chapter,g,initial){
    const hint=make('span','gf-hint');
    let current=initial;
    function select(n){
      current=n;
      Array.from(list.children).forEach((row,k)=>row.hidden=k!==n);
      hint.textContent='اختر شكلًا للشرح  ·  '+ar(n+1)+' من '+ar(g.steps.length);
    }
    const map=window.ForlabFigures?.build(chapter,g,select,{initial});
    if(!map)return;
    const toolbar=make('div','gf-tools');
    const view=button('gf-view','عرض النص كاملًا',()=>{
      const full=!map.hidden;
      map.hidden=full;
      route.hidden=!full;
      list.classList.toggle('gf-detail',!full);
      view.textContent=full?'العودة للرسم':'عرض النص كاملًا';
      if(full){
        hint.textContent='الشرح الكامل';
        for(const row of list.children)row.hidden=false;
      }else{
        select(current);
      }
    });
    toolbar.append(hint,view);
    route.before(toolbar,map);
    route.hidden=true;
    list.setAttribute('aria-live','polite');
    list.classList.add('gf-detail');
    select(initial);
  }
  function open(i,initial=0){
    if(!lessons[i])return;
    active=i;
    const {scene,chapter,local,g}=lessons[i];
    context.textContent='الفصل '+ar(chapter+1)+'   /   '+scene.nav;
    count.textContent='توضيح إضافي   ·   '+ar(local+1)+' من '+ar(scene.explain.length);
    title.textContent=g.title;
    position.textContent=ar(i+1)+' من '+ar(lessons.length);
    prev.disabled=i===0;
    next.disabled=i===lessons.length-1;
    prev.title=lessons[i-1]?.g.title||'';
    next.title=lessons[i+1]?.g.title||'';
    const spread=make('div','gx-spread');
    const page=make('article','gx-page');
    const memory=make('aside','gx-memory');
    const route=make('nav','gx-route');
    route.setAttribute('aria-label','خريطة الفكرة');
    const list=make('ol','gx-steps');
    const deck=make('div','gx-deck');
    const skip=button('gx-skip','ملقط الحفظ',()=>jump(memory),'star');
    deck.append(count,skip);
    page.append(deck,title,route,list);
    for(const [num,[label,detail]] of g.steps.entries()){
      const row=make('li','gx-step');
      row.tabIndex=-1;
      const mark=make('span','gx-number',ar(num+1));
      mark.setAttribute('aria-hidden','true');
      row.append(mark,make('h3','',label),make('p','',detail));
      list.append(row);
      route.append(button('gx-link',label,()=>jump(row)));
    }
    addFigure(route,list,chapter,g,initial);
    const example=make('div','gx-example');
    example.append(make('h3','','مثال يقرّب الفكرة'),make('p','',g.example));
    page.append(example);
    // Revisit political socialisation and favouritism from the appointment passage.
    if(chapter===9 && g.from===0){
      const related=make('div','gx-related');
      related.append(make('h3','','اربطها بما سبق'));
      for(const [ch,block] of [[4,10],[7,13]]){
        const index=lessons.findIndex(l=>l.chapter===ch&&l.g.from===block);
        if(index>=0)related.append(button('gx-link',lessons[index].g.title,()=>open(index),'left'));
      }
      page.append(related);
    }

    memory.tabIndex=-1;
    const panel=make('div','gx-panel');
    const headline=make('h3','gx-hook','ملقط الحفظ');
    const quiz=make('div','gx-quiz');
    const answer=make('details','gx-answer');
    answer.append(make('summary','','اكشف الإجابة'),make('p','',g.answer));
    answer.ontoggle=()=>{
      answer.firstChild.textContent=answer.open?'أخفِ الإجابة':'اكشف الإجابة';
      if(answer.open && answer.getBoundingClientRect().bottom+24>scroll.getBoundingClientRect().bottom)
        answer.scrollIntoView({block:'nearest'});
    };
    quiz.append(make('h3','','اختبر نفسك'),make('p','',g.question),answer);
    panel.append(make('div','gx-print'),headline,make('p','gx-cue',g.hook),quiz);
    memory.append(panel);
    spread.append(page,memory);
    scroll.replaceChildren(spread);
    if(!dialog.open)dialog.showModal();
    scroll.scrollTop=0;
    title.focus({preventScroll:true});
  }

  // One searchable index covers every chapter. Normalise Arabic spelling
  // only for matching; keep what students see identical to the source.
  const normalise=v=>v.normalize('NFKD').replace(/[\u0640\u064b-\u065f\u0670]/g,'')
    .replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).toLowerCase();
  const finder=make('dialog','gx-finder');
  finder.dir='rtl';
  finder.setAttribute('aria-label','فهرس الشرح');
  const head=make('div','gx-top');
  const search=make('input','gx-search');
  search.type='search';
  search.setAttribute('aria-label','ابحث في الشروح والملاقط');
  search.placeholder='ابحث في الشروح والملاقط…';
  const back=button('gx-close','',()=>finder.close(),'close');
  back.setAttribute('aria-label','إغلاق الفهرس');
  head.append(search,back);
  const results=make('div','gx-results');
  finder.append(head,results);
  app.append(finder);
  let corpus;
  function filter(){
    const terms=normalise(search.value).trim().split(/\s+/);
    results.replaceChildren();
    let group=-1;
    lessons.forEach(({chapter,g,scene},i)=>{
      if(!terms.every(t=>corpus[i].includes(t)))return;
      if(group!==chapter){
        results.append(make('h3','',ar(chapter+1)+'   /   '+scene.nav));
        group=chapter;
      }
      const entry=button('gx-entry',g.title,()=>{finder.close();open(i);});
      if(dialog.open&&i===active)entry.setAttribute('aria-current','true');
      results.append(entry);
    });
    if(group<0)results.append(make('p','','ما لقينا نتيجة. جرّب كلمة أقصر.'));
    results.scrollTop=0;
  }
  search.oninput=filter;
  function showIndex(){
    corpus??=lessons.map(({scene,g})=>normalise([scene.nav,g.title,...g.steps.flat(),g.example,g.hook,g.question,g.answer].join(' ')));
    search.value='';
    filter();
    finder.showModal();
    search.focus();
    results.querySelector('[aria-current]')?.scrollIntoView({block:'center'});
  }
  for(const modal of [dialog,finder]){
    modal.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape' && modal===finder){e.preventDefault();finder.close();}
    });
    modal.onclick=e=>{if(e.target===modal)modal.close();};
  }
  const link=new URLSearchParams(location.search).get('explain');
  if(link){
    const i=lessons.findIndex(l=>link===(l.chapter+1)+'.'+(l.local+1));
    if(i>=0)requestAnimationFrame(()=>open(i));
    dialog.addEventListener('close',()=>{
      const url=new URL(location.href);
      url.searchParams.delete('explain');
      history.replaceState(history.state,'',url);
    },{once:true});
  }

  // The timeline and the book share explanations, with no duplicate text.
  const stationBlocks={1921:8,1946:3,1988:1,1989:12,2004:7,2011:12};
  return {
    showIndex,
    station({year,section}){
      const index=lessons.findIndex(l=>l.chapter===section-1&&l.g.from===stationBlocks[year]);
      if(index<0)showIndex();
      else open(index);
    }
  };
};
