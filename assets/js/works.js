(() => {
  const $ = id => document.getElementById(id);
  const routes = [...document.querySelectorAll('.route')];
  routes.forEach((button,i) => button.onclick = () => {
    routes.forEach((b,k) => {
      b.setAttribute('aria-expanded',k===i);
      $('way'+k).hidden=k!==i;
    });
    $('way'+i).scrollIntoView();
    (i===1?$('job'):$('way'+i)).focus({preventScroll:true});
  });
  const clean = s => s.toLowerCase().replaceAll('ё','е').trim();
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const link = id => 'works.html?program='+encodeURIComponent(id);
  function init({groups,programs,professions:jobs,exams}) {
    $('loading').hidden=true;
    const profiles = new Map(programs.map(p=>[p.id,p]));
    const name = p => ['Без профиля','Программа широкого профиля',p.direction].includes(p.profile)?p.direction:p.profile;
    const key = new URLSearchParams(location.search).get('program');
    if(key){
      const exam=Object.hasOwn(exams,key)?exams[key]:null;
      const list=(exam?.profiles||[key]).map(id=>profiles.get(id)).filter(Boolean);
      const title=exam?.title||(list.length?name(list[0]):'Программа не найдена');
      document.title=title+' — ПГНИУ';
      $('intro').innerHTML='<a class="backlink" href="works.html">← К выбору профессии</a><br><br><h1>'+esc(title)+'</h1>'+list.map(p=>{
        const careers=jobs.filter(j=>j.programs[p.id]).sort((a,b)=>b.programs[p.id]-a.programs[p.id]);
        return '<h3>'+esc(p.code+' · '+p.direction)+'</h3><p>'+esc(p.level+' · '+p.faculty)+'</p><p>Профиль — '+esc(p.profile)+'</p><b>Возможные профессии</b>'+careers.map(j=>'<div class="study"><span>'+esc(j.name)+'<small>'+esc(j.description)+'</small></span></div>').join('');
      }).join('')+'<aside>Предварительные сведения. Перечень профилей уточняется.</aside>';
      return;
    }
    // Link the shared admissions widget to the correct program, including pagination.
    function fixLinks(){
      for(const a of $('program-results').querySelectorAll('[data-offer-id]')){
        const id=window.ADMISSIONS_DATA.offers.find(o=>o.id===a.dataset.offerId)?.programId;
        if(exams[id])a.href=link(id);
        else a.removeAttribute('href');
      }
    }
    new MutationObserver(fixLinks).observe($('program-results'),{childList:true});
    fixLinks();
    function bio(j){
      const fields=[['Пример задачи',j.example_task],['Полезные предметы',j.tags[0]],['Чем заниматься',j.activities],['Условия работы',j.work_conditions],['Где работать',j.employer_types]];
      return '<small>'+esc(j.area)+'</small><h2 id="jobTitle">'+esc(j.name)+'</h2><p>'+esc(j.description)+'</p><dl>'+fields.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(Array.isArray(v)?v.join(', '):v)+'</dd></div>').join('')+'</dl><h3>Программы ПГНИУ</h3><aside>Балл показывает близость программы к профессии. Оценки предварительные.</aside>'+Object.entries(j.programs).sort((a,b)=>b[1]-a[1]).map(([id,v])=>{
        const p=profiles.get(id);
        return '<a class="study" href="'+link(id)+'"><span><small>'+esc(p.code+' · '+p.level+' · '+p.faculty)+'</small>'+esc(name(p))+'</span><b>'+v+' / 100 ↗</b></a>';
      }).join('');
    }
    const selected=new Set();
    let limit=9;
    $('filters').innerHTML=groups.map((label,i)=>'<div><h3>'+esc(label)+'</h3>'+[...new Set(jobs.flatMap(j=>j.tags[i]))].sort((a,b)=>a.localeCompare(b,'ru')).map(t=>'<button aria-pressed="false">'+esc(t)+'</button>').join('')+'</div>').join('');
    function show(){
      const ranked=jobs.map(j=>({j,hits:j.tags.flat().filter(t=>selected.has(t))})).filter(x=>x.hits.length).sort((a,b)=>b.hits.length-a.hits.length);
      $('count').textContent=selected.size?'Подходящие профессии · '+ranked.length:'Выбери хотя бы один тег';
      $('jump').hidden=$('clearTags').hidden=!selected.size;
      $('jump').textContent='К профессиям · '+ranked.length+' ↓';
      $('more').hidden=ranked.length<=limit;
      $('matches').innerHTML=ranked.slice(0,limit).map(({j,hits})=>'<button class="job-card" data-job="'+j.id+'"><small>'+esc(j.area)+'</small><strong>'+esc(j.name)+' ↗</strong><span>'+esc(j.description)+'</span><small>Совпало · '+esc(hits.join(', '))+'</small></button>').join('');
    }
    $('filters').onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const tag=b.textContent;
      if(!selected.delete(tag))selected.add(tag);
      b.setAttribute('aria-pressed',selected.has(tag));
      limit=9;show();
    };
    $('clearTags').onclick=()=>{
      selected.clear();
      $('filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));
      show();
    };
    $('more').onclick=()=>{limit+=9;show()};
    $('jump').onclick=()=>$('count').scrollIntoView();
    show();
    const modal=$('detail');
    $('matches').onclick=e=>{
      const j=jobs.find(x=>x.id===e.target.closest('button')?.dataset.job);
      if(!j)return;
      $('bio').innerHTML=bio(j);
      modal.showModal();modal.scrollTop=0;
    };
    $('closeJob').onclick=()=>modal.close();
    modal.onclick=e=>{if(e.target===modal)modal.close()};
    modal.onclose=()=>{$('bio').innerHTML=''};
    const input=$('job'),options=$('options');
    let active=-1,found=[];
    function dismiss(){
      options.replaceChildren();active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
    }
    function choose(j){
      input.value=j.name;dismiss();
      $('chosen').innerHTML=bio(j).replace('jobTitle','chosenTitle');
    }
    input.oninput=()=>{
      dismiss();$('chosen').replaceChildren();
      const q=clean(input.value);
      found=jobs.filter(j=>clean(j.name+' '+(j.alias||'')).includes(q)).sort((a,b)=>Number(clean(b.name).startsWith(q))-Number(clean(a.name).startsWith(q)));
      if(!q)return;
      const exact=found.find(j=>[j.name,j.alias||''].some(s=>clean(s)===q));
      if(exact){const typed=input.value;choose(exact);input.value=typed;}
      if(!found.length){$('chosen').textContent='Такой профессии пока нет. Попробуй другое название.';return}
      if(exact&&found.length===1)return;
      options.innerHTML=found.map((j,i)=>'<button role="option" tabindex="-1" id="opt'+i+'" data-i="'+i+'">'+esc(j.name)+'</button>').join('');
      input.setAttribute('aria-expanded','true');
    };
    options.onclick=e=>{if(e.target.dataset.i)choose(found[e.target.dataset.i])};
    input.onkeydown=e=>{
      if(!options.childElementCount)return;
      if(e.key==='Escape')dismiss();
      if(e.key==='Enter')choose(found[Math.max(0,active)]);
      if(['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();
        active=e.key==='ArrowDown'?(active+1)%found.length:(active<=0?found.length:active)-1;
        [...options.children].forEach((b,i)=>b.setAttribute('aria-selected',i===active));
        input.setAttribute('aria-activedescendant','opt'+active);
        options.children[active].scrollIntoView({block:'nearest'});
      }
    };
  }
  fetch('assets/json/works.json').then(r=>r.json()).then(init).catch(e=>{
    $('loading').hidden=false;
    $('loading').textContent='Не удалось загрузить справочник. Обнови страницу.';
    console.error(e);
  });
})();
