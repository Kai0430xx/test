const taskBoard = (() => {
  const el=id=>document.getElementById(id);
  const labels=['待處理','進行中','已完成'];
  const stage=t=>t.completed?2:t.started?1:0;
  let list=false;

  function fields(create=false){
    return `<div class="task-fields">
      ${create && state.branch==='all'?'<label>據點<select id="task-site"></select></label>':''}
      <label>負責人<input id="task-owner" placeholder="尚未指派" maxlength="30" list="task-people"></label>
      <datalist id="task-people"></datalist>
      <label>截止日期<input id="task-date" type="date"></label>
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
    el('task-owner').value=t.owner||'';
    el('task-date').value=t.due||'';
    el('task-priority').value=t.priority||'一般';
    el('task-stage').selectedIndex=t.started?1:0;
    el('task-stage-label').hidden=!!t.completed;
  }

  function read(){
    return {modified:true,owner:el('task-owner').value.trim(),due:el('task-date').value,
      priority:el('task-priority').value,started:el('task-stage').selectedIndex===1};
  }

  function add(column=0){
    openAddTodoModal(column===1);
    if(el('tb-cat').value)el('new-todo-cat').value=el('tb-cat').value;
    if(el('tb-urgent').checked)el('task-priority').value='優先';
    el('new-todo-text').focus();
  }

  function mount(){
    el('page-content').innerHTML=`<section id="task-board">
      <div class="tb-tools">
        <div class="tb-switch"><button aria-label="看板"><svg viewBox="0 0 18 18"><path d="M2 3h5v12H2zM11 3h5v8h-5z"/></svg>看板</button>
        <button aria-label="清單"><svg viewBox="0 0 18 18"><path d="M1 4h2m2 0h12M1 9h2m2 0h12M1 14h2m2 0h12"/></svg>清單</button></div>
        <input type="search" id="tb-query" aria-label="搜尋排程" placeholder="搜尋任務、負責人或備註">
        <select id="tb-cat" aria-label="篩選分類"><option value="">全部分類</option><option>預約</option><option>日常</option><option>其他</option></select>
        <label><input type="checkbox" id="tb-urgent"> 只看優先</label>
        <button class="tb-add">＋ 新增任務</button>
      </div>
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

  function move(t,index){
    if(index===stage(t))return;
    if(index!==2)t.started=index===1;
    t.completed=index===2;
    t.modified=true;
    if(!saveTodoChanges())showToast('無法儲存，請確認瀏覽器設定');
    renderTodos();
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
    get('input').onchange=()=>move(t,t.completed?Number(!!t.started):2);
    get('button').onclick=()=>openTodoDetail(t.id);
    get('b').textContent=t.text;
    get('.tb-note').textContent=t.managerNote||'';
    get('.tb-tag').textContent=t.category;
    get('.tb-tag').dataset.cat=t.category;
    get('.tb-priority').hidden=t.priority!=='優先';
    get('time').textContent=t.due?t.due.replaceAll('-','/'):'';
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
    const rows=state.todos.filter(t=>(!cat.value||cat.value===t.category)
      &&(!urgent.checked||t.priority==='優先')
      &&[t.text,t.owner,t.managerNote,t.detail,state.branches[t.branchKey].name].join(' ').toLowerCase().includes(term));
    const done=rows.filter(t=>t.completed).length;
    board.querySelector('.tb-summary span').textContent=`共 ${rows.length} 項任務　·　已完成 ${done} 項`;
    const meter=board.querySelector('progress');
    meter.max=rows.length||1;meter.value=done;
    board.classList.toggle('as-list',list);
    board.querySelectorAll('.tb-switch button').forEach((btn,i)=>btn.setAttribute('aria-pressed',list===!!i));
    const columns=board.querySelector('.tb-columns');
    columns.replaceChildren();
    labels.forEach((label,i)=>{
      const group=rows.filter(t=>stage(t)===i);
      const col=document.createElement('section');
      col.innerHTML=`<h2>${label}<span>${group.length}</span></h2>`;
      if(i<2){
        const plus=document.createElement('button');
        plus.textContent='＋';
        plus.title='新增'+label+'任務';
        plus.onclick=()=>add(i);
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
        if(t)move(t,i);
      };
      columns.append(col);
    });
  }
  return {mount,fields,fill,read,refresh};
})();
