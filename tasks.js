const taskBoard = (() => {
  const el=id=>document.getElementById(id);
  const column=t=>t.completed?'已完成':t.category;
  let list=false;

  function fields(create=false){
    return `<div class="task-fields">
      ${create && state.branch==='all'?'<label>據點<select id="task-site"></select></label>':''}
      ${create?'':'<label>分類<select id="edit-todo-cat">'+todoOptions+'</select></label>'}
      <label>負責人<input id="task-owner" placeholder="尚未指派" maxlength="30" list="task-people"></label>
      <datalist id="task-people"></datalist>
      <label>截止日期<input id="task-date" type="date"></label>
      <label>循環<select id="task-repeat"><option value="">不重複</option><option>每天</option><option value="工作日">每週一至週五</option><option>每週</option><option>每月</option></select></label>
      <label id="task-end-label">循環結束日（含當日，選填）<input type="date" id="task-end"></label>
      <small id="task-rule"></small>
      <label>優先順序<select id="task-priority"><option>一般</option><option>優先</option></select></label>
      <label id="task-stage-label">工作進度<select id="task-stage"><option>待處理</option><option>進行中</option></select></label>
    </div>`;
  }

  function fill(t){
    el('modal-body').scrollTop=0;
    if(el('task-site')) for(const [key,b] of Object.entries(state.branches)){
      if(key!=='all') el('task-site').add(new Option(b.name,key));
    }
    for(const name of new Set(state.todos.map(row=>row.owner).filter(Boolean))){
      el('task-people').append(new Option(name,name));
    }
    if(el('edit-todo-cat'))el('edit-todo-cat').value=t.category;
    el('task-owner').value=t.owner||'';
    const date=el('task-date'),repeat=el('task-repeat'),end=el('task-end');
    date.value=t.id ? (t.due||'') : (location.hash==='#tasks'?schedule.selected:schedule.today());
    repeat.value=t.repeat||'';
    end.value=t.until||'';
    date.disabled=repeat.disabled=!!t.origin;
    function rule(){
      const active=!!repeat.value;
      date.required=active;
      end.min=date.value;
      el('task-end-label').hidden=!active;
      el('task-rule').hidden=!active;
      const hint=t.origin?'本次進度和備註獨立儲存。修改循環結束日會套用整個系列。要更改頻率，請回到 '+schedule.find(t.origin).due+' 的首筆任務。':'截止日期為首次執行日，循環結束日留空表示持續重複。';
      el('task-rule').textContent=hint+(repeat.value==='每月'?' 當月沒有對應日期時，排在該月最後一天。':'');
    }
    date.oninput=repeat.onchange=rule;
    rule();
    el('task-priority').value=t.priority||'一般';
    el('task-stage').selectedIndex=t.started?1:0;
    el('task-stage-label').hidden=!!t.completed;
  }

  function read(){
    const date=el('task-date'),repeat=el('task-repeat').value,end=el('task-end');
    date.setCustomValidity(repeat==='工作日' && date.value && new Date(date.value).getUTCDay()%6===0?'首次執行日請選週一至週五':'');
    if(!date.reportValidity()||(repeat&&!end.reportValidity()))return null;
    if(location.hash==='#tasks')schedule.select(date.value);
    return {category:(el('edit-todo-cat')||el('new-todo-cat')).value,repeat,until:repeat?end.value:'',modified:true,owner:el('task-owner').value.trim(),due:el('task-date').value,
      priority:el('task-priority').value,started:el('task-stage').selectedIndex===1};
  }

  function add(category){
    openAddTodoModal();
    el('new-todo-cat').value=category||el('tb-cat').value||todoCategories[0];
    if(el('tb-urgent').checked)el('task-priority').value='優先';
    el('new-todo-text').focus();
  }

  function mount(){
    el('page-content').innerHTML=`<section id="task-board">
      <div class="tb-tools">
        <div class="tb-switch"><button aria-label="看板"><svg viewBox="0 0 18 18"><path d="M2 3h5v12H2zM11 3h5v8h-5z"/></svg>看板</button>
        <button aria-label="清單"><svg viewBox="0 0 18 18"><path d="M1 4h2m2 0h12M1 9h2m2 0h12M1 14h2m2 0h12"/></svg>清單</button></div>
        <input type="search" id="tb-query" aria-label="搜尋排程" placeholder="搜尋任務、負責人或備註">
        <select id="tb-cat" aria-label="篩選分類"><option value="">全部分類</option>${todoOptions}</select>
        <label><input type="checkbox" id="tb-urgent"> 只看優先</label>
        <button class="tb-add">＋ 新增任務</button>
      </div>
      <div class="sc-calendar"></div>
      <div class="tb-summary"><span></span><progress></progress></div>
      <div class="tb-columns"></div>
    </section>`;
    el('task-board').querySelectorAll('.tb-switch button').forEach((btn,i)=>{
      btn.onclick=()=>{list=!!i;refresh()};
    });
    el('task-board').querySelector('.tb-add').onclick=()=>add();
    for(const id of ['tb-query','tb-cat','tb-urgent'])el(id).oninput=()=>refresh();
    refresh();
  }

  function move(t,target){
    if(target===column(t))return;
    t.completed=target==='已完成';
    if(!t.completed)t.category=target;
    t.modified=true;
    schedule.remember(t);
    if(!saveTodoChanges())showToast('無法儲存，請確認瀏覽器設定');
    setTodoFilter(target);
    refresh();
  }

  function card(t){
    const node=document.createElement('article');
    node.draggable=true;
    node.className='tb-card';
    node.innerHTML=`<input type="checkbox" aria-label="完成任務">
      <button class="tb-body"><b></b><span class="tb-note"></span>
        <span class="tb-meta"><span class="tb-tag"></span><span class="tb-priority">優先</span><time></time></span>
        <span class="tb-person"><i></i><span></span><small></small></span>
      </button>`;
    const get=q=>node.querySelector(q);
    get('input').checked=t.completed;
    get('input').setAttribute('aria-label',(t.completed?'取消完成 ':'完成 ')+t.text);
    get('input').onchange=()=>move(t,t.completed?t.category:'已完成');
    get('button').onclick=()=>openTodoDetail(t.id);
    get('b').textContent=t.text;
    get('.tb-note').textContent=t.managerNote||'';
    get('.tb-tag').textContent=t.completed?t.category:t.started?'進行中':'待處理';
    get('.tb-tag').dataset.cat=t.category;
    get('.tb-priority').hidden=t.priority!=='優先';
    get('time').textContent=(t.due?t.due.replaceAll('-','/'):'')+(t.repeat?'　↻ '+t.repeat:'');
    get('i').textContent=t.owner?.[0]||'＋';
    get('.tb-person span').textContent=t.owner||'尚未指派';
    get('small').textContent=state.branches[t.branchKey].name;
    node.ondragstart=e=>{
      e.dataTransfer.setData('application/x-storeasy-task',t.id);
      e.dataTransfer.effectAllowed='move';
      node.classList.add('dragging');
    };
    node.ondragend=()=>node.classList.remove('dragging');
    return node;
  }

  function refresh(reset=false){
    const board=el('task-board');
    if(!board||location.hash!=='#tasks')return;
    const query=el('tb-query'),cat=el('tb-cat'),urgent=el('tb-urgent');
    if(reset){query.value=cat.value='';urgent.checked=false}
    const term=query.value.trim().toLowerCase();
    const matches=t=>(!cat.value||cat.value===t.category)
      &&(!urgent.checked||t.priority==='優先')
      &&[t.text,t.owner,t.managerNote,t.detail,state.branches[t.branchKey].name].join(' ').toLowerCase().includes(term);
    schedule.calendar(board.querySelector('.sc-calendar'),state.todos,refresh,move,add,matches);
    const rows=state.todos.map(t=>schedule.current(t,schedule.selected)).filter(matches);
    const done=rows.filter(t=>t.completed).length;
    board.querySelector('.tb-summary span').textContent=`全部任務 ${rows.length} 項　·　已完成 ${done} 項`;
    const meter=board.querySelector('progress');
    meter.max=rows.length||1;meter.value=done;
    board.classList.toggle('as-list',list);
    board.querySelectorAll('.tb-switch button').forEach((btn,i)=>btn.setAttribute('aria-pressed',list===!!i));
    const columns=board.querySelector('.tb-columns');
    columns.replaceChildren();
    todoColumns.forEach(label=>{
      const group=rows.filter(t=>column(t)===label);
      const col=document.createElement('section');
      col.innerHTML=`<h2>${label}<span>${group.length}</span></h2>`;
      if(label!=='已完成'){
        const plus=document.createElement('button');
        plus.textContent='＋';
        plus.title='新增'+label+'任務';
        plus.onclick=()=>add(label);
        col.firstChild.append(plus);
      }
      for(const t of group)col.append(card(t));
      if(!group.length){
        const empty=document.createElement('p');
        empty.textContent='目前沒有'+label+'的任務';
        col.append(empty);
      }
      col.ondragover=e=>{
        if(!e.dataTransfer.types.includes('application/x-storeasy-task'))return;
        e.preventDefault();col.classList.add('over');
      };
      col.ondragleave=e=>{if(!col.contains(e.relatedTarget))col.classList.remove('over')};
      col.ondrop=e=>{
        e.preventDefault();col.classList.remove('over');
        const id=e.dataTransfer.getData('application/x-storeasy-task');
        const t=rows.find(row=>row.id===id);
        if(t)move(t,label);
      };
      columns.append(col);
    });
  }
  return {mount,fields,fill,read,refresh};
})();
