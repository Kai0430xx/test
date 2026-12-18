window.referrals=(()=>{
  const $=id=>document.getElementById(id);
  const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const key='storeasy.referrals.v1';
  const api=document.querySelector('meta[name="referrals-api"]')?.content;
  const sites=Object.keys(state.branches).filter(k=>k!=='all');
  const store=k=>state.branches[k]?.name;
  const sources=['官網','0800','LINE@'];
  const types=['迷你倉庫','辦公室','共同工作空間','會議室','借址登記'];
  const statuses=['待聯繫','追蹤中','已完成'];
  const cities=['新北市','台北市','新北市','新北市','高雄市','新北市','台北市','台中市','新竹市'];
  const time=(ms=Date.now())=>new Date(ms+28800000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','/');
  function route(r){
    const site=r.branch||sites.find(k=>store(k)===r.visitSite);
    if(!sites.includes(site))throw Error('Unknown site');
    return {...r,branch:site};
  }
  function demo(){
    const needs=['換季衣物、露營裝備','兩人獨立辦公室','平日彈性座位','六人會議，需投影設備','公司設立與信件轉寄','裝潢期間暫放家具','電商庫存及包材'];
    const people=['林雅婷','黃冠霖','陳怡君','吳家豪','許庭瑋','張欣妤','徐柏勳','葉佩珊','周心瑜','李哲宇','楊詠晴','洪佳蓉','江宗翰'];
    return sites.flatMap((site,i)=>Array.from({length:i?3+i%4:7},(_,j)=>{
      const n=i*7+j, source=sources[[0,1,0,2,0,0,2][(j+i)%7]];
      const requested=(j+i)%7;
      const roomKey=['','office','shared','meeting'][requested];
      const category=roomKey&&!workspaceInventory[site]?.[roomKey]?5:requested;
      const type=types[category]||types[0],web=source==='官網';
      const status=j===0||j===2?0:j===1||j===3?1:2;
      const at=time(Date.now()-(n*13+21+j*600)*60000);
      const note=['下午方便接聽，希望週末參觀。','想先確認費用及最短租期。','請優先使用 LINE 聯絡。','需要開立統編發票。'][(i+j)%4];
      const items=needs[category],when=['月底前','下個月初','本週五下午','下週三上午'][(i+j)%4];
      return route({id:'demo-'+n,source,type,status,at,items,when,note,
        name:people[n%people.length],phone:'09'+String(12340862+n*831721),
        logs:status?[{at,text:status===1?'已提供報價，明天下午再確認需求。':'已回覆並確認客人無其他問題。'}]:[],
        ...(web?{visitSite:store(site),city:cities[i],email:'visitor'+(31+n)+'@example.com',line:'guest_'+(524+n),
          visit:j%2?'線上導覽':'現場接待參觀',size:type===types[0]?(j?'100～200 才':'100 才以下（約半坪，可放 15 個大紙箱）'):'',
          budget:['1,001～2,000','5,001～10,000','2,001～3,000'][n%3],extra:j===0&&type===types[0]?'借址登記':'無'}:{branch:site})});
    }));
  }
  let rows=[],filter='未完成',failure=false,revision=0;
  const scoped=()=>rows.filter(r=>state.branch==='all'||state.branch===r.branch);
  function badge(){
    const el=$('ref-count'),count=scoped().filter(r=>r.status!==2).length;
    el.hidden=!count;
    el.textContent=count||'';
    el.title='未完成 '+count+' 筆';
  }
  async function request(method,record){
    const url=new URL(api,location.origin);
    if(url.origin!==location.origin)throw Error();
    const response=await fetch(url,{method,redirect:'error',cache:'no-store',...(record?{headers:{'Content-Type':'application/json'},body:JSON.stringify(record)}:{})});
    if(!response.ok)throw Error();
    return response.json();
  }
  async function sync(){
    const token=++revision;
    try{
      const result=api?await request('GET'):JSON.parse(localStorage.getItem(key))||demo();
      if(token!==revision)return;
      rows=result.map(route);
      failure=false;
    }catch{failure=true}
    badge();draw();
  }
  const options=(arr,chosen)=>arr.map(v=>`<option ${chosen===v?'selected':''}>${esc(v)}</option>`).join('');
  function mount(){
    filter='未完成';
    $('page-content').innerHTML=`<section id="ref-page">
      <div class="ref-tools"><div id="ref-tabs"></div><button class="ref-primary" id="ref-new">＋ 新增詢問</button></div>
      <div class="ref-tools ref-filters">
        <select id="ref-source" aria-label="詢問來源">${options(['全部來源',...sources])}</select>
        <select id="ref-type" aria-label="需求類別">${options(['全部類別','CWS',...types])}</select>
        <input id="ref-search" type="search" placeholder="搜尋姓名、電話或需求" aria-label="搜尋姓名、電話或需求">
        <span id="ref-total"></span>
      </div><div id="ref-list"></div></section>`;
    $('ref-new').onclick=()=>edit();
    for(const id of ['ref-search','ref-source','ref-type'])$(id).oninput=draw;
    draw();
  }
  function draw(){
    if(location.hash!=='#referrals'||!$('ref-list'))return;
    const source=$('ref-source'),type=$('ref-type'),q=$('ref-search').value.trim().toLowerCase().replaceAll('-','');
    const base=scoped().filter(r=>(!source.selectedIndex||r.source===source.value)&&
      (!type.selectedIndex||(type.value==='CWS'?types.slice(1,4).includes(r.type):r.type===type.value))&&
      [r.name,r.phone,r.items,r.note,r.line].join(' ').toLowerCase().replaceAll('-','').includes(q));
    const subset=k=>base.filter(r=>k==='全部'||(k==='未完成'?r.status!==2:statuses[r.status]===k));
    const tabs=['未完成',...statuses,'全部'];
    $('ref-tabs').innerHTML=tabs.map(k=>`<button aria-pressed="${k===filter}">${k} <b>${subset(k).length}</b></button>`).join('');
    $('ref-tabs').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{filter=tabs[i];draw()});
    const list=subset(filter).sort((a,b)=>a.status-b.status||b.at.localeCompare(a.at));
    $('ref-total').textContent=failure?'資料讀取失敗，請重新整理':'共 '+list.length+' 筆';
    $('ref-list').innerHTML=`<div class="ref-row ref-head"><span>詢問時間</span><span>據點／來源</span><span>客戶／電話</span><span>需求摘要</span><span>處理狀態</span></div>`+
      (list.length?list.map(r=>`<button class="ref-row"><span>${esc(r.at.slice(0,10))}<small>${esc(r.at.slice(11))}</small></span>
        <span>${esc(store(r.branch))}<small class="ref-channel">${r.source==='官網'?'官網 · 線上詢問':esc(r.source)}</small></span>
        <span><b>${esc(r.name)}</b><small>${esc(r.phone)}</small></span>
        <span>${esc(r.type)}<small>${esc(r.items||r.note||r.when||'—')}</small></span>
        <span><em class="rf${Number(r.status)}">${statuses[r.status]}</em></span></button>`).join(''):'<p class="ref-empty">目前沒有符合條件的詢問</p>');
    $('ref-list').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>edit(list[i]));
  }
  function edit(r){
    const site=r?.branch||state.branch;
    const fields=r?[['聯絡電話',r.phone],['電子信箱',r.email],['LINE ID',r.line],['詢問時間',r.at],
      ['參觀城市',r.city],['參觀據點',r.visitSite],['參觀方式',r.visit],['倉位尺寸',r.size],['預算評估',r.budget],
      ['其他需求',r.extra],['存放物品／需求',r.items],['預計需要時間',r.when],[r.source==='官網'?'客戶補充說明':'客服備註',r.note]]:[];
    openModal(r?'詢問詳情 · '+r.name:'新增客服詢問',`
      <form class="ref-form" id="ref-form">
        ${r?`<h3>${esc(r.source)}　·　${esc(r.type)}</h3>
          <dl>${fields.filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:
          `<label>詢問來源<select name="source">${options(sources.slice(1))}</select></label>
          <label>需求類別<select name="type">${options(types)}</select></label>
          <label>姓名<input required name="name" maxlength="60" pattern=".*[^ ].*"></label>
          <label>電話<input type="tel" name="phone" required maxlength="30" pattern=".*[0-9].*"></label>
          <label>存放物品／需求<input name="items" placeholder="例如家具、文件或辦公人數"></label>
          <label>預計需要時間<input name="when" placeholder="例如下週五下午"></label>
          <label class="ref-wide">備註<textarea name="note" rows="3"></textarea></label>`}
        <label>指派據點<select name="branch" required><option value="">選擇據點</option>${sites.map(k=>`<option value="${k}" ${site===k?'selected':''}>${esc(store(k))}</option>`).join('')}</select></label>
        ${r?`<label>處理狀態<select name="status">${options(statuses,statuses[r.status])}</select></label>
        <label class="ref-wide">新增追蹤紀錄<textarea name="log" placeholder="聯繫結果、下次回電時間或結案原因"></textarea></label>
        ${(r.logs||[]).map(l=>`<p class="ref-wide"><small>${esc(l.at)}</small>${esc(l.text)}</p>`).join('')}`:''}
        <span class="ref-wide" role="alert"></span>
      </form>`,`<button onclick="closeModal()">取消</button><button class="ref-primary" form="ref-form">${r?'儲存變更':'新增並指派'}</button>`);
    $('modal-body').scrollTop=0;
    const form=$('ref-form');
    form.onsubmit=async e=>{
      e.preventDefault();
      const f=Object.fromEntries(new FormData(form)),at=time();
      const data=r?{...r,branch:f.branch,status:statuses.indexOf(f.status),logs:[...(r.logs||[])]}:
        {...f,id:crypto.randomUUID(),at,status:0,logs:[]};
      if(f.log?.trim())data.logs.unshift({at,text:f.log.trim()});
      const btn=e.submitter;
      if(btn)btn.disabled=true;
      try{
        if(failure||r&&rows.find(x=>x.id===r.id)?.version!==r.version)throw Error();
        data.version=(data.version||0)+1;
        const saved=api?route(await request(r?'PUT':'POST',data)):data;
        const next=[saved,...rows.filter(x=>x.id!==saved.id)];
        if(!api)localStorage.setItem(key,JSON.stringify(next));
        revision++;
        rows=next;
        if(form.isConnected)closeModal();
        badge();draw();
        showToast((r?'已更新 · ':'已指派至 ')+store(saved.branch));
      }catch{
        form.querySelector('[role=alert]').textContent='儲存失敗，請確認連線及資料是否已更新，再重新開啟。';
        if(btn)btn.disabled=false;
      }
    };
  }
  window.addEventListener('storage',e=>{if(!api&&e.key===key)sync()});
  if(api)setInterval(sync,30000);
  sync();
  return {badge,mount};
})();
