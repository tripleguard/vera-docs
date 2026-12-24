(() => {
  'use strict';
  // Reading, the language links, both menus, figures, and all anchors work without JS.
  const ru = document.documentElement.lang === 'ru';
  const t = (en, russian) => ru ? russian : en;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const sections = $$('.doc-section');
  const sidebar = $$('.sidebar-nav a');
  const mobileMenu = $('.mobile-menu');
  const toc = $('.mobile-toc');
  const progress = $('#reading-progress');
  const switcher = $('[data-language-switch]');
  const otherHome = switcher.getAttribute('href');
  const headings = $$('.doc-section h2, .doc-section h3');
  const searchWidgets = $$('[data-search]');
  const fmt = new Intl.PluralRules(ru ? 'ru' : 'en');
  const normalize = s => s.toLowerCase().replaceAll('ё', 'е').replace(/\s+/gu, ' ').trim();
  const tokens = value => normalize(value).match(/[\p{L}\p{N}]+(?:[.+#-][\p{L}\p{N}]+)*/gu) || [];
  const plain = s => s.replace(/\s+/gu, ' ').trim();
  const countText = n => ru ? n + ' ' + ({ one:'результат', few:'результата', other:'результатов', many:'результатов' }[fmt.select(n)] || 'результатов') : n + (n === 1 ? ' result' : ' results');

  const entries = headings.map(h => {
    const parts = [];
    for (let node = h.nextElementSibling; node && !node.matches('h2,h3'); node = node.nextElementSibling) parts.push(node.textContent || '');
    const title = h.textContent.trim(), text = plain(parts.join(' ')) || title;
    const hint = h.tagName === 'H2' ? h.closest('section').dataset.keywords : '';
    return { title, titleN:normalize(title), titleWords:tokens(title), hint:tokens(hint), text, bodyWords:[...new Set(tokens(text))], href:'#' + h.id };
  });

  // One insertion, deletion, substitution, or transposition is enough for common typos.
  function near(q, w) {
    if (q.length < 4 || Math.abs(q.length - w.length) > 1) return false;
    let a = 0, b = 0, dif = 0;
    while (a < q.length && b < w.length) {
      if (q[a] === w[b]) { a++; b++; continue; }
      if (++dif > 1) return false;
      if (q[a] === w[b+1] && q[a+1] === w[b]) { a += 2; b += 2; }
      else if (q.length > w.length) a++;
      else if (q.length < w.length) b++;
      else { a++; b++; }
    }
    return dif + q.length - a + w.length - b <= 1;
  }
  function wordScore(q, words) {
    let best = 0;
    for (const w of words) {
      if (q === w) return 4;
      if (q.length >= 2 && w.startsWith(q)) best = Math.max(best,3);
      else if ((q.length >= 3 && w.includes(q)) || (w.length >= 4 && q.startsWith(w) && q.length-w.length < 3)) best = Math.max(best,2);
      else if (best < 1 && near(q,w)) best = 1;
    }
    return best;
  }
  function score(entry, words, query) {
    let total = 0;
    for (const word of words) {
      const match = Math.max(wordScore(word,entry.titleWords)*8, wordScore(word,entry.hint)*6, wordScore(word,entry.bodyWords));
      if (!match) return 0;
      total += match;
    }
    return total + (entry.titleN === query ? 25 : entry.titleN.includes(query) ? 5 : 0);
  }
  function excerpt(text, words) {
    const n = normalize(text), starts = words.map(w=>n.indexOf(w)).filter(i=>i >= 0);
    let at = starts.length ? Math.max(0, Math.min(...starts)-42) : 0;
    if (at && text.indexOf(' ',at) !== -1) at = text.indexOf(' ',at)+1;
    return (at ? '…' : '') + text.slice(at, at+135).trim() + (text.length > at+135 ? '…' : '');
  }
  function highlight(node, text, words) {
    const re = new RegExp('(' + words.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') + ')','giu');
    let pos = 0;
    for (const match of text.matchAll(re)) {
      node.append(text.slice(pos, match.index));
      const mark = document.createElement('mark'); mark.textContent=match[0]; node.append(mark); pos=match.index + match[0].length;
    }
    node.append(text.slice(pos));
  }
  const widgets = searchWidgets.map(el => {
    const input = $('input',el), panel = $('.docs-search-results',el), header = $('.search-results-heading',el), list = $('.search-results-list',el), live = $('.search-live',el);
    let active = -1;
    function close(clear = false) {
      panel.hidden = true; active = -1; input.removeAttribute('aria-activedescendant');
      input.setAttribute('aria-expanded','false'); el.classList.remove('is-search-open');
      if (clear) { input.value = ''; live.textContent = ''; }
    }
    function select(i) {
      const links = $$('a',list);
      if (!links.length) return;
      active = (i + links.length) % links.length;
      links.forEach((a,j)=>{ a.classList.toggle('is-active',j===active); a.setAttribute('aria-selected',String(j===active)); });
      const link = links[active];
      input.setAttribute('aria-activedescendant',link.id);
      // Scroll the result panel, not the underlying chapter.
      const bounds=panel.getBoundingClientRect(), box=link.getBoundingClientRect();
      if (box.bottom > bounds.bottom) panel.scrollTop += box.bottom-bounds.bottom+4;
      else if (box.top < bounds.top) panel.scrollTop -= bounds.top-box.top+4;
    }
    function show() {
      const q = normalize(input.value).slice(0,160);
      const words = [...new Set(tokens(q))].slice(0,10);
      if (!words.length) { close(); live.textContent=''; return; }
      widgets.forEach(w=>{ if (w.input!==input) w.close(); });
      const matches=entries.map(e=>({e,s:score(e,words,q)})).filter(r=>r.s>0).sort((a,b)=>b.s-a.s);
      const label=countText(matches.length); live.textContent=label;
      header.textContent=label + t(' · ↑↓ select · Enter to open',' · ↑↓ выбрать · Enter открыть');
      list.replaceChildren(); active=-1; input.removeAttribute('aria-activedescendant');
      $('.search-empty',panel)?.remove();
      matches.slice(0,12).forEach(({e},j)=>{
        const a=document.createElement('a'); a.href=e.href; a.id=list.id+'-'+j; a.setAttribute('role','option'); a.setAttribute('aria-selected','false');
        const name=document.createElement('strong'); name.textContent=e.title;
        const sub=document.createElement('span'); highlight(sub,excerpt(e.text,words),words);
        a.append(name,sub); a.addEventListener('click',()=>{ close(true); requestAnimationFrame(()=>$(e.href)?.focus({preventScroll:true})); }); list.append(a);
      });
      if (!matches.length) { const empty=document.createElement('p'); empty.className='search-empty'; empty.textContent=t('No matches. Try a shorter word.','Ничего не найдено. Попробуйте более короткое слово.'); panel.append(empty); }
      panel.hidden=false; panel.scrollTop=0; el.classList.add('is-search-open'); input.setAttribute('aria-expanded','true');
    }
    input.addEventListener('input',show); input.addEventListener('focus',()=>{ if (input.value.trim()) show(); });
    input.addEventListener('keydown',e=>{
      if (e.key==='Escape') { e.preventDefault(); close(true); }
      if (panel.hidden) return;
      if (e.key==='ArrowDown' || e.key==='ArrowUp') { e.preventDefault(); select(active===-1 && e.key==='ArrowUp' ? -1 : active+(e.key==='ArrowDown' ? 1 : -1)); }
      if (e.key==='Enter') { e.preventDefault(); $$('a',list)[Math.max(0,active)]?.click(); }
    });
    $('.search-close',panel).addEventListener('click',()=>{ close(true); input.focus({preventScroll:true}); });
    document.addEventListener('click',e=>{ if(!el.contains(e.target)) close(); });
    el.addEventListener('focusout',e=>{ if(e.relatedTarget && !el.contains(e.relatedTarget)) close(); });
    return { input, close };
  });
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key==='/' && !e.target.closest?.('input,textarea,select,[contenteditable="true"]')) {
      e.preventDefault(); widgets.find(w=>w.input.getClientRects().length)?.input.focus();
    }
    if (e.key==='Escape') { if (mobileMenu.open) {mobileMenu.open=false; $('summary',mobileMenu).focus();} if(toc.open) toc.open=false; }
  });
  $('.menu-search').addEventListener('click',()=>{ mobileMenu.open=false; const input=$('.mobile-doc-tools input'); input.scrollIntoView({block:'center',behavior:'instant'}); input.focus({preventScroll:true}); });
  $$('a',mobileMenu).forEach(a=>a.addEventListener('click',()=>{ mobileMenu.open=false; }));
  $$('a',toc).forEach(a=>a.addEventListener('click',()=>{ toc.open=false; }));
  document.addEventListener('click',e=>{ if(!mobileMenu.contains(e.target)) mobileMenu.open=false; });
  $$('.code-wrap').forEach(wrapper=>{
    const code=$('code',wrapper), button=document.createElement('button');
    button.className='copy-button'; button.type='button'; button.textContent=t('Copy','Копировать'); button.setAttribute('aria-label',t('Copy code','Скопировать код'));
    const status=document.createElement('span'); status.setAttribute('role','status'); status.className='sr-only'; wrapper.append(button,status);
    button.addEventListener('click',async()=>{
      try { await navigator.clipboard.writeText(code.textContent); button.textContent=t('Copied','Скопировано'); }
      catch { const sel=getSelection(), range=document.createRange(); range.selectNodeContents(code); sel.removeAllRanges(); sel.addRange(range); button.textContent=t('Press Ctrl+C','Нажмите Ctrl+C'); }
      status.textContent=button.textContent; setTimeout(()=>{button.textContent=t('Copy','Копировать');status.textContent='';},1600);
    });
  });
  let activeSection=null, queued=false;
  function refresh() {
    queued=false;
    const y=window.scrollY, max=document.documentElement.scrollHeight-window.innerHeight;
    $('#site-header').classList.toggle('site-header-scrolled',y>12);
    progress.style.transform='scaleX('+Math.min(1,Math.max(0,max ? y/max : 0))+')';
    let id='';
    for (const s of sections) { if(s.getBoundingClientRect().top > 125) break; id=s.getAttribute('aria-labelledby'); }
    if(id!==activeSection) { activeSection=id; sidebar.forEach(a=>{const selected=a.hash==='#'+(id || 'overview'); a.classList.toggle('is-active',selected); if(selected) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');}); }
    let fragment=''; try { fragment=decodeURIComponent(location.hash.slice(1)); } catch {}
    const target=fragment && document.getElementById(fragment);
    // Keep an explicit subsection after an anchor jump. When reading further, follow the visible chapter.
    const dest=target && (!activeSection || target.closest('.doc-section')?.getAttribute('aria-labelledby')===activeSection || fragment==='versions') ? (target.dataset.otherAnchor || fragment) : activeSection;
    switcher.href=otherHome + (dest ? '#'+encodeURIComponent(dest) : '');
  }
  function schedule(){ if(!queued){ queued=true; requestAnimationFrame(refresh); } }
  addEventListener('scroll',schedule,{passive:true}); addEventListener('resize',schedule); addEventListener('hashchange',schedule); addEventListener('load',schedule);
  refresh();
  document.documentElement.classList.add('enhanced');
})();
