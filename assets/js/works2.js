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
  function init({groups,programs,professions,exams},{options:optionsByGroup,profiles:interests,additionalProfessions}) {
    // Preserve the original quiz weights and the shared works.html registry.
    const jobs=[...professions,...additionalProfessions].map(job=>{
      const profile=interests[job.id];
      // A new registry entry can appear before its interests have been reviewed.
      if(!profile)return {...job,aliases:job.alias?[job.alias]:[],subjects:{},interests:[[],[],[],[]]};
      const {subjects,qualities,conditions,goals}=profile;
      return {...job,...profile,name:job.name,interests:[Object.keys(subjects),qualities,conditions,goals]};
    }).sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    const byId=new Map(jobs.map(j=>[j.id,j]));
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
      const fields=[['Полезные предметы',j.interests[0]],['Чем заниматься',j.activityText],['Условия работы',j.work_conditions],['Где работать',j.employer_types],['Также ищут',j.aliases]].filter(([,v])=>v?.length);
      const related=(j.related||[]).map(id=>byId.get(id)).filter(Boolean);
      const note=j.programNote?'<p>'+esc(j.programNote)+'</p>':'';
      const links=related.length?'<div class="related"><b>Похожие профессии</b> '+related.map(r=>'<button type="button" data-related="'+r.id+'">'+esc(r.name)+'</button>').join(' ')+'</div>':'';
      return '<small>'+esc(j.area)+'</small><h2 id="jobTitle">'+esc(j.name)+'</h2><p>'+esc(j.description)+'</p><dl>'+fields.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(Array.isArray(v)?v.join(', '):v)+'</dd></div>').join('')+'</dl>'+links+'<h3>Программы ПГНИУ</h3>'+note+Object.entries(j.programs).sort((a,b)=>b[1]-a[1]).map(([id])=>{
        const p=profiles.get(id);
        return '<a class="study" href="'+link(id)+'"><span><small>'+esc(p.code+' · '+p.level+' · '+p.faculty)+'</small>'+esc(name(p)) +entrance(p)+'</span><b aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#out"/></svg></b></a>';
      }).join('');
    }
    const selected=new Set();
    let limit=9;
    $('filters').innerHTML=groups.map((label,i)=>'<div><h3>'+esc(label)+'</h3>'+optionsByGroup[i].map(t=>'<button aria-pressed="false">'+esc(t)+'</button>').join('')+'</div>').join('');
    // Keep the detail button and the explanation independently operable.
    let tipId=0;
    function card({j,hits}){
      const main='<button class="job-card" data-job="'+j.id+'"><small>'+esc(j.area)+'</small><strong>'+esc(j.name)+' <svg class="icon" aria-hidden="true"><use href="#out"/></svg></strong><span>'+esc(j.description)+'</span><small>Подробнее</small></button>';
      if(!hits.length)return main;
      const id='match-tip-'+(++tipId);
      return '<div class="explained-card">'+main+
        '<div class="match-info"><button type="button" class="why" aria-label="Почему подходит профессия «'+esc(j.name)+'»" aria-expanded="false" aria-describedby="'+id+'" aria-controls="'+id+'">?</button>'+
        '<div hidden role="tooltip" class="match-tip" id="'+id+'"><strong>Что совпало</strong><ul>'+
        hits.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></div></div></div>';
    }

    let openInfo=null;
    function hideInfo(){
      if(!openInfo)return;
      openInfo.querySelector('button').setAttribute('aria-expanded','false');
      openInfo.querySelector('.match-tip').hidden=true;
      openInfo=null;
    }
    function showInfo(info){
      if(openInfo===info)return;
      hideInfo();
      openInfo=info;
      const button=info.querySelector('button');
      const tip=info.querySelector('.match-tip');
      button.setAttribute('aria-expanded','true');
      tip.hidden=false;
      const rect=button.getBoundingClientRect();
      const below=innerHeight-rect.bottom;
      const down=rect.top<tip.scrollHeight+24 && below>rect.top;
      tip.classList.toggle('below',down);
      tip.style.maxHeight=Math.max(80,(down?below:rect.top)-18)+'px';
    }
    // Use delegation because the cards are rebuilt after each selection.
    const workspace=document.querySelector('.workspace');
    workspace.addEventListener('pointerover',e=>{
      const info=e.target.closest('.match-info');
      if(info && e.pointerType==='mouse')showInfo(info);
    });
    workspace.addEventListener('pointerout',e=>{
      if(openInfo && e.pointerType==='mouse' && openInfo.contains(e.target) && !openInfo.contains(e.relatedTarget))hideInfo();
    });
    workspace.addEventListener('focusin',e=>{
      if(e.target.matches('.why:focus-visible'))showInfo(e.target.parentElement);
    });
    workspace.addEventListener('focusout',e=>{
      if(openInfo && openInfo.contains(e.target) && !openInfo.contains(e.relatedTarget))hideInfo();
    });
    document.addEventListener('click',e=>{
      const button=e.target.closest('.why');
      if(button){
        if(openInfo===button.parentElement && e.pointerType==='touch')hideInfo();
        else showInfo(button.parentElement);
      }else if(!openInfo?.contains(e.target))hideInfo();
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape')hideInfo()});

    function rankProfessions(filters){
      const candidates=[];
      for(const j of jobs){
        const matched=j.interests.map((tags,i)=>tags.filter(t=>filters[i].includes(t)));
        // A selected subject is the only mandatory group. Every subset of
        // selected subjects is considered through its intersection with this job.
        if(filters[0].length && !matched[0].length)continue;
        const hits=matched.flat();
        if(!hits.length)continue;
        const weights=matched[0].map(t=>j.subjects[t]).sort((a,b)=>b-a);
        // Give the strongest pair most of the credit. Further subjects add
        // smaller bonuses, as do subjects that only support this profession.
        const subjectFit=weights.reduce((sum,w,i)=>{
          const factor=i===0?1:i===1?0.72:0.36/(i-1);
          return sum+w*factor*(i>0 && w<75?0.55:1);
        },0);
        // Credit each represented group, then individual matches within it.
        // Broad choices in one group should not drown out the other groups.
        const preferenceFit=matched.slice(1).reduce((sum,group,i)=>{
          if(!group.length)return sum;
          const tags=j.interests[i+1];
          const relevance=group.reduce((n,t)=>n+1/(1+tags.indexOf(t)*0.2),0);
          return sum+18+24*relevance/Math.sqrt(filters[i+1].length);
        },0);
        candidates.push({j,hits,exact:hits.length===selected.size,score:subjectFit+preferenceFit});
      }
      // If combinations exist, omit isolated hits. For sparse selections
      // retain the best available single matches instead of an empty screen.
      const minHits=candidates.some(c=>c.hits.length>=2)?2:1;
      const ranked=candidates.filter(c=>c.hits.length>=minHits)
        .sort((a,b)=>Number(b.exact)-Number(a.exact)||b.score-a.score||b.hits.length-a.hits.length||a.j.name.localeCompare(b.j.name,'ru'));
      // Compare with the best available combination, not a fixed number of
      // required groups. Keep each chosen subject's best combination in play.
      const best=Math.max(0,...ranked.map(c=>c.score));
      const alternatives=new Set(filters[0].map(t=>ranked.find(c=>c.hits.includes(t))));
      return ranked.filter(c=>c.exact || c.score>=best*0.72 || alternatives.has(c));
    }
    const minimum=Number($('selectionProgress').getAttribute('aria-valuemax'));
    function show(){
      hideInfo();
      const n=selected.size, left=Math.max(0,minimum-n), ready=!left;
      $('selectedCount').textContent='Выбрано '+n+(ready?'':' из '+minimum);
      $('remaining').textContent=ready?'Подбор готов':n?'Ещё '+left:'';
      $('selectionProgress').setAttribute('aria-valuenow',Math.min(n,minimum));
      $('selectionProgress').style.setProperty('--fraction',Math.min(n/minimum,1));
      $('clearTags').disabled=!n;
      $('interestResults').hidden=$('jump').hidden=!ready;
      if(!ready){
        $('count').textContent='';
        $('matches').replaceChildren();
        $('more').hidden=true;
        return;
      }
      const filters=optionsByGroup.map(group=>group.filter(t=>selected.has(t)));
      const ranked=rankProfessions(filters);
      $('count').textContent='Подходящие профессии · '+ranked.length;
      $('jump').textContent='К профессиям · '+ranked.length+' ↓';
      $('more').hidden=ranked.length<=limit;
      $('matches').innerHTML=ranked.slice(0,limit).map(card).join('');
    }
    function syncFilters(){
      $('filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',selected.has(b.textContent)));
      limit=9;
      show();
    }
    $('filters').onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const tag=b.textContent;
      if(!selected.delete(tag))selected.add(tag);
      syncFilters();
    };
    $('clearTags').onclick=()=>{selected.clear();syncFilters()};
    $('more').onclick=()=>{limit+=9;show()};
    $('jump').onclick=()=>{$('count').focus({preventScroll:true});$('count').scrollIntoView()};
    show();
    const modal=$('detail');
    $('matches').onclick=e=>{
      const j=jobs.find(x=>x.id===e.target.closest('button')?.dataset.job);
      if(!j)return;
      $('bio').innerHTML=bio(j);
      modal.showModal();modal.scrollTop=0;
    };
    for(const box of [$('bio'),$('chosen')]){
      box.onclick=e=>{
        const next=byId.get(e.target.closest('[data-related]')?.dataset.related);
        if(!next)return;
        if(box===$('bio')){
          box.innerHTML=bio(next);
          modal.scrollTop=0;
          $('closeJob').focus({preventScroll:true});
        }else{
          choose(next);
          input.focus({preventScroll:true});
          input.scrollIntoView({block:'center'});
        }
      };
    }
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
    // Index each name separately, so a query never straddles two aliases.
    const normalize=s=>clean(s).normalize('NFKC').replace(/[^a-zа-я0-9]+/g,' ').trim();
    const compact=s=>s.replaceAll(' ','');
    const index=jobs.map(j=>({j,names:[j.name,...j.aliases,...(j.terms||[])].map(label=>{
      const key=normalize(label);
      return {key,label,short:compact(key)};
    })}));
    function search(query){
      const short=compact(query),words=query.split(' ');
      const matches=[];
      for(const {j,names} of index){
        let best;
        for(const [i,name] of names.entries()){
          const rank=name.short===short?0:name.short.startsWith(short)?1:
            name.key.includes(' '+query)?2:name.short.includes(short)?3:
            words.length>1&&words.every(w=>name.key.includes(w))?4:5;
          if(rank===5)continue;
          const score=rank*2+Number(i>0);
          if(!best||score<best.score)best={j,score,via:i?name.label:''};
        }
        if(best)matches.push(best);
      }
      return matches.sort((a,b)=>a.score-b.score||a.j.name.localeCompare(b.j.name,'ru'));
    }
    input.oninput=()=>{
      dismiss();$('chosen').replaceChildren();
      const q=normalize(input.value);
      directory.hidden=!!q;
      if(!q)return;
      const items=search(q);
      found=items.map(x=>x.j);
      if(!items.length){$('chosen').textContent='Такой профессии пока нет. Попробуй другое название.';return}
      // Shared aliases such as «репортёр» must leave the choice to the reader.
      if(items[0].score<2 && items[0].score!==items[1]?.score){
        const typed=input.value;choose(found[0]);input.value=typed;
        if(items.length===1)return;
      }
      options.innerHTML=items.map(({j,via},i)=>'<button role="option" tabindex="-1" id="opt'+i+'" data-i="'+i+'">'+esc(j.name)+(via?' <small> · '+esc(via)+'</small>':'')+'</button>').join('');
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
  Promise.all(['works.json?v=5','works2-interests.json?v=1'].map(async file=>{
    const response=await fetch('assets/json/'+file);
    if(!response.ok)throw Error('Не удалось загрузить '+file);
    return response.json();
  })).then(data=>init(...data)).catch(e=>{
    $('loading').hidden=false;
    $('loading').textContent='Не удалось загрузить справочник. Обнови страницу.';
    console.error(e);
  });
})();
