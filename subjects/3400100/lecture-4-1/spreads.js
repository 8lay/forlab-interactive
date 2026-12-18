// Typeset the textbook itself. Keep the reader's original nodes, text order,
// emphasis, illustration pins, note targets and section links.
window.ForlabSpreads=function(sections){
  const el=(tag,name)=>{
    const node=document.createElement(tag);
    node.className=name;
    return node;
  };
  const emblem=key=>{
    const mark=el('span','sp-emblem');
    mark.setAttribute('aria-hidden','true');
    mark.innerHTML=window.ForlabFigures.glyph(key);
    return mark;
  };

  // Give a diagram its own spread when it introduces or ends a two-column
  // passage. The neighbouring illustration still follows the rest of the text.
  function spread(blocks,from,to){
    const items=blocks.slice(from,to+1);
    const parent=items[0].parentElement;
    const part=parent.closest('.fo-part');
    if(!part||!items.every(b=>b.parentElement===parent))return;
    const first=parent.firstElementChild===items[0];
    if(!first&&parent.lastElementChild!==items.at(-1))return;
    const frame=el('div','fo-part fo-wide sp-wide');
    const page=el('div','fo-prose');
    part[first?'before':'after'](frame);
    frame.append(page);
    page.append(...items);
  }
  // Each entry is a source list with a layout chosen for its relationship.
  // No captions are transcribed into the public bundle.
  const plans=[
    {0:'bridge flag court letter',1:'thread',2:'steps'},
    {1:'compass court people water globe',3:'tiers'},
    {},
    {1:'ledger',6:'steps',10:'chain',12:'ledger',15:'pins',19:'chain',20:'ledger'},
    {2:'hive',3:'thread',4:'steps',5:'tiles',7:'pair',21:'bridge people coin globe',25:'chain'},
    {2:'chain',4:'ledger',7:'chain',10:'ledger',13:'chain',16:'pins',18:'ledger'},
    {5:'thread',6:'pair',9:'chain',10:'facets',14:'ledger',20:'thread'},
    {3:'steps',8:'chain',9:'tiles',12:'ledger',14:'bridge people scales search',27:'hive',28:'tiles',37:'weave',38:'weave',40:'ledger'},
    {2:'steps',4:'ledger',6:'thread',8:'effects fall coin court plane globe',12:'tiers',18:'ledger',20:'thread',22:'pair',26:'tiers'},
    {1:'vault crown court book',4:'thread',6:'thread',10:'chain',13:'pair',14:'ledger',17:'compass shield scales law vote',18:'thread'},
    {2:'dates',5:'thread',6:'ledger',7:'chain'},
    {1:'chain'},
    {1:'ledger'},
    {2:'thread'}
  ];
  sections.forEach((section,n)=>{
    const {blocks}=section.journey;
    for(const [a,b] of ({1:[[0,0]],2:[[0,1]],5:[[0,2]],7:[[10,11]],10:[[0,1]]})[n+1]||[])spread(blocks,a,b);
    for(const [idx,spec] of Object.entries(plans[n]||{})){
      const block=blocks[idx];
      const list=block?.querySelector('.sl-points');
      if(!list)continue;
      const [style,...marks]=spec.split(' ');
      const rows=[...list.children];
      if(marks.length&&marks.length!==rows.length)continue;
      block.classList.add('sp-print');
      list.classList.add('sp-list','sp-'+style);

      rows.forEach((row,i)=>{
        if(marks[i])row.prepend(emblem(marks[i]));
      });
      if(style==='effects'){
        // Place the two halves of each sentence on either side of its seal.
        block.classList.remove('fo-consequence');
        block.closest('.fo-part').classList.add('sp-outcomes');
        for(const row of rows){
          const text=row.querySelector('.sl-t');
          const lead=text.querySelector(':scope > .sl-lead');
          if(!lead?.nextSibling)continue;
          const effect=el('span','sp-result');
          lead.after(effect);
          while(effect.nextSibling)effect.append(effect.nextSibling);
          lead.after(row.querySelector('.sp-emblem'));
        }
      }
      if(style==='compass'){
        const hub=el('div','sp-hub');
        list.before(hub);
        hub.append(list,emblem('shield'));
      }
      if(style==='vault'){
        // Carry the qualification across all three columns, keeping it in
        // its own source sentence for search and for the fourth explanation.
        const text=rows.at(-1).querySelector('.sl-t');
        const lead=text.querySelector(':scope > .sl-lead');
        if(lead?.nextSibling){
          const turn=el('span','sp-turn');
          lead.after(turn);
          while(turn.nextSibling)turn.append(turn.nextSibling);
          turn.prepend(emblem('scales'));
          const pane=el('div','sp-pane');
          text.prepend(pane);
          pane.append(rows.at(-1).querySelector(':scope > .sp-emblem'),lead);
          rows.at(-1).classList.add('sp-last');
        }
      }
      if(style==='weave'&&idx==='38'){
        const earlier=blocks[37];
        if(earlier.parentElement!==block.parentElement)continue;
        const pair=el('div','sp-columns');
        earlier.before(pair);
        pair.append(earlier,block);
        pair.closest('.fo-part').classList.add('sp-compare');
      }
    }
  });
};
