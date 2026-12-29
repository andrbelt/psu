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
    // The test uses the same profession profiles and program cards as the directory.
    const quiz=$('way3');
    async function loadQuiz(){
      try{
        const response=await fetch('assets/json/works2-quiz.json?v=1');
        if(!response.ok)throw Error('Не удалось загрузить вопросы');
        setupQuiz(await response.json());
      }catch(error){
        console.error(error);
        quiz.innerHTML='<p>Вопросы не загрузились.</p><div class="tools"><button>Попробовать ещё раз</button></div>';
        quiz.querySelector('button').onclick=loadQuiz;
      }
    }
    loadQuiz();
    function setupQuiz({questions,sections,areas}){
      const total=questions.length;
      const blockSize=total/sections.length;
      // Use option references, so editing early choices cannot silently
      // switch a follow-up answer when its position in the list changes.
      const answers=questions.map(()=>new Set());
      let step=0;
      function optionsFor(q){
        return q.options || q.revisit.flatMap(i=>questions[i].options.filter(o=>answers[i].has(o)));
      }
      function question(){
        const q=questions[step], selected=answers[step];
        const section=Math.floor(step/blockSize);
        const multiple=q.max>1;
        const prompt=multiple?(q.max===2?'Выбери один или два варианта':'Выбери от 1 до 3 вариантов'):'Выбери один вариант';
        const options=optionsFor(q);
        quiz.innerHTML=`
          <div class="quizBox">
            <div class="quiz-top"><b>${section+1} / ${sections.length} · ${esc(sections[section])}</b><small>Вопрос ${step+1} из ${total}</small></div>
            <div class="quiz-progress" role="progressbar" aria-label="Пройдено вопросов" aria-valuemin="0" aria-valuemax="${total}">
              ${sections.map(()=>'<div><i></i></div>').join('')}
            </div>
            <h2 tabindex="-1" id="quiz-prompt">${esc(q.prompt)}</h2>
            <p class="quiz-hint" id="quiz-hint">${prompt}<span id="quiz-state" role="status"></span></p>
            <div class="answers" role="group" aria-labelledby="quiz-prompt" aria-describedby="quiz-hint">
              ${options.map((o,i)=>`<label class="quiz-answer"><input name="quiz-choice" data-answer="${i}" type="${multiple?'checkbox':'radio'}" ${selected.has(o)?'checked':''}><span>${esc(o.text)}</span></label>`).join('')}
            </div>
            <div class="tools quiz-nav">
              ${step?'<button data-back>← Назад</button>':''}
              <button id="nextQ" disabled>${step===total-1?'Мой портрет':'Дальше →'}</button>
            </div>
            <aside>Выбирай то, что хочется попробовать, даже если ты пока этого не умеешь. Ответы остаются на этой странице.</aside>
          </div>`;
        function refresh(){
          const full=selected.size===q.max;
          for(const input of quiz.querySelectorAll('input')){
            input.disabled=multiple && full && !input.checked;
          }
          $('quiz-state').textContent=!multiple?'':full?'Для замены сними отметку':'Отмечено '+selected.size;
          $('nextQ').disabled=!selected.size;
          const done=step+Number(selected.size>0);
          quiz.querySelector('.quiz-progress').setAttribute('aria-valuenow',done);
          quiz.querySelectorAll('.quiz-progress i').forEach((el,k)=>{
            el.style.width=100*Math.min(1,Math.max(0,done/blockSize-k))+'%';
          });
        }
        quiz.querySelector('.answers').onchange=e=>{
          const input=e.target, option=options[Number(input.dataset.answer)];
          if(!multiple)selected.clear();
          if(input.checked)selected.add(option);
          else selected.delete(option);
          // Drop a final choice only if it was actually withdrawn.
          if(questions[total-1].revisit.includes(step)){
            const valid=optionsFor(questions[total-1]);
            for(const o of answers[total-1])if(!valid.includes(o))answers[total-1].delete(o);
          }
          refresh();
        };
        refresh();
      }

      function analyze(){
        const profile=areas.map((area,id)=>({...area,id,points:0,examples:[]}));
        const signals=new Map(),frequency=new Map();
        answers.forEach((picks,i)=>{
          // One budget per question. A work setting can suit many careers,
          // so the last section contributes less to the area than to the tags.
          const followUp=!!questions[i].revisit;
          const weight=(followUp?1.5:1)/picks.size;
          const evidence=new Set();
          for(const o of picks){
            const area=profile[o.area];
            // The last screen reuses earlier choices. It refines the
            // profession ranking without counting the same area twice.
            if(!followUp){
              area.points+=weight*(i>=2*blockSize?0.5:1);
              area.examples.push({text:o.text,weight});
            }
            for(const tag of o.tags){
              signals.set(tag,(signals.get(tag)||0)+weight);
              if(!followUp)evidence.add(tag);
            }
          }
          // Repeating a project in the final question is not independent evidence.
          for(const tag of evidence)frequency.set(tag,(frequency.get(tag)||0)+1);
        });
        const strongest=Math.max(...profile.map(a=>a.points));
        const leaders=profile.filter(a=>a.points>=strongest*0.72)
          .sort((a,b)=>b.points-a.points);
        const qualities=optionsByGroup[1].filter(t=>frequency.get(t)>=2)
          .sort((a,b)=>signals.get(b)-signals.get(a)).slice(0,4);
        const preferences=optionsByGroup.map(group=>{
          const peak=Math.max(0,...group.map(t=>signals.get(t)||0));
          return new Map(group.filter(t=>signals.has(t)).map(t=>[t,signals.get(t)/peak]));
        });
        // Use the two strongest signals from each group to avoid favouring
        // occupations merely because their records have more tags.
        const ranked=jobs.map(j=>{
          const area=profile[j.quizArea];
          const hits=[];
          const fit=j.interests.map((tags,k)=>{
            const matches=tags.filter(t=>preferences[k].has(t)).map(t=>({
              t,value:preferences[k].get(t)*(k===0?j.subjects[t]/100:1)
            })).sort((a,b)=>b.value-a.value).slice(0,2);
            hits.push(...matches.map(m=>m.t));
            return (matches[0]?.value||0)+0.4*(matches[1]?.value||0);
          });
          const score=48*area.points/strongest+24*fit[0]+9*fit[1]+7*fit[2]+10*fit[3];
          return {j,hits,score};
        }).filter(c=>c.hits.length && profile[c.j.quizArea].points>0)
          .sort((a,b)=>b.score-a.score||a.j.name.localeCompare(b.j.name,'ru'));
        // Represent close interests even if a single popular area dominates.
        const picks=new Set();
        for(const area of leaders){
          const best=ranked.find(c=>c.j.quizArea===area.id);
          if(best)picks.add(best);
        }
        for(const c of ranked){
          if(picks.size>=6)break;
          picks.add(c);
        }
        return {leaders,qualities,picks:[...picks].sort((a,b)=>b.score-a.score)};
      }
      function result(){
        const {leaders,qualities,picks}=analyze();
        const project=[...answers[total-1]][0];
        const broad=leaders.length>2;
        const focus=broad?leaders.find(a=>a.id===project.area)||leaders[0]:leaders[0];
        const preferences=answers.flatMap(a=>[...a]).filter(o=>o.summary);
        const examples=leaders.slice(0,2).map(area=>{
          const sample=area.examples.slice().sort((a,b)=>b.weight-a.weight)
            .find(e=>e.text!==project.text)||area.examples[0];
          return `<div><h3>${esc(area.title)}</h3><p>${esc(area.description)}</p><small>Твой выбор</small><div>${esc(sample.text)}</div></div>`;
        }).join('');
        quiz.innerHTML=`
          <div class="quizBox portrait">
            <small>Тест завершён · ${total} из ${total}</small>
            <h2 tabindex="-1">Твой портрет</h2>
            ${broad?`<p>Сразу несколько направлений набрали близкие результаты. Сравни, какие задачи в них тебе интереснее всего.</p><div class="traits">${leaders.map(a=>'<span>'+esc(a.title)+'</span>').join('')}</div>`:'<div class="quiz-leaders">'+examples+'</div>'}
            <div class="quiz-traits">
              ${qualities.length?'<b>Какие качества повторяются в твоих ответах</b><div class="traits">'+qualities.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>':''}
              <b>Что тебе важно в работе</b>
              <ul>${preferences.map(o=>'<li>'+esc(o.summary)+'</li>').join('')}</ul>
            </div>
            <div class="quiz-practice"><b>Твой проект на месяц</b><p>${esc(project.text)}</p>
            <b>Ещё одна идея для пробы · ${esc(focus.title)}</b><p>${esc(focus.practice)}</p></div>
            <aside>Результат отражает твои сегодняшние интересы. Тест помогает выбрать, с какими профессиями познакомиться. Он не измеряет способности и не заменяет психологическую диагностику.</aside>
          </div>
          <h3>Профессии, которые стоит изучить</h3>
          <p>Открой карточку, чтобы посмотреть программы ПГНИУ. Нажми на «?», чтобы узнать, что совпало с твоими ответами.</p>
          <div id="quizJobs">${picks.map(card).join('')}</div>
          <div class="tools"><button data-back>← Назад</button><button data-edit>Изменить ответы</button><button data-restart>Пройти заново</button></div>`;
        $('quizJobs').onclick=$('matches').onclick;
      }
      quiz.onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        if(b.id==='nextQ' && answers[step]?.size)step++;
        else if(b.hasAttribute('data-back'))step--;
        else if(b.hasAttribute('data-edit'))step=0;
        else if(b.hasAttribute('data-restart')){step=0;answers.forEach(a=>a.clear())}
        else return;
        hideInfo();
        if(step===total)result();else question();
        quiz.querySelector('h2').focus({preventScroll:true});
        quiz.scrollIntoView();
      };
      question();
    }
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
