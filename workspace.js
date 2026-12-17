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

const renderWorkspace=(()=>{
  // Fixed Taiwan snapshot, consistent with the demo dashboard.
  const today='2026-12-16', now=today+' 12:00:00';
  const day=86400000;
  const dateAt=offset=>new Date(Date.parse(today)+offset*day).toISOString().slice(0,10);
  const dateText=date=>date.replaceAll('-','/');
  const term=r=>dateText(r.start)+'－'+dateText(r.end);
  const slot=r=>r.start+'~'+r.end;
  function showSlot(node,r){
    const start=document.createElement('span'),end=document.createElement('span');
    start.textContent=r.start+'~';
    end.textContent=r.end;
    start.style.whiteSpace=end.style.whiteSpace='nowrap';
    node.replaceChildren(start,document.createElement('wbr'),end);
  }
  const labels={office:'辦公室',shared:'共同工作空間',meeting:'會議室'};
  const codes={office:'O',shared:'W',meeting:'C'};
  const plans={1:'一',5:'五',10:'十'};
  const nameText=r=>r.plan?r.name+'('+plans[r.plan]+')':r.name;
  const names='庭安 怡君 子晴 柏翰 哲宇 詠涵 佳穎 書瑋 明軒 宛庭 佩珊 承恩 宜蓁 彥廷 昱安 芷萱 品妤 俊傑 家豪 亦辰 雅文'.split(' ');
  const person=n=>'林張陳吳李黃王許鄭蔡劉徐周江郭謝邱洪趙'[n%19]+names[n%names.length];
  const brands='沐禾 景川 一方 宏森 立原 明澄 晴嶼 森和 覓谷 和煦 旭日 雲捷 日安 衡遠 禾境 森田 映新'.split(' ');
  const trades='設計 科技 商貿 數位 顧問 行銷 文化 工程'.split(' ');
  const streets=['新北市土城區金城路二段','台北市大同區重慶北路二段','新北市中和區中山路二段','新北市新莊區公園路','高雄市新興區復興一路','新北市板橋區文化路一段','台北市大安區忠孝東路四段','台中市北區館前路','新竹市北區西大路'];

  function demoRows(site,space,capacity,used){
    const i=Object.keys(workspaceInventory).indexOf(site);
    const prefix=['Q','CQ','ZH','XZ','KH','BQ','ZX','KB','HC'][i]+codes[space];
    const number=j=>prefix+String(j+1).padStart(3,'0');
    const meeting=space==='meeting',office=space==='office';
    const rows=[];
    // The last occupied unit is awaiting renewal after its contract end.
    for(let j=0;j<(meeting?used+3:used);j++){
      const n=i*40+j+(meeting?19:office?8:0);
      const digits=String(23783125+(n*739391)%70000000);
      const base={site,id:number(j),name:person(n),phone:'09'+digits.slice(0,2)+'-'+digits.slice(2,5)+'-'+digits.slice(5)};
      if(meeting){
        const date=dateAt(j<used?0:j-used+1);
        const hour=j<used?9+Math.floor(j/capacity)*4:13;
        const stamp=h=>date+' '+String(h).padStart(2,'0');
        const room=j<used?j%capacity:((j-used)%capacity);
        rows.push({...base,id:number(room),start:stamp(hour)+':00:00',end:stamp(hour+3)+':29:00',
          order:"MR-"+date.replaceAll("-","")+"-"+String(i*100+j+1).padStart(4,"0"),
          pin:String(100000+(n*67391+263517)%900000)});
        continue;
      }
      const plan=office?0:[1,5,10][j]||0;
      const left=j===used-1?-2-i:plan?plan-1:office?[4,11,23,62,12,27,47,75,90][j%9]:(j*7+i)%28;
      const end=dateAt(left);
      const periods=[];
      let next=new Date(dateAt(left+1));
      const months=office?12:1;
      const count=plan?1:1+(j+1)%3;
      for(let k=0;k<count;k++){
        const start=new Date(next);
        if(plan)start.setUTCDate(start.getUTCDate()-plan);
        else start.setUTCMonth(start.getUTCMonth()-months);
        periods.push({start:start.toISOString().slice(0,10),end:new Date(+next-day).toISOString().slice(0,10)});
        next=start;
      }
      const company=brands[n%brands.length]+trades[n%trades.length]+'有限公司';
      rows.push({...base,name:office?company:base.name,plan,start:periods[0].start,end,history:periods.slice(1),
        contact:person(n),principal:person(n+4),taxId:String(28045792+n*112937),
        address:streets[i]+(36+i*8)+' 號 '+(office?'3 樓 '+base.id:(j+2)+' 樓'),
        note:office?'續約前請先與聯繫人確認發票抬頭。':plan?'到店時確認使用日期及座位。':''});
    }
    return rows;
  }

  function details(r,space,siteName){
    const meeting=space==='meeting',office=space==='office';
    const noteKey=['storeasy','workspace',r.site,r.id,r.start].join(':');
    const fields=meeting?[
      ['訂單編號',r.order],['姓名',r.name],['電話',r.phone],['預約場地',siteName+' · 會議室 '+r.id],
      ['承租時段',slot(r)],['門禁密碼',r.pin]
    ]:[
      ['據點',siteName],['編號',r.id],
      ...(office?[['統編',r.taxId],['負責人',r.principal],['聯繫人',r.contact]]:
        [['方案',r.plan?plans[r.plan]+'日方案':'月租'],['聯繫人',r.contact]]),
      ['電話',r.phone],[office?'公司地址':'聯絡地址',r.address]
    ];
    openModal(labels[space]+(meeting?'預約':'承租')+'詳情 · '+r.id,`
      <div class="ws-detail">
        <section class="ar-company"><h3></h3><dl></dl></section>
        ${meeting?'':`<section><h4>租期紀錄</h4><div class="ar-terms"></div></section>
        <label>備註<textarea rows="3" maxlength="2000" placeholder="輸入聯繫或交接事項"></textarea></label>`}
      </div>`,meeting?'':`<button onclick="closeModal()">關閉</button><button class="ws-save">儲存備註</button>`);
    document.getElementById('modal-body').scrollTop=0;
    const box=document.querySelector('.ws-detail');
    box.querySelector('h3').textContent=meeting?siteName+' · '+r.id:nameText(r);
    for(const [label,value] of fields){
      const field=document.createElement('div');
      field.innerHTML='<dt></dt><dd></dd>';
      field.firstChild.textContent=label;
      field.lastChild.textContent=value;
      if(label==='承租時段')showSlot(field.lastChild,r);
      if(meeting||label.endsWith('地址'))field.className='ws-wide';
      if(label==='門禁密碼')field.lastChild.className='ws-pin';
      box.querySelector('dl').append(field);
    }
    if(meeting){
      const resend=document.createElement('button');
      resend.className='ws-resend';
      resend.textContent='重新發送';
      box.querySelector('.ws-pin').append(resend);
      const draft=document.createElement('section');
      draft.className='ws-draft';
      draft.hidden=true;
      draft.innerHTML='<h4>簡訊預覽</h4><p></p><textarea rows="5" readonly aria-label="簡訊內容"></textarea><small>示範資料，收件人留空。請在簡訊 App 確認後送出。</small><div><button>複製內容</button><a>開啟簡訊 App</a></div>';
      draft.querySelector('p').textContent='預約電話　'+r.phone;
      const message=r.name+'您好，您的會議室訂單 '+r.order+'，場地為'+siteName+' '+r.id+'，時段 '+slot(r)+'，門禁密碼 '+r.pin+'。請勿轉傳。';
      const text=draft.querySelector('textarea');
      text.value=message;
      draft.querySelector('a').href='sms:?body='+encodeURIComponent(message);
      draft.querySelector('button').onclick=async()=>{
        try{await navigator.clipboard.writeText(message);showToast('已複製簡訊內容')}
        catch{text.select();showToast('請手動複製已選取的內容')}
      };
      box.append(draft);
      resend.setAttribute('aria-expanded','false');
      resend.onclick=()=>{
        draft.hidden=!draft.hidden;
        resend.setAttribute('aria-expanded',String(!draft.hidden));
        if(!draft.hidden)draft.scrollIntoView({block:'nearest'});
      };
      return;
    }
    [r,...r.history].forEach((p,i)=>{
      const line=document.createElement('div');
      line.innerHTML='<span></span><span></span>';
      line.firstChild.textContent=i?'歷次租約':r.end<today?'已逾期':'本期租約';
      line.lastChild.textContent=term(p);
      box.querySelector('.ar-terms').append(line);
    });
    const note=box.querySelector('textarea');
    note.value=r.note;
    try{note.value=localStorage.getItem(noteKey)??r.note}catch{}
    document.querySelector('.ws-save').onclick=()=>{
      try{localStorage.setItem(noteKey,note.value.trim())}
      catch{showToast('無法儲存，請檢查瀏覽器設定');return}
      closeModal();
      showToast('備註已儲存至此瀏覽器');
    };
  }

  return function render(root,branch,sites){
    const namesBySite=new Map(sites.map(([k,b])=>[k,b.name]));
    const groups=[];
    for(const [space,label] of Object.entries(labels)){
      let total=0;
      const rows=[];
      for(const [key] of sites){
        if(branch!=='all'&&branch!==key)continue;
        const [capacity,used]=workspaceInventory[key]?.[space]||[];
        if(!capacity)continue;
        total+=capacity;
        rows.push(...demoRows(key,space,capacity,used));
      }
      if(!total)continue;
      const meeting=space==='meeting';
      rows.sort((a,b)=>meeting?a.start.localeCompare(b.start):a.end.localeCompare(b.end));
      const booked=rows.filter(r=>r.start.startsWith(today));
      const upcoming=rows.filter(r=>r.start>now);
      const active=rows.filter(r=>r.end>=today);
      const reserved=meeting?new Set([...booked,...upcoming]).size:0;
      const overdue=rows.filter(r=>r.end<today);
      const unit=space==='shared'?'席':'間';
      const summary=meeting?`今日預約 ${booked.length} 筆 · 即將到來 ${upcoming.length} 筆`:
        `共 ${total} ${unit} · 已逾期 ${overdue.length} ${unit} · 可出租 ${total-rows.length} ${unit}`;
      groups.push({space,label,reserved,total,unit,meeting,summary,booked,upcoming,active,overdue});
    }
    if(!groups.length){root.textContent='此據點未提供辦公室、共同工作空間或會議室。';return}
    const previous=root.querySelector('.ws-tabs [aria-pressed=true]')?.dataset.space;
    root.innerHTML=`<div class="ar-tabs ws-tabs">${groups.map(g=>`
      <button type="button" data-space="${g.space}">
      <span>${g.label}</span><strong><span class="ws-current">${g.meeting?'已預約':'承租中'}</span> ${g.meeting?g.reserved:g.active.length} ${g.meeting?'筆':g.unit}</strong><small>${g.summary}</small></button>`).join('')}</div>
      <section class="address-page ws-list"><div class="ar-info">
      <div class="ar-days ws-status"></div><div class="ar-days ws-days" hidden></div></div>
      <div class="site-data"><table></table></div></section>
      <p class="ar-source">虛擬資料 · 2026/12/16 12:00（台灣時間）</p>`;
    let group=groups.find(g=>g.space===previous)||groups[0],status=0,days=30;
    function buttons(selector,options,chosen,select){
      const wrap=root.querySelector(selector);
      wrap.replaceChildren();
      wrap.hidden=!options.length;
      options.forEach(([label,key])=>{
        const btn=document.createElement('button');
        btn.textContent=label;
        btn.setAttribute('aria-pressed',key===chosen);
        btn.onclick=()=>{select(key);draw()};
        wrap.append(btn);
      });
    }
    function draw(){
      const {space,meeting,active,overdue,booked,upcoming}=group;
      root.querySelectorAll('.ws-tabs button').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.space===space));
      const sets=meeting?[['今日預約',booked],['即將到來',upcoming]]:
        [['承租中',active],['即將到期',active.filter(r=>r.end<=dateAt(days))],['已逾期',overdue]];
      buttons('.ws-status',sets.map(([label,rows],i)=>[label+'（'+rows.length+'）',i]),status,v=>status=v);
      buttons('.ws-days',!meeting&&status===1?[7,15,30].map(n=>[n+' 天內',n]):[],days,v=>days=v);
      const headers=['據點','編號',space==='office'?'公司名稱':'姓名','電話',meeting?'時段':'租期'];
      const table=root.querySelector('table');
      table.replaceChildren();
      const head=table.createTHead().insertRow();
      for(const title of headers){
        const th=document.createElement('th');
        th.scope='col';
        th.textContent=title;
        head.append(th);
      }
      const body=table.createTBody();
      for(const r of sets[status][1]){
        const row=body.insertRow();
        const site=namesBySite.get(r.site);
        row.onclick=()=>details(r,space,site);
        [site,r.id,nameText(r),r.phone,meeting?slot(r):term(r)].forEach((value,i)=>{
          const cell=row.insertCell();
          cell.dataset.label=headers[i];
          if(i===2){
            const btn=document.createElement('button');
            btn.textContent=value;
            cell.append(btn);
          }else if(meeting&&i===4)showSlot(cell,r);
          else cell.textContent=value;
        });
      }
      if(!body.rows.length){
        const empty=body.insertRow().insertCell();
        empty.colSpan=headers.length;
        empty.textContent='目前沒有符合條件的紀錄';
      }
    }
    root.querySelectorAll('.ws-tabs button').forEach((btn,i)=>btn.onclick=()=>{group=groups[i];status=0;draw()});
    draw();
  };
})();
