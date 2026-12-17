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
    const streets=['新北市土城區金城路二段','台北市大同區重慶北路二段','新北市中和區中山路二段','新北市新莊區公園路','高雄市新興區復興一路','新北市板橋區文化路一段','台北市大安區忠孝東路四段','台中市北區館前路','新竹市北區西大路'];
    const surnames='林陳黃李張王許鄭周蔡謝吳趙何曾';
    const given='柏宇 佳蓉 家豪 婉婷 建宏 佩珊 冠庭 書瑋 怡安 宜庭 維恩 俊傑 映潔 信宏 思穎 子晴 奕辰 心妤'.split(' ');
    const person=k=>surnames[k%surnames.length]+given[(k+Math.floor(k/surnames.length))%given.length];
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
        const fee=12000+1200*((i*3+j)%6);
        const history=[];
        const earlier=new Date(start);
        const renewals=j<added?0:1+(n%3);
        for(let k=1;k<=renewals;k++){
          const priorEnd=iso(+earlier-day);
          earlier.setUTCFullYear(earlier.getUTCFullYear()-1);
          history.push({start:iso(+earlier),end:priorEnd,fee:fee-600*k});
        }
        contracts.push({
          site,signedAt,manager:signer,id:site==='tucheng'?'QR'+String(j+1).padStart(3,'0'):'BR-'+String(n+1001),
          company:brands[n%brands.length]+industries[n%industries.length]+'有限公司',
          taxId:String(10235478+n*174389),address:streets[i]+(36+i*8)+' 號 3 樓',
          principal:person(n),contact:person(n+7),
          phone:'09'+digits.slice(0,2)+'-'+digits.slice(2,5)+'-'+digits.slice(5),
          start:iso(start),end:iso(+end-day),closed:moved?iso(+end-day):null,
          fee,history,mail:n%3===2?
            {method:'轉寄',recipient:person(n+7),phone:'09'+digits.slice(0,2)+'-'+digits.slice(2,5)+'-'+digits.slice(5),address:streets[(i+1)%streets.length]+(26+j*3)+' 號 5 樓',note:'每週五彙整轉寄，掛號請先電話通知。'}:
            {method:'自取',note:n%2?'公司同仁每週三到店領取，請核對姓名。':''}
        });
      }
    });
    return {asOf,capacity,contracts};
  }

  const term=r=>display(r.start)+'－'+display(r.end);
  const price=r=>'NT$ '+r.fee.toLocaleString('zh-TW')+'／年';

  function details(r,names,endpoint){
    const key='storeasy:address:mail:'+r.site+':'+r.id;
    let mail=r.mail||{};
    if(!endpoint){
      try {mail=JSON.parse(localStorage.getItem(key))||mail} catch {}
    }
    openModal('借址登記詳情 · '+r.id,`
      <form id="ar-detail">
        <section class="ar-company"><h3></h3><dl></dl></section>
        <section><h4>租期與費用</h4><div class="ar-terms"></div></section>
        <section><h4>信件處理</h4>
          <div class="ar-method">
            <label><input type="radio" name="method" value="自取" required> 自取</label>
            <label><input type="radio" name="method" value="轉寄"> 轉寄</label>
          </div>
          <fieldset>
            <label>轉寄地址<input name="address" autocomplete="off" maxlength="200" required></label>
            <label>收件人<input name="recipient" autocomplete="off" maxlength="60" required></label>
            <label>收件電話<input name="phone" type="tel" autocomplete="off" maxlength="40" required></label>
          </fieldset>
        </section>
        <label>備註<textarea name="note" rows="3" placeholder="填寫收件、轉寄或其他注意事項"></textarea></label>
      </form>`,`
      <span id="ar-status" role="status"></span><button type="button" onclick="closeModal()">關閉</button>
      <button type="submit" form="ar-detail">儲存變更</button>`);
    document.getElementById('modal-body').scrollTop=0;
    const form=document.getElementById('ar-detail');
    const status=document.getElementById('ar-status');
    const save=document.querySelector('[form="ar-detail"]');
    form.querySelector('h3').textContent=r.company;
    const fields=[['統編',r.taxId],['據點',names.get(r.site)],['公司地址',r.address],
      ['負責人',r.principal],['聯繫人',r.contact],['聯繫電話',r.phone],
      ['承租店長',r.manager+'（'+names.get(r.signedAt)+'）']];
    const dl=form.querySelector('dl');
    for(const [label,value] of fields){
      const field=document.createElement('div');
      field.innerHTML='<dt></dt><dd></dd>';
      field.firstChild.textContent=label;
      field.lastChild.textContent=value||'未提供';
      dl.append(field);
    }
    const history=[...(r.history||[])].sort((a,b)=>b.start.localeCompare(a.start));
    [r,...history].forEach((lease,i)=>{
      const line=document.createElement('div');
      line.innerHTML='<span></span><span></span><b></b>';
      line.firstChild.textContent=i?'歷年租約':r.closed?'已退租':'本期租約';
      line.children[1].textContent=term(lease);
      line.lastChild.textContent=price(lease);
      form.querySelector('.ar-terms').append(line);
    });
    const f=form.elements;
    for(const name of ['method','address','recipient','phone','note'])f[name].value=mail[name]||'';
    const forwarding=form.querySelector('fieldset');
    function update(){
      forwarding.hidden=forwarding.disabled=f.method.value!=='轉寄';
    }
    form.onchange=update;
    form.oninput=e=>e.target.setCustomValidity('');
    update();
    form.onsubmit=async e=>{
      e.preventDefault();
      if(save.disabled)return;
      const draft={method:f.method.value,note:f.note.value.trim()};
      if(draft.method==='轉寄'){
        for(const field of ['address','recipient','phone']){
          draft[field]=f[field].value.trim();
          if(!draft[field]||(field==='phone'&&draft.phone.replace(/\D/g,'').length<7)){
            f[field].setCustomValidity(field==='phone'?'請填寫完整電話':'請填寫此欄位');
            f[field].reportValidity();
            return;
          }
        }
      }
      save.disabled=true;
      try{
        if(endpoint){
          const response=await fetch(endpoint,{method:'PATCH',mode:'same-origin',
            headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,site:r.site,mail:draft})});
          if(!response.ok)throw Error('ERP');
        }else localStorage.setItem(key,JSON.stringify(draft));
        r.mail=draft;
        if(form.isConnected){
          closeModal();
          showToast(endpoint?'已更新信件處理與備註':'已儲存至此瀏覽器');
        }
      }catch{
        status.textContent='未儲存，請稍後再試';
      }finally{save.disabled=false}
    };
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
    return {groups,free:total-local};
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
      const {groups,free}=model(data,branch);
      const {asOf}=data;
      const captions=['',shortDate(asOf.slice(0,8)+'01')+' 至今起租',shortDate(asOf.slice(0,8)+'01')+' 至今退租',''];
      page.innerHTML=`<div class="ar-tabs">${labels.map((label,i)=>`
        <button type="button"><span>${label}</span><strong>${groups[i].length}</strong>
        <small>${i===0?'尚有<b>'+free+'</b>個名額可出租':captions[i]}</small></button>`).join('')}</div>
        <div class="ar-info"><h2 aria-live="polite"></h2>
          <div class="ar-days" role="group" aria-label="到期天數" hidden>
            ${windows.map(n=>`<button type="button">${n} 天內</button>`).join('')}
          </div></div>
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
        const body=page.querySelector('tbody');
        body.replaceChildren();
        for(const r of rows){
          const tr=body.insertRow();
          tr.onclick=()=>details(r,names,endpoint);
          const values=[names.get(r.site),r.id,r.company,r.phone,term(r),price(r),r.manager];
          values.forEach((v,i)=>{
            const cell=tr.insertCell();
            cell.dataset.label=headings[i];
            if(i===2){
              const button=document.createElement('button');
              button.type='button';
              button.textContent=v;
              cell.append(button);
            }else cell.textContent=v;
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
