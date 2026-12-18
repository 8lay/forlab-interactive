/* Atlas gateway, self-assessment and a locally generated keepsake. */
window.ForlabWatan=({study,app,signedIn,go,atlas,guide})=>{
  const {parts,titles,read,write}=window.ForlabAtlas;
  const {path}=window.ForlabFolio;
  const pad=i=>String(i+1).padStart(2,'0');
  const names=['الجذور','المرتكزات','التحديات','الاستجابة'];
  const photos=['amman1940','homeland','rift','amman1946'];
  const lines=[
    'كيف تطوّرت فكرة الأمن الوطني منذ أربعينيّات القرن الماضي؟',
    'ما العلاقة بين حماية الحدود وقوّة الاقتصاد وتماسك المجتمع؟',
    'كيف تنتقل آثار الأزمات من حدود الدولة إلى حياة الناس؟',
    'كيف يتحوّل الإصلاح إلى تشريعات وإجراءات تمسّ حياتنا؟'
  ];
  const cities=[[134,204,'عمّان'],[126,138,'إربد'],[111,288,'الكرك'],[47,470,'العقبة']];
  const cover=document.createElement('div');
  cover.className='wa-cover';
  const dialog=document.createElement('dialog');
  dialog.className='wa-book';
  dialog.dir='rtl';
  dialog.setAttribute('aria-label','جواز الإنجاز');
  app.append(dialog);
  const user=window.ForlabAccount?.user?.()||'guest';
  const key=i=>'watan:v1:'+user+':'+i;
  const scores=parts.map((_,i)=>Math.min(3,Math.max(0,parseInt(read(key(i)),10)||0)));
  const count=()=>scores.filter(n=>n===3).length;
  const total=()=>scores.reduce((s,n)=>s+n,0);
  const icons=[
    'M-26 14h52M-24 9h48M-22 4v-18l22-10 22 10v18M-25-12h50M-15-9V5M-5-9V5M5-9V5M15-9V5',
    'M0-24Q10-17 21-17V-3Q20 13 0 22Q-20 13-21-3V-17Q-10-17 0-24ZM-10-2L-2 6 12-9',
    'M0-25V-17M0 25V17M-25 0H-17M25 0H17M-18-2A18 18 0 1 1-18 2ZM12-12L4 4-12 12-4-4Z',
    'M0-10Q-11-20-24-15V13Q-12 10 0 18Q12 10 24 13V-15Q11-20 0-10V18M-17-6L-7-3M-17 2L-7 5M17-6L7-3M17 2L7 5'
  ];
  function seal(i){
    return `<svg viewBox="-40 -40 80 80" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
      <circle r="37" stroke-dasharray="2 3"/><circle r="32"/><path d="${icons[i]}" stroke-linejoin="round"/></svg>`;
  }
  let current=0;
  function select(i){
    current=i;
    cover.dataset.part=i;
    cover.querySelector('.wa-emblem').innerHTML=seal(i);
    cover.querySelector('.wa-emblem').classList.toggle('wa-earned',scores[i]===3);
    cover.style.setProperty('--landscape','url("memory/atlas/thumb/'+photos[i]+'.webp")');
    cover.querySelectorAll('[data-part-id]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    const [name,start,end]=parts[i];
    cover.querySelector('.wa-topic').innerHTML=`<h3>${name}</h3><p>${lines[i]}</p>
      ${signedIn?"":"<small>قراءة الفصول تتطلّب تسجيل الدخول</small>"}<div class="wa-links">${titles.slice(start,end).map(([short],j)=>
        `<button data-section="${start+j}" title="${titles[start+j][1]}"><b>${pad(start+j)}</b> ${short}</button>`).join('')}</div>`;
    cover.querySelector('[data-test]').textContent=scores[i]===3?'ختم مكتمل · أعد الاختبار':'اختبر نفسك في هذا المحور';
  }
  function show(){
    if(!cover.children.length){
      cover.innerHTML=`<div class="wa-inner">
        <div class="wa-title"><div>الثقافة الوطنية <i></i> الوحدة الرابعة</div><h2>أطلس وطن</h2></div>
        <div class="wa-land" aria-hidden="true">
          <svg viewBox="-35 -10 580 550" fill="none">
            <defs><clipPath id="wa-outline"><path d="${path}"/></clipPath></defs>
            <g stroke="#f2da9b" opacity=".45"><circle cx="225" cy="256" r="218" stroke-dasharray="1 7"/>
              <circle cx="225" cy="256" r="233" stroke-width=".6"/><path d="M225 5V508M-22 256H480" opacity=".4"/></g>
            <g class="wa-relief">
              <path d="${path}" fill="#785a36" stroke="#d0a664" transform="translate(0 7)"/>
              <path d="${path}" fill="#37645a"/>
              <image href="memory/relief.webp" width="512" height="512" clip-path="url(#wa-outline)"/>
              <path d="${path}" stroke="#ffe0a2" stroke-linejoin="round" stroke-width="2"/>
              <path d="M126 138 L134 204 111 288 47 470" stroke="#221d15" stroke-width="5" opacity=".5"/>
              <path d="M126 138 L134 204 111 288 47 470" stroke="#ffdc85" stroke-width="3" pathLength="1" class="wa-trace"/>
              ${cities.map(([x,y,label])=>`<circle cx="${x}" cy="${y}" r="8" fill="#ffdc85" stroke="#122322" stroke-width="4"/>
              <text x="${x+18}" y="${y+6}" text-anchor="end" stroke="#102728" stroke-width="5" paint-order="stroke" fill="#fff6d9">${label}</text>`).join('')}
            </g>
            <path d="M448 356l-13 47 13-9 13 9Z" fill="#e3bc82"/><text x="448" y="431" fill="#fff3d7" text-anchor="middle">شمال</text>
          </svg><div class="wa-emblem"></div>
        </div>
        <div class="wa-select"><div role="group" aria-label="محاور الوحدة">${names.map((n,i)=>`<button data-part-id="${i}">${n}</button>`).join('')}</div>
          <div aria-live="polite" class="wa-topic"></div>
          <div class="wa-actions"><button data-test></button><button data-pass></button></div>
        </div>
      </div><div class="wa-bottom">${guide?'<button data-guides>فهرس الشرح</button>':''}${signedIn?'<button data-directory>فهرس الوحدة</button>':''}<button class="wa-skip">المحطات التاريخية ↓</button></div>`;
      cover.onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        if(b.hasAttribute('data-part-id'))select(+b.dataset.partId);
        if(b.hasAttribute('data-section')){
          if(signedIn)go(document.getElementById('s'+(+b.dataset.section+1)));
          else document.getElementById('gateIn')?.click();
        }
        if(b.hasAttribute('data-test'))quiz(current);
        if(b.hasAttribute('data-pass'))passport();
        if(b.hasAttribute('data-guides'))guide.showIndex();
        if(b.hasAttribute('data-directory'))atlas.library();
        if(b.matches('.wa-skip'))study.querySelector('.at-layout').scrollIntoView({block:'start'});
      };
    }
    study.prepend(cover);
    select(current);
    refresh();
  }
  function paint(){
    if(!cover.isConnected)return;
    const {top,height}=cover.getBoundingClientRect();
    if(height&&top+height>=0&&top<innerHeight){
      const t=Math.min(1,Math.max(0,(90-top)/height));
      cover.style.setProperty('--travel',t.toFixed(3));
    }
  }
  app.addEventListener('click',e=>{
    if(e.target.closest('[data-at=watan]')){
      show();
      window.scrollTo({top:0,behavior:'instant'});
    }
  });

  // Independent practice using original examples. Scores are not course grades.
  const questions=[
    [
      ['أيّ حدث سبق استقلال المملكة؟','قيام إمارة شرق الأردن','انتخابات البرلمان الحادي عشر','صدور رسالة عمّان'],
      ['دول متجاورة تنسّق لحماية مورد مشترك. أي مستوى أمني يصف تعاونها؟','الإقليمي','الوطني وحده','الدولي الشامل'],
      ['تؤمّن دولة مخزونها الغذائي بمواردها لحماية مواطنيها. ما مستوى هذا الإجراء؟','الوطني','الإقليمي','الدولي']
    ],[
      ['ما البعد الأوضح في حماية الحدود من التسلّل؟','العسكري','الاقتصادي','الثقافي'],
      ['أي إجراء يعزّز المشاركة السياسية مباشرة؟','إجراء انتخابات نيابية','زيادة مخزون القمح','توسيع شبكة الطرق'],
      ['عندما ترتفع الأسعار ويبقى الدخل ثابتًا، ما الذي يتراجع؟','القوة الشرائية','عدد أفراد الأسرة','الدخل النقدي بالضرورة']
    ],[
      ['أيّ حالة تمثّل تحدّيًا اجتماعيًا داخليًا؟','العنف في الملاعب','نزاع مسلّح في دولة مجاورة','تقلّب سعر النفط عالميًا'],
      ['كيف يؤثّر تراجع ثقة المستثمرين في الاقتصاد؟','قد يؤجّل إطلاق مشروعات جديدة','يضمن زيادة التوظيف','يخفض كلفة الإنتاج حتمًا'],
      ['أيّ مثال يوضّح انتقال أثر أزمة خارجية إلى الداخل؟','تعطّل طريق تجاري إقليمي يرفع كلفة الاستيراد','توسيع حديقة محلية','افتتاح مدرسة في حي سكني']
    ],[
      ['أيّ واقعة أعادت الناخبين إلى صناديق الاقتراع عام 1989؟','انتخابات البرلمان الحادي عشر','إعلان الاستقلال','تأسيس الإمارة'],
      ['أيّ مبادرة ارتبطت ببيان حقيقة الإسلام ومواجهة التطرّف عام 2004؟','رسالة عمّان','الميثاق الوطني','التعديلات الدستورية'],
      ['أيّ مؤسسة أقرّت تعديلات 2011 إنشاءها للرقابة على دستورية القوانين؟','المحكمة الدستورية','البنك المركزي','مجلس الأعيان']
    ]
  ];
  function open(body){
    dialog.innerHTML=`<header><span>أطلس وطن　 /　 ForLab</span><button aria-label="إغلاق" data-close>×</button></header>`+body;
    if(!dialog.open)dialog.showModal();
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    dialog.scrollTop=0;
    dialog.querySelector('h2')?.focus({preventScroll:true});
  }
  const warning='التخزين غير متاح. ستبقى نتيجتك في هذه الصفحة فقط.';
  let saved=true;
  function passport(){
    open(`<h2 tabindex="-1">جواز الإنجاز</h2>
      <p>أجب عن الأسئلة الثلاثة في كل محور إجابة صحيحة لتحصل على ختمه.</p>
      <div class="wa-stamps">${names.map((n,i)=>`<button data-quiz="${i}" class="${scores[i]===3?'wa-earned':''}">
        ${seal(i)}<strong>${n}</strong><span>${scores[i]===3?'مكتمل':scores[i]?'أعد المحاولة':'ابدأ الاختبار'} · <bdi dir="ltr">${scores[i]}/3</bdi></span></button>`).join('')}</div>
      <p>مجموع أفضل المحاولات　<bdi dir="ltr">${total()} / 12</bdi>　·　${saved?'محفوظ على هذا الجهاز':warning}</p>
      ${total()?`<button class="wa-primary" data-card>بطاقة إنجازي</button>`:''}`);
    dialog.querySelectorAll('[data-quiz]').forEach(b=>b.onclick=()=>quiz(+b.dataset.quiz));
    const card=dialog.querySelector('[data-card]');
    if(card)card.onclick=keepsake;
  }
  function quiz(i){
    let correct=0;
    function next(k){
      const [q,answer,b,c]=questions[i][k];
      const options=[b,c];
      options.splice(Math.floor(Math.random()*3),0,answer);
      open(`<p>${parts[i][0]}　·　السؤال ${k+1} من 3</p><h2 tabindex="-1" class="wa-q">${q}</h2>
        <div class="wa-options">${options.map(o=>`<button>${o}</button>`).join('')}</div>
        <p role="status"></p><button class="wa-primary" hidden>${k===2?'النتيجة':'السؤال التالي'}</button>`);
      const buttons=dialog.querySelectorAll('.wa-options button');
      const forward=dialog.querySelector('.wa-primary');
      buttons.forEach(b=>b.onclick=()=>{
        const ok=b.textContent===answer;
        if(ok)correct++;
        buttons.forEach(item=>{
          item.disabled=true;
          if(item.textContent===answer)item.classList.add('wa-right');
        });
        dialog.querySelector('[role=status]').textContent=ok?'إجابة صحيحة':'الإجابة الصحيحة هي '+answer;
        forward.hidden=false;
        forward.focus();
      });
      forward.onclick=()=>{
        if(forward.hidden)return;
        if(k<2)return next(k+1);
        scores[i]=Math.max(scores[i],correct);
        saved=write(key(i),String(scores[i]))&&saved;
        refresh();
        open(`<h2 tabindex="-1">${correct===3?'أحرزت ختم '+names[i]:'نتيجة المحاولة'}</h2>
          <p>أجبت عن ${correct} من 3 إجابات صحيحة. ${correct<3?'راجع المحور ثم أعد المحاولة.':''}</p>
          <button class="wa-primary">جواز الإنجاز</button> <button data-again>إعادة الاختبار</button>`);
        dialog.querySelector('.wa-primary').onclick=passport;
        dialog.querySelector('[data-again]').onclick=()=>quiz(i);
      };
    }
    next(0);
  }
  function keepsake(){
    open(`<h2 tabindex="-1">بطاقة إنجازي</h2>
      <label>الاسم على البطاقة <input maxlength="36" autocomplete="off" placeholder="اختياري"></label>
      <canvas width="1080" height="1080" role="img" aria-label="بطاقة نتيجة التدريب على محاور الوحدة الرابعة"></canvas>
      <button class="wa-primary" data-save>تنزيل البطاقة</button> <button data-share hidden>مشاركة</button>
      <button data-return>رجوع</button><p role="status"></p>`);
    const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');
    const input=dialog.querySelector('input'),save=dialog.querySelector('[data-save]');
    const share=dialog.querySelector('[data-share]'),status=dialog.querySelector('[role=status]');
    dialog.querySelector('[data-return]').onclick=passport;
    let file,revision=0;
    function redraw(){
      const seq=++revision;
      save.disabled=true;
      share.hidden=true;
      const gold='#efd193',white='#fff7df';
      ctx.fillStyle='#0c2e30';
      ctx.fillRect(0,0,1080,1080);
      ctx.save();
      ctx.translate(18,5);ctx.scale(2,2);
      ctx.strokeStyle='#1a4545';ctx.lineWidth=2;
      ctx.stroke(new Path2D(path));
      ctx.restore();
      ctx.strokeStyle=gold;ctx.lineWidth=2;
      ctx.strokeRect(36,36,1008,1008);ctx.strokeRect(46,46,988,988);
      function label(text,y,size,color=white,font='AmiriFilm'){
        ctx.font='700 '+size+'px '+font+', serif';
        ctx.fillStyle=color;ctx.textAlign='center';ctx.direction=font==='Georgia'?'ltr':'rtl';
        ctx.fillText(text,540,y,925);
      }
      label('ForLab   ·   أطلس وطن',144,56,gold);
      label('الأمن الوطني الأردني',280,92);
      label(input.value.trim()||'جواز الإنجاز',395,64);
      label('نتيجة التدريب على محاور الوحدة الرابعة',479,38,gold);
      label(total()+' / 12',647,148,white,'Georgia');
      names.forEach((name,i)=>{
        ctx.save();
        ctx.translate(856-210*i,790);
        ctx.scale(2.1,2.1);
        ctx.strokeStyle=scores[i]===3?gold:'#688584';
        ctx.beginPath();ctx.arc(0,0,36,0,Math.PI*2);ctx.stroke();
        if(scores[i]===3)ctx.stroke(new Path2D(icons[i]));
        else{ctx.fillStyle=white;ctx.direction='ltr';ctx.font='16px Georgia';ctx.fillText(scores[i]+'/3',0,6);}
        ctx.restore();
        ctx.save();ctx.translate(316-210*i,0);label(name,920,36);ctx.restore();
      });
      label('interactive.forlab.me',999,28,gold,'Georgia');
      canvas.toBlob(blob=>{
        if(seq!==revision)return;
        if(!blob){status.textContent='تعذّر تجهيز البطاقة.';return;}
        file=new File([blob],'ForLab-Watan.png',{type:'image/png'});
        save.disabled=false;
        share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}));
      });
    }
    input.oninput=redraw;
    redraw();
    document.fonts.ready.then(redraw);
    save.onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(file);a.download=file.name;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
    share.onclick=async()=>{
      try{await navigator.share({files:[file],title:'أطلس وطن'});}
      catch(e){if(e.name!=='AbortError')status.textContent='يمكنك تنزيل البطاقة ومشاركتها كصورة.';}
    };
  }
  function refresh(){
    const pass=cover.querySelector('[data-pass]');
    if(pass)pass.textContent='جواز الإنجاز · '+count()+' من 4';
    const test=cover.querySelector('[data-test]');
    if(test&&scores[current]===3){
      test.textContent='ختم مكتمل · أعد الاختبار';
      cover.querySelector('.wa-emblem').classList.add('wa-earned');
    }
    app.querySelectorAll('.wa-finish').forEach((row,i)=>{
      row.classList.toggle('wa-earned',scores[i]===3);
      row.querySelector('span').textContent=scores[i]===3?'حصلت على ختم '+names[i]:'أجب عن ثلاثة أسئلة لتحصل على ختم '+names[i];
    });
  }
  if(signedIn){
    parts.forEach(([name,start,end],i)=>{
      for(let j=start;j<end;j++){
        const section=document.getElementById('s'+(j+1));
        section.dataset.volume=i;
        section.querySelector('.scene-num').dataset.volume=names[i];
      }
      const row=document.createElement('div');
      row.className='wa-finish';
      row.innerHTML=seal(i)+`<div><strong>${name}</strong><span></span></div>
        <button class="wa-primary">اختبار المحور</button><button>جواز الإنجاز</button>`;
      row.querySelector('button').onclick=()=>quiz(i);
      row.lastChild.onclick=passport;
      document.querySelector('#s'+end+' .uj-column').append(row);
    });
    app.querySelectorAll('.fo-index').forEach(menu=>{
      const b=document.createElement('button');
      b.className='uj-btn';b.textContent='جواز الإنجاز';
      b.onclick=()=>{menu.close();passport();};
      menu.querySelector('.uj-sheet').before(b);
    });
    refresh();
    // Interactive study aids accompany the original paragraphs and use the
    // same source section order without changing any of the lesson text.
    function explore(target,title,entries,style){
      if(!target)return;
      const nav=document.createElement('div');
      nav.className='wa-explore wa-'+style;
      nav.innerHTML='<strong>'+title+'</strong><div></div><p aria-live="polite"></p>';
      const choices=nav.querySelector('div');
      entries.forEach(([label,detail],i)=>{
        const b=document.createElement('button');
        b.textContent=label;
        b.onclick=()=>{
          for(const item of choices.children)item.setAttribute('aria-pressed',String(item===b));
          nav.querySelector('p').textContent=detail;
        };
        choices.append(b);
        if(!i)b.onclick();
      });
      if(style==='flow')target.replaceChildren(nav);else target.before(nav);
      if(style==='flow'){
        const shapes=[
          'M5 53V10M5 53H60M12 18l13 10 9-6 20 20M54 31v11H43',
          'M8 30v25h48V30M4 26l5-15h46l5 15Q53 37 46 26Q38 37 32 26Q24 37 18 26Q11 37 4 26ZM26 55V39h12v16',
          'M7 53h50M10 48h44M14 42V26M26 42V26M38 42V26M50 42V26M5 20L32 6 59 20Z'
        ];
        [...choices.children].forEach((button,i)=>{
          const label=button.textContent;
          button.innerHTML=`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${shapes[i]}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg><span>${label}</span>`;
        });
      }
    }
    explore(document.querySelector('#s3 [data-kind=cards]'),'قارن مستويات الأمن',[
      ['وطني','دولة تحمي حدودها. من يتخذ القرار؟ مؤسسات الدولة نفسها.'],
      ['إقليمي','دول متجاورة تنسّق لحماية مورد مشترك. هنا يتسع نطاق القرار إلى الإقليم.'],
      ['دولي','دول من أقاليم مختلفة تتعاون عبر منظمة دولية لحماية السلم العالمي.']
    ],'compare');
    explore(document.querySelector('#s9 .fo-channels'),'كيف يصل الأثر إلى الاقتصاد؟',[
      ['عدم اليقين','عندما يصعب تقدير المخاطر، قد يؤجّل المستثمر مشروعه.'],
      ['تراجع النشاط','تأجيل المشروعات وتراجع السياحة يقلّلان فرص العمل والدخل.'],
      ['ضغط على الموازنة','زيادة الإنفاق على الحماية قد تترك موارد أقلّ للمدارس والطرق والمستشفيات.']
    ],'flow');
    explore(document.querySelector('#s5 .fo-charter'),'من الانتخابات إلى الإصلاح الدستوري',[
      ['1989','انتخابات مجلس النواب الحادي عشر.'],
      ['1990','بدء العمل على وثيقة الميثاق الوطني.'],
      ['2011','تعديلات دستورية شملت إنشاء المحكمة الدستورية.']
    ],'time');
  }
  return {show,paint};
};
