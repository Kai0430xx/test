const lockerPanel=(()=>{
  // Station inventories are independent of the storage branches.
  const stations=[
    ['南港北流場',['1F-A'],['18','66','28','81','02'],72,32],
    ['台北小巨蛋場',['冰上樂園2F','9號出入口'],['12','16'],36,25],
    ['桂林萬家福場',['2F-1','5F-1'],['14','20'],24,19],
    ['新莊民安場',['B1'],['29'],30,21],
    ['台北車站場',['B1-1','B3-1'],['43','105','14'],60,43],
    ['桃園經國場',['1F'],['07'],42,31],
    ['南港車站場',['B1AF'],['42'],54,42],
    ['耕莘專校場',['1F'],['22'],36,22],
    ['台南民生場',['1F'],['03','05'],48,38],
    ['台北京站場',['1F'],['18'],36,24],
    ['峨眉停車場',['1F-C'],['47'],48,28]
  ];
  const now=Date.UTC(2026,11,17,17);
  const hour=3600000, day=24*hour;
  const stamp=time=>new Date(time).toISOString().slice(0,19).replaceAll('-','/').replace('T',' ');
  const cash=n=>'NT$ '+n.toLocaleString('zh-TW');
  const names='雅雯 冠宇 承翰 心妤 惠婷 子晴 宇翔 佳穎 詠安 柏廷 家豪 宜庭 書瑋 佩珊 明哲 奕辰 欣怡 俊傑 筱涵 品蓁 立群 宥辰 思涵'.split(' ');
  const surname='陳林黃張李王吳劉蔡楊許鄭謝洪郭邱曾廖賴周徐';
  const headings=['櫃位資訊 / 訂單編號','姓名','電話','開始時間','結束時間','訂單合計'];
  let site='',tab=0,status=1;
  const ranges=new Map();
  const today=Math.floor(now/day)*day;
  function setup(select){
    select.replaceChildren(new Option('全部場站',''));
    for(const [name] of stations)select.add(new Option(name,name));
    select.value=site;
  }

  // Each chain is one continuous rental, with separately accounted deposits.
  const orderId=(start,n)=>'t.'+Math.floor(start/1000)+'.'+(1232281919+n*791953);
  function demo(){
    const chains=[];
    stations.forEach(([place,zones,first,capacity,used],i)=>{
      const numbers=Array.from({length:capacity},(_,n)=>String(n+1).padStart(2,'0'));
      const codes=first.concat(numbers.filter(n=>!first.includes(n)));
      for(let j=0;j<used;j++){
        const n=chains.length;
        const digits=String(12043125+(n*791953)%85000000);
        const location=[place,zones[j%zones.length],codes[j]].join(',');
        const name=surname[n%surname.length]+names[n%names.length];
        const phone='09'+digits.slice(0,2)+'-'+digits.slice(2,5)+'-'+digits.slice(5);
        const short=j%5<3;
        const late=(j===5&&i%3!==1)||(j===8+i%2*5&&i%4!==3);
        const plan=short?(j%3===2?'時租':'日租'):['月租','季租','半年租','年租'][j%4];
        const orders=[];
        function order(kind,start,end,amount,deposit=0,returned=0){
          orders.push({id:orderId(start,n*3+orders.length),kind,start,end,amount,deposit,returned});
        }
        const rent=600+100*(n%4);
        let start,end,amount;
        if(short){
          const duration=plan==='時租'?2*hour:day;
          start=now-(j===0?9+i:j===1?10+i:28+(n*17)%79)*60000;
          if(late)start=now-duration-(i+2)*hour;
          end=start+duration;
          amount=plan==='時租'?60:180;
        }else{
          const months={月租:1,季租:3,半年租:6,年租:12}[plan];
          const remaining=late?-3:[3,10,21,26,6,12,20][(j+i)%7]+(months>1?30*((i+j)%3):0);
          const finish=new Date(now+remaining*day);
          end=Date.UTC(finish.getUTCFullYear(),finish.getUTCMonth(),finish.getUTCDate(),23,59,59);
          const begin=new Date(end+1000);
          begin.setUTCMonth(begin.getUTCMonth()-months);
          start=+begin;
          amount=rent*months;
        }
        const fromLong=short&&((j===0&&i%3===0)||(j===5&&i%4===0)||j===10);
        const carried=!short&&j%2===1;
        if(fromLong||carried){
          const previous=new Date(start);
          previous.setUTCMonth(previous.getUTCMonth()-1);
          order('月租',+previous,start-1000,rent,1000,j===10?1000:0);
        }else if(j%4!==2){
          order('日租',start-day,start,180);
        }
        order(plan,start,end,amount,!short&&!carried?1000:0);
        if(late)orders.at(-1).lateFee=short?30+i*10:150;
        chains.push({place,location,name,phone,orders,last:orders.at(-1),short});
      }
    });
    // Completed rentals no longer occupy a locker.
    stations.forEach(([place,zones,first,capacity],i)=>{
      const end=now-(i+1)*day-1000;
      const start=new Date(end+1000);
      start.setUTCMonth(start.getUTCMonth()-1);
      const last={id:orderId(+start,3000+i),kind:'月租',start:+start,end,amount:800,deposit:1000,returned:i%3===2?1000:0};
      chains.push({place,location:[place,zones[0],first.includes(String(capacity))?capacity-1:capacity].join(','),name:surname[i]+names[12+i],
        phone:'0936-257-'+(521+i*31),orders:[last],last,closed:true,closedAt:end-(19+i*7)*60000+16000});
      const finish=end-hour*(i+1);
      const begin=finish-(i%2?day:2*hour);
      const shortOrder={id:orderId(begin,4000+i),kind:i%2?'日租':'時租',start:begin,end:finish,amount:i%2?180:60,deposit:0,returned:0};
      const history=[shortOrder];
      if(i%3!==2){
        const previous=new Date(begin);
        previous.setUTCMonth(previous.getUTCMonth()-1);
        history.unshift({id:orderId(+previous,5000+i),kind:'月租',start:+previous,end:begin-1000,amount:800,deposit:1000,returned:i%4===3?1000:0});
      }
      chains.push({place,location:[place,zones[0],capacity-2].join(','),name:surname[i+3]+names[i],
        phone:'0981-736-'+(132+i*53),orders:history,last:shortOrder,short:true,closed:true,closedAt:finish-(6+i*2)*60000+32000});
    });
    // One returning customer has a past rental at another station.
    const past=chains.find(r=>r.closed&&r.short&&r.place===stations[1][0]);
    const current=chains[2];
    past.name=current.name;
    past.phone=current.phone;
    const customers=new Map();
    chains.forEach((r,n)=>{
      if(!customers.has(r.phone))customers.set(r.phone,customers.size+1);
      r.customerId=customers.get(r.phone);
      r.orders.forEach((o,i)=>{
        const kiosk=['時租','日租'].includes(o.kind)&&r!==current&&r!==past&&(n*7+i*3)%10<4;
        o.channel=kiosk?'機台租':'App 租';
        if(kiosk)o.pin=String(100000+((n*3+i)*7919+382741)%900000);
      });
    });
    return chains;
  }
  const data=demo();
  // Evaluate every rental before narrowing the list by station, term or date.
  const firstApp=new Map();
  for(const {customerId,orders} of data){
    for(const order of orders){
      if(order.channel!=='App 租')continue;
      const first=firstApp.get(customerId);
      if(!first||order.start<first.start)firstApp.set(customerId,order);
    }
  }
  for(const first of firstApp.values())first.discount=50;

  const refundEligible=r=>r.closed&&Number.isFinite(r.closedAt)&&r.closedAt>=r.last.start&&r.orders.some(o=>o.deposit>0);
  function refreshDeposit(r){
    r.balance=r.orders.reduce((sum,o)=>sum+o.deposit-o.returned,0);
    r.warning=(r.short||r.closed)&&r.balance>0;
  }
  const storageKey=id=>'locker-refund:'+id;
  const checkoutKey=r=>'locker-checkout:'+r.last.id;
  const demoStart=Date.now();
  for(const r of data){
    try{
      const saved=Number(localStorage.getItem(checkoutKey(r)));
      if(saved>=r.last.start&&Number.isFinite(saved)){
        r.closed=true;
        r.closedAt=saved;
      }
    }catch{}
    for(const o of r.orders.filter(o=>o.deposit)){
      try{
        const saved=localStorage.getItem(storageKey(o.id));
        if(saved!==null)o.returned=saved==='1'?o.deposit:0;
      }catch{}
    }
    refreshDeposit(r);
  }

  const checkout=r=>'退租時間 '+stamp(r.closedAt);

  const orderTotal=o=>o.amount-(o.discount||0)+o.deposit+(o.lateFee||0);
  function charges(o){
    return `<dl class="lk-charges">
      <dt>租金</dt><dd>${cash(o.amount)}</dd>
      ${o.discount?`<dt class="lk-saving">App 首租折扣</dt><dd class="lk-saving">−${cash(o.discount)}</dd>`:''}
      ${o.deposit?`<dt>押金（${o.returned?'已退':'未退'}）</dt><dd>${cash(o.deposit)}</dd>`:''}
      ${o.lateFee?`<dt>滯納金</dt><dd>${cash(o.lateFee)}</dd>`:''}
      <dt>訂單合計</dt><dd>${cash(orderTotal(o))}</dd>
    </dl>`;
  }

  function camera(r,refresh){
    openModal('快存櫃監視器',`
      <div class="lk-feed">
        <strong id="camera-name"></strong>
        <p>模擬監視器畫面　<time id="camera-time"></time></p>
        <canvas role="img" id="camera-view" width="960" height="420"></canvas>
        <p>${r.closed?'此訂單已退租，請先核對櫃位目前的使用狀態。':'請確認櫃號及現場狀況。'}</p>
        <button id="lk-open">開櫃</button>
        <p role="status" id="lk-result"></p>
      </div>`, '<button class="lk-refund" id="lk-back">返回訂單</button>');
    document.getElementById('modal-body').scrollTop=0;
    startCameraPreview({site:stations.findIndex(([name])=>name===r.place),location:r.location,unit:r.location.split(',').at(-1)});
    document.getElementById('lk-back').onclick=()=>detail(r,refresh);
    document.getElementById('lk-open').onclick=()=>{
      document.getElementById('lk-result').textContent=document.getElementById('camera-time').textContent+'　已模擬開櫃 · '+r.location;
    };
  }

  const refundApi=document.querySelector('meta[name="locker-refund-api"]')?.content;
  function localUrl(path){
    const url=new URL(path,location.href);
    if(url.origin!==location.origin||!path.startsWith('/'))throw Error('Invalid refund URL');
    return url;
  }

  async function readForm(r){
    const ids=r.orders.map(o=>o.id);
    if(refundApi){
      const url=localUrl(refundApi);
      ids.forEach(id=>url.searchParams.append('order',id));
      const res=await fetch(url,{cache:'no-store',redirect:'error'});
      if(!res.ok)throw Error('Refund lookup failed');
      const form=await res.json();
      if(form===null)return null;
      if(!ids.includes(form.orderId)||typeof form.accountNo!=='string'||!form.accountNo)throw Error('Invalid response');
      if(form.bankImage)form.bankImage=localUrl(form.bankImage).href;
      return form;
    }
    const index=data.indexOf(r);
    if(!r.closed||r.closedAt>=now||stations.findIndex(([place])=>place===r.place)%3===1)return null;
    return {accountName:r.name,accountNo:String(801000000000+index*3791),
      orderId:r.last.id,bankCode:'013',branchName:'國泰世華銀行 敦南分行',
      submittedAt:stamp(r.closedAt),bankImage:r.place==='南港北流場'||index%3!==1,
      note:'請匯至本人帳戶，退款後請以簡訊通知。'};
  }

  async function loadForm(box,r){
    const status=box.querySelector('[role=status]');
    const button=(label,action)=>{
      const btn=document.createElement('button');
      btn.className='lk-refund';
      btn.textContent=label;
      btn.onclick=action;
      box.append(btn);
      return btn;
    };
    let item;
    try{item=await readForm(r)}
    catch{
      status.textContent='無法讀取退款資料，請稍後重試。';
      button('重新查詢',()=>{box.lastChild.remove();status.textContent='查詢中…';loadForm(box,r)});
      return;
    }
    if(!box.isConnected)return;
    if(!item){status.textContent='客人尚未填寫退款資料';return}
    status.textContent='已填寫　'+(item.submittedAt||'');
    const line=text=>{
      const p=document.createElement('p');
      p.textContent=text;
      box.append(p);
      return p;
    };
    line('填表訂單　'+item.orderId);
    line('戶名　'+item.accountName);
    line('銀行　'+item.bankCode+' '+item.branchName);
    const account=line('帳號　'+maskAccountNumber(item.accountNo));
    if(item.note)line('備註　'+item.note);
    let visible=false;
    const toggle=button('顯示帳號',()=>{
      visible=!visible;
      account.textContent='帳號　'+(visible?item.accountNo:maskAccountNumber(item.accountNo));
      toggle.textContent=visible?'隱藏帳號':'顯示帳號';
    });
    function previewBank(){
      box.querySelector('#refund-preview')?.remove();
      const photo={...item,unit:r.location};
      if(!refundApi)delete photo.bankImage;
      box.insertAdjacentHTML('beforeend',refundPreview(photo,true,'帳戶影本'));
      loadRefundPhoto(photo,true);
    }
    if(item.bankImage)button('查看帳戶影本',previewBank);
    else line('未提供帳戶影本');
  }

  function detail(r,refresh){
    const source=r.orders.filter(o=>o.deposit>o.returned);
    const alert=r.warning&&r.short?'長租轉短租 · 請核對押金':r.balance?(r.closed?'押金尚未退還':'押金保管中'):'';
    openModal('快存櫃訂單詳情',`
      <div class="lk-detail">
        <div class="ar-company"><h3>${r.name}　${r.phone}</h3><p>${r.location}</p></div>
        ${alert?`<div class="lk-balance ${r.warning?'warn':''}"><b>${alert}　${cash(r.balance)}</b>
          <p>押金訂單編號　${source.map(o=>o.id).join('、')}</p>
          ${r.warning&&r.short?'<p>末筆短租未另收押金。請核對退櫃及退款紀錄，避免漏退或重複退款。</p>':''}</div>`:''}
        ${refundEligible(r)?`<section id="lk-form"><h4>Google 雲端退款資料</h4><p class="lk-checkout">${checkout(r)}</p><p role="status">查詢中…</p></section>`:''}
        <h4>本次訂單與歷次租期</h4>
        ${[...r.orders].reverse().map((o,i)=>`<section>
          <div><b>${i?'歷史':'本次'} · ${o.kind}</b><span class="lk-channel">${o.channel}</span><span>訂單編號　${o.id}</span></div>
          ${o.pin?`<p>開櫃密碼　<b class="lk-pin">${o.pin}</b></p>`:''}
          <p>${stamp(o.start)} ～ ${stamp(o.end)}</p>
          ${!i&&r.closed?`<p class="lk-checkout">${checkout(r)}</p>`:''}
          ${charges(o)}
          ${o.deposit&&refundEligible(r)?`<button class="lk-refund" data-order="${o.id}">${o.returned?'改標為未退':'標記為已退'}</button>`:''}
        </section>`).join('')}
      </div>`, `${r.closed?'':'<button id="lk-close-rental">標退</button>'}<button id="lk-camera">開櫃</button>`);
    document.getElementById('lk-camera').onclick=()=>camera(r,refresh);
    if(!r.closed)document.getElementById('lk-close-rental').onclick=()=>{
      if(!confirm('確認將 '+r.name+' 的 '+r.location+' 標記為已退租？'+(r.balance?'押金需另行核對，標退不會自動退款。':'')))return;
      const time=now+(Date.now()-demoStart);
      try{localStorage.setItem(checkoutKey(r),String(time))}
      catch{window.alert('退租紀錄無法儲存，請確認瀏覽器允許本機儲存。');return}
      r.closed=true;
      r.closedAt=time;
      refreshDeposit(r);
      refresh();
      detail(r,refresh);
    };
    const body=document.getElementById('modal-body');
    body.scrollTop=0;
    const form=body.querySelector('#lk-form');
    if(form)loadForm(form,r);
    for(const btn of body.querySelectorAll('.lk-refund')){
      btn.onclick=()=>{
        const o=r.orders.find(o=>o.id===btn.dataset.order);
        const returned=!o.returned;
        if(!confirm('確認將 '+o.id+' 的押金 '+cash(o.deposit)+' 標記為「'+(returned?'已退':'未退')+'」？僅更新紀錄，不會執行付款。'))return;
        try{localStorage.setItem(storageKey(o.id),returned?'1':'0')}
        catch{window.alert('無法儲存，請確認瀏覽器允許本機儲存。');return}
        o.returned=returned?o.deposit:0;
        refreshDeposit(r);
        refresh();
        const top=body.scrollTop;
        detail(r,refresh);
        body.scrollTop=top;
      };
    }
  }

  function render(root,search=''){
    const records=data.filter(r=>!site||r.place===site);
    const rows=records.filter(r=>!r.closed);
    const departures=records.filter(refundEligible);
    const pending=departures.filter(r=>r.warning).length;
    if(tab===2&&!pending&&status===1)status=0;
    const inventory=stations.filter(([name])=>!site||name===site);
    const total=inventory.reduce((s,a)=>s+a[3],0);
    const groups=[records.filter(r=>r.short),records.filter(r=>!r.short),departures];
    const summary=[
      ['短租',groups[0].length+' 筆','時租 · 日租'],
      ['長租',groups[1].length+' 筆','月租 · 季租 · 半年租 · 年租'],
      ['退租清單(長租)',departures.length+' 筆','']
    ];
    root.innerHTML=`<section class="address-page lk">
      <div class="lk-stock">總櫃數 <b>${total}</b>　 使用中 <b>${rows.length}</b>　 可用櫃位 <b>${total-rows.length}</b></div>
      <div class="ar-tabs">${summary.map(([title,count,hint],i)=>{
        const card=`<button class="lk-tab"><span>${title}</span><strong>${count}</strong><small>${hint}</small></button>`;
        return i===2?`<div class="lk-exits">${card}${pending?`<button class="lk-check">待核對 ${pending} 筆</button>`:''}</div>`:card;
      }).join('')}</div>
      <div class="ar-info"><div class="ar-days lk-status"></div>
      <div class="lk-period">
        <label><span></span> <select aria-label="時間篩選"></select></label>
        <div hidden><input type="date" aria-label="起始日期"> 至 <input type="date" aria-label="結束日期"></div>
        <output></output>
      </div>
        <input type="search" placeholder="搜尋櫃位、姓名、電話或訂單編號" aria-label="搜尋快存櫃訂單"></div>
      <div class="site-data"><table><thead><tr>${headings.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
      <p class="ar-source">虛擬資料 · ${stamp(now)}（台灣時間）</p></section>`;
    const tabs=root.querySelectorAll('.lk-tab');
    const check=root.querySelector('.lk-check');
    if(check)check.onclick=()=>{tab=2;status=1;ranges.delete('2待核對');input.value='';draw()};
    const input=root.querySelector('input[type=search]');
    input.value=search;
    const period=root.querySelector('.lk-period');
    const preset=period.querySelector('select');
    const [from,to]=period.querySelectorAll('input');
    function rangeFor(label){
      const key=tab+label;
      if(!ranges.has(key)){
        const days=label==='即將到期'?30:label==='已退租'||(tab===2&&label==='全部')?7:0;
        ranges.set(key,{days,from:'',to:''});
      }
      return ranges.get(key);
    }
    function byDate(label,items,i){
      const range=rangeFor(label);
      const future=label==='即將到期';
      const closed=tab===2||label==='已退租';
      const ending=future||label==='已逾期';
      const custom=range.days===-1;
      let low=-Infinity,high=Infinity;
      if(custom){
        if(range.from)low=Date.parse(range.from);
        if(range.to)high=Date.parse(range.to)+day;
      }else if(range.days){
        low=future?today:today-(range.days-1)*day;
        high=future?today+(range.days+1)*day:today+day;
      }
      const result=items.filter(r=>{
        const date=closed?r.closedAt:ending?r.last.end:r.last.start;
        return date>=low&&date<high;
      });
      if(i===status){
        period.querySelector('span').textContent=closed?'退租日期':ending?'到期日期':'起租日期';
        const options=future?[7,15,30]:[0,7,15,30,60,90];
        preset.replaceChildren(...options.map(n=>new Option(!n?'不限時間':future?n+' 天內':'近 '+n+' 天',n)),new Option('自訂日期',-1));
        preset.value=range.days;
        period.querySelector('div').hidden=!custom;
        from.value=range.from;
        to.value=range.to;
        period.querySelector('output').textContent=low>=high?'起始日期不可晚於結束日期':'共 '+result.length+' 筆';
        preset.onchange=()=>{range.days=Number(preset.value);draw()};
        from.onchange=to.onchange=()=>{range.from=from.value;range.to=to.value;draw()};
      }
      return result;
    }
    function buttons(selector,items,value,select){
      const box=root.querySelector(selector);
      box.replaceChildren();
      box.hidden=!items.length;
      for(const [label,key] of items){
        const btn=document.createElement('button');
        btn.textContent=label;
        btn.setAttribute('aria-pressed',key===value);
        btn.onclick=()=>{select(key);draw()};
        box.append(btn);
      }
    }
    function draw(){
      tabs.forEach((b,i)=>b.setAttribute('aria-pressed',tab===i));
      check?.setAttribute('aria-pressed',tab===2&&status===1);
      const clean=s=>s.replaceAll('-','').toLowerCase();
      const query=clean(input.value.trim());
      const matches=groups[tab].filter(r=>[r.location,r.name,r.phone,...r.orders.map(o=>o.id)].some(v=>clean(v).includes(query)));
      const active=matches.filter(r=>!r.closed&&r.last.end>=now);
      const late=matches.filter(r=>!r.closed&&r.last.end<now);
      const subsets=[['全部',matches]];
      if(tab!==2)subsets.push(['承租中',active]);
      if(tab===1)subsets.push(['即將到期',active]);
      if(tab!==2)subsets.push(['已逾期',late],['已退租',matches.filter(r=>r.closed)]);
      else if(pending)subsets.push(['待核對',matches.filter(r=>r.warning)]);
      subsets.forEach(([label,items],i)=>subsets[i][1]=byDate(label,items,i));
      buttons('.lk-status',subsets.map(([title,list],i)=>[title+'（'+list.length+'）',i]),status,v=>status=v);
      const body=root.querySelector('tbody');
      body.replaceChildren();
      const list=subsets[status][1];
      if(tab===2||subsets[status][0]==='已退租')list.sort((a,b)=>b.closedAt-a.closedAt);
      else list.sort((a,b)=>Number(b.warning)-Number(a.warning)||a.last.end-b.last.end);
      for(const r of list){
        const tr=body.insertRow();
        tr.onclick=()=>detail(r,()=>render(root,input.value));
        if(r.warning)tr.className='lk-warning';
        const o=r.last;
        [r.location,r.name,r.phone,stamp(o.start),stamp(o.end),cash(orderTotal(o))].forEach((v,i)=>{
          const cell=tr.insertCell();
          cell.dataset.label=headings[i];
          if(i===0){
            const button=document.createElement('button');
            button.textContent=v;
            if(r.short){
              const badge=document.createElement('span');
              badge.className='lk-channel'+(o.pin?' lk-kiosk':'');
              badge.textContent=o.channel;
              button.append(badge);
            }
            const line=document.createElement('small');
            line.textContent=o.kind+(r.closed?' · 已退租':o.end<now?' · 已逾期':'')+(r.warning?(r.short?' · 長租轉短租':'')+' · 押金未退 '+cash(r.balance):refundEligible(r)?(r.short?' · 長租轉短租':'')+' · 押金已退':'');
            const id=document.createElement('div');
            id.className='lk-id';
            id.textContent=o.id;
            cell.append(button,id,line);
          }else{
            cell.textContent=v;
            if(i===4&&r.closed){
              const time=document.createElement('div');
              time.className='lk-checkout';
              time.textContent=checkout(r);
              cell.append(time);
            }
          }
        });
      }
      if(!list.length){
        const td=body.insertRow().insertCell();
        td.colSpan=headings.length;
        td.textContent='目前沒有符合條件的訂單';
      }
    }
    tabs.forEach((b,i)=>b.onclick=()=>{tab=i;status=i===2?0:1;input.value='';draw()});
    input.oninput=draw;
    draw();
  }
  return {setup,render:root=>render(root),selectSite:value=>{site=value}};
})();
