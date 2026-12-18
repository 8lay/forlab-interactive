/* Unit 4. The guide refers to block positions in the course. All signed-in
   labels and paragraphs come from the live chapter, never a second transcript. */
window.ForlabFolio=(()=>{
  // Each rectangle is relative to the square artwork, so the same key works
  // on both srcset sizes. Restrict the key to openings near teal objects.
  const openings={
    balance:[0,0,100,60], bread:[15,0,65,21], bazaar:[0,0,100,99],
    binoculars:[10,28,17,24], podium:[0,60,100,35], lab:[15,25,20,22],
    quay:[0,0,100,44], press:[0,0,100,55], servers:[40,14,20,14],
    key:[35,31,13,20], watch:[25,15,33,15]
  };
  // Leave the interiors of the full-bleed plates alone (water, shields, etc).
  const interiors={
    train:[12,35,76,42],vote:[13,41,74,35],culture:[15,37,70,38],
    shield:[16,36,68,42],economy:[12,31,75,50],state:[12,35,76,44],compass:[5,31,88,43]
  };
  // Lighter neutral haze near the upper left of these three plates.
  const haze={train:[22,36],culture:[50,27],shield:[23,36]};
  const filters=document.createElementNS('http://www.w3.org/2000/svg','svg');
  filters.setAttribute('aria-hidden','true');
  filters.style.cssText='position:absolute;width:0;height:0';
  filters.innerHTML=`<defs><filter id="fo-soft-edge" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation=".72"/>
    <feComponentTransfer><feFuncA type="linear" slope="1.8" intercept="-.73"/></feComponentTransfer>
    <feComposite in="SourceGraphic" operator="in"/>
  </filter>`+Object.entries({...openings,...interiors}).map(([name,[x,y,w,h]])=>{
    // Three independent tests preserve warm colours, highlights and neutral shadows.
    return `<filter id="fo-key-${name}" color-interpolation-filters="sRGB" primitiveUnits="objectBoundingBox">
      <feColorMatrix values="18 0 0 0 -1.55
        0 9 9 0 -3.53
        20 -10 -10 0 1.28
        0 0 0 0 1"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 -1 -1 0 1" result="teal"/>
      <feFlood x="${x}%" y="${y}%" width="${w}%" height="${h}%"/>
      <feComposite in="teal" result="key" operator="${interiors[name]?'out':'in'}"/>
      ${name==="economy"?`<feFlood x="80%" y="48%" width="16%" height="17%" result="harbour"/>
      <feComposite in="key" in2="harbour" operator="out"/>`:""}
      ${name==="state"?`<feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 20 -20 0 -.8" result="green"/>
      <feFlood x="49.5%" y="3.5%" width="11.5%" height="10.5%"/>
      <feComposite in="green" operator="in" result="flag"/>
      <feComposite in="key" in2="flag" operator="out"/>`:""}
      <feComposite in="SourceGraphic" operator="out" result="cutout"/>
      ${haze[name]?`<feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -8 -4 0 0 ${name==="culture"?3.3:2.6}"/>
      <feMorphology operator="erode" radius="0.003" result="shadow"/>
      <feFlood x="0" y="0" width="${haze[name][0]}%" height="${haze[name][1]}%"/>
      <feComposite in="shadow" operator="in"/>
      <feComposite in="cutout" operator="out"/>`:''}
    </filter>`;
  }).join('')+'</defs>';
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
    [[0,'history'],[3,'press'],[6,'origins'],[8]],
    [[0,'pillars']],
    [[0,'levels']],
    [[0,'dimensions'],[3,'watch'],[8,'border'],[14,'places'],[18,'key']],
    [[0,'field'],[4,'bread'],[10,'house'],[12],[16,'mosaic'],[21],[23,'degree'],[27,'poverty'],[29,'cases']],
    [[0,'state',[[2,0,50,25],[2,1,28,59],[2,2,81,43],[2,3,45,64]]],
     [3,'shield',[[4,0,29,25],[4,1,65,35],[4,2,82,51],[4,3,44,56],[4,4,76,65]]],
     [6,'economy',[[7,0,60,53],[7,1,32,31],[7,2,29,65],[7,3,74,22],[7,4,79,66]]],
     [9,'culture',[[10,0,41,44],[10,1,22,32],[10,2,25,56],[10,3,61,30],[10,4,53,61],[10,5,78,46]]],
     [11,'quay'],[15,'servers'],[17,'strategy'],[20]],
    [[0,'branches'],[8,'podium'],[12],[13,'balance'],[16,'safety']],
    [[0,'bank'],[6,'society'],[11,'tools'],[13],[16,'hillside'],[19,'crossing'],
     [23,'stadium'],[30,'lab'],[32,'camp'],[36,'values'],[40,'network']],
    [[0,'impact'],[7,'channels'],[10,'accord'],[16,'river'],[19,'trade'],[21,'binoculars'],[24],[25,'council']],
    [[0,'stages'],[16]],
    [[0,'codes'],[4,'exchange'],[6,'audit'],[7,'letter']],
    [[0,'zones'],[2]],
    [[0,'rural'],[2]],
    [[0],[2,'review']]
  ];
  const descriptions={
    state:'القصر والدستور والعلاقات الدولية',shield:'بوابة المدينة ودرع الحماية',
    economy:'المياه والغذاء والطاقة والتجارة',culture:'المدينة والتعليم والمجتمع',
    train:'سكة حديد الحجاز',vote:'البرلمان والانتخاب والقانون',
    compass:'البتراء والسياحة في الأردن',levels:'مستويات الأمن',
    exchange:'تبادل المعلومات بين الدول',audit:'تدقيق سجلات التمويل',letter:'رسالة مختومة وريشة كتابة',
    seal:'وثيقة وختم',bazaar:'بسطات السوق والنقود',court:'المحكمة',
    key:'بيت وشجرة زيتون ومفتاح',camp:'خيام للإيواء',degree:'شهادة تخرّج وكتب',hillside:'التوسع العمراني',
    balance:'ميزان العدالة',house:'قاعة البرلمان',council:'طاولة المفاوضات',accord:'توقيع اتفاقية',
    servers:'حماية المعلومات',lab:'الرقابة على المواد الدوائية',crossing:'تقاطع وممر مشاة',quay:'ميناء تجاري',
    field:'الزراعة والإنتاج',tools:'ورشة عمل',bread:'مؤونة الأسرة',lamp:'كتاب وفانوس',
    press:'مطبعة',podium:'منصّة خطاب سياسي',codes:'مجلّدات القوانين',watch:'برج مراقبة',
    mosaic:'حيّ واحد في لوحة فسيفساء',stadium:'آثار العنف في الملاعب',cases:'أمتعة السفر',
    binoculars:'منظار للمراقبة',bank:'خزينة ودفتر حسابات',river:'سدّ ومجرى نهر',
    rural:'التنمية في المناطق الريفية',network:'شبكات الاتصال حول العالم'
  };
  const stationArt=['train','seal','bazaar','vote','lamp','court'];
  const stationPins=[
    [[36,59,'نيسان 1921'],[59,37,'قيام الإمارة'],[82,43,'بناء مؤسسات الدولة']],
    [[52,22,'أيار 1946'],[27,61,'دستور 1947'],[52,43,'برلمان من مجلسين']],
    [[76,65,'أزمة الدينار'],[29,62,'القدرة الشرائية'],[56,49,'التصحيح الاقتصادي']],
    [[23,59,'الانتخابات النيابية'],[48,28,'البرلمان الحادي عشر'],[76,49,'تجميد الأحكام العرفية']],
    [[60,28,'9 تشرين الثاني 2004'],[51,63,'رسالة عمّان'],[25,43,'بيان حقيقة الإسلام']],
    [[31,58,'تعديل 45 مادة'],[48,67,'15 مادة جديدة'],[52,30,'المحكمة الدستورية']]
  ];
  const path='M104.2,123.2 106.4,123.5 111.0,120.0 116.1,116.7 118.3,116.0 120.6,117.4 130.6,119.7 133.1,121.9 135.1,122.2 135.3,125.1 137.1,126.2 140.6,126.1 140.8,129.3 140.9,131.3 141.7,133.2 145.9,139.5 146.8,141.4 149.2,141.5 152.7,141.0 154.8,141.5 156.8,140.2 160.8,143.8 166.8,147.9 175.0,155.7 178.2,157.0 183.4,157.6 188.4,158.9 201.1,160.5 204.4,163.0 208.1,162.1 214.0,163.7 216.5,163.4 231.4,153.1 245.7,143.8 256.0,137.2 271.9,127.0 279.3,122.3 287.9,116.8 303.8,106.6 319.7,96.4 331.6,88.8 347.8,78.7 355.7,73.8 375.5,61.3 398.3,47.3 402.7,63.0 406.5,77.1 409.7,88.8 414.0,104.4 418.4,120.6 424.6,143.6 417.4,145.8 422.0,162.1 423.6,164.3 441.2,159.4 443.1,160.5 444.5,163.9 446.5,171.3 444.1,174.8 432.9,184.4 430.2,186.9 419.1,197.4 415.9,198.8 405.3,201.9 384.4,208.0 363.5,214.1 342.6,220.2 325.0,225.3 321.7,226.3 304.1,231.6 298.7,233.3 275.6,240.3 252.6,247.2 233.1,253.1 229.5,254.2 241.6,267.5 253.7,280.8 265.8,294.1 277.9,307.4 289.3,321.0 299.5,333.3 309.7,345.5 319.9,357.7 324.5,363.3 317.0,367.7 305.8,374.2 295.7,380.0 293.5,381.8 292.3,383.8 289.6,390.6 286.2,399.0 283.2,406.6 279.0,417.0 277.0,418.8 266.1,421.1 253.6,423.8 240.3,426.6 227.0,429.5 218.7,431.3 210.6,433.0 208.1,434.3 205.9,436.8 200.7,445.8 196.4,453.2 190.6,463.4 184.7,473.8 177.5,479.9 166.7,489.2 156.9,497.6 146.8,506.2 144.4,507.2 141.8,507.3 132.2,505.6 121.4,503.7 116.1,502.7 105.1,500.7 91.3,498.3 78.4,496.0 64.0,493.4 52.9,491.4 42.6,489.5 44.4,478.6 45.1,475.7 47.1,471.2 45.1,467.5 43.2,466.7 43.6,463.7 44.2,461.3 45.5,459.2 46.4,456.5 46.8,450.3 47.5,447.6 51.9,435.5 52.2,433.3 52.3,426.6 53.0,422.9 54.2,420.1 55.3,414.5 59.3,408.3 60.8,404.6 60.8,401.2 58.9,394.4 58.9,391.3 59.6,389.4 60.5,383.7 61.7,381.2 62.4,378.4 60.8,374.7 60.3,370.9 61.9,366.4 62.4,363.8 66.4,350.3 71.8,339.0 72.6,336.4 73.0,333.6 73.9,331.0 76.2,328.7 77.1,325.3 77.0,322.8 77.3,320.3 78.4,317.8 82.1,314.2 83.1,312.2 83.1,308.8 83.7,305.6 88.1,296.8 88.5,293.7 87.9,290.6 86.5,287.9 85.5,285.7 84.6,282.9 84.1,279.9 85.3,277.2 86.6,274.9 86.7,272.5 87.8,268.5 89.4,264.1 89.8,261.6 89.9,254.1 90.5,245.7 92.0,237.7 94.0,232.8 96.4,227.3 99.3,224.0 97.4,218.1 98.4,215.9 96.1,207.1 97.6,205.7 97.5,203.1 97.3,200.7 96.1,196.9 95.9,191.8 98.0,188.6 97.1,186.0 98.6,183.3 99.3,181.1 98.9,179.0 100.5,172.1 99.8,169.2 99.5,167.1 99.5,165.0 99.1,162.1 99.1,158.8 99.7,156.7 98.6,154.7 99.3,152.7 99.2,150.4 100.0,148.4 99.3,146.5 100.4,144.4 100.2,142.1 98.6,140.4 99.3,137.4 101.2,136.6 100.4,132.4 100.5,129.9 99.4,127.7 101.1,126.3 102.5,124.5 104.2,123.2Z';
  // Natural Earth outline and USGS elevation data via Mapzen Terrain Tiles.
  // All coordinates, including label centres, share the outline's projection.
  // City markers indicate the general area of a place, not a building or route.
  function geography(model,art,pins){
    const border=art==='border', west=art==='zones';
    const id='fo-'+art;
    // End of the northern boundary at the north-eastern corner.
    const line=path.split(' 402.7,63.0')[0];
    const compass=border?[443,51]:west?[440,247]:[444,349];
    model.classList.add('fo-geography');
    model.dir='ltr';
    const height=border?368:528;
    model.style.aspectRatio='512/'+height;
    // This layer is decorative. The HTML above it holds the readable names.
    model.innerHTML=`<svg class="fo-map" viewBox="0 0 512 ${height}" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="${id}-land"><path d="${path}"/></clipPath>
        <linearGradient id="${id}-fade" x2="${west?1:0}" y2="${west?0:1}">
          <stop offset="${west?'.30':'.51'}" stop-color="white"/>
          <stop offset="${west?'.61':'1'}" stop-color="white" stop-opacity="0"/>
        </linearGradient>
        <mask id="${id}-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="${height}">
          <rect width="512" height="${height}" fill="url(#${id}-fade)"/>
        </mask>
      </defs>
      <g ${west||border?'mask="url(#'+id+'-mask)"':''}>
        <path d="${path}" transform="translate(0 6)" fill="#8a602f" stroke="#bc8d49" stroke-width="2"/>
        <path d="${path}" fill="#1e6058"/>
        <image width="512" height="512" clip-path="url(#${id}-land)"/>
        <path d="${path}" stroke="#efcb8d" stroke-width="2" fill="none" stroke-linejoin="round"/>
        ${border?`<path d="${line}" fill="none" stroke-width="11" stroke="#af6823" opacity=".47"/>
          <path class="fo-trace" d="${line}" pathLength="1" stroke-width="5" fill="none" stroke="#ffdf97" stroke-linejoin="round"/>
          <g fill="#ffe7a8" stroke="#814a16" stroke-width="2"><circle cx="104" cy="123" r="6"/><circle cx="398" cy="47" r="6"/></g>`:''}
      </g>
      <g transform="translate(${compass})" fill="var(--at-gold)">
        <path d="M-12 13L0 -24 12 13 0 5Z" stroke="currentColor" stroke-width=".5"/>
        <path d="M0 5V-23L12 13Z" fill="var(--at-bg)" opacity=".65"/>
      </g>
      ${pins.map(p=>`<g class="fo-pointer">
        <path d="${p.wire}" stroke="#0c2224" opacity=".55" stroke-width="4" fill="none"/>
        <path d="${p.wire}" stroke="#f6d79a" stroke-width="2" fill="none"/>
        <circle cx="${p.px}" cy="${p.py}" r="13" stroke="#ffdf9a" fill="none" stroke-width="2"/>
        <circle cx="${p.px}" cy="${p.py}" r="7" fill="#ffda8b" stroke="#112d2e" stroke-width="3"/>
      </g>`).join('')}
    </svg>`;
    const terrain=model.querySelector('image');
    approach(model,()=>terrain.setAttribute('href','memory/relief.webp'));
    function name(text,x,y,cls){
      const n=make('span','fo-place '+cls,text);
      n.dir='rtl';
      n.style.left=x/512*100+'%';
      n.style.top=y/height*100+'%';
      model.append(n);
    }
    name('شمال',compass[0],compass[1]+33,'fo-north');
    if(border){
      name('سوريا',194,69,'fo-neighbour');
      name('الأردن',166,213,'fo-inland');
    }else if(!west)name('الأردن',164,364,'fo-inland');
  }
  // Labels for the four places and two development zones come from the
  // emphasised phrases in their respective paragraphs.
  function locations(art,blocks,go){
    const west=art==='zones';
    const points=blocks[west?1:15].querySelectorAll('.sl-point');
    const positions=west?[
      [0,47,470,370,409,'L136 470 200 409H306'],
      [6,126,138,370,144,'L193 138 199 144H306']
    ]:[
      [0,134,204,278,189,'H177L192 189H225'],
      [1,387,55,268,35,'L365 35H326'],
      [2,126,138,70,62,'V111L97 82'],
      [3,111,288,379,284,'H190L215 260H290L314 284H329']
    ];
    return positions.flatMap(([i,px,py,cx,cy,tail])=>{
      const point=points[i],label=point?.querySelector('.sl-t b');
      if(!label)return [];
      const text=clean(label.textContent.split('عام')[0]);
      const place=west?text.split(' ')[2]:text.split(' ').pop().replace(/^عمان$/,'عمّان');
      const year=west?point.querySelector('.lx-yr')?.textContent:'';
      return [{px,py,x:cx/512*100,y:cy/528*100,wire:'M'+px+' '+py+tail,
        number:i+1,text,place,year,point,jump:()=>go(point)}];
    });
  }
  function levels(model){
    model.innerHTML=`<svg class="fo-map" viewBox="0 0 480 480" aria-hidden="true">
      <g stroke-width="2"><circle cx="240" cy="235" r="211" fill="#10383d" stroke="#7aa39f"/>
      <circle cx="240" cy="279" r="149" fill="#206057" stroke="#8bc3ae"/>
      <circle cx="240" cy="320" r="87" fill="#80512e" stroke="#e1b974"/></g></svg>`;
  }
  // A guide links to the original paragraphs. Only read labels and numbers
  // from the mounted chapter. No curriculum is shipped in the public script.
  const motifs={
    pillars:'M32 5C41 12 52 13 56 13V32Q56 48 32 60Q8 48 8 32V13Q20 13 32 5ZM20 31L29 40 45 23',
    dimensions:'M6 54H58M10 48H54M15 41V25M26 41V25M38 41V25M49 41V25M6 19L32 5 58 19Z',
    strategy:'M32 5V16M32 48V59M5 32H16M48 32H59M32 9a23 23 0 1 1-.1 0ZM44 20L36 36 20 44 28 28Z',
    branches:'M32 10V29M16 47L32 29 48 47M32 29L10 23M32 29L54 23M32 29V55M32 5a4 4 0 1 1-.1 0ZM5 22h6M54 22h6M13 50h6M45 50h6M29 56h6',
    society:'M5 54V32L16 23 27 32V54ZM25 27V16L37 7 49 16V33M37 54V38L48 29 59 38V54ZM11 54V42H19V54M31 19h5M5 54H59',
    impact:'M32 4L60 54H4ZM32 21V36M32 43v1',
    review:'M32 18Q21 8 5 12V50Q21 46 32 55Q43 46 59 50V12Q43 8 32 18V55M12 22L24 25M40 25L52 22M12 32L24 35M40 35L52 32'
  };
  function guide(art,blocks,go){
    const nav=make('nav','fo-guide fo-'+art);
    nav.dataset.art=art;
    nav.setAttribute('aria-label','انتقل إلى الفقرة');
    function link(point,text,note,number){
      if(!point||!text)return;
      const btn=make('button','fo-node');
      btn.type='button';
      if(number)btn.append(make('span','fo-step',pad(number)));
      const word=make('span','fo-word',text.replace(/[،:.\s]+$/,'').trim());
      word.dir='auto';
      btn.append(word);
      if(note)btn.append(make('span','fo-subword',note));
      btn.onclick=()=>{
        go(point);
        point.classList.add('fo-attention');
        setTimeout(()=>point.classList.remove('fo-attention'),2000);
      };
      nav.append(btn);
      btn.destination=point;
    }
    if(art==='channels'){nav.append(make('div',''));nav.setAttribute('aria-label','أثر التهديدات على الاقتصاد');return nav;}
    if(motifs[art]){
      nav.classList.add('fo-tree');
      const badge=make('div','fo-emblem');
      badge.innerHTML=`<svg aria-hidden="true" viewBox="0 0 80 80"><path transform="translate(8 8)" d="${motifs[art]}" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      nav.append(badge);
      const [source,targets]={
        pillars:[3],dimensions:[6,[8,14,18]],strategy:[18],branches:[6,[8,13]],
        society:[9,[11,13,16,19,23,30]],impact:[2,[3,5,7]],review:[2]
      }[art];
      blocks[source].querySelectorAll('.sl-point').forEach((p,k)=>{
        const lead=p.querySelector('.sl-lead')||p.querySelector('.sl-t b');
        if(!lead)return;
        let label=lead.textContent;
        if(art==='strategy')label=label.split('(')[0].split(':').pop();
        if(art==='review'&&!label.endsWith(':'))return;
        link(targets?blocks[targets[k]]:p,label,null,k+1);
      });
    }else if(art==='history'||art==='origins'||art==='stages'){
      nav.classList.add('fo-ribbon');
      if(art==='stages'){
        for(const i of [3,5,8,12]){
          const start=blocks[i+1].querySelector('.lx-yr');
          link(blocks[i],start?.textContent,clean(blocks[i].textContent));
        }
      }else{
        const seen=new Set();
        const source=art==='history'?blocks.slice(0,3):[blocks[6]];
        for(const block of source)for(const p of block.querySelectorAll('.sl-point')){
          const year=p.querySelector('.lx-yr')?.textContent||p.textContent.match(/\b\d{4}\b/)?.[0];
          if(!year||seen.has(year))continue;
          seen.add(year);
          const hint=p.querySelector('.sl-t b:not(.sl-lead)')||p.querySelector('.sl-lead');
          const text=(hint||p.querySelector('.sl-t')).textContent.split(year)[0].trim().replace(/\s+عام$/,'');
          link(p,year,text?.length<=44?clean(text):'');
        }
      }
    }else if(art==='values'){
      nav.classList.add('fo-ideas');
      for(const i of [37,38]){
        const cluster=make('div','fo-cluster');
        for(const n of blocks[i].querySelectorAll('.sl-t b')){
          const btn=make('button','',clean(n.textContent));
          btn.type='button';
          btn.onclick=()=>go(n.closest('.sl-point'));
          cluster.append(btn);
        }
        nav.append(cluster);
      }
    }else{
      nav.classList.add('fo-figures');
      if(art==='safety'||art==='poverty'){
        const stats=art==='safety'?blocks[19]:blocks[22];
        const items=[...stats.querySelectorAll('.sg-item')];
        for(const item of art==='safety'?items:items.slice(1,3)){
          const num=item.querySelector('.sg-n');
          const label=item.querySelector('.sg-t');
          link(art==='safety'?item:blocks[28],num.textContent,label.textContent);
        }
      }else if(art==='trade'){
        for(const p of blocks[20].querySelectorAll('.sl-point')){
          const year=p.querySelector('.lx-yr')?.textContent;
          for(const amount of p.querySelectorAll('.sl-t b:not(.sl-lead)')){
            if(!/\d/.test(amount.textContent))continue;
            const before=amount.previousSibling?.textContent||'';
            const context=before.trim().split(/\s+/).slice(1,3).join(' ');
            link(p,amount.textContent,amount.closest('.sl-lead')?context:year);
          }
        }
      }
    }
    const choices=[...nav.querySelectorAll('.fo-node')];
    nav.track=()=>{
      const current=choices.findLast(btn=>btn.destination.getBoundingClientRect().top<innerHeight*.38)||choices[0];
      if(current&&nav.current!==current){
        nav.current?.removeAttribute('aria-current');
        current.setAttribute('aria-current','location');
        nav.current=current;
      }
    };
    return nav;
  }
  function plate(art,pins,title){
    const host=make('figure','fo-plate');
    const map=['border','places','zones'].includes(art);
    host.classList.add(map?'fo-atlas':art==='levels'?'fo-chart':'fo-object');
    const model=make('div','fo-model');
    model.dataset.art=art;
    if(map)geography(model,art,art==='border'?[]:pins);
    else if(art==='levels')levels(model);
    else {
      if(interiors[art]||openings[art])model.style.setProperty('--fo-key',`url(#fo-key-${art})`);
      const img=new Image();
      const revision=art==="stadium"?"?v=3":['field','bread','lamp','tools','podium','watch','river','network'].includes(art)?'?v=2':'';
      img.alt=descriptions[art];
      img.decoding='async';
      img.onload=async()=>{
        try{await img.decode();}catch{return;}
        img.classList.add('fo-loaded');
      };
      img.onerror=()=>{
        if(img.srcset){
          img.removeAttribute('srcset');
          img.src='memory/mobile/'+art+'-model.webp'+revision;
        }else img.hidden=true;
      };
      const load=()=>{
        const original=!!interiors[art];
        img.sizes='(max-width:760px) min(88vw, 450px), min(40vw, 620px)';
        img.srcset='memory/mobile/'+art+'-model.webp'+revision+' '+(art==="stadium"?480:original?500:420)+'w, memory/objects/'+art+'.webp'+revision+' '+(art==="stadium"?820:original?880:627)+'w';
        img.src='memory/objects/'+art+'.webp'+revision;
      };
      approach(model,load);
      model.append(img);
    }
    const caption=make('figcaption','fo-caption');
    const num=make('span','fo-num');
    const label=make('span','fo-label',title);
    caption.append(num,label);
    const legend=art==='border'?make('div','fo-legend'):null;
    const dots=pins.map(({x,y,text,jump,number,place,year},i)=>{
      const b=make('button','fo-dot',art==='levels'?text:pad(number||i+1));
      b.type='button';
      if(!legend){b.style.left=x+'%';b.style.top=y+'%';}
      b.title=text;
      if(legend){
        b.append(make('span','',text));
      }else if(map){
        b.replaceChildren(make('span','fo-place-num',pad(number)),make('span','fo-place-key',place));
        if(year)b.append(make('span','fo-place-year',year));
        b.dir='rtl';
      }else if(art!=='levels'){
        const tag=make('span','fo-tag',text);
        tag.classList.toggle('fo-to-left',x>50);
        b.append(tag);
      }
      b.setAttribute('aria-label',text);
      b.onclick=()=>{host.choose(i);jump?.();};
      (legend||model).append(b);
      return b;
    });
    const pointers=model.querySelectorAll('.fo-pointer');
    host.choose=i=>{
      if(i===host.selected)return;
      host.selected=i;
      pointers.forEach((g,k)=>g.classList.toggle('fo-hot',i===k));
      dots.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
      pins.forEach((p,k)=>p.point?.classList.toggle('fo-current',i===k));
      num.textContent=pins.length?pad(i+1)+' / '+pad(pins.length):'✦';
      label.textContent=pins[i]?.text||title;
    };
    host.choose(0);
    host.append(model);
    if(legend)host.append(legend);
    if(pins.length&&!map)host.append(caption);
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
        const fold=el.closest('.fo-detail');
        if(fold)fold.open=true;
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
  // Preserve the paragraph's text and the original nodes used by search,
  // reading progress and notes. Break only at an existing clause boundary.
  function typeset(prose){
    for(const h of prose.querySelectorAll('h3.sub')){
      const node=h.firstChild;
      if(node?.nodeType!==Node.TEXT_NODE)continue;
      const prefix=node.data.match(/^(?:\S+?[:\-]|[أبج]ـ?\.)\s+(?=\S)/);
      if(!prefix)continue;
      const ordinal=make('span','fo-ordinal');
      node.splitText(prefix[0].length);
      h.prepend(ordinal);
      ordinal.append(node);
    }
    for(const el of prose.querySelectorAll('.sl-t,.lead,.sl-head,.sl-count-t')){
      if(el.textContent.length<155)continue;
      // A long quotation gets its own inset, keeping inline emphasis intact.
      const start=[...el.childNodes].find(n=>n.nodeType===3&&n.data.includes('«'));
      if(start&&el.textContent.trim().match(/«[^»]{90,}»[،.]?$/)){
        const first=start.splitText(start.data.indexOf('«'));
        const quote=make('span','fo-quotation');
        first.before(quote);
        while(quote.nextSibling)quote.append(quote.nextSibling);
        continue;
      }
      if(el.querySelector('.sl-lead')?.textContent.length>=38)continue;
      const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      let offset=0,choice=null;
      while(walker.nextNode()){
        const node=walker.currentNode;
        if(node.parentNode===el){
          for(const m of node.data.matchAll(/[،.؛]\s+(?=[^\s])/gu)){
            const cut=m.index+m[0].length;
            const delta=Math.abs(el.textContent.length/2-offset-cut);
            if(delta<el.textContent.length*.20&&(!choice||choice.delta>delta))choice={node,cut,delta};
          }
        }
        offset+=node.length;
      }
      if(choice){
        const next=choice.node.splitText(choice.cut);
        next.before(make('span','fo-pause'));
      }
    }
  }

  // The short numbered contents lists refer to headings further down the
  // chapter. Reuse their own words as the links.
  function contents(block,targets,go){
    const items=block.querySelectorAll('.sl-point');
    if(items.length!==targets.length||targets.some(b=>!b?.querySelector('h3')))return;
    block.classList.add('fo-contents');
    items.forEach((point,i)=>{
      const label=point.querySelector('.sl-t');
      const link=make('button','fo-jump');
      link.type='button';
      link.onclick=()=>go(targets[i]);
      link.append(...label.childNodes);
      label.append(link);
    });
  }
  // Keep the source nodes. The reader's Find command knows how to open
  // fd-item matches, including text inside a collapsed explanation.
  function explanation(point,open=false){
    const text=point.querySelector('.sl-t');
    const lead=text?.querySelector(':scope > .sl-lead');
    if(!lead||lead!==text.firstChild||text.textContent.length-lead.textContent.length<42)return;
    const fold=make('details','fd-item fo-detail');
    const summary=make('summary','fo-question');
    const body=make('div','fo-answer');
    summary.append(lead);
    body.append(...text.childNodes);
    fold.append(summary,body);
    fold.open=open;
    fold._open=value=>{fold.open=value;};
    text.append(fold);
  }
  function assembly(block){
    const [definition,vote,learning]=block.querySelectorAll('.sl-point');
    if(!learning)return;
    block.classList.add('fo-assembly');
    definition.classList.add('fo-definition');
    // Etched ink drawings of a ballot and an open book. These are not
    // quantitative graphics. Their geometry stays independent of text size.
    const motifs=[
      'M9 32h48l8 11v20H1V43zm-8 11h64M15 38h36M25 38L13 20 37 4l18 26-12 8M26 22l7 2 3-11M22 53h22',
      'M33 23Q22 14 5 16v37q18-2 28 8 10-10 28-8V16Q44 14 33 23v38M1 23v35q17-2 26 4m38-39v35q-17-2-26 4M12 26l13 3m-13 6 13 3m-13 6 13 3m16-18 13-3m-13 12 13-3m-13 12 13-3M33 4v10M20 6l4 7M46 6l-4 7'
    ];
    [vote,learning].forEach((point,i)=>{
      const lead=point.querySelector('.sl-lead');
      if(!lead)return;
      const words=clean(lead.textContent).split(/\s+/);
      const heading=make('div','fo-motif');
      heading.setAttribute('aria-hidden','true');
      heading.innerHTML=`<svg viewBox="0 0 66 66" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${motifs[i]}"/></svg>`;
      heading.append(make('span','',i?words.slice(-2).join(' '):words.at(-2)));
      explanation(point);
      (point.querySelector('.fo-question')||point.querySelector('.sl-t')).prepend(heading);
      point.classList.add('fo-concept');
    });
  }
  function charter(wrap,blocks){
    wrap.classList.add('fo-charter');
    const [context,history]=blocks[12].querySelectorAll('.sl-t');
    if(!history)return;
    context.classList.add('fo-context');
    const dates=[...history.querySelectorAll('.lx-yr')];
    const charter=history.querySelector('b:last-of-type');
    const lead=history.querySelector('.sl-lead');
    if(dates.length!==2||!charter||!lead)return;
    const bridge=charter.previousSibling;
    if(bridge?.nodeType!==3||!bridge.data.includes(' و'))return;
    const start=bridge.splitText(bridge.data.indexOf(' و')+1);
    const timeline=make('div','fo-record');
    for(const [i,date] of dates.entries()){
      const event=make('div','fo-event');
      const caption=make('div','fo-event-text');
      const marker=make('span','fo-stamp',date.textContent);
      marker.setAttribute('aria-hidden','true');
      while(lead.nextSibling&&(i||lead.nextSibling!==start))caption.append(lead.nextSibling);
      event.append(marker,caption);
      timeline.append(event);
    }
    history.append(timeline);
    blocks[13].classList.add('fo-articles');
  }
  function readingForm(section,blocks,index){
    const group=i=>[...blocks[i].querySelectorAll('.sl-point')];
    const styles={
      3:{0:'dispatch',5:'watchlist'},4:{18:'community'},
      6:{4:'debate',18:'brief'},7:{12:'work',31:'health',34:'migration'},
      8:{8:'consequence',13:'treaty'},9:{14:'reforms'},10:{2:'laws'},11:{1:'policy'}
    };
    for(const [id,key] of Object.entries(styles[index]||{})){
      const block=blocks[id];
      block.classList.add('fo-'+key);
      group(id).forEach((point,i)=>{
        const year=point.querySelector('.lx-yr');
        if(year&&['laws','migration'].includes(key)){
          const mark=make('span','fo-margin',year.textContent);
          mark.setAttribute('aria-hidden','true');
          point.prepend(mark);
        }
        if(['reforms','debate','treaty','brief','policy','health','watchlist','migration','work'].includes(key)){
          explanation(point,i===0||point.classList.contains('fo-linked'));
        }
      });
    }
    const folds=[...section.querySelectorAll('.fo-detail')];
    if(!folds.length||index===4)return;
    const toggle=make('button','fo-unfold');
    toggle.type='button';
    const refresh=()=>{
      toggle.textContent=folds.every(f=>f.open)?'طيّ الشروح':'عرض كل الشروح';
    };
    toggle.onclick=()=>{
      const next=!folds.every(f=>f.open);
      for(const f of folds)f.open=next;
      refresh();
    };
    for(const f of folds)f.addEventListener('toggle',refresh);
    refresh();
    folds[0].closest('.sl-points').before(toggle);
  }
  function compose(section,column,blocks,index,go){
    section.classList.add('fo-section');
    const rows=layout[index]||[[0]];
    let end=blocks.findIndex(b=>b.dataset.kind==='drill');
    if(end<0)end=blocks.length;
    const parts=[];
    for(let i=0;i<rows.length;i++){
      const [start,art,coordinates=[]]=rows[i];
      const group=blocks.slice(start,Math.min(end,rows[i+1]?.[0]??end));
      if(!group.length)continue;
      const wrap=make('div','fo-part');
      const prose=make('div','fo-prose');
      prose.append(...group);
      typeset(prose);
      for(const lead of prose.querySelectorAll('.sl-lead')){
        if(lead.textContent.length>=38&&lead.parentElement.textContent.length>130){
          lead.classList.add('fo-opening');
        }
        lead.classList.toggle('fo-heading',/[:：]$/.test(lead.textContent.trim()));
      }
      for(const p of prose.querySelectorAll('.sl-head,.sl-count-t')){
        p.classList.toggle('fo-sentence',p.textContent.length>65);
      }
      if(index===4&&start===10)assembly(blocks[11]);
      if(index===4&&start===12)charter(wrap,blocks);
      const heading=group.find(b=>b.dataset.kind==='sub')?.querySelector('h3');
      const title=clean(heading?.textContent||section.querySelector('h2').textContent);
      const pins=[];
      for(const [j,n,x,y] of coordinates){
        const point=blocks[j]?.querySelectorAll('.sl-point')[n];
        const lead=point?.querySelector('.sl-lead');
        if(!lead)continue;
        const text=clean(lead.textContent.split('(')[0]);
        pins.push({x,y,text,point,jump:()=>go(point)});
      }
      if(art==='levels'){
        group.find(b=>b.dataset.kind==='cards')?.querySelectorAll('.card').forEach((card,k)=>{
          const control=card.closest('.block').querySelectorAll('[role=tab]')[k];
          const text=clean(card.querySelector('h3').textContent);
          pins.push({text,x:50,y:[67,38,16][k],jump:()=>{control?.click();go(card.closest('.block'));}});
        });
      }
      const map=art==='zones'||art==='places';
      if(map)pins.push(...locations(art,blocks,go));
      if(art==='border'){
        const points=prose.querySelectorAll('.sl-count+.sl-points .sl-point');
        const clues=[...prose.querySelectorAll('.hk-t b')].slice(1);
        if(clues.length===points.length)points.forEach((point,k)=>{
          pins.push({text:clues[k].textContent,point,jump:()=>go(point)});
        });
      }
      const diagram=art&&!descriptions[art]&&!map&&art!=='border';
      const picture=!art?null:diagram?guide(art,blocks,go):plate(art,pins,title);
      if(!picture||!picture.childElementCount){
        wrap.classList.add('fo-wide');
        wrap.append(prose);
        column.append(wrap);
        continue;
      }
      if(art==='border'){
        const source=prose.querySelector('.sl-count-t b');
        if(source){
          const distance=make('button','fo-distance');
          const [length,unit]=source.textContent.trim().split(/\s+/);
          distance.type='button';
          distance.append(make('b','',length),make('span','',unit));
          distance.title=title;
          distance.onclick=()=>go(source.closest('.sl-count'));
          picture.querySelector('.fo-model').append(distance);
        }
      }
      if(art==='levels'){
        const deck=group.find(b=>b.dataset.kind==='cards');
        deck?.querySelectorAll('[role=tab]').forEach((tab,n)=>{
          new MutationObserver(()=>{if(tab.getAttribute('aria-selected')==='true')picture.choose(n);})
            .observe(tab,{attributes:true,attributeFilter:['aria-selected']});
        });
      }
      pins.forEach(({point,text},k)=>{
        point?.classList.add('fo-linked');
        const n=point?.querySelector('.sl-n');
        if(!n)return;
        const b=make('button','sl-n',pad(pins[k].number||k+1));
        b.type='button';
        b.setAttribute('aria-label','اعرض على الرسم · '+text);
        b.onclick=()=>{
          picture.choose(k);
          if(innerWidth<=760&&!picture.closest('.at-quiet'))go(picture);
          else {go(point);picture.querySelectorAll('.fo-dot')[k].focus({preventScroll:true});}
        };
        n.replaceWith(b);
      });
      const info=make('aside','fo-side');
      info.append(picture);
      if(!diagram&&!pins.length)landmarks(prose,picture,go);
      wrap.dataset.scene=art;
      wrap.append(prose,info);
      column.append(wrap);
      parts.push({wrap,picture,pins});
    }
    readingForm(section,blocks,index);
    if(index===5)synopsis(blocks,go);
    if(index===8)contents(blocks[16],[blocks[17],blocks[19],blocks[21]],go);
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
      if(picture.track){
        picture.track();
        continue;
      }
      if(!reduce)picture.style.setProperty('--fo-shift',Math.round(12*(rect.top+rect.bottom-h)/(rect.height+h))+'px');
      if(!pins[0]?.point||innerWidth<=760)continue;
      // A jump lands ~140px from the top, including the two reader bars.
      // Leave less than one line of leeway so a short next item cannot take over.
      const current=Math.max(0,pins.findLastIndex(p=>p.point.getBoundingClientRect().top<160));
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
  return {compose,update,station,approach,discard,path};
})();
