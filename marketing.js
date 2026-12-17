const renderMarketing = (() => {
  const statuses = ['洽談中','成功','取消'];
  const formats = ['社區公告欄','電梯廣告','店面海報','戶外看板','布條','傳單派發','異業合作'];
  const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const mapLink = r => r.map || 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.address);
  const samples = [
    {id:'demo1',site:'tucheng',date:'2026-12-15',address:'新北市土城區金城路二段 88 號',kind:'社區拜訪',format:'電梯廣告',person:'葉總幹事',contact:'02-XXXX-2316',talk:'詢問住戶換季收納需求，提議在電梯張貼住戶專屬優惠。',note:'週五前提供 A3 樣稿供管委會討論。',status:'洽談中'},
    {id:'demo2',site:'tucheng',date:'2026-12-11',address:'新北市土城區學府路一段 62 號',kind:'店家拜訪',format:'店面海報',person:'何店長',contact:'到店洽談',talk:'詢問是否可在櫥窗交換張貼優惠海報。',note:'明年春季再確認。',status:'取消',reason:'櫥窗已簽年度廣告合約。'},
    {id:'demo3',site:'banqiao',date:'2026-12-13',address:'新北市板橋區文化路一段 55 號',kind:'異業合作',format:'傳單派發',person:'陳先生',contact:'電話轉分機 208',talk:'洽談搬家客戶短租優惠及傳單放置位置。',status:'洽談中'}
  ];
  let dbPromise;
  function database() {
    if (!dbPromise) dbPromise = new Promise((resolve,reject)=>{
      const request=indexedDB.open('storeasy-marketing',1);
      request.onupgradeneeded=()=>{
        const store=request.result.createObjectStore('visits',{keyPath:'id'});
        samples.forEach(r=>store.add(r));
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    return dbPromise;
  }
  async function records(row) {
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('visits',row?'readwrite':'readonly');
      const store=tx.objectStore('visits');
      const req=row?store.put(row):store.getAll();
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }

  async function render() {
    const page=document.createElement('div');
    page.className='market';
    document.getElementById('page-content').replaceChildren(page);
    let rows;
    try { rows=await records(); }
    catch { page.textContent='無法讀取開發紀錄，請確認瀏覽器允許網站儲存資料。';return; }
    const allSites=state.branch==='all';
    rows=rows.filter(r=>allSites||r.site===state.branch).sort((a,b)=>b.date.localeCompare(a.date));
    page.innerHTML=`
      <div class="mk-tools"><input type="search" placeholder="搜尋地址、種類、廣告型式或聯絡人" aria-label="搜尋開發紀錄">
      <button class="mk-primary">＋ 新增開發紀錄</button></div>
      <div class="mk-tabs"></div><div class="mk-list"></div>
      <p class="mk-foot">紀錄與照片僅儲存在此裝置的瀏覽器。清除網站資料後將無法復原。</p>`;
    const query=page.querySelector('input'),list=page.querySelector('.mk-list');
    let selected='全部';
    function draw(){
      const matches=rows.filter(r=>[r.address,r.kind,r.format,r.person,r.contact,state.branches[r.site].name].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()));
      const tabs=page.querySelector('.mk-tabs');
      tabs.replaceChildren();
      for(const status of ['全部',...statuses]){
        const button=document.createElement('button');
        button.textContent=status+'  '+matches.filter(r=>status==='全部'||r.status===status).length;
        button.setAttribute('aria-pressed',status===selected);
        button.onclick=()=>{selected=status;draw()};
        tabs.append(button);
      }
      list.replaceChildren();
      for(const r of matches.filter(r=>selected==='全部'||r.status===selected)){
        const line=document.createElement('div');
        const detail=r.status==='成功'?r.start+' 至 '+r.end+' · NT$ '+Number(r.fee).toLocaleString('zh-TW')+'／'+r.period:
          r.status==='取消'?r.reason:r.note||r.talk;
        line.innerHTML=`<button class="mk-row">
        <span>${escape(r.date)}<small>${escape(state.branches[r.site].name)}</small></span>
        <span><b>${escape(r.address)}</b><small>${escape(r.kind)} · ${escape(r.format)}</small></span>
        <span>${escape(r.person||'未填聯絡人')}<small>${escape(r.contact||'')}</small></span>
        <span><strong data-status="${statuses.indexOf(r.status)}">${escape(r.status)}</strong><small>${escape(detail||'')}</small></span></button>
        <a target="_blank" rel="noopener noreferrer">地圖 ↗</a>`;
        line.querySelector('a').href=mapLink(r);
        line.querySelector('button').onclick=()=>edit(r);
        list.append(line);
      }
      if(!list.children.length) list.innerHTML='<p>目前沒有符合條件的開發紀錄</p>';
    }
    query.oninput=draw;
    page.querySelector('.mk-primary').onclick=()=>edit({});
    draw();
  }

  // Resize camera photos before storing them in the local database.
  async function photo(file){
    const image=await createImageBitmap(file);
    const scale=Math.min(1,1800/Math.max(image.width,image.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.width*scale));
    canvas.height=Math.max(1,Math.round(image.height*scale));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    image.close();
    return canvas.toDataURL('image/jpeg',0.88);
  }

  function edit(row){
    const choices=values=>values.map(v=>`<option>${escape(v)}</option>`).join('');
    const upload=(key,label)=>`<div class="wide"><label>${label}<input type="file" accept="image/*" multiple id="mk-${key}"></label><div class="mk-photos"></div></div>`;
    openModal(row.id?'開發紀錄詳情':'新增開發紀錄',`
      <form id="mk-form" class="market">
        <label>開發日期 *<input type="date" name="date" required></label>
        <label>所屬據點 *<select name="site" required><option value="">選擇據點</option>${Object.entries(state.branches).filter(([k])=>k!=='all').map(([k,b])=>`<option value="${k}">${escape(b.name)}</option>`).join('')}</select></label>
        <label>開發種類 *<input name="kind" list="mk-kinds" placeholder="選擇或自行輸入" required></label>
        <datalist id="mk-kinds">${choices(['社區拜訪','店家拜訪','商辦開發','異業合作','戶外點位'])}</datalist>
        <label>廣告型式 *<input name="format" list="mk-formats" placeholder="選擇或自行輸入" required></label>
        <datalist id="mk-formats">${choices(formats)}</datalist>
        <label class="wide">地址 *<input name="address" required placeholder="縣市、路段、門牌或地標"></label>
        <label class="wide">Google 地圖連結<input name="map" type="url" pattern="https?://.+" placeholder="可貼上連結，留空時依地址產生"></label>
        <a class="wide" target="_blank" rel="noopener noreferrer">在 Google 地圖查看 ↗</a>
        <label>聯絡人<input name="person"></label><label>聯繫方式<input name="contact" placeholder="電話、LINE 或 Email"></label>
        <label class="wide">過程話術<textarea name="talk" rows="3" placeholder="開場、提案內容及對方回應"></textarea></label>
        ${upload('scene','現場照片')}
        <label class="wide">備註<textarea name="note" rows="2"></textarea></label>
        <label class="wide">開發結果<select name="status">${choices(statuses)}</select></label>
        <fieldset class="wide" data-result="取消"><label class="wide">取消原因 *<textarea name="reason" required></textarea></label></fieldset>
        <fieldset class="wide" data-result="成功">
          <label>租期開始 *<input name="start" type="date" required></label><label>租期結束 *<input name="end" type="date" required></label>
          <label>費用（NT$）*<input name="fee" type="number" min="0" required></label>
          <label>計費方式<select name="period">${choices(['月','季','半年','年','全期'])}</select></label>
          ${upload('proof','成功照片 *')}
        </fieldset>
      </form>`,`<span id="mk-error" role="alert"></span><button type="button" onclick="closeModal()">關閉</button><button class="mk-primary" type="submit" form="mk-form">儲存紀錄</button>`);
    const form=document.getElementById('mk-form'), f=form.elements;
    document.getElementById('modal-body').scrollTop=0;
    const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
    for(const [key,value] of Object.entries({site:state.branch,date:today,...row})){
      if(f.namedItem(key)) f.namedItem(key).value=value;
    }
    function update(){
      for(const group of form.querySelectorAll('fieldset')){
        group.hidden=group.disabled=group.dataset.result!==f.status.value;
      }
      f.end.min=f.start.value;
      const link=form.querySelector('a');
      link.hidden=!f.map.value&&!f.address.value||!f.map.validity.valid;
      link.href=link.hidden?'#':mapLink({map:f.map.value,address:f.address.value});
    }
    form.oninput=update;
    update();
    const error=document.getElementById('mk-error');
    const save=document.querySelector('[form="mk-form"]');
    const images={scene:[...row.scene||[]],proof:[...row.proof||[]]};
    let pending=0;
    for(const [key,files] of Object.entries(images)){
      const input=form.querySelector('#mk-'+key),gallery=input.parentElement.nextElementSibling;
      function preview(){
        gallery.replaceChildren();
        files.forEach((url,index)=>{
          const item=document.createElement('div');
          item.innerHTML='<button type="button"><img alt="放大照片"></button><button type="button">移除</button>';
          item.querySelector('img').src=url;
          item.firstChild.onclick=()=>item.classList.toggle('expanded');
          item.lastChild.onclick=()=>{files.splice(index,1);preview()};
          gallery.append(item);
        });
      }
      preview();
      input.onchange=async()=>{
        pending++;save.disabled=input.disabled=true;
        error.textContent='處理照片中…';
        try{
          for(const file of input.files) files.push(await photo(file));
          error.textContent='';
        } catch {error.textContent='無法讀取照片，請改用 JPG 或 PNG。'}
        finally {input.value='';input.disabled=false;save.disabled=--pending>0;preview()}
      };
    }
    form.onsubmit=async event=>{
      event.preventDefault();
      if(pending||save.disabled)return;
      const data=Object.fromEntries(new FormData(form));
      for(const key of Object.keys(data))data[key]=data[key].trim();
      if(!data.address||!data.kind||!data.format)return error.textContent='請填寫地址、種類及廣告型式。';
      if(data.status==='取消'&&!data.reason)return error.textContent='請填寫取消原因。';
      if(data.status==='成功'&&!images.proof.length)return error.textContent='請加入成功照片。';
      save.disabled=true;
      try{
        await records({...row,...data,id:row.id||crypto.randomUUID(),...images});
        if(document.getElementById('mk-form')===form)closeModal();
        if(location.hash==='#marketing')render();
        showToast('已儲存開發紀錄');
      }catch{error.textContent='未儲存，請檢查瀏覽器儲存空間。';save.disabled=false}
    };
  }
  return render;
})();
