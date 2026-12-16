// Monthly demonstration ledger. All-site ratios use summed counts and amounts.
function storeLedger(b, seed) {
  const units = monthlyMetrics(b, 'occ');
  const volumes = monthlyMetrics(b, 'vol');
  const revenue = monthlyMetrics(b, 'cash');
  return units.map(({month, current}, i) => {
    const n = seed * 7 + month * 11;
    const used = current.amount;
    const before = (i ? units[i-1].current : units[11].previous).amount;
    const filled = volumes[i].current.amount;
    const prevVolume = (i ? volumes[i-1].current : volumes[11].previous).amount;
    const vacant = b.total - used;
    const up = i === 11 ? b.upperVacant : Math.round(vacant * b.upper / b.total);
    // Reference store: enquiries, contacts, online visits, walk-ins, units rented.
    const baseline = [
      [11,10,6,0,10], [11,10,4,0,4], [5,5,2,0,4], [8,7,3,1,4],
      [7,6,3,0,3], [10,9,5,1,6], [9,8,4,0,4], [11,9,5,1,6],
      [6,6,3,0,3], [8,7,4,1,5], [9,8,4,0,4], [10,9,5,0,6]
    ];
    const [leads, contacts, tours, direct, rentals] = baseline[i];
    const scale = Math.sqrt(b.total / 120);
    const enquiries = seed === 0 ? leads : Math.max(3,Math.round(leads*scale) + n%3 - 1);
    const contacted = Math.min(enquiries, Math.round(enquiries * contacts / leads));
    const online = Math.max(1,Math.round(contacted * tours / contacts));
    const walkIn = seed === 0 ? direct : Number((i+seed)%5 === 0);
    const visits = online + walkIn;
    // Multiple units per customer are possible. Reconcile movement with month-end stock.
    const sold = Math.max(1, used-before+1, Math.round(visits * rentals/(tours+direct)));
    const exits = sold + before - used;
    const soldVolume = Math.max(sold * (7 + n % 5), filled - prevVolume + exits);
    const renew = Math.floor((used - sold) * (.36 + n%6/100));
    const monthly = Math.floor(renew * (.31 + n%7/100));
    const quarter = Math.floor(renew * .22);
    const half = Math.floor(renew * .15);
    // The dashboard snapshot has one overdue balance, assigned to 土城 for this demo.
    const unpaid = i === 11 ? Number(seed === 0) : n % 4;
    return {
      month, enquiries, contacted, online, walkIn, visits,
      sold, soldVolume, exits, exitVolume: soldVolume + prevVolume - filled,
      total:b.total, used, before, up, upper:b.upper, down:vacant-up, lower:b.total-b.upper,
      filled, volume:b.volume, sales:revenue[i].current.amount, full:b.amount,
      goal:Math.round(b.amount * (.87 + n%6/100) / 1000)*1000,
      last:revenue[i].previous.amount, contracts:Math.min(visits, Math.max(1,sold - n%2)),
      renew, monthly, quarter, half, yearly:renew-monthly-quarter-half,
      insurance:sold*250 + renew*50, penalty:n%3 === 0 ? 300 : 0,
      unpaid, longDebt:unpaid && n%5 === 0 && i !== 11 ? 1 : 0,
      otp:Math.floor(used * (.8+n%14/100))
    };
  });
}

function kpiLedger(branchKey = state.branch) {
  const stores = Object.entries(state.branches).filter(([key]) => key !== 'all');
  const books = stores.map(([,b],i) => storeLedger(b,i));
  if (branchKey !== 'all') return books[stores.findIndex(([key]) => key === branchKey)];
  return books[0].map((row,i) => Object.fromEntries(Object.keys(row).map(key =>
    [key, key === 'month' ? row.month : books.reduce((s,book) => s + book[i][key],0)])));
}

function kpiSections(year, reference) {
  const percent = (a,b,digits=2) => b ? (100*a/b).toFixed(digits)+'%' : '—';
  const money = n => '$'+n.toLocaleString('en-US');
  const ratio = (a,b) => a+' / '+b;
  const renewal = key => r => ratio(r[key],r.renew);
  return [
    ['01　來訪量分析 · Traffic Activity', [
      ['線上詢問（0800、TEL、LINE@、MAIL）','enquiries'],['線上已連絡','contacted'],
      ['線上轉來訪','online'],['非預約參觀','walkIn'],['實際參觀','visits'],
      ['新入倉（倉位）','sold'],['新入倉材積數（才）','soldVolume'],
      ['出倉倉位數量','exits'],['出倉材積數（才）','exitVolume'],
      ['線上轉換率',r=>percent(r.online,r.enquiries)],['成交轉換率',r=>percent(r.sold,r.visits)]
    ]],
    ['02　出租狀況 · Occupancy', [
      ['可出租總倉位','total'],['已出租倉位','used'],['可用空倉',r=>r.total-r.used],['出租率',r=>percent(r.used,r.total,1)],
      ['未出租上層／總上層倉位',r=>ratio(r.up,r.upper)],['未出租下層／總下層倉位',r=>ratio(r.down,r.lower)],
      ['已出租材積／總材積（才）',r=>ratio(r.filled,r.volume)],['材積出租率',r=>percent(r.filled,r.volume,1)],
      ['出租率月成長率',r=>percent(r.used-r.before,r.before)]
    ]],
    ['03　租金收入 · Rental Rates & Income', [
      [year+' 年當月業績',r=>money(r.sales)],['總倉金額',r=>money(r.full)],
      ['當月業績完成率',r=>percent(r.sales,r.full,1)],['今年自我目標業績',r=>money(r.goal)],
      ['自我目標達成率',r=>percent(r.sales,r.goal)],
      ...(reference>0 ? [['參考目標 '+money(reference)+' 達成率',r=>percent(r.sales,reference)]] : []),
      [(year-1)+' 年當月業績',r=>money(r.last)],[(year-1)+' 年當月業績完成率',r=>percent(r.last,r.full)],
      ['今年與去年業績差額',r=>money(r.sales-r.last)],['業績年增率',r=>percent(r.sales-r.last,r.last)],
      ['新約數量（不含轉倉）','contracts'],['月租／續約總數',renewal('monthly')],
      ['季繳／續約總數',renewal('quarter')],['半年／續約總數',renewal('half')],['年約／續約總數',renewal('yearly')]
    ]],
    ['04　保險金及滯納金 · Insurance & Late Penalty', [
      ['保險文書處理費',r=>money(r.insurance)],['滯納金',r=>money(r.penalty)]
    ]],
    ['05　其他表現 · Others', [
      ['逾期未繳數量','unpaid'],['逾期未繳率',r=>percent(r.unpaid,r.used)],
      ['逾期未繳超過 3 個月的倉位數量','longDebt'],['下載 OTP 客數','otp'],
      ['下載 OTP 轉換率',r=>percent(r.otp,r.used)]
    ]]
  ];
}

function showKpiReport() {
  const [year,month] = state.month.split('-').map(Number);
  const stores = Object.entries(state.branches);
  const label = key => key === 'all' ? `全部據點（${stores.length-1} 店合計）` : state.branches[key].name;
  let branch, summary;
  openModal('Storeasy-KPI 月報', `
    <div class="report-tools">
      <select id="report-store" aria-label="報表據點">
        ${stores.map(([key])=>`<option value="${key}">${label(key)}</option>`).join('')}
      </select>
      <select id="report-period" aria-label="報表期間">
        <option value="0">全年</option>
        ${[1,2,3,4].map(q=>`<option value="${q}">第 ${q} 季（${3*q-2}–${3*q} 月）</option>`).join('')}
      </select>
      <label>參考目標 $ <input id="report-goal" type="number" min="1" value="240096"></label>
      <span>${year} 年 · 虛擬資料</span>
    </div>
    <p class="text-xs text-slate-400">首頁即時數字對應 12 月快照，其他月份為歷史模擬值。切換據點會同步更新首頁。</p>
    <details class="report-notes"><summary>計算方式與示範假設</summary>
      <p>線上轉換率＝線上轉來訪 ÷ 線上詢問。成交轉換率＝新入倉 ÷ 實際參觀，一人租多倉時可超過 100%。</p>
      <p>出租率月成長率＝本月出租率 ÷ 上月出租率 − 1，1 月與去年 12 月比較。上下層分別列出空倉數與總數。</p>
      <p>當月業績採現金實收，兩年完成率均以相同總倉金額計算。參考目標可清空，僅影響本次報表。各繳別分母為當月全部續約數。</p>
      <p>逾期未繳率與 OTP 轉換率均以已出租倉位為分母。12 月示範欠款歸入土城金城店。無分母時顯示「—」。</p>
    </details>
    <div class="report-scroll" tabindex="0"><table id="monthly-report"></table></div>
    <details class="report-notes"><summary>查看原有即時營運摘要</summary><pre></pre></details>`,
    `<button onclick="closeModal()">關閉</button><button id="copy-summary">複製摘要</button>
     <button id="export-kpi">下載 CSV</button><button id="copy-kpi">複製月報</button>`);
  const el = id => document.getElementById(id);
  const period = el('report-period');
  const goal = el('report-goal');
  period.value = Math.ceil(month/3);
  const table = el('monthly-report');
  el('modal-body').scrollTop = 0;
  const store = el('report-store');
  store.value = state.branch;
  let grid;
  function draw() {
    branch = label(store.value);
    summary = kpiSummary(store.value);
    el('modal-body').querySelector('pre').textContent = summary;
    const months = kpiLedger(store.value).filter(r=> !+period.value || Math.ceil(r.month/3)===+period.value);
    const sections = kpiSections(year,Number(goal.value));
    grid = [[`Storeasy-KPI · ${branch} · ${year} 年（虛擬資料）`,...months.map(r=>r.month+' 月')]];
    table.replaceChildren();
    const header = table.createTHead().insertRow();
    ['本月指標',...grid[0].slice(1)].forEach(label=>{
      const th = document.createElement('th');
      th.textContent = label;
      header.append(th);
    });
    for (const [name,rows] of sections) {
      const body = table.createTBody();
      const section = body.insertRow().insertCell();
      section.colSpan = months.length + 1;
      section.innerHTML = '<strong>'+name+'</strong>';
      grid.push([name,...months.map(()=>'')]);
      for (const [label,field] of rows) {
        const tr = body.insertRow();
        const th = document.createElement('th');
        th.scope='row';
        th.textContent=label;
        tr.append(th);
        const values = months.map(r=>typeof field==='function'?field(r):r[field]);
        values.forEach((v,i)=>{
          const cell=tr.insertCell();
          cell.textContent=v;
          if (months[i].month===month) cell.className='report-focus';
          if (String(v).endsWith('%')) cell.style.color=parseFloat(v)<0?'#fda4af':'#5eead4';
        });
        grid.push([label,...values]);
      }
    }
  }
  store.onchange = () => {
    el('branch-select').value = store.value;
    handleBranchChange(store.value, false);
    draw();
  };
  period.onchange=draw;
  goal.oninput=draw;
  draw();
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('已複製到剪貼簿');
    } catch {
      const area=document.createElement('textarea');
      el('modal-body').prepend(area);
      area.value=text;
      area.select();
      if(document.execCommand('copy')) { area.remove(); showToast('已複製到剪貼簿'); }
      else showToast('請手動複製已選取的內容');
    }
  }
  el('copy-summary').onclick=()=>copy(summary);
  el('copy-kpi').onclick=()=>copy(grid.map(row=>row.join('\t')).join('\n'));
  el('export-kpi').onclick=()=>{
    const csv=grid.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    link.download=`Storeasy-KPI-${branch}-${year}-${+period.value?'Q'+period.value:'全年'}.csv`;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
}
