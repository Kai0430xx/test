document.addEventListener('DOMContentLoaded', () => {
  const el = id => document.getElementById(id);
  const menu = el('side-nav'), launch = el('nav-launch');
  const home = el('storage-page'), other = el('other-page');
  const panel = el('todo-list-container').parentElement;
  const original = panel.parentElement;
  const pages = {
    lockers: {
      labels:['總櫃數','使用中','可用櫃位','維修中'],
      values:[[48,32,1],[36,25,0],[24,19,1],[30,21,0],[42,31,2],[60,43,1],[54,42,0],[36,22,1],[48,38,0]],
      metrics:([total,used,repair])=>[total,used,total-used-repair,repair]
    },
    workspace: {
      labels:['工作席位','已出租','可租席位','今日會議室預約'],
      values:[[18,14,3],[32,26,6],[16,12,2],[12,11,2],[20,15,4],[36,27,7],[40,35,9],[24,18,5],[28,23,6]],
      metrics:([total,used,booked])=>[total,used,total-used,booked]
    },
    address: {
      labels:['有效合約','本月新增','待補件','30 天內到期'],
      values:[[21,2,1,3],[47,4,2,6],[19,1,0,2],[14,2,1,1],[31,3,1,5],[56,6,2,7],[72,5,3,9],[38,4,1,4],[41,3,0,6]],
      metrics:row=>row
    }
  };
  const sites = Object.entries(state.branches).filter(([k])=>k!=='all');
  function renderOverview(page) {
    const config=pages[page];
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
    if(panel.parentElement!==original) original.append(panel);
    home.hidden=page!=='storage';
    other.hidden=!home.hidden;
    document.title=active.textContent.trim()+(pages[page]||page==='storage'?'儀表板':'');
    el('page-title').textContent=document.title;
    filter.value=state.branch;
    if(page==='tasks') {
      el('page-content').replaceChildren(panel);
      panel.querySelector('h2').textContent='排程清單';
    } else {
      panel.querySelector('h2').textContent='代辦排程';
      if(page==='marketing') renderMarketing();
      else if(home.hidden) renderOverview(page);
    }
    window.scrollTo(0,0);
  }
  menu.addEventListener('click',e=>{if(e.target.closest('a'))drawer(false)});
  window.addEventListener('hashchange',navigate);
  navigate();
});
