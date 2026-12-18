document.addEventListener('DOMContentLoaded', () => {
  const el = id => document.getElementById(id);
  const menu = el('side-nav'), launch = el('nav-launch');
  const home = el('storage-page'), other = el('other-page');
  const pages = {
    lockers: {render:lockerPanel.render},
    workspace: {render:renderWorkspace},
    address: {render:renderAddress}
  };
  const sites = Object.entries(state.branches).filter(([k])=>k!=='all');
  function renderOverview(page) {
    pages[page].render(el('page-content'),state.branch,sites);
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

  filter.onchange=()=>{
    if(location.hash==='#lockers'){
      lockerPanel.selectSite(filter.value);
      renderOverview('lockers');
      return;
    }
    handleBranchChange(filter.value,false);
    if(location.hash==='#tasks') taskBoard.mount();
    if(location.hash==='#referrals') referrals.mount();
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
    document.title=page==='referrals'?'客服轉介':active.textContent.trim()+(pages[page]||page==='storage'?'儀表板':'');
    el('page-title').textContent=document.title;
    if(page==='lockers')lockerPanel.setup(filter);
    else {
      filter.innerHTML=el('branch-select').innerHTML;
      filter.value=state.branch;
    }
    if(page==='tasks') taskBoard.mount();
    else if(page==='referrals') referrals.mount();
    else if(page==='marketing') renderMarketing();
    else if(home.hidden) renderOverview(page);
    window.scrollTo(0,0);
  }
  menu.addEventListener('click',e=>{if(e.target.closest('a'))drawer(false)});
  window.addEventListener('hashchange',navigate);
  navigate();
});
