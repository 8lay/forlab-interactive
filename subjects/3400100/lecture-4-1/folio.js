/* Unit 4. The guide refers to block positions in the course. All signed-in
   labels and paragraphs come from the live chapter, never a second transcript. */
window.ForlabFolio=(()=>{
  // Knock out the ink backdrop while retaining the dark details inside the model.
  const filters=document.createElementNS('http://www.w3.org/2000/svg','svg');
  filters.setAttribute('aria-hidden','true');
  filters.style.cssText='position:absolute;width:0;height:0';
  filters.innerHTML=`<defs><filter id="fo-ink-key" color-interpolation-filters="sRGB">
    <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  8 2 0 0 -1.04"/>
    <feMorphology operator="dilate" radius="2"/>
    <feGaussianBlur stdDeviation="0.8"/>
    <feComposite in="SourceGraphic" operator="in"/>
  </filter></defs>`;
  document.body.append(filters);
  const make=(tag,cls,txt)=>{
    const n=document.createElement(tag);
    n.className=cls;
    if(txt!=null)n.textContent=txt;
    return n;
  };
  const pad=n=>String(n).padStart(2,'0');
  const clean=t=>t.replace(/^[٠-٩0-9]+\s*[-.ـ]\s*/,'').replace(/[،:.،\s]+$/,'').trim();
  const nearby=new IntersectionObserver(entries=>{
    for(const e of entries) if(e.isIntersecting) {
      nearby.unobserve(e.target);
      e.target.fillPlate?.();
      delete e.target.fillPlate;
    }
  },{rootMargin:'650px 0px'});
  function approach(el,load){
    el.fillPlate=load;
    nearby.observe(el);
  }
  // Each row starts a new illustration at a chapter block. The list of
  // labels uses [block, point, x%, y%]. No offsets into the text itself.
  const layout=[
    [[0,'state'],[3,'vote']],
    [[0,'shield'],[3,'state']],
    [[0,'levels']],
    [[0,'shield'],[8,'map'],[14,'compass']],
    [[0,'economy'],[10,'state'],[16,'culture'],[23,'compass']],
    [[0,'state',[[2,0,50,25],[2,1,28,59],[2,2,81,43],[2,3,45,64]]],
     [3,'shield',[[4,0,29,25],[4,1,65,35],[4,2,82,51],[4,3,44,56],[4,4,76,65]]],
     [6,'economy',[[7,0,60,53],[7,1,32,31],[7,2,29,65],[7,3,74,22],[7,4,79,66]]],
     [9,'culture',[[10,0,41,44],[10,1,22,32],[10,2,25,56],[10,3,61,30],[10,4,53,61],[10,5,78,46]]],
     [11,'map'],[15,'vote'],[17,'compass',[[18,0,42,25],[18,1,61,65],[18,2,16,42]]]],
    [[0,'vote'],[8,'train'],[13,'state'],[16,'shield']],
    [[0,'economy'],[6,'culture'],[16,'map'],[23,'shield'],[32,'compass'],[36,'culture']],
    [[0,'map'],[3,'culture'],[10,'compass'],[17,'state']],
    [[0,'state'],[5,'vote'],[8,'train'],[12,'state']],
    [[0,'shield'],[4,'culture']],
    [[0,'map'],[2,'economy']],
    [[0,'culture'],[2,'state']],
    [[0,'compass'],[2,'map']]
  ];
  const descriptions={
    state:'القصر والدستور والعلاقات الدولية',shield:'بوابة المدينة ودرع الحماية',
    economy:'المياه والغذاء والطاقة والتجارة',culture:'المدينة والتعليم والمجتمع',
    train:'سكة حديد الحجاز',vote:'البرلمان والانتخاب والقانون',
    compass:'بوصلة وطرق برية وبحرية',map:'الأردن في محيطه الجغرافي',levels:'مستويات الأمن'
  };
  const stationArt=['train','state','economy','vote','culture','state'];
  const stationPins=[
    [[36,59,'أبريل 1921'],[59,37,'قيام الإمارة'],[82,43,'بناء مؤسسات الدولة']],
    [[52,22,'مايو 1946'],[27,61,'دستور 1947'],[52,43,'برلمان من مجلسين']],
    [[76,65,'أزمة الدينار'],[29,62,'القدرة الشرائية'],[56,49,'التصحيح الاقتصادي']],
    [[23,59,'الانتخابات النيابية'],[48,28,'البرلمان الحادي عشر'],[76,49,'تجميد الأحكام العرفية']],
    [[60,28,'9 نوفمبر 2004'],[51,63,'رسالة عمّان'],[25,43,'بيان حقيقة الإسلام']],
    [[31,58,'تعديل 45 مادة'],[48,67,'15 مادة جديدة'],[52,30,'المحكمة الدستورية']]
  ];
  const path='M104.2,123.2 106.4,123.5 111.0,120.0 116.1,116.7 118.3,116.0 120.6,117.4 130.6,119.7 133.1,121.9 135.1,122.2 135.3,125.1 137.1,126.2 140.6,126.1 140.8,129.3 140.9,131.3 141.7,133.2 145.9,139.5 146.8,141.4 149.2,141.5 152.7,141.0 154.8,141.5 156.8,140.2 160.8,143.8 166.8,147.9 175.0,155.7 178.2,157.0 183.4,157.6 188.4,158.9 201.1,160.5 204.4,163.0 208.1,162.1 214.0,163.7 216.5,163.4 231.4,153.1 245.7,143.8 256.0,137.2 271.9,127.0 279.3,122.3 287.9,116.8 303.8,106.6 319.7,96.4 331.6,88.8 347.8,78.7 355.7,73.8 375.5,61.3 398.3,47.3 402.7,63.0 406.5,77.1 409.7,88.8 414.0,104.4 418.4,120.6 424.6,143.6 417.4,145.8 422.0,162.1 423.6,164.3 441.2,159.4 443.1,160.5 444.5,163.9 446.5,171.3 444.1,174.8 432.9,184.4 430.2,186.9 419.1,197.4 415.9,198.8 405.3,201.9 384.4,208.0 363.5,214.1 342.6,220.2 325.0,225.3 321.7,226.3 304.1,231.6 298.7,233.3 275.6,240.3 252.6,247.2 233.1,253.1 229.5,254.2 241.6,267.5 253.7,280.8 265.8,294.1 277.9,307.4 289.3,321.0 299.5,333.3 309.7,345.5 319.9,357.7 324.5,363.3 317.0,367.7 305.8,374.2 295.7,380.0 293.5,381.8 292.3,383.8 289.6,390.6 286.2,399.0 283.2,406.6 279.0,417.0 277.0,418.8 266.1,421.1 253.6,423.8 240.3,426.6 227.0,429.5 218.7,431.3 210.6,433.0 208.1,434.3 205.9,436.8 200.7,445.8 196.4,453.2 190.6,463.4 184.7,473.8 177.5,479.9 166.7,489.2 156.9,497.6 146.8,506.2 144.4,507.2 141.8,507.3 132.2,505.6 121.4,503.7 116.1,502.7 105.1,500.7 91.3,498.3 78.4,496.0 64.0,493.4 52.9,491.4 42.6,489.5 44.4,478.6 45.1,475.7 47.1,471.2 45.1,467.5 43.2,466.7 43.6,463.7 44.2,461.3 45.5,459.2 46.4,456.5 46.8,450.3 47.5,447.6 51.9,435.5 52.2,433.3 52.3,426.6 53.0,422.9 54.2,420.1 55.3,414.5 59.3,408.3 60.8,404.6 60.8,401.2 58.9,394.4 58.9,391.3 59.6,389.4 60.5,383.7 61.7,381.2 62.4,378.4 60.8,374.7 60.3,370.9 61.9,366.4 62.4,363.8 66.4,350.3 71.8,339.0 72.6,336.4 73.0,333.6 73.9,331.0 76.2,328.7 77.1,325.3 77.0,322.8 77.3,320.3 78.4,317.8 82.1,314.2 83.1,312.2 83.1,308.8 83.7,305.6 88.1,296.8 88.5,293.7 87.9,290.6 86.5,287.9 85.5,285.7 84.6,282.9 84.1,279.9 85.3,277.2 86.6,274.9 86.7,272.5 87.8,268.5 89.4,264.1 89.8,261.6 89.9,254.1 90.5,245.7 92.0,237.7 94.0,232.8 96.4,227.3 99.3,224.0 97.4,218.1 98.4,215.9 96.1,207.1 97.6,205.7 97.5,203.1 97.3,200.7 96.1,196.9 95.9,191.8 98.0,188.6 97.1,186.0 98.6,183.3 99.3,181.1 98.9,179.0 100.5,172.1 99.8,169.2 99.5,167.1 99.5,165.0 99.1,162.1 99.1,158.8 99.7,156.7 98.6,154.7 99.3,152.7 99.2,150.4 100.0,148.4 99.3,146.5 100.4,144.4 100.2,142.1 98.6,140.4 99.3,137.4 101.2,136.6 100.4,132.4 100.5,129.9 99.4,127.7 101.1,126.3 102.5,124.5 104.2,123.2Z';
  function chart(model,kind){
    // Natural Earth outline. Same local equirectangular projection for the
    // border and cities. Names remain selectable and can be magnified.
    if(kind==='map'){
      model.innerHTML=`<svg class="fo-map" viewBox="0 0 510 535" role="img" aria-label="الأردن وموقع إربد وعمّان والعقبة">
        <g stroke="#dcb778" stroke-width=".8" fill="none">
          <circle cx="250" cy="262" r="219" opacity=".25"/><circle cx="250" cy="262" r="208" stroke-dasharray="1 10" opacity=".7"/>
          <path d="${path}" fill="#ae8248" transform="translate(0 5)"/>
          <path d="${path}" fill="#225a53" stroke="#f2d298" stroke-width="2"/>
          <path d="M63 250q-10 28 -5 57l-10 22 16-2 8-53zM48 469l-10 43 -13 8 12-55" fill="#529694" stroke="none"/>
          <path d="M126 138L134 204L47 470" stroke-width="1.6" stroke-dasharray="3 7" opacity=".85"/>
          <path d="M426 55l-9 31 9-6 9 6z" fill="#e7c58b"/>
          <path d="M126 138l34 -32h26M134 204h95M47 470l77 1 31 -27h22"/>
        </g>
        <g fill="#f8dc9d" stroke="#082629" stroke-width="4"><circle cx="126" cy="138" r="8"/><circle cx="134" cy="204" r="9"/><circle cx="47" cy="470" r="8"/></g>
        <g font-size="21" fill="#edce91" text-anchor="middle"><text x="426" y="44">شمال</text><text x="169" y="55">سوريا</text><text x="444" y="114">العراق</text><text x="349" y="402">السعودية</text></g>
        <g text-anchor="middle" font-size="26" font-weight="600" fill="#fffbeb"><text x="217" y="113">إربد</text><text x="269" y="211">عمّان</text><text x="221" y="453">العقبة</text><text x="176" y="307" font-size="34" fill="#f1d196">الأردن</text></g>
      </svg>`;
    } else {
      model.innerHTML=`<svg class="fo-map" viewBox="0 0 480 480" aria-hidden="true">
        <g stroke-width="2"><circle cx="240" cy="235" r="211" fill="#10383d" stroke="#7aa39f"/>
        <circle cx="240" cy="279" r="149" fill="#206057" stroke="#8bc3ae"/>
        <circle cx="240" cy="320" r="87" fill="#80512e" stroke="#e1b974"/></g></svg>`;
    }
  }
  function plate(art,pins,title,zoom=false){
    const host=make('figure','fo-plate');
    const head=make('div','fo-top');
    host.classList.add(art==='map'||art==='levels'?'fo-chart':'fo-object');
    const expand=make('button','fo-expand');
    expand.type='button';
    expand.setAttribute('aria-label',zoom?'إغلاق':'تكبير الرسم');
    expand.innerHTML=`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${zoom?'M4 4l16 16M20 4L4 20':'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5'}"/></svg>`;
    expand.onclick=()=>{
      if(zoom){host.closest('dialog').close();return;}
      const dialog=make('dialog','fo-zoom');
      dialog.setAttribute('aria-label',descriptions[art]);
      const enlarged=plate(art,pins.map(p=>({...p,jump:null,point:null})),title,true);
      dialog.append(enlarged);
      document.body.append(dialog);
      dialog.onclose=()=>dialog.remove();
      dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
      dialog.showModal();
      enlarged.choose(host.selected||0);
    };
    head.append(expand);
    const model=make('div','fo-model');
    model.dataset.art=art;
    if(art==='map'||art==='levels')chart(model,art);
    else {
      const img=new Image();
      img.alt=descriptions[art];
      img.decoding='async';
      img.onload=()=>img.classList.add('fo-loaded');
      img.onerror=()=>{img.hidden=true;};
      const load=()=>{
        img.sizes=zoom?'880px':'(max-width:760px) 88vw, 40vw';
        img.srcset='memory/mobile/'+art+'-model.webp 500w, memory/objects/'+art+'.webp 880w';
        img.src='memory/objects/'+art+'.webp';
      };
      if(zoom)load();else approach(model,load);
      model.append(img);
    }
    const caption=make('figcaption','fo-caption');
    const num=make('span','fo-num');
    const label=make('span','fo-label',title);
    caption.append(num,label);
    if(zoom && art==='map')caption.append(make('small','','المصدر · Natural Earth، خريطة تقريبية'));
    const dots=pins.map(({x,y,text,jump,number},i)=>{
      const b=make('button','fo-dot',art==='levels'?text:pad(number||i+1));
      b.type='button';
      b.style.left=x+'%';b.style.top=y+'%';
      b.title=text;
      if(art!=='levels'){
        const tag=make('span','fo-tag',text);
        tag.classList.toggle('fo-to-left',x>50);
        b.append(tag);
      }
      b.setAttribute('aria-label',text);
      b.onclick=()=>{host.choose(i);jump?.();};
      model.append(b);
      return b;
    });
    host.choose=i=>{
      if(i===host.selected)return;
      host.selected=i;
      dots.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
      pins.forEach((p,k)=>p.point?.classList.toggle('fo-current',i===k));
      num.textContent=pins.length?pad(i+1)+' / '+pad(pins.length):'✦';
      label.textContent=pins[i]?.text||title;
    };
    host.choose(0);
    host.append(head,model);
    if(pins.length||art==='map')host.append(caption);
    if(!zoom){
      model.style.cursor='zoom-in';
      model.onclick=e=>{if(!e.target.closest('button'))expand.click();};
    }
    return host;
  }
  // Link years, in reading order, to the original sentences. Percentages
  // and other highlighted numbers are deliberately excluded.
  function landmarks(prose,picture,go){
    const seen=new Set();
    const dates=make('nav','fo-years');
    dates.setAttribute('aria-label','التواريخ في النص');
    for(const el of prose.querySelectorAll('.sl-t .lx-yr')){
      const label=el.textContent.trim();
      if(!/(19|20)\d{2}/.test(label)||seen.has(label))continue;
      seen.add(label);
      const b=make('button','',label);
      b.type='button';
      b.onclick=()=>{
        dates.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
        go(el.closest('.sl-point'));
        el.classList.add('fo-cued');
        setTimeout(()=>el.classList.remove('fo-cued'),3500);
      };
      dates.append(b);
      if(seen.size===5)break;
    }
    if(seen.size>1){
      picture.classList.add('fo-chronicle');
      picture.append(dates);
    }
  }

  function synopsis(blocks,go){
    const list=make('nav','fo-overview');
    list.setAttribute('aria-label','مجموعات المرتكزات وعدد عناصرها');
    const headings=blocks.filter(b=>b.dataset.kind==='sub');
    const results=[];
    for(const heading of headings){
      const n=blocks.indexOf(heading);
      const group=blocks.slice(n+1).find(b=>b.dataset.kind==='points');
      const count=group?.querySelectorAll('.sl-point').length;
      if(!count)continue;
      const label=heading.textContent.split('المرتكزات ').pop().trim();
      const b=make('button','');
      b.type='button';
      const meter=make('span','fo-line');
      meter.setAttribute('aria-hidden','true');
      meter.style.setProperty('--portion',count/Math.max(count,6));
      b.append(make('span','fo-group',label),meter,make('strong','',count));
      b.onclick=()=>go(heading);
      list.append(b);
      results.push(count);
    }
    if(results.length){
      list.prepend(make('h4','',results.length+' مجموعات · '+results.reduce((a,b)=>a+b,0)+' عنصرًا'));
      headings[0].before(list);
    }
  }
  function compose(section,column,blocks,index,go){
    section.classList.add('fo-section');
    const rows=layout[index]||[[0,'compass']];
    let end=blocks.findIndex(b=>b.dataset.kind==='drill');
    if(end<0)end=blocks.length;
    const parts=[];
    for(let i=0;i<rows.length;i++){
      const [start,art,coordinates=[]]=rows[i];
      const group=blocks.slice(start,Math.min(end,rows[i+1]?.[0]??end));
      if(!group.length)continue;
      const wrap=make('div','fo-part');
      const prose=make('div','fo-prose');
      const heading=group.find(b=>b.dataset.kind==='sub')?.querySelector('h3');
      const title=clean(heading?.textContent||section.querySelector('h2').textContent);
      const pins=[];
      for(const [j,n,x,y] of coordinates){
        const point=blocks[j]?.querySelectorAll('.sl-point')[n];
        const lead=point?.querySelector('.sl-lead');
        if(!lead)continue;
        const text=clean(lead.textContent.split('(')[0]);
        point.classList.add('fo-linked');
        pins.push({x,y,text,point,jump:()=>go(point)});
      }
      if(art==='levels'){
        group.find(b=>b.dataset.kind==='cards')?.querySelectorAll('.card').forEach((card,k)=>{
          const control=card.closest('.block').querySelectorAll('[role=tab]')[k];
          const text=clean(card.querySelector('h3').textContent);
          pins.push({text,x:50,y:[67,38,16][k],jump:()=>{control?.click();go(card.closest('.block'));}});
        });
      }
      if(art==='map'&&index===11){
        const points=blocks[1].querySelectorAll('.sl-point');
        for(const [j,x,y] of [[0,9,88],[6,25,26]]){
          const point=points[j];
          if(point)pins.push({x,y,number:j+1,text:clean(point.querySelector('.sl-t').textContent.split('عام')[0]),point,jump:()=>go(point)});
        }
      }
      const picture=plate(art,pins,title);
      if(art==='levels'){
        const deck=group.find(b=>b.dataset.kind==='cards');
        deck?.querySelectorAll('[role=tab]').forEach((tab,n)=>{
          new MutationObserver(()=>{if(tab.getAttribute('aria-selected')==='true')picture.choose(n);})
            .observe(tab,{attributes:true,attributeFilter:['aria-selected']});
        });
      }
      pins.forEach(({point,text},k)=>{
        const n=point?.querySelector('.sl-n');
        if(!n)return;
        const b=make('button','sl-n',pad(pins[k].number||k+1));
        b.type='button';
        b.setAttribute('aria-label','اعرض على الرسم · '+text);
        b.onclick=()=>{
          picture.choose(k);
          if(innerWidth<=760)go(picture);
          else {go(point);picture.querySelectorAll('.fo-dot')[k].focus({preventScroll:true});}
        };
        n.replaceWith(b);
      });
      const info=make('aside','fo-side');
      info.append(picture);
      prose.append(...group);
      if(!pins.length)landmarks(prose,picture,go);
      wrap.append(prose,info);
      column.append(wrap);
      parts.push({wrap,picture,pins});
    }
    if(index===5)synopsis(blocks,go);
    column.append(...blocks.slice(end));
    section.parts=parts;
  }
  function update(section,reduce){
    const h=innerHeight;
    const cover=section.querySelector('.scene-cover');
    if(!reduce && cover.getBoundingClientRect().bottom>0)cover.style.setProperty('--fo-offset',Math.round(cover.getBoundingClientRect().top*.12)+'px');
    for(const {wrap,picture,pins} of section.parts){
      const rect=wrap.getBoundingClientRect();
      if(rect.bottom<0 || rect.top>h)continue;
      if(!reduce)picture.style.setProperty('--fo-shift',Math.round(12*(rect.top+rect.bottom-h)/(rect.height+h))+'px');
      if(!pins[0]?.point||innerWidth<=760)continue;
      const current=Math.max(0,pins.findLastIndex(p=>p.point.getBoundingClientRect().top<Math.max(175,Math.min(219,h*.26))));
      picture.choose(current);

    }
  }
  function station(el,i,m,ch){
    el.querySelector('.at-cover').dataset.plate=ch.art;

    const side=el.querySelector('.at-companion');
    const pins=stationPins[i].map(([x,y,text])=>({x,y,text}));
    const figure=plate(stationArt[i],pins,m.title);
    side.before(figure);
    el.querySelector('.at-copy').append(side);
    const steps=make('div','fo-steps');
    pins.forEach(({text},k)=>{
      const btn=make('button','',text);
      btn.prepend(make('span','',pad(k+1)));
      btn.onclick=()=>figure.choose(k);
      steps.append(btn);
    });
    const select=figure.choose;
    figure.choose=k=>{
      select(k);
      [...steps.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
    };
    figure.choose(0);
    el.querySelector('.at-paragraph').after(steps);
  }
  function discard(el){
    el.querySelectorAll('.fo-model').forEach(n=>nearby.unobserve(n));
  }
  return {compose,update,station,approach,discard};
})();
