(() => {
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
