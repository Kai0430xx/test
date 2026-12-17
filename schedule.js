// All task dates are local calendar days. Use UTC arithmetic to avoid DST shifts.
const schedule=(()=>{
  const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
  let selected=today();
  const iso=d=>d.toISOString().slice(0,10);
  const first=date=>new Date(date.slice(0,7)+'-01T00:00:00Z');
  const weekday=['日','一','二','三','四','五','六'];
  const series=t=>t.repeat && t.due;
  function occurs(t,date){
    if(date===t.due)return true;
    if(!series(t)||date<t.due||(t.until&&date>t.until))return false;
    const day=new Date(date);
    switch(t.repeat){
      case '每天':return true;
      case '工作日':return day.getUTCDay()%6!==0;
      case '每週':return day.getUTCDay()===new Date(t.due).getUTCDay();
      case '每月':{
        const last=new Date(day);
        last.setUTCMonth(last.getUTCMonth()+1,0);
        return day.getUTCDate()===Math.min(Number(t.due.slice(-2)),last.getUTCDate());
      }
      default:return false;
    }
  }
  // Only persist overrides. An open-ended series never needs a generated end date.
  function occurrence(t,date){
    if(t.due===date)return t;
    const override=t.instances?.[date];
    return {...t,id:t.id+'@'+date,origin:t.id,due:date,started:false,completed:false,
      managerNote:'',...override,category:todoCategories.includes(override?.category)?override.category:t.category};
  }
  function onDate(rows,date){
    return rows.filter(t=>occurs(t,date)).map(t=>occurrence(t,date));
  }
  function find(id){
    const [key,date]=id.split('@');
    const t=state.todos.find(t=>t.id===key);
    return t&&date?occurrence(t,date):t;
  }
  function remember(t){
    if(!t.origin)return;
    const parent=find(t.origin);
    parent.modified=true;
    parent.until=t.until;
    parent.instances??={};
    const {completed,started,managerNote,owner,priority,category}=t;
    parent.instances[t.due]={completed,started,managerNote,owner,priority,category};
  }
  function current(t,date=today()){
    if(!series(t)||date<=t.due)return t;
    const d=new Date(date);
    for(let i=0;i<=31;i++,d.setUTCDate(d.getUTCDate()+1)){
      if(occurs(t,iso(d)))return occurrence(t,iso(d));
    }
    const last=new Date(t.until||t.due);
    for(let i=0;i<=31;i++,last.setUTCDate(last.getUTCDate()-1)){
      if(occurs(t,iso(last)))return occurrence(t,iso(last));
    }
    return t;
  }
  function calendar(root,rows,refresh,move,add,filter){
    const start=first(selected),month=start.getUTCMonth(),now=today();
    const selectedDate=new Date(selected);
    root.innerHTML=`<section class="sc-month">
      <div class="sc-head"><h2>${start.getUTCFullYear()} 年 ${month+1} 月</h2>
      <button aria-label="上個月">‹</button><button>今天</button><button aria-label="下個月">›</button></div>
      <div class="sc-key">數字為待完成項目　✓ 已全數完成</div><div class="sc-grid">${weekday.map(w=>'<span>'+w+'</span>').join('')}</div>
      </section><section class="sc-agenda"><div class="sc-head">
      <h2>${month+1} 月 ${selectedDate.getUTCDate()} 日（${weekday[selectedDate.getUTCDay()]}）</h2>
      <button>＋ 新增任務</button></div><div class="sc-items"></div></section>`;
    function choose(day){selected=day;refresh()}
    root.querySelectorAll('.sc-month button').forEach((button,i)=>{
      button.onclick=()=>{
        const target=first(selected);
        target.setUTCMonth(month+i-1);
        choose(i===1?now:iso(target));
      };
    });
    const grid=root.querySelector('.sc-grid'),items=root.querySelector('.sc-items');
    root.querySelector('.sc-agenda button').onclick=()=>add();
    for(let i=0;i<start.getUTCDay();i++)grid.append(document.createElement('div'));
    const d=new Date(start);
    for(;d.getUTCMonth()===month;d.setUTCDate(d.getUTCDate()+1)){
      const date=iso(d);
      const matches=onDate(rows,date).filter(filter);
      const left=matches.filter(t=>!t.completed).length;
      const btn=document.createElement('button');
      btn.dataset.date=date;
      btn.setAttribute('aria-label',date+'，共 '+matches.length+' 項，待完成 '+left+' 項');
      btn.setAttribute('aria-pressed',date===selected);
      if(date===now)btn.setAttribute('aria-current','date');
      btn.textContent=d.getUTCDate();
      if(matches.length){
        const count=document.createElement('small');
        count.textContent=left||'✓';
        count.className=left?'':'done';
        btn.append(count);
        btn.title=matches.map(t=>t.text).join('\n');
      }
      btn.onclick=()=>choose(date);
      grid.append(btn);
      if(date!==selected)continue;
      items.previousElementSibling.querySelector('h2').append(' · '+matches.length+' 項');
      matches.sort((a,b)=>a.completed-b.completed||a.text.localeCompare(b.text,'zh-TW',{numeric:true}));
      for(const t of matches){
        const row=document.createElement('div');
        row.innerHTML='<input type="checkbox"><button><b></b><small></small></button>';
        const input=row.firstChild;
        input.checked=t.completed;
        input.setAttribute('aria-label',(t.completed?'取消完成 ':'完成 ')+t.text);
        input.onchange=()=>move(t,t.completed?t.category:'已完成');
        row.lastChild.onclick=()=>openTodoDetail(t.id);
        row.querySelector('b').textContent=t.text;
        row.querySelector('small').textContent=[t.category,t.completed?'已完成':t.started?'進行中':'待處理',t.owner||'尚未指派',t.repeat?'↻ '+t.repeat:'',t.priority==='優先'?'優先':'',state.branch==='all'?state.branches[t.branchKey].name:''].filter(Boolean).join(' · ');
        items.append(row);
      }
      if(!matches.length)items.innerHTML='<p>這天沒有符合條件的任務</p>';
    }
  }
  return {calendar,onDate,current,remember,find,today,get selected(){return selected},select(date){if(date)selected=date}};
})();
