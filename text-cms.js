(() => {
  let generation=0;
  let apiFn=null;
  const el=()=>document.getElementById("jd-text-cms");
  let slots=[],published=new Map(),undo=null,busy=false;
  const pick=id=>document.getElementById(id);
  const selected=()=>slots.find(x=>x.key===pick("jd-text-slot")?.value);
  function info(text,error=false){const status=pick("jd-text-status");if(status){status.textContent=text;status.dataset.error=String(error);}}
  function state(key){return published.get(key)||{mode:"default",text_value:""};}
  function renderPages(){
    const page=pick("jd-text-page");page.replaceChildren();
    for(const name of [...new Set(slots.map(x=>x.page))]){const opt=document.createElement("option");opt.value=name;opt.textContent=name;page.append(opt);}
    renderSlots();
  }
  function renderSlots(){
    const menu=pick("jd-text-slot");menu.replaceChildren();
    slots.filter(x=>x.page===pick("jd-text-page").value).forEach(x=>{const option=document.createElement("option");option.value=x.key;option.textContent=x.label;menu.append(option);});
    renderField();
  }
  function renderField(){
    const slot=selected();if(!slot)return;
    const current=state(slot.key);
    const textarea=pick("jd-text-value");textarea.maxLength=slot.max_length;
    textarea.value=current.mode==="replace"?current.text_value:current.mode==="default"?slot.original:"";
    pick("jd-text-original").textContent=slot.original||"(No text yet; add your own note)";
    pick("jd-text-current").textContent=current.mode==="hide"?"Hidden from website":current.mode==="replace"?current.text_value:slot.original||"(No added note)";
    pick("jd-text-hide").disabled=!slot.can_hide||busy;
    pick("jd-text-limit").textContent=slot.max_length+" characters maximum. Plain text only.";
    pick("jd-text-undo").disabled=!undo||busy;
    pick("jd-text-publish").disabled=busy;
    pick("jd-text-restore").disabled=busy;
  }
  function locked(value){busy=value;for(const id of ["jd-text-page","jd-text-slot","jd-text-value","jd-text-publish","jd-text-restore","jd-text-hide","jd-text-undo"]){const node=pick(id);if(node)node.disabled=value;}if(!value)renderField();}
  async function load(keepKey){
    const id=generation;
    const data=await apiFn("text-admin");
    if(id!==generation)return;
    slots=Array.isArray(data.slots)?data.slots:[];
    published=new Map((data.text||[]).map(x=>[x.text_key,x]));
    if(!slots.length){info("No editable sections are available yet.",true);return;}
    renderPages();
    const keep=slots.find(x=>x.key===keepKey);
    if(keep){pick("jd-text-page").value=keep.page;renderSlots();pick("jd-text-slot").value=keep.key;renderField();}
  }
  async function update(key,mode,value,allowUndo=true){
    if(busy||!apiFn)return;
    const slot=slots.find(x=>x.key===key);if(!slot)return;
    if(mode==="replace"&&(!value.trim()||value.length>slot.max_length||/[<>]/.test(value))){info("Enter nonempty plain text within the limit, or use Hide/Restore original.",true);return;}
    const previous=state(key);const id=generation;locked(true);info("Publishing...");
    try {
      await apiFn("text-publish",{method:"POST",body:JSON.stringify({text_key:key,mode,text_value:value})});
      if(id!==generation)return;
      if(allowUndo)undo={key,mode:previous.mode,text_value:previous.text_value};
      else undo=null;
      await load(key);info(mode==="default"?"Original website text restored.":mode==="hide"?"Text hidden on the website.":"Text published to the website.");
    }catch(error){if(id===generation)info(error.message||"Could not publish. Please try again.",true)}
    finally {if(id===generation)locked(false);}
  }
  function mount(api){
    apiFn=api;generation++;undo=null;busy=false;
    const host=el();if(!host)return;host.hidden=false;
    host.innerHTML='<header class="jd-cms-head"><div><p class="muted">WEBSITE CONTENT</p><h2>Edit website text</h2><p>Choose a page and field. Edits stay here until you publish. Restore returns the original website copy.</p></div><span class="jd-cms-badge">Live content</span></header><div class="jd-cms-grid"><label class="field">Page<select id="jd-text-page"></select></label><label class="field">Text field<select id="jd-text-slot"></select></label></div><div class="jd-cms-preview"><div><strong>Original website text</strong><p id="jd-text-original"></p></div><div><strong>Currently published</strong><p id="jd-text-current"></p></div></div><label class="field">New text<textarea id="jd-text-value" rows="5" autocomplete="off"></textarea></label><p id="jd-text-limit" class="muted"></p><div class="jd-cms-actions"><button class="submit" type="button" id="jd-text-publish">Publish text</button><button class="secondary" type="button" id="jd-text-hide">Hide text</button><button class="secondary" type="button" id="jd-text-restore">Restore original</button><button class="secondary" type="button" id="jd-text-undo" disabled>Undo last publish</button></div><p class="status" id="jd-text-status" role="status" aria-live="polite">Loading editable sections...</p>';
    pick("jd-text-page").addEventListener("change",renderSlots);pick("jd-text-slot").addEventListener("change",renderField);
    pick("jd-text-publish").addEventListener("click",()=>{const slot=selected();if(slot&&confirm("Publish this text to "+slot.page+"?"))update(slot.key,"replace",pick("jd-text-value").value);});
    pick("jd-text-hide").addEventListener("click",()=>{const slot=selected();if(slot?.can_hide&&confirm("Hide this text from the live site?"))update(slot.key,"hide","");});
    pick("jd-text-restore").addEventListener("click",()=>{const slot=selected();if(slot&&confirm("Restore original website copy?"))update(slot.key,"default","");});
    pick("jd-text-undo").addEventListener("click",()=>{if(undo&&confirm("Undo your last published change?"))update(undo.key,undo.mode,undo.text_value,false);});
    locked(true);load().then(()=>info("Select a text field to edit.")).catch(error=>info(error.message||"Editor unavailable.",true)).finally(()=>locked(false));
  }
  function unmount(){generation++;apiFn=null;slots=[];published.clear();undo=null;busy=false;const host=el();if(host){host.hidden=true;host.replaceChildren();}}
  window.JDTextCMS={mount,unmount};
})();
