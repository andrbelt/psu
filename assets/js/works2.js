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
  const link = id => 'works2.html?program='+encodeURIComponent(id);
  function init({groups,programs,professions:jobs,exams}) {
    $('loading').hidden=true;
    const profiles = new Map(programs.map(p=>[p.id,p]));
    const name = p => ['Без профиля','Программа широкого профиля',p.direction].includes(p.profile)?p.direction:p.profile;
    // Keep the 2026 result separate from the current exam requirements.
    const catalog=window.ADMISSIONS_DATA;
    const subjects=new Map(catalog.catalogs.subjects.map(s=>[s.id,s.label]));
    const offers=new Map();
    for(const [id,entry] of Object.entries(exams)){
      const offer=catalog.offers.find(o=>o.programId===id && o.studyMode==='fullTime');
      if(offer)for(const pid of entry.profiles)offers.set(pid,{offer});
    }
    function entrance(p){
      const {offer}=offers.get(p.id)||{};
      const {budget2026, budgetStatus}=p.entrance;
      const note=budget2026==null
        ? ({noEnrollment:'Нет бюджетных зачислений',unreported:'Балл не указан',missing:'Нет данных по профилю'}[budgetStatus] || 'Нет данных')
        : budget2026+(budgetStatus==='direction'?' · по направлению':'');
      const req=offer && catalog.competitions.find(c=>c.id===offer.competitionIds.budget)?.examRequirements;
      let examsList=p.entrance.subjects.filter(s=>s!=='Внутреннее испытание');
      let extra=p.entrance.subjects.find(s=>s==='Внутреннее испытание');
      if(req){
        const groups=[[req.russian],[req.primary],req.choice];
        examsList=groups.map(group=>group.filter(e=>e.type==='ege').map(e=>subjects.get(e.subjectId)).join(' или ')).filter(Boolean);
        extra=groups.flat().find(e=>e.type==='dvi')?.title;
      }
      const labels=examsList.map(s=>s.includes(' или ')?'('+s+')':s).join(' + ');
      return '<span class="entry-info"><span>Проходной балл · бюджет 2026 · очно</span><strong>'+esc(note)+'</strong><span>ЕГЭ</span><span>'+esc(labels)+'</span>'+
        (extra?'<span>Дополнительно</span><span>'+esc(extra)+'</span>':'')+'</span>';
    }
    const key = new URLSearchParams(location.search).get('program');
    if(key){
      document.body.classList.add('program-view');
      $('intro').className='wrap';
      const exam=Object.hasOwn(exams,key)?exams[key]:null;
      const list=(exam?.profiles||[key]).map(id=>profiles.get(id)).filter(Boolean);
      const title=exam?.title||(list.length?name(list[0]):'Программа не найдена');
      document.title=title+' — ПГНИУ';
      $('intro').innerHTML='<a class="backlink" href="works2.html">← К выбору профессии</a><br><br><h1>'+esc(title)+'</h1>'+list.map(p=>{
        const careers=jobs.filter(j=>j.programs[p.id]).sort((a,b)=>b.programs[p.id]-a.programs[p.id]);
        return '<h3>'+esc(p.code+' · '+p.direction)+'</h3><p>'+esc(p.level+' · '+p.faculty)+'</p><p>Профиль — '+esc(p.profile)+'</p>'+entrance(p)+'<b>Возможные профессии</b>'+careers.map(j=>'<div class="study"><span>'+esc(j.name)+'<small>'+esc(j.description)+'</small></span></div>').join('');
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
      const fields=[['Полезные предметы',j.tags[0]],['Чем заниматься',j.activityText],['Условия работы',j.work_conditions],['Где работать',j.employer_types]];
      return '<small>'+esc(j.area)+'</small><h2 id="jobTitle">'+esc(j.name)+'</h2><p>'+esc(j.description)+'</p><dl>'+fields.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(Array.isArray(v)?v.join(', '):v)+'</dd></div>').join('')+'</dl><h3>Программы ПГНИУ</h3>'+Object.entries(j.programs).sort((a,b)=>b[1]-a[1]).map(([id])=>{
        const p=profiles.get(id);
        return '<a class="study" href="'+link(id)+'"><span><small>'+esc(p.code+' · '+p.level+' · '+p.faculty)+'</small>'+esc(name(p)) +entrance(p)+'</span><b aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#out"/></svg></b></a>';
      }).join('');
    }
    const selected=new Set();
    let limit=9;
    $('filters').innerHTML=groups.map((label,i)=>'<div><h3>'+esc(label)+'</h3>'+[...new Set(jobs.flatMap(j=>j.tags[i]))].sort((a,b)=>a.localeCompare(b,'ru')).map(t=>'<button aria-pressed="false">'+esc(t)+'</button>').join('')+'</div>').join('');
    function card({j,hits}){return '<button class="job-card" data-job="'+j.id+'"><small>'+esc(j.area)+'</small><strong>'+esc(j.name)+' <svg class="icon" aria-hidden="true"><use href="#out"/></svg></strong><span>'+esc(j.description)+'</span><small>'+(hits.length?'Совпало · '+esc(hits.join(', ')):'Подробнее')+'</small></button>';}
    const schoolSubjects=new Set(jobs.flatMap(j=>j.tags[0]));
    function rankProfessions(){
      const bySubject=[...selected].some(t=>schoolSubjects.has(t));
      const ranked=[];
      for(const j of jobs){
        const subjects=j.tags[0].filter(t=>selected.has(t));
        if(bySubject && !subjects.length) continue;
        const preferences=j.tags.slice(1).flat().filter(t=>selected.has(t));
        if(!bySubject && !preferences.length) continue;
        const extra=preferences.reduce((sum,t)=>sum+j.weights[t],0);
        const weights=subjects.map(t=>j.weights[t]).sort((a,b)=>b-a);
        // Keep single-subject routes, reward a strong second subject and
        // cap the effect of preferences even when many tags are selected.
        const score=bySubject
          ? weights.reduce((sum,w,i)=>sum+w*(i===0?1:0.6**i),0)+40*extra/(80+extra)
          : extra;
        ranked.push({j,hits:[...subjects,...preferences],score});
      }
      return ranked.sort((a,b)=>b.score-a.score||b.hits.length-a.hits.length);
    }
    function show(){
      const ranked=rankProfessions();
      $('count').textContent=selected.size?'Подходящие профессии · '+ranked.length:'Выбери хотя бы один тег';
      $('jump').hidden=$('clearTags').hidden=!selected.size;
      $('jump').textContent='К профессиям · '+ranked.length+' ↓';
      $('more').hidden=ranked.length<=limit;
      $('matches').innerHTML=ranked.slice(0,limit).map(card).join('');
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
    modal.onclick=e=>{
      if(e.target!==modal)return;
      const box=modal.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();
    };
    modal.onclose=()=>{$('bio').innerHTML=''};
    // Four situations per area. Each quality occurs three times.
    const areas = [
      ['Исследования','Тебе может понравиться проверять гипотезы и искать объяснения природным явлениям.'],
      ['Техника и данные','Попробуй задачи, где из наблюдений и расчётов получается работающая модель или устройство.'],
      ['Творчество и языки','Тебе может быть интересно выражать идеи через тексты, изображения и истории.'],
      ['Помощь и обучение','Присмотрись к работе, где можно понять другого человека и помочь ему освоиться или чему-то научиться.'],
      ['Организация и бизнес','Попробуй собрать команду и довести общий проект от идеи до результата.'],
      ['Право и общество','Тебе могут подойти задачи, в которых важно понять позиции разных людей и обосновать решение.']
    ];
    const questions = [
      [0,'Любознательность','Химия','В лаборатории два похожих раствора ведут себя по-разному. Хочется разобраться, почему?'],
      [2,'Креативность','Изобразительное искусство','Тебе было бы интересно придумать афишу музыкального фестиваля с нуля?'],
      [4,'Организованность','В команде','Класс собирается в поездку. Возьмёшься распределить задачи и составить план?'],
      [1,'Логическое мышление','Информатика','Хочется написать программу, которая сама составляет расписание без накладок?'],
      [3,'Эмпатия','Помогать людям','У новичка в классе пока нет друзей. Тебе хотелось бы помочь ему освоиться?'],
      [5,'Внимательность','Защищать права','Интернет-магазин отказался вернуть деньги. Тебе интересно проверить условия покупки и найти нужный пункт закона?'],
      [1,'Усидчивость','За компьютером','В игре иногда пропадает звук. Хочется ли тебе снова и снова проверять разные настройки, чтобы найти причину?'],
      [3,'Общительность','Передавать знания','Тебе нравится объяснять сложную тему младшим ребятам и отвечать на их вопросы?'],
      [0,'Внимательность','Биология','Хочешь наблюдать за растениями и отмечать даже небольшие изменения в их росте?'],
      [5,'Любознательность','История','Тебе интересно по архивным фотографиям и письмам узнать, как раньше жили в твоём городе?'],
      [4,'Логическое мышление','Развивать бизнес','Тебе интересно рассчитать цены для школьной ярмарки, чтобы покрыть расходы и собрать деньги на поездку?'],
      [2,'Усидчивость','Русский язык','Нравится дорабатывать текст, пока каждое предложение не станет точным и понятным?'],
      [5,'Эмпатия','Обществознание','Во дворе спорят о новой площадке. Хочешь выслушать обе стороны и разобраться, что волнует каждую?'],
      [0,'Усидчивость','География','Интересно несколько недель отмечать на карте изменения берега реки по спутниковым снимкам?'],
      [3,'Креативность','Передавать знания','Хочешь придумать игру, с которой одноклассникам станет легче запомнить трудную тему?'],
      [2,'Общительность','Иностранный язык','Тебе интересно взять интервью у студента из другой страны на его родном языке?'],
      [1,'Внимательность','Математика','Две таблицы показывают разные итоги. Тебе захочется сверить числа и найти ошибку?'],
      [4,'Эмпатия','С людьми','Хочешь расспросить посетителей школьного кафе, чтобы понять, что стоит изменить в обслуживании?'],
      [2,'Любознательность','Литература','Хочешь разобраться, почему режиссёр изменил финал книги, и написать об этом обзор?'],
      [4,'Креативность','Создавать новое','Интересно придумать необычный способ привлечь людей на благотворительную ярмарку?'],
      [5,'Общительность','Влиять на решения','Хочешь представить предложения класса на школьном совете и отстоять их в обсуждении?'],
      [0,'Логическое мышление','Физика','Интересно рассчитать траекторию мяча и сравнить прогноз с видеозаписью броска?'],
      [1,'Организованность','На производстве','Тебе хочется продумать порядок сборки и проверки деталей для школьной мастерской?'],
      [3,'Организованность','Помогать людям','Возьмёшься организовать дежурства волонтёров, чтобы каждый подопечный получил помощь?']
    ];
    const quiz=$('way3'), answers=[];
    let step=0;
    const choices=['Совсем не хочется','Скорее нет','Пока не знаю','Скорее да','Очень хочется'];
    function question(){
      const n=questions.length;
      quiz.innerHTML='<div class="quizBox"><small>Вопрос '+(step+1)+' из '+n+'</small><progress max="'+n+'" value="'+step+'"></progress><h2>'+questions[step][3]+'</h2><p>Представь, что можно попробовать без подготовки. Выбери один ответ.</p><div class="answers">'+choices.map((t,i)=>'<button data-answer="'+i+'" aria-pressed="'+(answers[step]===i)+'">'+t+'</button>').join('')+'</div><div class="tools">'+(step?'<button data-back>← Назад</button>':'')+'<button id="nextQ" '+(answers[step]===undefined?'disabled':'')+'>'+(step===n-1?'Мой портрет':'Дальше →')+'</button></div><aside>Пробный тест для знакомства с профессиями. Ответы остаются на этой странице.</aside></div>';
    }
    function result(){
      const interests=areas.map(()=>0), traits={}, signals={};
      questions.forEach(([area,quality,tag],i)=>{
        const v=answers[i]-2;
        interests[area]+=v;
        traits[quality]=(traits[quality]||0)+v;
        signals[tag]=(signals[tag]||0)+v;
      });
      const top=Math.max(...interests);
      const leaders=areas.filter((_,i)=>interests[i]===top);
      const broad=leaders.length>2||top<=0;
      const strengths=Object.entries(traits).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
      const title=broad?'Твой портрет':'Твой портрет · '+leaders.map(a=>a[0]).join(' · ');
      const summary=top<=0?'Пока трудно выделить главное направление. Сравни разные профессии и отметь, какие занятия тебе ближе.':broad?'Тебя привлекают разные направления. Начни с нескольких областей и сравни повседневные занятия специалистов.':leaders.map(a=>a[1]).join(' ');
      const prefs={...signals};
      for(const [t,v] of Object.entries(traits))prefs[t]=v*0.35;
      const scored=jobs.map(j=>{
        const tags=Object.keys(j.weights);
        const score=interests[j.quizArea]*52+tags.reduce((s,t)=>s+(prefs[t]||0)*j.weights[t],0)/Math.sqrt(tags.length);
        const hits=tags.filter(t=>prefs[t]>0).sort((a,b)=>prefs[b]*j.weights[b]-prefs[a]*j.weights[a]);
        if(!hits.length&&interests[j.quizArea]>0)hits.push(areas[j.quizArea][0]);
        return {j,hits,score};
      }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
      const explore=!scored.length||answers.every(a=>a===answers[0]);
      const picks=explore?['Химик','Программист','Журналист','Психолог','Маркетолог','Юрист'].map(name=>({j:jobs.find(j=>j.name===name),hits:[]})):scored.slice(0,6);
      quiz.innerHTML='<div class="quizBox"><small>Тест завершён · '+questions.length+' ответа</small><h2>'+title+'</h2><p>'+summary+'</p>'+
        (strengths.length?'<b>Твои возможные сильные стороны</b><div class="traits">'+strengths.map(([t])=>'<span>'+t+'</span>').join('')+'</div>':'<p>Пока недостаточно ответов, чтобы выделить личные качества.</p>')+
        '<aside>Это ориентир для выбора. Качества связаны с понравившимися ситуациями. Тест не измеряет способности и не является психологической диагностикой.</aside></div><h3>'+(explore?'Профессии для знакомства':'Тебе могут подойти')+'</h3><div id="quizJobs">'+picks.map(card).join('')+'</div><div class="tools"><button data-back>Изменить ответы</button><button data-restart>Пройти заново</button></div>';
      $('quizJobs').onclick=$('matches').onclick;
    }
    quiz.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-answer')){
        answers[step]=Number(b.dataset.answer);
        quiz.querySelectorAll('[data-answer]').forEach(x=>x.setAttribute('aria-pressed',x===b));
        $('nextQ').disabled=false;
        return;
      }
      if(b.id==='nextQ'&&answers[step]!==undefined)step++;
      else if(b.hasAttribute('data-back'))step--;
      else if(b.hasAttribute('data-restart')){step=0;answers.length=0}
      else return;
      if(step===questions.length)result();else question();
      quiz.focus({preventScroll:true});quiz.scrollIntoView();
    };
    question();
    // Browse the same registry without having to know a profession's name.
    const directory=$('directory'), area=$('area');
    for (const field of [...new Set(jobs.map(j=>j.area))].sort((a,b)=>a.localeCompare(b,'ru'))) {
      area.add(new Option(field,field));
    }
    let size=9;
    function listJobs(){
      const items=jobs.filter(j=>!area.value || area.value===j.area);
      $('total').textContent=items.length;
      $('listing').innerHTML=items.slice(0,size).map(j=>card({j,hits:[]})).join('');
      $('nextJobs').hidden=items.length<=size;
    }
    $('listing').onclick=$('matches').onclick;
    area.onchange=()=>{size=9;listJobs()};
    $('nextJobs').onclick=()=>{size+=9;listJobs()};
    listJobs();
    function openCatalog(){
      input.value='';
      input.oninput();
      area.value='';
      area.onchange();
      routes[1].click();
      input.blur();
      area.focus({preventScroll:true});
    }
    $('openCatalog').onclick=e=>{e.preventDefault();openCatalog()};
    const input=$('job'),options=$('options');
    let active=-1,found=[];
    function dismiss(){
      options.replaceChildren();active=-1;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
    }
    function choose(j){
      directory.hidden=true;input.value=j.name;dismiss();
      $('chosen').innerHTML=bio(j).replace('jobTitle','chosenTitle');
    }
    input.oninput=()=>{
      dismiss();$('chosen').replaceChildren();
      const q=clean(input.value);
      directory.hidden=!!q;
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
    if(location.hash==='#catalog')openCatalog();
  }
  fetch('assets/json/works.json?v=5').then(r=>r.json()).then(init).catch(e=>{
    $('loading').hidden=false;
    $('loading').textContent='Не удалось загрузить справочник. Обнови страницу.';
    console.error(e);
  });
})();
