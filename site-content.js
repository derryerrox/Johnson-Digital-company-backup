(() => {
  const cfg=window.JD_CONFIG||{};
  const slots=document.querySelectorAll("[data-text-key]");
  if(!slots.length||!cfg.mediaAdminUrl)return;
  const style=document.createElement("style");
  style.textContent=".jd-extra-note[hidden],[data-text-key][hidden]{display:none!important}.jd-extra-note:not([hidden]){padding:clamp(2rem,6vw,5rem) max(1.5rem,10vw);background:#f8f2f4;color:#311522;font:inherit;line-height:1.7;text-align:center;white-space:pre-wrap}.jd-text-replaced{white-space:pre-wrap;overflow-wrap:anywhere}";
  document.head.append(style);
  try {
    const url=new URL(cfg.mediaAdminUrl);
    if(url.protocol!=="https:")return;
    url.searchParams.set("action","site-text");
    fetch(url.href,{headers:{Accept:"application/json"}})
      .then(r=>{if(!r.ok)throw Error("Content unavailable");return r.json()})
      .then(data=>{if(!Array.isArray(data.text))return;
        const byKey=new Map(data.text.map(x=>[x.text_key,x]));
        for(const node of slots){
          const item=byKey.get(node.dataset.textKey);
          if(!item)continue;
          if(item.mode==="hide"){node.hidden=true;continue;}
          if(item.mode!=="replace"||typeof item.text_value!=="string")continue;
          node.textContent=item.text_value;node.hidden=false;node.classList.add("jd-text-replaced");
        }
      }).catch(()=>{/* Existing site copy is always the fallback. */});
  }catch{}
})();
