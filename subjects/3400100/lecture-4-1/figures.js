// The keys are chapter, source block and (where needed) the first list item.
// The labels, figures and explanations come from the signed-in lesson.
window.ForlabFigures=(()=>{
  'use strict';
  const designs={
    '1:2':['arches','people law shield'],
    '1:1':['flow','fall rise'],
    '2:1':['rose','court people water globe'],
    '2:3':['layers'],
    '3:0':['scope'],
    '4:3':['fork','shield flag globe'],
    '5:0':['layers'],
    '5:27':['bars'],
    '5:29':['dates'],
    '6:1':['flow','court globe dialogue'],
    '6:3':['fork','shield eye lock'],
    '7:8':['flow','flag law people'],
    '8:6':['flow','coin people scales'],
    '8:11':['venn'],
    '8:30':['venn'],
    '9:7':['fork','rise plane court'],
    '9:25':['layers'],
    '10:0':['arches','crown court book scales'],
    '10:14:1':['arches','vote scales law'],
    '11:0':['dates'],
    '11:6':['flow','letter list search'],
    '12:0':['fork','anchor box globe'],
    '12:1:11':['venn'],
    '13:1:3':['arches','shield law book'],
    '13:2':['dates'],
    '14:2':['flow','book search shield']
  };
  const paths={
    crown:'M5 14L15 23L24 8L33 23L43 14L38 34H10ZM11 39H37M22 25L24 21L26 25L24 29Z M24 3V7 M4 10V12M44 10V12',
    court:'M4 17L24 5L44 17ZM24 11V12M9 21H39M11 24V35M19 24V35M29 24V35M37 24V35M7 39H41M4 43H44',
    law:'M10 6H38V41H10Q5 41 5 36V11Q5 6 10 6ZM5 36Q5 31 10 31H38 M13 6V31M19 14H32M19 19H32M19 24H26M12 36H33',
    book:'M24 14Q15 7 4 10V36Q15 33 24 40Q33 33 44 36V10Q33 7 24 14V40 M10 17L18 19 M10 23L18 25M38 17L30 19 M38 23L30 25',
    scales:'M24 5V41M14 41H34M18 37H30M6 14L24 10L42 14 M9 14L2 29H16ZM39 14L32 29H46ZM2 29Q9 39 16 29M32 29Q39 39 46 29',
    vote:'M6 24L12 16H17 M35 16H37L42 24V42H6V24H42 M16 21L11 10L31 2L38 21M20 13L24 15L28 9M14 31H34M18 36H30',
    globe:'M44 24A20 20 0 1 1 4 24A20 20 0 1 1 44 24M24 4C12 15 12 33 24 44C36 33 36 15 24 4ZM5 24H43M8 13Q24 19 40 13M8 35Q24 29 40 35',
    people:'M30 14A6 6 0 1 1 18 14A6 6 0 1 1 30 14M13 39V34Q13 25 24 25Q35 25 35 34V39ZM12 11A5 5 0 1 0 12 21M13 26Q3 26 3 34V37H8M36 11A5 5 0 1 1 36 21M35 26Q45 26 45 34V37H40',
    water:'M24 3Q12 18 12 23A12 12 0 1 0 36 23Q36 18 24 3ZM18 23Q18 29 24 29M3 40Q8 36 13 40T23 40T33 40T45 40',
    shield:'M24 4Q17 9 7 10V22Q7 35 24 44Q41 35 41 22V10Q31 9 24 4ZM15 23L21 29L33 16',
    flag:'M10 43V6Q19 2 26 6T41 6V26Q34 30 26 26T10 26M10 13H39M10 20H39M4 43H18',
    dialogue:'M5 6H35V27H18L9 34V27H5ZM36 15H43V37H38V43L30 37H19V32M12 14H28M12 20H22',
    rise:'M6 5V41H44M12 32L22 20L29 25L42 10M32 10H42V20',
    fall:'M6 5V41H44M12 12L22 24L29 19L42 34M32 34H42V24',
    eye:'M2 24Q24 -5 46 24Q24 53 2 24ZM32 24A8 8 0 1 1 16 24A8 8 0 1 1 32 24M24 24H25',
    lock:'M9 20H39V42H9ZM14 20V14A10 10 0 0 1 34 14V20M24 29V35M26 29A2 2 0 1 1 22 29A2 2 0 1 1 26 29',
    coin:'M43 24A19 19 0 1 1 5 24A19 19 0 1 1 43 24M38 24A14 14 0 1 1 10 24A14 14 0 1 1 38 24M24 15L27 21L33 22L28 26L29 33L24 30L19 33L20 26L15 22L21 21Z',
    plane:'M21 19L21 8Q24 -1 27 8V19L44 29V33L27 28L26 37L32 41V44L24 42L16 44V41L22 37L21 28L4 33V29Z',
    letter:'M4 9H44V39H4ZM4 10L24 27L44 10M4 38L18 23M44 38L30 23',
    list:'M9 5H39V43H9ZM15 15L17 17L21 12M25 15H33M15 24L17 26L21 21M25 24H33M15 33L17 35L21 30M25 33H33',
    search:'M35 20A15 15 0 1 1 5 20A15 15 0 1 1 35 20M31 31L43 43M12 20L18 25L28 14',
    anchor:'M29 9A5 5 0 1 1 19 9A5 5 0 1 1 29 9M24 14V43M13 19H35M5 28Q9 42 24 43Q39 42 43 28M4 36L5 28L13 31M35 31L43 28L44 36',
    box:'M5 13L24 4L43 13V35L24 44L5 35ZM5 13L24 22L43 13M24 22V44M15 9L34 17V26'
  };
  const svg=(view,content,cls='gf-art')=>'<svg aria-hidden="true" class="'+cls+'" viewBox="0 0 '+view+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+content+'</svg>';
  const glyph=name=>svg('48 48','<path stroke-width="2" d="'+paths[name]+'"/>','gf-icon');
  const star='M0-14L3-6L10-10L6-3L14 0L6 3L10 10L3 6L0 14L-3 6L-10 10L-6 3L-14 0L-6-3L-10-10L-3-6Z';
  const arch=svg('160 168',`
    <path class="gf-fill" d="M5 163V82C5 42 47 28 80 5C113 28 155 42 155 82V163Z"/>
    <path class="gf-trim" d="M11 157V82C11 46 50 33 80 12C110 33 149 46 149 82V157Z M18 150V82Q18 65 33 53M142 150V82Q142 65 127 53 M6 88H17M143 88H154M6 93H17M143 93H154M0 163H160"/>
    <path class="gf-fine" d="M20 141V82Q20 53 80 23Q140 53 140 82V141" stroke-dasharray="1 5"/>
    <path class="gf-gilt" d="${star}" transform="translate(80 32) scale(.42)"/>`);
  const leaf=svg('210 112',`
    <path class="gf-fill" d="M4 4H111Q205 4 205 108H111Q4 108 4 4Z"/>
    <path class="gf-trim" d="M11 10H111Q195 10 199 102H111Q17 102 11 10Z"/>`);
  const arrow=svg('164 136',`
    <path class="gf-fill" d="M28 4H160L136 68L160 132H28L4 68Z"/>
    <path class="gf-trim" d="M31 10H151L129 68L151 126H31L10 68Z"/>`);
  const hex=svg('120 120',`
    <path class="gf-fill" d="M60 3L110 31V89L60 117L10 89V31Z"/>
    <path class="gf-trim" d="M60 10L104 35V85L60 110L16 85V35Z"/>
    <path class="gf-fine" d="M60 15L99 38V82L60 105L21 82V38Z" stroke-dasharray="1 4"/>`);
  const tree=svg('480 55',`
    <path d="M80 54V48Q80 32 96 32H384Q400 32 400 48V54M240 20V54" stroke-width="1.4"/>
    <path class="gf-gilt" d="${star}" transform="translate(240 14)"/>
    <circle cx="240" cy="32" r="3" fill="currentColor"/>`,'gf-tree');
  const rings=svg('480 252',`
    <circle class="gf-fine" cx="134" cy="126" r="125" stroke-dasharray="1 6"/>
    <circle data-piece="2" class="gf-fill" cx="134" cy="126" r="116"/>
    <circle data-piece="1" class="gf-fill" cx="134" cy="126" r="79"/>
    <circle data-piece="0" class="gf-fill" cx="134" cy="126" r="43"/>
    <circle class="gf-trim" cx="134" cy="126" r="37"/>
    <path class="gf-gilt" d="${star}" transform="translate(134 126) scale(1.3)"/>
    ${[[162,107,227,42],[198,126,227,126],[200,200,221,210]].map(([x,y,x2,y2],i)=>
      `<g data-line="${i}"><path d="M${x} ${y}L${x2} ${y2}H295" stroke-width="1.6"/>
       <circle cx="${x}" cy="${y}" r="4.5" class="gf-gilt"/><circle cx="295" cy="${y2}" r="3" fill="currentColor"/></g>`).join('')}`);
  const venn=svg('480 268',`
    <circle data-piece="0" class="gf-fill" cx="320" cy="108" r="100"/>
    <circle data-piece="1" class="gf-fill" cx="160" cy="108" r="100"/>
    <path data-piece="2" class="gf-fill" d="M240 48A100 100 0 0 1 240 168A100 100 0 0 1 240 48Z"/>
    <path class="gf-gilt" d="${star}" transform="translate(240 108) scale(.8)"/>
    <path d="M240 123V208" stroke-width="1.5"/><circle class="gf-gilt" cx="240" cy="208" r="3"/>`);
  function design(chapter,g){
    const id=[chapter+1,g.from,...(g.item?[g.item]:[])].join(':');
    return designs[id];
  }
  function build(chapter,g,onSelect,{inline=false,initial=0}={}){
    const [kind,icons='']=design(chapter,g)||[];
    if(!kind)return;
    const symbols=icons.split(' ').filter(Boolean);
    const required=symbols.length||(kind==='bars'?2:3);
    if(g.steps.length!==required)return;
    const chart=document.createElement('div');
    chart.className='gf-map gf-'+kind;
    chart.setAttribute('role','group');
    chart.setAttribute('aria-label',g.title);
    const art={scope:rings,venn, fork:tree};
    if(art[kind])chart.innerHTML=art[kind];
    const buttons=[];
    for(const [i,[label,detail]] of g.steps.entries()){
      const b=document.createElement('button');
      b.className='gf-node';
      b.type='button';
      b.setAttribute('aria-label',label);
      let plate='',caption=label;
      if(kind==='arches'&&i<3)plate=arch;
      if(kind==='rose')plate=leaf;
      if(kind==='flow')plate=arrow;
      if(kind==='fork')plate=hex;
      if(plate)b.innerHTML=plate;
      if(symbols[i])b.insertAdjacentHTML('beforeend',glyph(symbols[i]));
      if(kind==='dates'){
        const years=(label+' '+detail).match(/\b(?:19|20)\d\d\b/g);
        if(!years)return;
        const date=document.createElement('bdi');
        date.dir='ltr';
        date.textContent=years.length>1?years[0]+' · '+years.at(-1):years[0];
        if(years.length>2)date.textContent=Math.min(...years)+' – '+Math.max(...years);
        b.append(date);
        b.setAttribute('aria-label',date.textContent+'، '+label);
      }
      if(kind==='bars'){
        const rate=detail.match(/(\d+(?:\.\d+)?)%/);
        const year=detail.match(/\b20\d\d\b/);
        if(!rate||!year||+rate[1]>20)return;
        caption=year[0];
        b.style.setProperty('--gf-width',(+rate[1]*5)+'%');
        const amount=document.createElement('bdi');
        amount.dir='ltr';
        amount.textContent=rate[0];
        b.append(amount);
        b.setAttribute('aria-label',year[0]+'، '+rate[0]);
      }
      const text=document.createElement('span');
      text.className='gf-label';
      if(inline){
        // Don't add duplicate matching words to the textbook's search surface.
        text.dataset.label=caption;
        b.setAttribute('aria-haspopup','dialog');
      }else text.textContent=caption;
      b.append(text);
      b.onclick=()=>{if(!inline)paint(i);onSelect(i);};
      buttons.push(b);
      chart.append(b);
    }
    if(kind==='bars'){
      const axis=document.createElement('div');
      axis.className='gf-axis';
      axis.setAttribute('aria-hidden','true');
      for(const tick of ['0%','5%','10%','15%','20%']){
        const mark=document.createElement('bdi');
        mark.textContent=tick;
        axis.append(mark);
      }
      chart.append(axis);
    }
    if(kind==='dates' && g.steps.every(([label])=>/\d/.test(label)))chart.classList.add('gf-years');
    for(const area of chart.querySelectorAll('[data-piece]')){
      const btn=buttons[area.dataset.piece];
      area.onclick=()=>btn.click();
    }
    function paint(i){
      buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
      chart.querySelectorAll('[data-piece],[data-line]').forEach(el=>{
        el.classList.toggle('gf-active',i===+(el.dataset.piece??el.dataset.line));
      });
    }
    if(!inline)paint(initial);
    return chart;
  }
  return {build,design};
})();
