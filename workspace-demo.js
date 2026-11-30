/* An isolated, in-memory product demo. No accounts, storage, or network requests. */
(() => {
  const root = document.getElementById('interactive-workspace');
  if (!root) return;
  const tabs = [...document.querySelectorAll('[data-demo]')];
  const status = document.getElementById('workspace-status');
  const dialog = document.getElementById('workspace-review');
  const narrow = window.matchMedia('(max-width: 600px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const notes = [
    {id:'eigen', title:'Eigenvectors', type:'Definition', chapter:4, page:4, intro:'A nonzero vector v is an eigenvector of a linear map A if', formula:'Av = λv.', explanation:'The transformation scales this vector, keeping it on the same line.', related:'diagonal', relatedText:'How a basis of eigenvectors simplifies a linear map.'},
    {id:'diagonal', title:'Diagonalization', type:'Theorem', chapter:4, page:5, intro:'A linear map on a finite-dimensional vector space is diagonalizable exactly when it has a basis of eigenvectors.', formula:'P<sup>−1</sup>AP = D', explanation:'The columns of P form an eigenbasis. In that basis, the diagonal entries of D are the corresponding eigenvalues.', related:'eigen', relatedText:'Return to the definition of an eigenvector.'},
    {id:'basis', title:'Change of basis', type:'Method', chapter:3, page:3, intro:'If the columns of P are the new basis vectors expressed in the old basis, then the new matrix is', formula:'B = P<sup>−1</sup>AP.', explanation:'Changing the basis changes the coordinates of a linear map, while leaving the map itself unchanged.', related:'diagonal', relatedText:'Choose an eigenbasis to obtain a diagonal matrix.'},
    {id:'inner', title:'Inner products', type:'Definition', chapter:5, page:6, intro:'The standard inner product on the real vector space ℝⁿ is', formula:'⟨u, v⟩ = ∑ uᵢvᵢ.', explanation:'It measures lengths and angles. Two vectors are orthogonal when their inner product is zero.', related:'basis', relatedText:'Compare orthonormal bases and general changes of basis.'},
  ];
  const reviewCards = [
    {note:'eigen', question:'What makes a vector an eigenvector?', answer:'It is a nonzero vector v such that Av = λv for some scalar λ.', formula:'Av = λv, &nbsp; v ≠ 0'},
    {note:'diagonal', question:'When is a linear map diagonalizable?', answer:'Exactly when the vector space has a basis consisting of eigenvectors of the map.', formula:'P<sup>−1</sup>AP = D'},
    {note:'basis', question:'How does a matrix change under a new basis?', answer:'If the columns of P are the new basis vectors in old coordinates, the new matrix is P⁻¹AP.', formula:'B = P<sup>−1</sup>AP'},
  ];
  const tasks = ['Review the eigenvector definition', 'Read the diagonalization theorem', 'Try a matrix with a repeated eigenvalue'];
  const initial = () => ({view:'knowledge', note:'eigen', edits:{}, drafts:{}, editing:null, page:4, highlights:new Set([4]), done:new Set(), reviewed:new Set(), linked:new Set(['diagonal']), cards:[
    {id:'source-4',kind:'source',title:'A preserved line',text:'A passage from the source, kept alongside your thinking.',page:4,note:'eigen',x:5,y:82},
    {id:'note-diagonal',kind:'note',title:'Diagonalization',text:notes[1].explanation,note:'diagonal',x:60,y:61},
    {id:'question',kind:'question',title:'What if eigenvalues repeat?',text:'Try an example. Check the eigenspace dimension.',x:57,y:345},
  ], edges:[['source-4','note-diagonal'],['source-4','question']], connecting:false, from:null, reviewIndex:0, revealed:false, ratings:[]});
  let state = initial();
  let drag = null;
  let resizeFrame = 0;
  const noteById = (id) => notes.find((n) => n.id === id);
  const pageNote = () => notes.find((n) => n.page === state.page);
  const pending = () => reviewCards.filter((c) => !state.reviewed.has(c.note)).length;
  const panel = (name) => document.getElementById(`demo-${name}`);
  const action = (name, text, extra = '', cls = 'small-button') => `<button class="${cls}" data-action="${name}" ${extra}>${text}</button>`;
  function announce(message) { status.textContent = message; }
  function show(view, focus = false) {
    const previousView = state.view;
    state.view = view;
    if (view === 'dashboard') renderDashboard();
    for (const tab of tabs) {
      const active = tab.dataset.demo === view;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panel(tab.dataset.demo).hidden = !active;
    }
    for (const button of root.querySelectorAll('[data-view]')) {
      const active = button.dataset.view === view;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current','page'); else button.removeAttribute('aria-current');
    }
    const tab = tabs.find((t) => t.dataset.demo === view);
    if (tab) {
      const list = tab.parentElement;
      const r = tab.getBoundingClientRect(); const bounds = list.getBoundingClientRect();
      if (r.left < bounds.left || r.right > bounds.right) list.scrollTo({left: tab.offsetLeft - list.offsetLeft - 12, behavior: reduced.matches ? 'auto' : 'smooth'});
      if (focus) tab.focus({preventScroll:true});
    }
    if (!focus && previousView !== view && document.activeElement?.closest('[role=tabpanel]')?.hidden) panel(view).focus({preventScroll:true});
    if (view === 'board') requestAnimationFrame(drawEdges);
  }
  function renderKnowledge() {
    const n = noteById(state.note);
    const editing = state.editing === n.id;
    panel('knowledge').innerHTML = `<div class="note-list"><span class="small-label">YOUR NOTES</span>${notes.map((item) => `<button class="note-list-item ${item.id===n.id?'selected':''}" data-action="open-note" data-note="${item.id}" ${item.id===n.id?'aria-current="true"':''}><strong>${item.title}</strong><small>${item.type} · Chapter ${item.chapter}</small></button>`).join('')}<div class="list-footer">Linear algebra <span>4 notes</span></div></div>
      <div class="note-content"><div class="mobile-note-picker"><label for="demo-note-picker">Your notes</label><select id="demo-note-picker">${notes.map((item)=>`<option value="${item.id}" ${item.id===n.id?'selected':''}>${item.title}</option>`).join('')}</select></div><div class="note-breadcrumb">Knowledge <span>/</span> Linear algebra <span>/</span> Chapter ${n.chapter}</div><div class="note-title-bar"><span class="tag lavender">${n.type.toUpperCase()}</span>${action('edit-note',editing?'Editing…':'Edit explanation',editing?'disabled':'')}</div><h2>${n.title}</h2><p>${n.intro}</p><div class="math-display">${n.formula}</div>
      ${editing?`<div class="demo-edit"><label for="demo-note-edit">Try editing this explanation</label><textarea id="demo-note-edit" rows="4" maxlength="2000">${esc(state.drafts[n.id]??state.edits[n.id]??n.explanation)}</textarea><div class="demo-inline-actions">${action('save-note','Save changes')}${action('cancel-edit','Cancel','','demo-text-button')}</div></div>`:`<p class="demo-explanation">${esc(state.edits[n.id]??n.explanation)}</p>`}
      <button class="note-link" data-action="open-note" data-note="${n.related}"><span aria-hidden="true">↗</span><div><strong>Connected to ${noteById(n.related).title}</strong><span>${n.relatedText}</span></div></button><div class="demo-inline-actions note-source-actions">${action('view-source','View PDF source',`data-note="${n.id}"`)}${action('link-research',state.linked.has(n.id)?'View research link':'Link to research',`data-note="${n.id}"`,'demo-text-button')}</div><button class="review-strip" data-action="start-review"><div><span class="tag mint">REVIEW</span><strong>${pending()?'Start a chapter review':'Review the chapter again'}</strong></div><span>${pending()} cards due</span></button></div>`;
  }
  function renderReader() {
    const n = pageNote(); const highlighted = state.highlights.has(state.page);
    const excerpt = state.page === 4 ? 'Av = λv for some scalar λ.' : n.intro;
    panel('reader').innerHTML = `<div class="pdf-area"><div class="pdf-toolbar"><span>Linear algebra notes</span><div class="pdf-page-controls">${action('prev-page','‹','aria-label="Previous sample page" '+(state.page===3?'disabled':''),'demo-icon-button')}<span>Page ${state.page}</span>${action('next-page','›','aria-label="Next sample page" '+(state.page===6?'disabled':''),'demo-icon-button')}</div></div><div class="reader-demo-tools">${action('highlight',highlighted?'Clear highlight':'Highlight passage',`aria-pressed="${highlighted}"`)}${action('add-excerpt','Add to workspace')}</div><div class="sample-page"><span class="paper-running">LINEAR ALGEBRA · SAMPLE NOTES</span><h2>${n.title}</h2><p>Let A be a linear map on a finite-dimensional real vector space.</p><p><strong>${n.type}.</strong> <mark class="${highlighted?'':'no-highlight'}">${esc(excerpt)}</mark></p><div class="math-display">${n.formula}</div><p>${n.explanation}</p><span class="paper-page">${state.page}</span></div></div><aside class="excerpt-sidebar"><span class="small-label">ANNOTATIONS</span><div class="excerpt-card"><span class="tag mint">PAGE ${state.page}</span><blockquote>${esc(excerpt)}</blockquote><p>${highlighted?'Highlighted passage':'Try highlighting this passage, then add it to the study workspace.'}</p>${action('open-note',`Open ${n.title}`,`data-note="${n.id}"`,'demo-text-button')}</div><p class="demo-helper">Keep the passage.<br>Keep its place.</p></aside>`;
  }
  function renderDashboard() {
    panel('dashboard').innerHTML = `<div class="demo-page-heading"><span class="small-label">YOUR DAY · SAMPLE PLAN</span><h2>Today at a glance</h2><p>A few focused steps for your next study session.</p></div><div class="demo-dashboard-grid"><div class="demo-stat"><span>Chapter review</span><strong>${pending()} <small>cards due</small></strong>${action('start-review',pending()?'Start review':'Review again')}</div><div class="demo-stat"><span>Plan progress</span><strong>${state.done.size}<small> / ${tasks.length} completed</small></strong><progress max="${tasks.length}" value="${state.done.size}" aria-label="Demo task progress"></progress></div></div><div class="demo-task-list"><h3>Next steps</h3>${tasks.map((task,i)=>`<label class="demo-task"><input type="checkbox" data-task="${i}" ${state.done.has(i)?'checked':''}><span>${task}</span></label>`).join('')}</div><div class="demo-inline-actions">${action('resume-reading','Continue reading · Page '+state.page)}${action('open-board','Open study workspace','','demo-text-button')}</div>`;
  }
  function renderResearch() {
    panel('research').innerHTML = `<div class="demo-page-heading"><span class="tag rose">RESEARCH QUESTION</span><h2>When is a linear map diagonalizable?</h2><p>Collect the conditions, examples, and results behind the question.</p></div><div class="demo-research-grid"><section><h3>Connected knowledge</h3>${[...state.linked].map((id)=>`<button class="demo-record" data-action="open-note" data-note="${id}"><span class="tag lavender">${noteById(id).type.toUpperCase()}</span><strong>${noteById(id).title}</strong><span>Open linked note</span></button>`).join('')}</section><section><h3>Evidence &amp; next steps</h3><div class="demo-record"><span class="tag mint">SOURCE</span><strong>Linear algebra notes</strong>${action('view-source','Read the theorem · Page 5','data-note="diagonal"','demo-text-button')}</div><label class="demo-task research-task"><input type="checkbox" data-task="2" ${state.done.has(2)?'checked':''}><span>Try a matrix with a repeated eigenvalue</span></label>${action('open-board','Explore on the study workspace')}</section></div>`;
  }
  function boardHeight() { return 560 + Math.ceil(Math.max(0,state.cards.length-3)/2)*280; }
  function renderBoard() {
    panel('board').innerHTML = `<div class="board-heading"><div><span class="small-label">CHAPTER 4 · STUDY WORKSPACE</span><p class="board-tip">${state.connecting?(state.from?'Choose a second card to connect.':'Choose the first card to connect.'):'Drag a card by its handle, or move it with arrow keys.'}</p></div><div class="demo-inline-actions">${action('connect-cards',state.connecting?'Cancel linking':'Connect cards',`aria-pressed="${state.connecting}"`)}${action('reset-layout','Reset layout','','demo-text-button')}</div></div><div class="board-stage" style="--board-height:${boardHeight()}px"><svg class="board-lines" aria-hidden="true"></svg>${state.cards.map((c)=>`<article class="board-card ${c.kind==='source'?'source-card':c.kind==='note'?'theorem-card':'question-card'} ${state.from===c.id?'link-selected':''}" data-card="${c.id}" style="left:${c.x}%;top:${c.y}px"><div class="board-card-top"><span class="tag ${c.kind==='source'?'mint':c.kind==='note'?'lavender':'rose'}">${c.kind==='source'?'PDF · PAGE '+c.page:c.kind==='note'?'KNOWLEDGE':'QUESTION'}</span><button class="card-handle" data-drag="${c.id}" aria-label="Move ${esc(c.title)}" title="Drag, or use arrow keys">⠿</button></div><h3><button data-action="select-card" data-card="${c.id}">${esc(c.title)}</button></h3>${c.kind==='source'?`<div class="math-display">${noteById(c.note).formula}</div>`:''}<p>${esc(c.kind==='note'?(state.edits[c.note]??c.text):c.text)}</p>${c.kind==='source'?action('view-source','View source · Page '+c.page,`data-note="${c.note}"`,'demo-text-button'):c.kind==='note'?action('open-note','Open note',`data-note="${c.note}"`,'demo-text-button'):action('open-research','Open research question','','demo-text-button')}</article>`).join('')}</div>`;
    requestAnimationFrame(drawEdges);
  }
  function drawEdges() {
    const stage = root.querySelector('.board-stage');
    if (!stage || state.view!=='board' || narrow.matches) return;
    const svg = stage.querySelector('svg');
    svg.replaceChildren();
    for (const [from,to] of state.edges) {
      const a=stage.querySelector(`[data-card="${from}"]`); const b=stage.querySelector(`[data-card="${to}"]`);
      if (!a||!b) continue;
      const x1=a.offsetLeft+a.offsetWidth/2, y1=a.offsetTop+a.offsetHeight/2;
      const x2=b.offsetLeft+b.offsetWidth/2, y2=b.offsetTop+b.offsetHeight/2;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',`M${x1} ${y1} C${(x1+x2)/2} ${y1} ${(x1+x2)/2} ${y2} ${x2} ${y2}`);
      svg.append(path);
    }
  }
  function renderAll() { renderKnowledge(); renderReader(); renderDashboard(); renderResearch(); renderBoard(); show(state.view); }
  function openNote(id) { state.note=id; renderKnowledge(); show('knowledge'); panel('knowledge').querySelector('.note-content').scrollTop=0; const focusTarget=narrow.matches?document.getElementById('demo-note-picker'):panel('knowledge').querySelector('[aria-current]'); if(focusTarget)focusTarget.focus({preventScroll:true}); }
  function startReview() {
    state.reviewIndex=0; state.revealed=false; state.ratings=[];
    renderReview(); dialog.showModal();
  }
  function renderReview() {
    const c=reviewCards[state.reviewIndex];
    dialog.innerHTML = `<div class="review-dialog-top"><span class="small-label">${c?'CHAPTER REVIEW · '+(state.reviewIndex+1)+' / '+reviewCards.length:'REVIEW COMPLETE'}</span>${action('close-review','×','aria-label="Close chapter review" autofocus','demo-icon-button')}</div><h2 id="workspace-review-title">${c?'Recall, then check.':'One chapter, a little clearer.'}</h2>${c?`<span class="tag lavender">${noteById(c.note).title}</span><p class="review-question">${c.question}</p>${state.revealed?`<div class="review-demo-answer"><div class="math-display">${c.formula}</div><p>${c.answer}</p></div><p class="review-rating-label">How did that feel?</p><div class="review-rating-buttons">${['Again','Hard','Good','Easy'].map((r)=>action('rate-review',r,`data-rating="${r}"`)).join('')}</div>`:action('reveal-review','Reveal answer')}<p class="review-demo-fineprint">Sample session. Ratings here demonstrate the flow, not a real review schedule.</p>`:`<p class="review-question">You reviewed ${state.ratings.length} sample cards.</p><div class="review-summary">${state.ratings.map((r,i)=>`<div><span>${noteById(reviewCards[i].note).title}</span><span>${r}</span></div>`).join('')}</div><div class="demo-inline-actions">${action('close-review','Back to workspace')}${action('start-review','Try again','','demo-text-button')}</div>`}`;
  }
  function addExcerpt() {
    const n=pageNote(); const id='source-'+state.page;
    if (state.cards.some((c)=>c.id===id)) {
      show('board'); announce('This excerpt is already on the board. Try moving it or connecting it to another card.'); return;
    }
    state.cards.push({id,kind:'source',title:n.title,text:n.intro,page:state.page,note:n.id,x:5+((state.cards.length-3)%2)*45,y:580+Math.floor((state.cards.length-3)/2)*280});
    renderBoard(); show('board'); if(!narrow.matches)panel('board').scrollTo({top:panel('board').scrollHeight,behavior:reduced.matches?'auto':'smooth'}); announce('Excerpt added to the study workspace, with its source page attached.');
  }
  function resetLayout() {
    state.cards.forEach((c,i)=>{c.x=[5,60,57][i]??(5+((i-3)%2)*45);c.y=[82,61,345][i]??(580+Math.floor((i-3)/2)*280);});
    renderBoard(); announce('Card positions reset. Your connections are kept.');
  }
  for (const [i,tab] of tabs.entries()) {
    tab.addEventListener('click',()=>show(tab.dataset.demo));
    tab.addEventListener('keydown',(event)=>{
      let next;
      if(event.key==='ArrowRight') next=(i+1)%tabs.length;
      if(event.key==='ArrowLeft') next=(i+tabs.length-1)%tabs.length;
      if(event.key==='Home') next=0;
      if(event.key==='End') next=tabs.length-1;
      if(next===undefined)return;
      event.preventDefault();show(tabs[next].dataset.demo,true);
    });
  }
  root.addEventListener('click',(event)=>{
    const view=event.target.closest('[data-view]');
    if(view) { show(view.dataset.view); return; }
    const button=event.target.closest('[data-action]'); if(!button)return;
    const name=button.dataset.action;
    switch(name) {
      case 'open-note': openNote(button.dataset.note); break;
      case 'edit-note': state.editing=state.note;renderKnowledge();document.getElementById('demo-note-edit').focus({preventScroll:true});break;
      case 'save-note': state.edits[state.note]=document.getElementById('demo-note-edit').value;delete state.drafts[state.note];state.editing=null;renderKnowledge();renderBoard();panel('knowledge').querySelector('[data-action="edit-note"]').focus({preventScroll:true});announce('Explanation updated in this demo. It stays here until refresh.');break;
      case 'cancel-edit': delete state.drafts[state.note];state.editing=null;renderKnowledge();panel('knowledge').querySelector('[data-action="edit-note"]').focus({preventScroll:true});break;
      case 'view-source': state.page=noteById(button.dataset.note).page;renderReader();show('reader');announce('Opened the linked source on page '+state.page+'.');break;
      case 'highlight': state.highlights.has(state.page)?state.highlights.delete(state.page):state.highlights.add(state.page);renderReader();announce(state.highlights.has(state.page)?'Sample passage highlighted.':'Sample highlight cleared.');break;
      case 'prev-page': if(state.page>3)state.page--;renderReader();renderDashboard();break;
      case 'next-page': if(state.page<6)state.page++;renderReader();renderDashboard();break;
      case 'add-excerpt': addExcerpt();break;
      case 'link-research': state.linked.add(button.dataset.note);renderResearch();renderKnowledge();show('research');announce('Note linked to the sample research question.');break;
      case 'open-research': show('research');break;
      case 'open-board': show('board');break;
      case 'resume-reading': show('reader');break;
      case 'start-review': if(dialog.open)dialog.close();startReview();break;
      case 'close-review': dialog.close();renderKnowledge();renderDashboard();break;
      case 'reveal-review': state.revealed=true;renderReview();dialog.querySelector('[data-rating="Good"]').focus({preventScroll:true});break;
      case 'rate-review': state.ratings.push(button.dataset.rating);state.reviewed.add(reviewCards[state.reviewIndex].note);state.reviewIndex++;state.revealed=false;renderReview();dialog.querySelector('[autofocus]').focus({preventScroll:true});break;
      case 'connect-cards': state.connecting=!state.connecting;state.from=null;renderBoard();announce(state.connecting?'Choose two card titles to connect.':'Linking cancelled.');break;
      case 'reset-layout': resetLayout();break;
      case 'select-card': {
        if(!state.connecting) { announce('Drag this card by its handle, or use its source link.');break; }
        const id=button.dataset.card;
        if(!state.from) {state.from=id;renderBoard();announce('First card selected. Choose another card title.');}
        else if(state.from===id) announce('Choose a different card to create a connection.');
        else {const exists=state.edges.some(([a,b])=>(a===state.from&&b===id)||(a===id&&b===state.from));if(!exists)state.edges.push([state.from,id]);state.connecting=false;state.from=null;renderBoard();announce(exists?'These cards are already connected.':'Cards connected. Move either card to see the link follow.');}
        break;
      }
    }
  });
  root.addEventListener('input',(event)=>{if(event.target.id==='demo-note-edit')state.drafts[state.note]=event.target.value;});
  root.addEventListener('change',(event)=>{
    if(event.target.id==='demo-note-picker')openNote(event.target.value);
    if(event.target.matches('[data-task]')) {const id=Number(event.target.dataset.task);event.target.checked?state.done.add(id):state.done.delete(id);renderDashboard();renderResearch();announce(state.done.size+' of '+tasks.length+' demo tasks complete.');}
  });
  dialog.addEventListener('close',()=>{renderKnowledge();renderDashboard();if(!dialog.open){const focusTarget=panel(state.view).querySelector('[data-action="start-review"]')??tabs.find(t=>t.dataset.demo===state.view);focusTarget?.focus({preventScroll:true});}});
  root.addEventListener('pointerdown',(event)=>{
    const handle=event.target.closest('[data-drag]');if(!handle||narrow.matches||event.button!==0)return;
    const card=handle.closest('[data-card]');const stage=card.parentElement;
    drag={id:handle.dataset.drag,handle,card,stage,pointer:event.pointerId,startX:event.clientX,startY:event.clientY,x:card.offsetLeft,y:card.offsetTop,moved:false};
    handle.setPointerCapture(event.pointerId);card.classList.add('dragging');event.preventDefault();
  });
  root.addEventListener('pointermove',(event)=>{
    if(!drag||event.pointerId!==drag.pointer)return;
    const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY;
    if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;
    const x=Math.max(8,Math.min(drag.stage.clientWidth-drag.card.offsetWidth-8,drag.x+dx));
    const y=Math.max(8,Math.min(drag.stage.clientHeight-drag.card.offsetHeight-8,drag.y+dy));
    const c=state.cards.find((c)=>c.id===drag.id);c.x=x/drag.stage.clientWidth*100;c.y=y;
    drag.card.style.left=c.x+'%';drag.card.style.top=c.y+'px';drawEdges();
  });
  function endDrag(){if(!drag)return;drag.card.classList.remove('dragging');if(drag.moved)announce('Card moved. Its connections follow.');drag=null;}
  root.addEventListener('pointerup',endDrag);root.addEventListener('pointercancel',endDrag);root.addEventListener('lostpointercapture',endDrag);
  root.addEventListener('keydown',(event)=>{
    const handle=event.target.closest('[data-drag]');
    if(!handle||narrow.matches||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();const card=handle.closest('[data-card]'),stage=card.parentElement,c=state.cards.find((c)=>c.id===handle.dataset.drag),step=event.shiftKey?24:8;
    const x=card.offsetLeft+(event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0),y=card.offsetTop+(event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0);
    c.x=Math.max(8,Math.min(stage.clientWidth-card.offsetWidth-8,x))/stage.clientWidth*100;c.y=Math.max(8,Math.min(stage.clientHeight-card.offsetHeight-8,y));card.style.left=c.x+'%';card.style.top=c.y+'px';drawEdges();
  });
  document.getElementById('reset-workspace').addEventListener('click',()=>{if(dialog.open)dialog.close();state=initial();renderAll();announce('Demo reset to its original sample notes, cards, and plan.');});
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(drawEdges);});
  renderAll();
})();
