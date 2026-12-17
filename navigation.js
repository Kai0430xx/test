document.addEventListener('DOMContentLoaded', () => {
  const el = id => document.getElementById(id);
  const menu = el('side-nav'), launch = el('nav-launch');
  const home = el('storage-page'), other = el('other-page');
  const pages = {
    lockers: {
      labels:['總櫃數','使用中','可用櫃位','維修中'],
      values:[[48,32,1],[36,25,0],[24,19,1],[30,21,0],[42,31,2],[60,43,1],[54,42,0],[36,22,1],[48,38,0]],
      metrics:([total,used,repair])=>[total,used,total-used-repair,repair]
    },
    workspace: {render:renderWorkspace},
    address: {render:renderAddress}
  };
  const sites = Object.entries(state.branches).filter(([k])=>k!=='all');
  function renderOverview(page) {
    const config=pages[page];
    if(config.render)return config.render(el("page-content"),state.branch,sites);
    const rows=sites.map(([k,b],index)=>({key:k,name:b.name,n:config.metrics(config.values[index])}))
      .filter(r=>state.branch==='all'||state.branch===r.key);
    el('page-content').innerHTML=`
      <div class="overview">${config.labels.map((label,i)=>`<div>${label}<strong>${rows.reduce((sum,r)=>sum+r.n[i],0)}</strong></div>`).join('')}</div>
      <div class="site-data"><table><thead><tr><th>據點</th>${config.labels.map(s=>`<th>${s}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r=>`<tr><td>${r.name}</td>${r.n.map(n=>`<td>${n}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="text-xs text-slate-400 mt-4">虛擬資料 · 2026/12/16</p>`;
  }
  function drawer(open) {
    menu.classList.toggle('open',open);
    launch.setAttribute('aria-expanded',String(open));
    el('nav-scrim').hidden=!open;
    if(open) el('nav-close').focus();
  }
  launch.onclick=()=>drawer(true);
  el('nav-close').onclick=el('nav-scrim').onclick=()=>{drawer(false);launch.focus()};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.classList.contains('open')) el('nav-close').click();
  });
  const filter=el('page-site');
  filter.innerHTML=el('branch-select').innerHTML;
  filter.onchange=()=>{
    handleBranchChange(filter.value,false);
    if(location.hash==='#tasks') taskBoard.mount();
    if(location.hash==='#marketing') renderMarketing();
    if (pages[location.hash.slice(1)]) renderOverview(location.hash.slice(1));
  };
  function navigate() {
    drawer(false);
    const links=[...menu.querySelectorAll('a')];
    const active=links.find(a=>a.hash===location.hash)||links[0];
    const page=active.hash.slice(1);
    if (!el('modal-backdrop').classList.contains('hidden')) closeModal();
    links.forEach(a=>a.removeAttribute('aria-current'));
    active.setAttribute('aria-current','page');
    if(pages[page]||page==='storage') menu.querySelector('details').open=true;
    home.hidden=page!=='storage';
    other.hidden=!home.hidden;
    document.title=active.textContent.trim()+(pages[page]||page==='storage'?'儀表板':'');
    el('page-title').textContent=document.title;
    filter.value=state.branch;
    if(page==='tasks') taskBoard.mount();
    else if(page==='marketing') renderMarketing();
    else if(home.hidden) renderOverview(page);
    window.scrollTo(0,0);
  }
  menu.addEventListener('click',e=>{if(e.target.closest('a'))drawer(false)});
  window.addEventListener('hashchange',navigate);
  navigate();
});

// Demo inventory by site. Omit a service when the site does not offer it.
// Each pair is [capacity, leased units or today's meeting reservations].
const workspaceInventory = {
  tucheng:   {office:[6,5], shared:[18,14], meeting:[2,3]},
  chongqing: {office:[10,8], shared:[32,26], meeting:[3,6]},
  zhonghe3:  {shared:[16,12], meeting:[1,2]},
  xinzhuang: {shared:[12,11]},
  kaohsiung: {office:[8,8], meeting:[2,4]},
  banqiao:   {office:[12,10], shared:[36,27], meeting:[3,7]},
  zhongxiao: {office:[16,13], shared:[40,35], meeting:[4,9]},
  museum:    {shared:[24,18], meeting:[2,5]},
  hsinchu:   {office:[9,7], shared:[28,23]}
};

function renderWorkspace(root,branch,sites){
  const types=[
    ['office','辦公室','間'],
    ['shared','共同工作空間','席'],
    ['meeting','會議室','間']
  ];
  const groups=[];
  for(const [key,label,unit] of types){
    const rows=[];
    let total=0,used=0;
    for(const [site,info] of sites){
      if(branch!=='all'&&branch!==site)continue;
      const [capacity,activity]=workspaceInventory[site]?.[key]||[];
      if(!capacity)continue;
      total+=capacity;
      used+=activity;
      rows.push(key==='meeting'?[info.name,capacity,activity]:[info.name,capacity,activity,capacity-activity]);
    }
    if(!rows.length)continue;
    const meeting=key==='meeting';
    const headers=meeting?['據點','會議室總數','今日預約場次']:['據點',label+'總數','已出租','可出租'];
    const summary=meeting?'今日預約 '+used+' 場':'已出租 '+used+' '+unit+' · 可出租 '+(total-used)+' '+unit;
    groups.push({key,label,unit,total,summary,headers,rows});
  }
  if(!groups.length){
    root.textContent='此據點未提供辦公室、共同工作空間或會議室。';
    return;
  }
  const active=root.querySelector('.ws-tabs [aria-pressed=true]')?.dataset.space;
  root.innerHTML=`
    <div class="ar-tabs ws-tabs">${groups.map(g=>`
      <button type="button" data-space="${g.key}">
        <span>${g.label}</span><strong>${g.total} ${g.unit}</strong><small>${g.summary}</small>
      </button>`).join('')}</div>
    <div class="ar-info"><h2 aria-live="polite"></h2></div>
    <div class="site-data"><table></table></div>
    <p class="ar-source">虛擬資料 · 2026/12/16</p>`;
  const tabs=root.querySelectorAll('.ws-tabs button');
  function show(group){
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',tab.dataset.space===group.key));
    root.querySelector('h2').textContent=group.label+'明細';
    const table=root.querySelector('table');
    table.replaceChildren();
    const head=table.createTHead().insertRow();
    for(const title of group.headers){
      const cell=document.createElement('th');
      cell.scope='col';
      cell.textContent=title;
      head.append(cell);
    }
    const body=table.createTBody();
    for(const row of group.rows){
      const tr=body.insertRow();
      group.headers.forEach((_,i)=>tr.insertCell().textContent=row[i]);
    }
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>show(groups[i]));
  show(groups.find(g=>g.key===active)||groups[0]);
}
