const renderAddress=(()=>{
  const labels=['承租中','本月新增','本月退租','即將到期'];
  const headings=['據點','編號','公司名稱','電話','租期','費用','承租店長'];
  const day=86400000;
  const iso=time=>new Date(time).toISOString().slice(0,10);
  const display=date=>date.replaceAll('-','/');
  const shortDate=date=>display(date).slice(5);
  const windows=[7,15,30,60];
  let selected=0, days=30;

  // One contract belongs to its registered site even when signed elsewhere.
  function demo(){
    const asOf='2026-12-16';
    const profiles=[
      ['tucheng','林子晴',25,21,2,1,3],
      ['chongqing','周庭安',50,47,4,2,6],
      ['zhonghe3','陳柏翰',24,19,1,0,2],
      ['xinzhuang','許雅雯',18,14,2,1,1],
      ['kaohsiung','黃敬文',36,31,3,1,5],
      ['banqiao','吳品蓁',60,56,6,2,7],
      ['zhongxiao','梁佳穎',80,72,5,3,9],
      ['museum','鄭冠宇',40,38,4,1,4],
      ['hsinchu','張家銘',45,41,3,0,6]
    ];
    const brands='沐禾 澄遠 景川 森嶼 旭東 映山 品岳 藍岸 拾光 優田 立衡 朗日 浩森 明谷 安禾 和序 築本 映辰 新境 知行 晴野 丰華 承旭 衡川 雲澤 沐川 卓品'.split(' ');
    const industries='設計顧問 國際貿易 數位科技 行銷企劃 空間設計 電子商務 影像製作 文創 企業管理顧問 資訊服務 生活用品 餐飲管理 工程 物流'.split(' ');
    const capacity={},contracts=[];
    profiles.forEach(([site,manager,total,used,added,removed,soon],i)=>{
      capacity[site]=total;
      for(let j=0;j<used+removed;j++){
        const n=contracts.length;
        const moved=j>=used;
        let start;
        if(moved)start=Date.UTC(2025,11,5+(j-used)*4+i%3);
        else if(j<added)start=Date.UTC(2026,11,2+2*j+i%4);
        else if(j<added+soon)start=Date.UTC(2025,11,18+Math.round((j-added)*25/Math.max(1,soon-1))+i%3);
        else start=Date.UTC(2026,0,19+(j*41+13*i)%315);
        const end=new Date(start);
        end.setUTCFullYear(end.getUTCFullYear()+1);
        const cross=j===0||j===added||j===used;
        const [signedAt,signer]=cross?profiles[[5,6,3,2,7,0,1,8,4][i]]:[site,manager];
        const digits=String(100000000+(n*731791+23783125)%100000000).slice(1);
        contracts.push({
          site,signedAt,manager:signer,id:site==='tucheng'?'QR'+String(j+1).padStart(3,'0'):'BR-'+String(n+1001),
          company:brands[n%brands.length]+industries[n%industries.length]+'有限公司',
          phone:'09'+digits.slice(0,2)+'-'+digits.slice(2,5)+'-'+digits.slice(5),
          start:iso(start),end:iso(+end-day),closed:moved?iso(+end-day):null,
          fee:12000+1200*((i*3+j)%6)
        });
      }
    });
    return {asOf,capacity,contracts};
  }

  function model(data,branch){
    const {asOf,capacity,contracts}=data;
    if(iso(Date.parse(asOf))!==asOf)throw Error("Invalid ERP date");
    const month=asOf.slice(0,7);

    const registered=r=>branch==='all'||r.site===branch;
    const active=r=>r.start<=asOf&&r.end>=asOf&&(!r.closed||r.closed>asOf);
    const thisMonth=date=>date?.startsWith(month+'-')&&date<=asOf;
    const unique=[...new Map(contracts.map(r=>[r.id,r])).values()];
    const visible=unique.filter(r=>registered(r)||r.signedAt===branch);
    const running=visible.filter(active);
    const local=running.filter(registered).length;
    const total=branch==='all'?Object.values(capacity).reduce((a,b)=>a+b,0):capacity[branch];
    if(!Number.isInteger(total)||local>total)throw Error('capacity');
    const groups=[
      running.sort((a,b)=>b.start.localeCompare(a.start)),
      visible.filter(r=>thisMonth(r.start)).sort((a,b)=>b.start.localeCompare(a.start)),
      visible.filter(r=>thisMonth(r.closed)).sort((a,b)=>b.closed.localeCompare(a.closed)),
      [...running].sort((a,b)=>a.end.localeCompare(b.end))
    ];
    return {groups,free:total-local,local};
  }

  return async function render(root,branch,sites){
    const page=document.createElement('section');
    page.className='address-page';
    page.textContent='讀取借址登記資料中…';
    root.replaceChildren(page);
    const names=new Map(sites.map(([k,b])=>[k,b.name]));
    // Optional authenticated server endpoint. Never substitute mock rows after an ERP error.
    const endpoint=document.querySelector('meta[name="address-api"]')?.content;
    try{
      let data;
      if(endpoint){
        const url=new URL(endpoint,location.href);
        url.searchParams.set('branch',branch);
        const response=await fetch(url,{mode:'same-origin',cache:'no-store'});
        if(!response.ok)throw Error('ERP');
        data=await response.json();
      }else data=demo();
      const {groups,free,local}=model(data,branch);
      const {asOf}=data;
      const captions=['',shortDate(asOf.slice(0,8)+'01')+' 至今起租',shortDate(asOf.slice(0,8)+'01')+' 至今退租',''];
      page.innerHTML=`<div class="ar-tabs">${labels.map((label,i)=>`
        <button type="button"><span>${label}</span><strong>${groups[i].length}</strong>
        <small>${i===0?'可出租 <b>'+free+'</b> 個名額':captions[i]}</small></button>`).join('')}</div>
        <div class="ar-info"><h2 aria-live="polite"></h2>
          <div class="ar-days" role="group" aria-label="到期天數" hidden>
            ${windows.map(n=>`<button type="button">${n} 天內</button>`).join('')}
          </div><span></span></div>
        <div class="site-data"><table><thead><tr>${headings.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody></tbody></table></div>
        <p class="ar-source"></p>`;
      page.querySelector('.ar-source').textContent=(endpoint?'ERP':'虛擬資料 · 尚未連接 ERP')+'　'+display(asOf);
      const tabs=page.querySelectorAll('.ar-tabs button');
      const picker=page.querySelector('.ar-days');
      const filters=picker.querySelectorAll('button');
      filters.forEach((button,i)=>button.onclick=()=>{days=windows[i];draw(3)});
      function draw(index){
        selected=index;
        tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',i===index));
        picker.hidden=index!==3;
        filters.forEach((button,i)=>button.setAttribute('aria-pressed',windows[i]===days));
        const limit=iso(Date.parse(asOf)+days*day);
        const expiring=groups[3].filter(r=>r.end<=limit);
        tabs[3].querySelector('strong').textContent=expiring.length;
        tabs[3].querySelector('small').textContent=days+' 天內 · 至 '+shortDate(limit);
        const rows=index===3?expiring:groups[index];
        page.querySelector('h2').textContent=labels[index]+'（'+rows.length+'）';
        const other=rows.filter(r=>branch!=='all'&&r.site!==branch).length;
        page.querySelector('.ar-info span').textContent=branch==='all'?'跨店簽約依編號計算一次':
          '本店登記 '+(index===0?local:rows.length-other)+' 家　·　本店簽約、他店登記 '+other+' 家';
        const body=page.querySelector('tbody');
        body.replaceChildren();
        for(const r of rows){
          const tr=body.insertRow();
          const values=[names.get(r.site),r.id,r.company,r.phone,display(r.start)+'－'+display(r.end),'NT$ '+r.fee.toLocaleString('zh-TW')+'／年',r.manager];
          values.forEach((v,i)=>{
            const cell=tr.insertCell();
            cell.dataset.label=headings[i];
            cell.textContent=v;
            if(i===6&&r.site!==r.signedAt){
              const tag=document.createElement('small');
              tag.textContent=names.get(r.signedAt);
              cell.append(tag);
            }
          });
        }
        if(!rows.length){
          const empty=body.insertRow().insertCell();
          empty.colSpan=headings.length;
          empty.textContent='目前沒有符合此分類的公司';
        }
      }
      tabs.forEach((tab,i)=>tab.onclick=()=>draw(i));
      draw(selected);
    }catch{
      page.textContent='借址登記資料無法讀取，請確認 ERP 連線與名額設定。';
    }
  };
})();
