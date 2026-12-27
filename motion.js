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
    document.querySelectorAll('.nav-cta,.hero__actions .button').forEach(el=>{
      const reset=()=>{el.style.setProperty('--jd-x','0px');el.style.setProperty('--jd-y','0px')};
      el.addEventListener('pointermove',e=>{
        if(reduced.matches || e.pointerType!=='mouse') return;
        const r=el.getBoundingClientRect();
        el.style.setProperty('--jd-x',Math.max(-4,Math.min(4,(e.clientX-r.left-r.width/2)*.08))+'px');
        el.style.setProperty('--jd-y',Math.max(-3,Math.min(3,(e.clientY-r.top-r.height/2)*.12))+'px');
      });
      el.addEventListener('pointerleave',reset);el.addEventListener('blur',reset);
    });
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