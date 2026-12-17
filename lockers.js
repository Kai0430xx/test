const lockerPanel=(()=>{
  // Station inventories are independent of the storage branches.
  const stations=[
    ['南港北流場',['1F-A'],['18','66','28','81','02'],72,32,1],
    ['台北小巨蛋場',['冰上樂園2F','9號出入口'],['12','16'],36,25,0],
    ['桂林萬家福場',['2F-1','5F-1'],['14','20'],24,19,1],
    ['新莊民安場',['B1'],['29'],30,21,0],
    ['台北車站場',['B1-1','B3-1'],['43','105','14'],60,43,1],
    ['桃園經國場',['1F'],['07'],42,31,2],
    ['南港車站場',['B1AF'],['42'],54,42,0],
    ['耕莘專校場',['1F'],['22'],36,22,1],
    ['台南民生場',['1F'],['03','05'],48,38,0],
    ['台北京站場',['1F'],['18'],36,24,1],
    ['峨眉停車場',['1F-C'],['47'],48,28,0]
  ];
  const now=Date.UTC(2026,11,17,17);
  const hour=3600000, day=24*hour;
  const stamp=time=>new Date(time).toISOString().slice(0,19).replaceAll('-','/').replace('T',' ');
  const cash=n=>'NT$ '+n.toLocaleString('zh-TW');
  const names='雅雯 冠宇 承翰 心妤 惠婷 子晴 宇翔 佳穎 詠安 柏廷 家豪 宜庭 書瑋 佩珊 明哲 奕辰 欣怡 俊傑 筱涵 品蓁 立群 宥辰 思涵'.split(' ');
  const surname='陳林黃張李王吳劉蔡楊許鄭謝洪郭邱曾廖賴周徐';
  const headings=['櫃位資訊','姓名','電話','開始時間','結束時間','金額'];
  let site='',tab=0,status=0,days=30;
  function setup(select){
    select.replaceChildren(new Option('全部場站',''));
    for(const [name] of stations)select.add(new Option(name,name));
    select.value=site;
  }

  // Each chain is one continuous rental, with separately accounted deposits.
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
          orders.push({id:'LK'+String(10001+n)+'-'+(orders.length+1),kind,start,end,amount,deposit,returned});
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
        const balance=orders.reduce((sum,r)=>sum+r.deposit-r.returned,0);
        chains.push({place,location,name,phone,orders,last:orders.at(-1),balance,short,
          warning:short&&balance>0});
      }
    });
    // Completed long rentals no longer occupy a locker.
    stations.forEach(([place,zones,first,capacity],i)=>{
      const end=now-(i+1)*day-1000;
      const start=new Date(end+1000);
      start.setUTCMonth(start.getUTCMonth()-1);
      const last={id:'LK900'+String(i).padStart(2,'0'),kind:'月租',start:+start,end,amount:800,deposit:1000,returned:1000};
      chains.push({place,location:[place,zones[0],first.includes(String(capacity))?capacity-1:capacity].join(','),name:surname[i]+names[12+i],
        phone:'0936-257-'+(521+i*31),orders:[last],last,closed:true,balance:0});
    });
    return chains;
  }
  const data=demo();

  function detail(r){
    const source=r.orders.filter(o=>o.deposit>o.returned);
    const alert=r.warning?'長租轉短租 · 退櫃時核對押金':r.balance?'押金保管中':'';
    openModal('快存櫃訂單詳情 · '+r.last.id,`
      <div class="lk-detail">
        <div class="ar-company"><h3>${r.name}　${r.phone}</h3><p>${r.location}</p></div>
        ${alert?`<div class="lk-balance ${r.warning?'warn':''}"><b>${alert}　${cash(r.balance)}</b>
          <p>收取訂單　${source.map(o=>o.id).join('、')}</p>
          ${r.warning?'<p>末筆短租未另收押金。請核對退櫃及退款紀錄，避免漏退或重複退款。</p>':''}</div>`:''}
        <h4>本次訂單與歷次租期</h4>
        ${[...r.orders].reverse().map((o,i)=>`<section>
          <div><b>${i?'歷史':'本次'} · ${o.kind}</b><span>${o.id}</span><strong>租金 ${cash(o.amount)}</strong></div>
          <p>${stamp(o.start)} ～ ${stamp(o.end)}</p>
          ${o.deposit?`<p class="lk-paid">此筆收取押金 ${cash(o.deposit)}　${o.returned===o.deposit?'已全額退還':'尚未退還 '+cash(o.deposit-o.returned)}</p>`:'<p>此筆未收押金</p>'}
        </section>`).join('')}
      </div>`);
    document.getElementById('modal-body').scrollTop=0;
  }

  function render(root){
    const records=data.filter(r=>!site||r.place===site);
    const rows=records.filter(r=>!r.closed);
    const departures=records.filter(r=>r.closed||(r.short&&r.orders.some(o=>o.deposit)));
    const pending=departures.filter(r=>r.warning).length;
    if(tab===2&&!pending)status=0;
    const inventory=stations.filter(([name])=>!site||name===site);
    const total=inventory.reduce((s,a)=>s+a[3],0);
    const repair=inventory.reduce((s,a)=>s+a[5],0);
    const groups=[rows.filter(r=>r.short),rows.filter(r=>!r.short),departures];
    const summary=[
      ['短租',groups[0].length+' 筆','時租 · 日租'],
      ['長租',groups[1].length+' 筆','月租 · 季租 · 半年租 · 年租'],
      ['退租清單(長租)',departures.length+' 筆','']
    ];
    root.innerHTML=`<section class="address-page lk">
      <div class="lk-stock">總櫃數 <b>${total}</b>　 使用中 <b>${rows.length}</b>　 可用櫃位 <b>${total-rows.length-repair}</b>　 維修中 <b>${repair}</b></div>
      <div class="ar-tabs">${summary.map(([title,count,hint],i)=>{
        const card=`<button class="lk-tab"><span>${title}</span><strong>${count}</strong><small>${hint}</small></button>`;
        return i===2?`<div class="lk-exits">${card}${pending?`<button class="lk-check">待核對 ${pending} 筆</button>`:''}</div>`:card;
      }).join('')}</div>
      <div class="ar-info"><div class="ar-days lk-status"></div><div class="ar-days lk-days"></div>
        <input type="search" placeholder="搜尋櫃位、姓名、電話或訂單編號" aria-label="搜尋快存櫃訂單"></div>
      <div class="site-data"><table><thead><tr>${headings.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
      <p class="ar-source">虛擬資料 · ${stamp(now)}（台灣時間）</p></section>`;
    const tabs=root.querySelectorAll('.lk-tab');
    const check=root.querySelector('.lk-check');
    if(check)check.onclick=()=>{tab=2;status=1;input.value='';draw()};
    const input=root.querySelector('input');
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
      const active=matches.filter(r=>r.last.end>=now);
      const late=matches.filter(r=>r.last.end<now);
      const subsets=tab===2?[['全部',matches]]:[['承租中',active]];
      if(tab===1)subsets.push(['即將到期',active.filter(r=>r.last.end<=now+days*day)]);
      if(tab!==2)subsets.push(['已逾期',late]);
      else if(pending)subsets.push(['待核對',matches.filter(r=>r.warning)]);
      buttons('.lk-status',subsets.map(([title,list],i)=>[title+'（'+list.length+'）',i]),status,v=>status=v);
      buttons('.lk-days',tab===1&&status===1?[7,15,30].map(n=>[n+' 天內',n]):[],days,v=>days=v);
      const body=root.querySelector('tbody');
      body.replaceChildren();
      const list=subsets[status][1];
      list.sort((a,b)=>Number(b.warning)-Number(a.warning)||a.last.end-b.last.end);
      for(const r of list){
        const tr=body.insertRow();
        tr.onclick=()=>detail(r);
        if(r.warning)tr.className='lk-warning';
        const o=r.last;
        [r.location,r.name,r.phone,stamp(o.start),stamp(o.end),cash(o.amount)].forEach((v,i)=>{
          const cell=tr.insertCell();
          cell.dataset.label=headings[i];
          if(i===0){
            const button=document.createElement('button');
            button.textContent=v;
            const line=document.createElement('small');
            line.textContent=o.kind+(r.closed?' · 已退租':o.end<now?' · 已逾期':'')+(r.warning?' · 長租轉短租 · 押金未退 '+cash(r.balance):tab===2&&!r.closed?' · 長租轉短租 · 押金已退':'');
            cell.append(button,line);
          }else cell.textContent=v;
        });
      }
      if(!list.length){
        const td=body.insertRow().insertCell();
        td.colSpan=headings.length;
        td.textContent='目前沒有符合條件的訂單';
      }
    }
    tabs.forEach((b,i)=>b.onclick=()=>{tab=i;status=0;input.value='';draw()});
    input.oninput=draw;
    draw();
  }
  return {setup,render,selectSite:value=>{site=value}};
})();
