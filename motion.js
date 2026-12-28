(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer:fine)');
  const nav = document.querySelector('.primary-nav');
  if (nav) {
    const indicator = document.createElement('span');
    indicator.className = 'jd-nav-indicator'; indicator.setAttribute('aria-hidden','true');
    nav.prepend(indicator);
    const links = [...nav.querySelectorAll('a:not(.nav-cta)')];
    const active = () => links.find(a => a.getAttribute('aria-current') === 'page');
    const aim = a => {
      if (!a) { nav.style.setProperty('--nav-opacity','0'); return; }
      const r = a.getBoundingClientRect(), n = nav.getBoundingClientRect();
      for (const [key,value] of Object.entries({x:r.left-n.left,y:r.top-n.top,w:r.width,h:r.height})) nav.style.setProperty('--nav-'+key,value+'px');
      nav.style.setProperty('--nav-opacity','1');
    };
    links.forEach(a => {
      a.addEventListener('pointerenter',()=>{if (fine.matches) aim(a)});
      a.addEventListener('focus',()=>aim(a));
    });
    nav.addEventListener('pointerleave',()=>aim(active()));
    nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget)) aim(active())});
    window.addEventListener('resize',()=>aim(active()),{passive:true});
    Promise.resolve(document.fonts?.ready).then(()=>aim(active()));
  }
  const spotlight = document.createElement('div'); spotlight.className='jd-spotlight'; spotlight.setAttribute('aria-hidden','true'); document.body.append(spotlight);
  let frame=0;
  if (fine.matches) {
    document.addEventListener('pointermove',e => {
      if (reduced.matches || e.pointerType !== 'mouse') return;
      const x=e.clientX,y=e.clientY;
      if (frame) cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{ spotlight.style.setProperty('--jd-pointer-x',x+'px'); spotlight.style.setProperty('--jd-pointer-y',y+'px'); spotlight.classList.add('is-active'); frame=0; });
    },{passive:true});
    document.addEventListener('pointerout',e=>{if(!e.relatedTarget) spotlight.classList.remove('is-active')});
  }
  const video=document.querySelector('.hero__video'),toggle=document.querySelector('.hero__motion-toggle');
  if(video && toggle){
    let pausedByUser=false, inView=true, loaded=false;
    const shouldPlay=()=>!pausedByUser && !reduced.matches && !document.hidden && inView && !navigator.connection?.saveData;
    function sync(){
      if(!shouldPlay()){video.pause(); if(reduced.matches||navigator.connection?.saveData) {video.classList.remove('is-playing');toggle.hidden=true;} return;}
      if(!loaded){video.src=video.dataset.src;loaded=true;}
      video.play().catch(()=>{video.classList.remove('is-playing');toggle.hidden=true});
    }
    video.addEventListener('playing',()=>{video.classList.add('is-playing');toggle.hidden=false;toggle.textContent='Pause motion';});
    video.addEventListener('error',()=>{video.classList.remove('is-playing');toggle.hidden=true;});
    toggle.addEventListener('click',()=>{pausedByUser=!pausedByUser;toggle.textContent=pausedByUser?'Play motion':'Pause motion';sync();});
    reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
    if('IntersectionObserver' in window) new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:0.05}).observe(video);
    sync();
  }
})();

// Insights reader: only initializes on the Insights page.
(() => {
      if (document.documentElement.classList.contains('insights-interactive')) return;
      const dialog = document.getElementById('insight-reader');
      const source = document.getElementById('insight-articles');
      const content = dialog && dialog.querySelector('.insight-reader__content');
      const closeButton = dialog && dialog.querySelector('.insight-reader__close');
      if (!dialog || !source || !content || !closeButton || typeof dialog.showModal !== 'function') return;
      const cards = Array.from(document.querySelectorAll('.insights-grid a[href^="#"]')).filter(link => {
        const article = document.getElementById(link.hash.slice(1));
        return article && source.contains(article);
      });
      if (cards.length !== 3) return;
      const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let active = null, opener = null, oldOverflow = '', closing = false, openAnimation = null;
      function openArticle(article, trigger) {
        if (!article || dialog.open || closing) return;
        active = article; opener = trigger;
        oldOverflow = document.documentElement.style.overflow;
        content.append(article);
        content.scrollTop = 0;
        dialog.setAttribute('aria-labelledby', article.getAttribute('aria-labelledby'));
        trigger?.setAttribute('aria-expanded', 'true');
        document.documentElement.style.overflow = 'hidden';
        dialog.showModal();
        closeButton.focus({preventScroll:true});
        if (!reduced() && typeof dialog.animate === 'function') {
          openAnimation = dialog.animate([
            {opacity:0,transform:'perspective(1300px) rotateY(-20deg) scale(.86) translateY(18px)'},
            {opacity:1,transform:'perspective(1300px) rotateY(3deg) scale(1.015) translateY(-2px)',offset:.76},
            {opacity:1,transform:'perspective(1300px) rotateY(0deg) scale(1) translateY(0)'}
          ],{duration:560,easing:'cubic-bezier(.2,.75,.25,1)',fill:'none'});
        }
      }
      function closeArticle() {
        if (!dialog.open || closing) return;
        closing = true;
        if (openAnimation) {openAnimation.cancel();openAnimation=null;}
        if (!reduced() && typeof dialog.animate === 'function') {
          const anim=dialog.animate([{opacity:1,transform:'perspective(1300px) rotateY(0deg) scale(1)'},{opacity:0,transform:'perspective(1300px) rotateY(12deg) scale(.9) translateY(12px)'}],{duration:240,easing:'cubic-bezier(.4,0,.8,.4)',fill:'both'});
          anim.finished.then(()=>{if(dialog.open)dialog.close();anim.cancel();},()=>{if(dialog.open)dialog.close();});
        } else dialog.close();
      }
      dialog.addEventListener('close', () => {
        if(active){source.append(active); if(location.hash === '#'+active.id) history.replaceState(history.state,'',location.pathname+location.search);}
        document.documentElement.style.overflow = oldOverflow;
        if(opener){opener.setAttribute('aria-expanded','false');opener.focus({preventScroll:true});}
        active=null;opener=null;closing=false;dialog.removeAttribute('aria-labelledby');
      });
      closeButton.addEventListener('click', closeArticle);
      dialog.addEventListener('cancel', e=>{e.preventDefault();closeArticle();});
      dialog.addEventListener('click', e=>{
        if(e.target.closest('.article-return')){e.preventDefault();closeArticle();}
        else if(e.target===dialog){const bounds=dialog.getBoundingClientRect();if(e.clientX<bounds.left||e.clientX>bounds.right||e.clientY<bounds.top||e.clientY>bounds.bottom) closeArticle();}
      });
      cards.forEach(link=>{
        link.setAttribute('aria-haspopup','dialog');
        link.setAttribute('aria-controls','insight-reader');
        link.setAttribute('aria-expanded','false');
        link.addEventListener('click', e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0)return;e.preventDefault();openArticle(document.getElementById(link.hash.slice(1)),link);});
      });
      document.documentElement.classList.add('insights-interactive');
      const directLink=cards.find(link=>link.hash===location.hash);
      if(directLink)openArticle(document.getElementById(directLink.hash.slice(1)),directLink);
    })();
