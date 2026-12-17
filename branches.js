// Each row owns its customer IDs, unit prefix, operational load and local work.
function buildOperations(state) {
  const profiles = {
    tucheng:['Q'],
    chongqing:['CQ','楊舒涵 林秉叡 陳佳琪 何健豪 宋怡婷 吳家珊 許庭維',2,2,'入口雨遮修繕驗收','古董家具','需確認貨梯寬度'],
    zhonghe3:['ZH','莊志偉 蘇品妍 游雅惠 張宏宇 王婉琪 彭哲維',1,2,'測試一樓門禁備援電池','網拍包材','每週三固定補貨'],
    xinzhuang:['XZ','鄭子恩 方惠玲 陳威廷 洪詩雅 李冠霖 葉玉珍',1,1,'地下室除濕機排水檢查','露營用品','希望靠近停車區'],
    kaohsiung:['KH','吳明翰 謝思妤 蔡承家 郭欣宜 胡博鈞 周欣儀',1,2,'巡視冷氣排水管線','攝影器材','需要乾燥的上層倉'],
    banqiao:['BQ','余珮君 黃凱翔 梁依婷 陳佳蓉 廖宥廷 江品萱 林俊毅 許子瑜',2,3,'盤點推車並更換腳輪','搬家紙箱','週末需預留卸貨位置'],
    zhongxiao:['ZX','蔡孟潔 高志豪 賴韻如 朱以安 曾家豪 吳芷晴 侯嘉明',1,3,'確認夜間照明定時器','服飾樣品','租金需開立公司發票'],
    museum:['KB','鍾欣怡 林建良 楊佩瑄 黃士軒 黃芷芸 施庭宇 李明蓁',2,1,'核對消防設備巡檢表','展覽道具','希望可短租到展期結束'],
    hsinchu:['HC','徐雅婷 陳柏勳 劉冠宇 蘇郁文 羅怡伶 張家瑞 趙子謙',1,2,'檢查電梯口防撞護條','書籍和小型家電','搬家日期尚待房東確認']
  };
  const fields=['overdueList','expiringList','rawAccessRecords','leadsList','todos','vacantUnits','refundList'];
  const data=Object.fromEntries(fields.map(field=>[field,state[field]]));
  for (const rows of Object.values(data)) for (const row of rows) row.branchKey ??= 'tucheng';
  const sizes=data.vacantUnits.splice(0);
  for (const [i,[key,profile]] of Object.entries(profiles).entries()) {
    const [prefix,names,late,due,task,items,note]=profile;
    const b=state.branches[key];
    for (const [layer,counts] of [['上層',b.vacantUpper],['下層',b.vacantLower]]) {
      for (const [size,count] of [counts.u100,counts.u220,counts.o221].entries()) {
        for (let j=0;j<count;j++) {
          const base=size===0 && j===0 && (layer==='下層'||i%2===0) ? {volume:'50 才',dim:'83 x 90 x 190 cm',m1:'$1,250'} : sizes[2*size+(i+j+Number(layer==='上層'))%2];
          const rent=Number(base.m1.replace(/[$,]/g,'')) + [0,250,-100,-150,-250,150,400,-50,200][i] + (layer==='下層'?150:0);
          // Round the monthly rate before calculating the full term.
          const price=(months,percent)=>{
            const monthly=Math.round(rent*percent/1000)*10;
            return '$'+(monthly*months).toLocaleString('en-US');
          };
          const [width,depth] = base.dim.split(' x ').map(Number);
          const height = (layer==='上層'?[150,165,175]:[190,205,220])[(i+j+size)%3];
          const dim = [width,depth*190/height,height].map(cm=>Math.round(cm/5)*5).join(' x ')+' cm';
          data.vacantUnits.push({...base,dim,branchKey:key,layer,unit:prefix+(layer==='上層'?'U':'D')+(101+size*12+j+i),
            m1:price(1,100),m3:price(3,95),m6:price(6,90),m12:price(12,85)});
        }
      }
    }
    const pastNames = ['林書瑋 黃怡君 陳彥安 周子涵 曾柏均','徐惠玲 蔡明志','吳怡欣 張育誠 陳彥廷','王思齊 蔡宜庭','許哲豪 孫靜宜','劉佳雯 張智翔 黃韋廷','高雅芳 曾國豪','鄭佳穎 洪振宇','邱奕辰 邵子芸 楊佳欣'];
    pastNames[i].split(' ').forEach((accountName,j) => {
      const n=i*7+j;
      const moveOutDate=new Date(Date.UTC(2026,10-j,26-n%21)).toISOString().slice(0,10).replaceAll('-','/');
      data.refundList.push({
        id:'past-'+key+'-'+j, branchKey:key, accountName, moveOutDate,
        unit:prefix+(j%2 && key!=='kaohsiung'?'U':'D')+String(65+j+i).padStart(3,'0'), completed:true,
        depositAmount:'$'+(2600+n%17*200).toLocaleString('en-US'),
        bankCode:['012','013','822'][n%3], branchName:['營業部','信義分行','民生分行'][n%3],
        accountNo:'DEMO'+String(501+n).padStart(8,'0'),hasEmptyPhoto:true,hasBankbookCopy:true,
        photoNote:moveOutDate+' 已完成倉位點交，確認無遺留物並收回門禁卡。'
      });
    });
    if (!i) continue;
    const people=names.split(' ').map((name,j)=>({
      name,branchKey:key,unit:prefix+(j%2 && key!=='kaohsiung'?'U':'D')+(12+i+j*3),phone:'09'+(10+i*7+j)+'-'+(311+i*23+j*41)+'-'+(853-i*37-j*31),
      email:prefix.toLowerCase()+'.'+(372+i*32+j*19)+'@example.com'
    }));
    for (let j=0;j<late+due;j++) {
      const overdue=j<late, n=i*7+j, months=[1,3,6,12][n%4];
      const day=overdue? 8+n%8 : 18+(n*3)%12;
      const rent=1350+(n*7%36)*100;
      const unpaid=overdue && (i+j)%2===1 ? rent : 0;
      const id=(overdue?'ov-':'ex-')+key+'-'+j;
      const erpNote=['請於到期前兩週以簡訊提醒。','平日晚上六點後方便接聽電話。','請先寄送發票再安排請款。','續約報價請寄到登記信箱。'][n%4];
      const noteText=unpaid?'已寄出繳款通知，待核對入帳。':overdue?'電話未接，已留言詢問是否續租。':['已寄送續約報價，等待回覆。','已詢問搬遷日期，週五再聯絡。','客戶考慮改為半年繳，已提供試算。'][n%3];
      data[overdue?'overdueList':'expiringList'].push({...people[j],id,unpaid,termMonths:months,erpNote,note:noteText,
        leaseStart:new Date(Date.UTC(2026,11-months,day)).toISOString().slice(0,10),checked:!overdue && n%3===0,
        history:[months,months===1?7+i:1+j,rent,['轉帳','信用卡','國泰分期','中信分期','7-11繳款','全家繳款'][n%6]],
        tracking:['12/'+(overdue?day:14)+' '+(10+j)+':25','聯繫',noteText]});
    }
    const lead=people.at(-1), follow=people.at(-2);
    for (const [person,category,goods,request] of [[lead,'waitlist',items,note],[follow,'followup',['','辦公文件','模型收藏','餐飲設備','換季衣物','自行車','婚禮布置品','教學器材','兒童家具'][i],'已看倉，請於 '+(10+i)+' 點後回電確認租期。']]) {
      data.leadsList.push({id:key+'-'+category,branchKey:key,category,name:person.name,phone:person.phone,volume:(60+10*i+(person===lead?0:30))+' 才',
        neededDate:'12/'+(17+i),items:goods,note:request,tracking:['12/15 '+(10+i)+':10','電話',goods+'，'+request]});
    }
    for (const [category,text] of Object.entries({'預約':(10+i)+':30 帶看 · '+lead.name+'（'+items+'）','日常':task,'其他':'整理'+b.name+'本週續租及退倉單據'}))
      data.todos.push({id:key+category,branchKey:key,category:category==='日常'?'工務/IT':'店務',text,completed:false,
        due:'2026-12-'+(category==='預約'?17+i:category==='日常'?16:20+i),repeat:category==='日常'?'每天':'',
        leadId:category==='預約'?key+'-waitlist':null,
        detail:category==='日常'?'請到現場確認處理狀況，拍照留存並記錄後續需追蹤的項目。':'請依倉號核對本週合約與點交單，註記缺件並交接。'});
    for (let day=9;day<=15;day++) {
      for (let j=0;j<2+(day+i)%3;j++) {
        const person=people[(j+day)% (people.length-2)];
        const min=480+j*171+(day*19+i*41)%110;
        const app=(i+j+day)%4===0;
        for (const [k,m] of [min,min+12+(i*11+j*7+day)%58].entries()) {
          if (day===15 && i%3===0 && !j && k) continue;
          data.rawAccessRecords.push({branchKey:key,seq:data.rawAccessRecords.length+1,gate:b.name,unit:person.unit,name:person.name,
            datetime:'2026/12/'+String(day).padStart(2,'0')+' '+new Date((m*60+(i*13+j*3+k*23)%60)*1000).toISOString().slice(11,19),
            dept:app?'大門':k?'大門-出':'大門-進',status:app?'藍芽開門':'卡號正確',cardNo:app?'收多易App':prefix+'-'+(410+people.indexOf(person))});
        }
      }
    }
  }
  // Longer leases are searchable without expanding the dashboard's 15-day window.
  const tenants = [
    '林思涵 許博文 陳宇庭 黃家綺','施冠宇 葉佳蓉 方筱雅 吳宗翰','張凱翔 溫品妤 李詩穎 江志遠',
    '高詠晴 劉昱安 梁家銘 陳姵君','周奕辰 蘇郁晴 董庭瑄 王俊廷','賴志豪 黃湘婷 邱文傑 吳雅欣',
    '蔡雨彤 宋佳恩 趙承翰 鄭家瑋','林鈺婷 馬柏霖 徐思妤 何宥安','謝育誠 陳美琪 廖佳怡 楊子豪'
  ];
  Object.entries(profiles).forEach(([key,[prefix]],i) => {
    tenants[i].split(' ').forEach((name,j) => {
      const n=i*4+j, termMonths=[1,3,6,12][j];
      const start=new Date(Date.UTC(2027,[0,0,1,4][j]-termMonths,[4,19,20,8][j]+i));
      const note=['希望於到期前一週以簡訊提醒。','請先寄續約報價至登記信箱。','平日下午方便接聽電話。','續約前需確認公司發票資料。'][j];
      data.expiringList.push({id:'future-'+key+'-'+j,branchKey:key,name,unit:prefix+(j%2 && key!=='kaohsiung'?'U':'D')+String(51+j+i).padStart(3,'0'),
        phone:'09'+(32+n)+'-'+(713-n*11)+'-'+(214+n*19),email:'member'+(528+n*73)+'@example.com',
        leaseStart:start.toISOString().slice(0,10),termMonths,checked:false,unpaid:0,erpNote:note,note,
        history:[termMonths,[8,3,2,1][j],1550+n%13*150,['轉帳','信用卡','中信分期','國泰分期'][j]],
        tracking:['12/'+(13+j%3)+' '+(11+i)+':20','電話',note]});
    });
  });
  return data;
}
