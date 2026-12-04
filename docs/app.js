
(function () {
  "use strict";

  const PAGE_META = {
    home:{en:"HOME",zh:"旅行總覽"},
    itinerary:{en:"ITINERARY",zh:"四日行程"},
    transport:{en:"TRANSPORT",zh:"交通資訊"},
    food:{en:"FOOD",zh:"美食地圖"},
    bookings:{en:"BOOKINGS",zh:"預約資訊"},
    budget:{en:"BUDGET",zh:"旅費管理"},
    preparation:{en:"PREPARATION",zh:"行前準備"}
  };
  const STORAGE_KEY = "okinawa-trip-checks";
  const state = {data:null,page:"home",day:1,foodFilter:"all",checks:{},reduceMotion:false,seaFrame:0};

  const $ = (sel,root=document)=>root.querySelector(sel);
  const $$ = (sel,root=document)=>Array.from(root.querySelectorAll(sel));

  function esc(value){
    return String(value==null?"":value).replace(/[&<>"']/g,function(ch){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch];
    });
  }
  function money(amount,currency){
    const n=Number(amount);
    if(!Number.isFinite(n))return "未記錄";
    const prefix=currency==="TWD"?"NT$":currency==="USD"?"US$":currency==="JPY"?"¥":currency+" ";
    return prefix+n.toLocaleString("en-US",{maximumFractionDigits:2});
  }
  function fmtDate(date,weekday){
    const p=String(date||"").split("-");
    if(p.length!==3)return date||"";
    const weekMap={Tuesday:"二",Wednesday:"三",Thursday:"四",Friday:"五",Saturday:"六",Sunday:"日",Monday:"一"};
    const day=weekMap[weekday]||weekday;
    return Number(p[1])+"/"+Number(p[2])+(day?"（"+day+"）":"");
  }
  function statusLabel(status){
    const map={
      planned:"行程規劃",
      optional:"彈性安排",
      schedule_provided_by_user:"使用者提供的航班時間",
      listing_information:"商品頁資訊",
      pending_reservation:"訂位待確認",
      purchased_and_reserved:"已購買／已預約",
      paid_and_booked_by_user:"已付款／已預約",
      not_reserved:"尚未預約",
      not_purchased:"尚未購買",
      reservation_not_confirmed:"訂位尚未確認",
      reservation_not_confirmed_by_user:"訂位尚未確認",
      app_installed_order_not_yet_placed:"App 已安裝，尚未下單",
      estimate:"估算資訊",
      pending:"待處理"
    };
    return map[status]||status||"待確認";
  }
  function statusClass(status){
    if(["purchased_and_reserved","paid_and_booked_by_user","booked","confirmed"].includes(status))return "done";
    if(["not_reserved","not_purchased","reservation_not_confirmed","pending","app_installed_order_not_yet_placed"].includes(status))return "pending";
    return "estimate";
  }
  function pill(text,kind){
    return '<span class="pill '+esc(kind||"")+'">'+esc(text)+'</span>';
  }
  function pageHeader(en,title,desc){
    return '<div class="page-heading"><div><div class="en-title">'+esc(en)+'</div><h1>'+esc(title)+'</h1><p>'+esc(desc||"")+'</p></div></div>';
  }
  function mapSearch(query){
    return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(query||"");
  }
  function directions(origin,destination){
    return "https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent(origin||"")+"&destination="+encodeURIComponent(destination||"");
  }
  function dateCountdown(){
    const start=new Date(2026,11,15);
    const end=new Date(2026,11,19);
    const now=new Date();
    const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    const target=new Date(2026,11,15);
    const diff=Math.ceil((target-today)/86400000);
    if(now>=start&&now<end){
      const day=Math.floor((today-target)/86400000)+1;
      return {value:"DAY 0"+day,label:"旅程進行中"};
    }
    if(diff>0)return {value:String(diff).padStart(2,"0"),label:"DAYS TO GO"};
    return {value:"DONE",label:"旅程已結束"};
  }
  function navIcon(name){
    const paths={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',itinerary:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 10h16m-11 4h6"/>',transport:'<path d="M5 17h14l-1-9H6Z"/><path d="M7 17v3m10-3v3M8 10h8"/>',food:'<path d="M7 3v7m-3-7v4a3 3 0 0 0 6 0V3m-3 7v11m10-18v18m0-18c3 2 4 5 4 8h-4"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',bookings:'<path d="M4 6h16v14H4zM8 3v6m8-6v6M4 11h16"/>',budget:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18m-6 5h3"/>',preparation:'<path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="9"/>'};
    return '<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(paths[name]||paths.more)+'</svg>';
  }
  document.querySelectorAll("[data-icon]").forEach(el=>{el.innerHTML=navIcon(el.dataset.icon);});
  function animalStamps(){
    return '<div class="animal-stamps" aria-hidden="true">'+
      '<span class="animal-stamp"><svg viewBox="0 0 32 32"><path d="M4 17c6-8 16-9 22-3l3-2-1 7-4-2c-6 7-15 7-20 0Z"/><path d="M11 12l2-4m5 4 2-4M12 19l-1 5m8-5 2 5"/></svg></span>'+
      '<span class="animal-stamp"><svg viewBox="0 0 32 32"><path d="M16 5c5 0 9 5 9 11s-4 11-9 11-9-5-9-11 4-11 9-11Z"/><path d="M16 5V2m0 27v-3M7 11 3 8m22 3 4-3M7 21l-4 3m22-3 4 3"/></svg></span>'+
      '<span class="animal-stamp"><svg viewBox="0 0 32 32"><path d="M4 18c5-3 8-10 12-10s7 7 12 10c-4 1-7 5-12 5S8 19 4 18Z"/><path d="M16 23v7m-5-13 5 2 5-2"/></svg></span>'+
      '<span class="animal-stamp"><svg viewBox="0 0 32 32"><path d="M16 29V4m0 8c-5-1-7-5-7-8m7 13c5-1 7-5 7-8m-7 13c-5-1-8-4-9-7m9 12c5-1 8-4 9-7"/></svg></span>'+
    '</div>';
  }

  function renderHome(){
    const d=state.data;
    const countdown=dateCountdown();
    const pending=d.to_do.filter(x=>x.status!=="done");
    const urgent=pending.filter(x=>x.priority==="high").slice(0,5);
    const tripDays=d.days||[];
    const out=d.flights.outbound, ret=d.flights.return;
    const hotel=d.hotel;
    const pendingBookings=d.bookings.filter(b=>!["purchased_and_reserved","paid_and_booked_by_user","booked"].includes(b.status));
    const dayCards=tripDays.map(day=>{
      const schedules=day.schedule||day.schedule_estimate||[];
      const label=day.theme||"";
      return '<article class="day-preview"><button type="button" data-day="'+day.day+'">'+
        '<span class="day-no">DAY 0'+day.day+'</span><div class="day-date">'+esc(fmtDate(day.date))+'</div>'+
        '<b>'+esc(label)+'</b><p>'+esc(schedules.length?schedules.length+" 個行程節點":"巴士一日遊・多站停留")+'</p>'+
        '<span class="text-link" style="margin-top:12px">查看行程 ↗</span></button></article>';
    }).join("");
    const actionRows=urgent.map((task,i)=>'<div class="action-row"><span class="action-index">0'+(i+1)+'</span><div><b>'+esc(task.task)+'</b><small>優先處理 · '+esc(task.priority)+'</small></div>'+pill("待完成","pending")+'</div>').join("");
    $("#page-home").innerHTML=
      pageHeader("THE JOURNEY AT A GLANCE","沖繩四日・海島旅行手冊","四人同行｜2026 年 12 月 15 日至 18 日｜不自駕旅行")+
      '<section class="hero" aria-label="沖繩旅行封面">'+
        '<div class="hero-copy"><div class="eyebrow">OKINAWA · JAPAN · 2026</div>'+
          '<h2>把海風，<br>留進四日旅程。</h2>'+
          '<p class="hero-desc">從那霸街巷到古宇利藍海，四天三夜的琉球散策。行程、交通、餐廳與預約，集中在這本隨身旅行手冊。</p>'+
          '<div class="hero-meta"><span>12.15 — 12.18</span><span>4 DAYS / 3 NIGHTS</span><span>4 TRAVELERS</span></div>'+
          '<div class="hero-stats"><div class="hero-stat"><strong>'+esc(countdown.value)+'</strong><span>'+esc(countdown.label)+'</span></div><div class="hero-stat"><strong>04</strong><span>TRAVEL DAYS</span></div></div>'+
        '</div><div class="hero-visual"><canvas id="ink-sea-canvas" aria-hidden="true"></canvas><div class="sea-caption">RYUKYU ISLANDS · 2026</div></div>'+
      '</section>'+
      '<div class="section-head"><div><div class="eyebrow">FLIGHT & STAY</div><h2>旅程基本資料</h2><p>出發、抵達與住宿一頁掌握。</p></div></div>'+
      '<div class="grid">'+
        '<section class="card span-7"><div class="card-title">✈ 航班資訊 · '+esc(d.flights.airline)+'</div>'+
          '<div class="small">去程 · '+esc(fmtDate(out.date))+' · '+esc(out.flight_number||"航班號未提供")+'</div>'+
          '<div class="flight-row"><div><div class="airport-code">'+esc(out.from)+'</div><div class="airport-name">高雄小港</div></div><div class="flight-middle"><span>'+esc(out.departure_local)+' → '+esc(out.arrival_local)+'</span><div class="flight-line"></div><small class="micro">'+esc(out.aircraft||"機型未提供")+' · '+esc(out.cabin_class||"艙等未提供")+'</small></div><div style="text-align:right"><div class="airport-code">'+esc(out.to)+'</div><div class="airport-name">那霸機場</div></div></div>'+
          '<div class="rule"></div><div class="small">回程 · '+esc(fmtDate(ret.date))+' · '+esc(ret.flight_number||"航班號未提供")+'</div>'+
          '<div class="flight-row"><div><div class="airport-code">'+esc(ret.from)+'</div><div class="airport-name">那霸機場</div></div><div class="flight-middle"><span>'+esc(ret.departure_local)+' → '+esc(ret.arrival_local)+'</span><div class="flight-line"></div><small class="micro">'+esc(ret.aircraft||"機型未提供")+' · '+esc(ret.cabin_class||"艙等未提供")+'</small></div><div style="text-align:right"><div class="airport-code">'+esc(ret.to)+'</div><div class="airport-name">高雄小港</div></div></div>'+
          '<div class="small">航班號、機型與艙等依使用者提供；訂位代碼未存入此專案。</div></section>'+
        '<section class="card span-5"><div class="card-kicker">ACCOMMODATION · 3 NIGHTS</div><div class="hotel-name">'+esc(hotel.name)+'</div><p class="small">'+esc(hotel.name_zh)+' · '+esc(fmtDate(hotel.check_in))+' 入住至 '+esc(fmtDate(hotel.check_out))+' 退房。</p><p class="small">'+esc(hotel.address)+'</p><a class="text-link" href="'+mapSearch(hotel.address||hotel.name)+'" target="_blank" rel="noopener">飯店位置 ↗</a>'+
          '<div class="booking-kv"><div><span>最近車站</span><b>旭橋站</b></div><div><span>步行估計</span><b>4–7 分鐘</b></div><div><span>同行人數</span><b>4 人</b></div></div>'+
          '<p class="micro" style="margin-top:11px">訂房憑證與訂房編號未存於此網站。</p></section>'+
      '</div>'+
      '<div class="section-head"><div><div class="eyebrow">FOUR DAYS, FOUR MOODS</div><h2>四日行程速覽</h2><p>先掌握每天主題，需要時再進入時間軸。</p></div><button class="soft-button" data-nav="itinerary">完整行程 ↗</button></div>'+
      '<div class="overview-days">'+dayCards+'</div>'+
      '<div class="section-head"><div><div class="eyebrow">BEFORE DEPARTURE</div><h2>出發前優先事項</h2><p>尚未完成的高優先級事項。</p></div><button class="text-link" data-nav="preparation">查看完整待辦 ↗</button></div>'+
      '<section class="card"><div class="action-list">'+(actionRows||'<div class="empty-state">目前沒有高優先級待辦。</div>')+'</div>'+
        '<div class="rule"></div><div class="small">另有 '+pending.length+' 項待辦尚未完成；'+pendingBookings.length+' 項預約／商品需要進一步確認。</div></section>'+
      '<div class="section-head"><div><div class="eyebrow">JOURNAL NOTES</div><h2>這趟旅程的三個重點</h2></div><button class="text-link" data-nav="food">前往美食地圖 ↗</button></div>'+
      '<div class="grid">'+
        '<div class="card span-4"><div class="card-kicker">DAY 02 · NAHA</div><div class="card-title">那霸散策與首里城</div><p class="small">12/16 首里城正殿指定時段尚待預約；晚間 19:00 吉伊卡哇餐廳四人 BOX 座已預約。</p></div>'+
        '<div class="card span-4"><div class="card-kicker">DAY 03 · KOURI</div><div class="card-title">古宇利島蝦蝦飯</div><p class="small">KOURI SHRIMP 必吃。App 當日 11:00 起下單，還需先確認 20 分鐘停留是否可往返店舖。</p></div>'+
        '<div class="card span-4"><div class="card-kicker">DAY 04 · AIRPORT</div><div class="card-title">機場蘋果派採買</div><p class="small">沖縄ミレメーレ蘋果派列為回程優先採買；先完成報到與託運。</p></div>'+
      '</div>'+
      animalStamps();
  }

  function getAgenda(day){
    if(day.day===1){
      return day.schedule.map(x=>({
        time:({after_arrival:"抵達後",evening:"晚間",flexible:"彈性安排"}[x.time]||x.time),
        title:x.activity.includes("KHH")?x.activity+" · "+state.data.flights.outbound.flight_number:x.activity,
        description:x.activity.includes("KHH")?state.data.flights.airline+" · "+state.data.flights.outbound.aircraft+" · "+state.data.flights.outbound.cabin_class:x.status==="pending_reservation"?"訂位及最後點餐時間待確認。":x.status==="optional"?"視營業時間與體力彈性安排。":"",
        status:x.status,
        location:x.activity.includes("KHH")?"高雄小港機場":x.activity.includes("OKA")?"那霸機場":x.activity.includes("THE NEST")?"THE NEST NAHA":x.activity.includes("Buchi")?"那霸久茂地": "那霸市區",
        type:x.activity.includes("前往")?"transport":"visit"
      }));
    }
    if(day.day===2){
      return day.schedule_estimate.map(x=>({
        time:x.time,title:x.activity,
        description:x.activity.includes("首里城")? "正殿內部已預約 15:30–15:59；4 張成人電子票，合計 JPY 4,000。整體參觀約 90–120 分鐘。":x.activity.includes("吉伊卡哇")?"四人 BOX 沙發座已預約；餐券面額 JPY 6,000。":x.activity.includes("早餐")||x.activity.includes("ぶくぶく")?"營業資訊待最後確認。":"",
        location:x.activity.includes("波上宮")?"波上宮":x.activity.includes("牧志")?"牧志公設市場":x.activity.includes("壺屋")?"壺屋通":x.activity.includes("首里")?"首里城／西来院":x.activity.includes("PARCO")?"SAN-A PARCO CITY":x.activity.includes("吉伊")?"PARCO CITY 1F":"那霸市區",
        type:x.time==="19:00"?"reservation":x.activity.includes("交通")?"transport":"visit",
        important:x.time==="19:00"||x.activity.includes("首里城"),
        details:x.activity.includes("PARCO CITY")
          ?"購物樓層：1F 吉伊卡哇餐廳（19:00 四人 BOX 座已預約）；2F niko and...；3F Shisa Okinawa／沖繩風獅爺商品。"
          :x.activity.includes("首里城")
            ?"正殿內部指定時段已完成預約：2026/12/16 15:30–15:59。共 4 張成人電子票，每張 JPY 1,000，總額 JPY 4,000。請準備四張各自的 QR code，於守禮門檢票口及正殿入口各出示一次。整體參觀建議預留約 90–120 分鐘。"
            :""
      }));
    }
    if(day.day===3){
      const tour=day.tour;
      const list=[
        {time:tour.meeting_time,title:"Palette Kumoji 集合",location:tour.preferred_meeting_point,description:tour.status==="purchased_and_reserved"?"四人訂購已完成。請於 08:35 集合，08:45 準時出發；已確認集合地點為 Palette Kumoji。":"請提前 10 分鐘抵達；集合點與商品購買狀態仍待確認。",type:"transport",important:true},
        {time:tour.departure_time,title:"中北部巴士出發",location:"Palette Kumoji／縣廳前對面",description:"前往美麗海水族館。",type:"transport"},
      ];
      tour.tour_stops.forEach(stop=>{
        const isKouri=stop.place.includes("古宇利島");
        list.push({
          time:"其後",title:isKouri?"古宇利島海灘＋KOURI SHRIMP 蝦蝦飯":stop.place,location:stop.place,
          description:"停留約 "+stop.stay_minutes+" 分鐘。"+(stop.admission_included===true?"行程資料列為包含入場。":stop.admission_included===false?"門票未包含。":"")+(stop.notes?" "+stop.notes:""),
          type:"visit",important:isKouri,
          details:isKouri&&tour.kouri_shrimp?tour.kouri_shrimp.critical_notes.join(" "):"",
          fee:stop.admission_per_person?money(stop.admission_per_person.amount,stop.admission_per_person.currency)+"／人":null
        });
      });
      list.push({time:"約 "+tour.estimated_return.time,title:"縣廳前解散",location:tour.estimated_return.place,description:"依路況可能變動；解散後步行至國際通用餐。",type:"transport"});
      day.evening_plan.forEach(e=>list.push({time:e.time,title:e.activity,location:"那霸市區",description:"",type:"visit"}));
      return list;
    }
    return day.schedule.map(x=>({
      time:x.time,
      title:x.activity.includes("OKA")?x.activity+" · "+state.data.flights.return.flight_number:x.activity,
      location:x.activity.includes("機場")||x.activity.includes("OKA")?"那霸機場":x.activity.includes("KHH")?"高雄小港機場":"THE NEST NAHA／那霸",
      description:x.activity.includes("OKA")?state.data.flights.airline+" · "+state.data.flights.return.aircraft+" · "+state.data.flights.return.cabin_class:x.status==="estimate"?"行程估算，請依當日交通及航空公司規定調整。":"",
      type:x.activity.includes("前往")?"transport":"visit"
    }));
  }

  function renderDay(){
    const day=state.data.days.find(x=>x.day===state.day)||state.data.days[0];
    const agenda=getAgenda(day);
    const dayNotes=day.notes||[];
    const extraNotes=day.transport_notes||[];
    const tourNotes=day.tour?day.tour.listing_notes:[];
    const dateLabel=fmtDate(day.date,day.weekday);
    const timeline=agenda.map((item,i)=>{
      const kind=item.type==="transport"?"transport":item.important?"important":"";
      const status=item.status?pill(statusLabel(item.status),statusClass(item.status)):"";
      return '<article class="timeline-item '+kind+'"><div class="timeline-time">'+esc(item.time)+'<small>0'+(i+1)+'</small></div><div class="timeline-rail"><i class="timeline-dot"></i></div><div class="timeline-copy"><h3>'+esc(item.title)+'</h3>'+
        '<div class="location-line">'+esc(item.location||"")+(item.fee?' · '+esc(item.fee):"")+(status?" · "+status:"")+'</div>'+
        (item.description?'<p>'+esc(item.description)+'</p>':"")+
        (item.details?'<details><summary>展開重要提醒</summary><p>'+esc(item.details)+'</p></details>':"")+
        (item.location?'<a class="text-link" target="_blank" rel="noopener" href="'+mapSearch(item.location)+'">Google Maps ↗</a>':"")+
        '</div></article>';
    }).join("");
    const notes=[...dayNotes,...extraNotes,...tourNotes];
    const notesHtml=notes.length?'<div class="day-notes">'+notes.map(n=>'<div class="inline-note">'+esc(n)+'</div>').join("")+'</div>':"";
    $("#itinerary-detail").innerHTML=
      '<div class="timeline-shell"><div class="timeline-heading"><div><div class="eyebrow">DAY 0'+day.day+' · '+esc(dateLabel)+'</div><h2>'+esc(day.theme)+'</h2><p>依原始行程資料整理；時間未提供的停靠點保留「其後」，不自行推定。</p></div>'+pill(day.day===3?"團體巴士行程":day.day===2?"含已預約晚餐":"行程規劃","ocean")+'</div>'+
      '<div class="timeline-legend"><span class="legend-dot"><i></i>一般活動</span><span class="legend-dot"><i class="red"></i>重要預約／優先事項</span><span class="legend-dot"><i class="square"></i>交通移動</span></div>'+
      '<div class="rule"></div><div class="timeline-list">'+timeline+'</div>'+notesHtml+'</div>';
    $$(".day-switch,.itinerary-overview button").forEach(b=>b.classList.toggle("active",Number(b.dataset.day)===state.day));
  }

  function renderItinerary(){
    const d=state.data.days;
    $("#page-itinerary").innerHTML=
      pageHeader("FOUR DAYS IN OKINAWA","四日行程","每日時間軸是旅程核心。切換日期即可查看當天活動、移動與重要提醒。")+
      '<div class="timeline-intro"><div class="small">DAY SELECT · 點選日期切換行程</div><div class="day-switcher">'+d.map(x=>'<button class="day-switch" type="button" data-day="'+x.day+'">DAY 0'+x.day+'<small>'+esc(fmtDate(x.date))+'</small></button>').join("")+'</div></div>'+
      '<div class="itinerary-overview">'+d.map(x=>'<button type="button" data-day="'+x.day+'"><span>DAY 0'+x.day+' · '+esc(fmtDate(x.date))+'</span><b>'+esc(x.theme)+'</b></button>').join("")+'</div>'+
      '<div id="itinerary-detail"></div>';
    renderDay();
  }

  function renderTransport(){
    const d=state.data;
    const routes=d.site_support.transport_routes||[];
    const cards=routes.map(route=>{
      const fare=route.fare?
        (route.fare.min?money(route.fare.min,route.fare.currency)+"–"+money(route.fare.max,route.fare.currency):money(route.fare.amount,route.fare.currency))+
        (route.fare.basis?" · "+route.fare.basis:""):"未記錄";
      const share=route.per_person_share?'<div><span>四人均分參考</span><b>'+money(route.per_person_share.min,route.per_person_share.currency)+'–'+money(route.per_person_share.max,route.per_person_share.currency)+'／人</b></div>':"";
      const groupFare=route.group_fare?'<div><span>四人合計</span><b>'+money(route.group_fare.amount,route.group_fare.currency)+'</b></div>':"";
      return '<article class="route-card"><div class="card-kicker">'+esc(route.mode)+'</div><div class="route-pair"><div class="route-point"><small>FROM</small><b>'+esc(route.origin)+'</b></div><div class="route-arrow">→</div><div class="route-point"><small>TO</small><b>'+esc(route.destination)+'</b></div></div>'+
        '<div class="route-meta"><div><span>預估時間</span><b>'+esc(route.time||"未記錄")+'</b></div><div><span>費用參考</span><b>'+esc(fare)+'</b></div><div><span>同行人數</span><b>'+esc(route.people||4)+' 人</b></div>'+groupFare+share+'</div>'+
        '<p>'+esc(route.status||"")+'</p><p>'+esc(route.note||"")+'</p><p><b>備選方式：</b>'+esc(route.alternative||"原始資料未提供")+'</p>'+
        '<a class="text-link" target="_blank" rel="noopener" href="'+directions(route.origin,route.destination)+'">Google Maps 路線 ↗</a></article>';
    }).join("");
    $("#page-transport").innerHTML=
      pageHeader("GETTING AROUND","交通資訊","四人同行、不自駕。保留原始交通報價與估算，未知費用明確標記，不把歷史報價當成固定車資。")+
      '<div class="grid"><div class="card span-8"><div class="card-title">交通安排原則</div><div class="action-list">'+d.transport.principles.map((x,i)=>'<div class="action-row"><span class="action-index">0'+(i+1)+'</span><div><b>'+esc(x)+'</b></div></div>').join("")+'</div></div>'+
      '<div class="card span-4"><div class="card-kicker">TRAVEL PARTY</div><div class="stat-value latin">04</div><div class="small">四人同行 · 不租車</div><div class="rule"></div><div class="small">步行、Yui Rail、路線巴士、Uber／計程車與團體一日遊。</div></div></div>'+
      '<div class="section-head"><div><div class="eyebrow">KNOWN ROUTE REFERENCES</div><h2>已整理的交通路線</h2><p>僅呈現資料中有來源的時間與費用；其他項目保留待查。</p></div></div>'+
      '<div class="route-grid">'+cards+'</div>'+
      '<div class="section-head"><div><div class="eyebrow">IMPORTANT NOTES</div><h2>四人搭乘提醒</h2></div></div>'+
      '<div class="inline-note warning">Uber／計程車請以 App 當下總價為準，確認車型是否可乘坐四人及行李空間；四人共乘時再比較每人分攤成本。首里至 PARCO 的 JPY 2,300–2,999 是先前看過的估價，不是目前保證價格。</div>'+
      '<div class="section-head"><div><div class="eyebrow">TRANSPORT NOT RECORDED</div><h2>尚未有可靠數值的項目</h2></div></div>'+
      '<div class="grid">'+
        '<div class="card span-4"><div class="card-title">單軌與路線巴士</div><p class="small">除機場至旭橋站的先前票價參考外，其他班次與費率尚未整理；出發前依官方時刻表確認。</p></div>'+
        '<div class="card span-4"><div class="card-title">市區步行距離</div><p class="small">住宿靠近旭橋站與那霸巴士總站；其餘路段未有完整步行分鐘數，不在此推定。</p></div>'+
        '<div class="card span-4"><div class="card-title">交通總預算</div><p class="small">'+esc(d.transport.transport_total_note||"尚未建立可靠總額；依實際車資更新。")+'</p></div>'+
      '</div>';
  }

  function foodBucket(area){
    if(area.includes("牧志")||area.includes("那霸"))return area.includes("機場")?"airport":"naha";
    if(area.includes("古宇利"))return "kouri";
    if(area.includes("美國村")||area.includes("北谷・美國村"))return "american";
    if(area.includes("機場"))return "airport";
    return "others";
  }
  function renderFood(){
    const groups=state.data.food_recommendations.groups||[];
    const flat=[];
    groups.forEach(group=>group.restaurants.forEach(shop=>flat.push({...shop,groupArea:group.area,bucket:foodBucket(group.area),date:group.date})));
    const labels=[
      ["all","全部 13 間"],["naha","Naha 那霸"],["kouri","Kouri Island 古宇利島"],
      ["american","American Village 美國村"],["airport","Airport 機場"],["others","Others 其他"]
    ];
    const filters=labels.map(([key,label])=>'<button type="button" class="filter-button '+(state.foodFilter===key?"active":"")+'" data-food-filter="'+key+'">'+label+'</button>').join("");
    const cards=flat.map(shop=>{
      const kouri=shop.name.includes("KOURI SHRIMP");
      const priority=shop.fit.includes("必吃")||shop.fit.includes("優先");
      const category=shop.category||"在地美食";
      const hours=shop.hours||"原始資料未提供";
      const price=shop.price||"原始資料未提供價格";
      const address=shop.address||"原始資料未提供地址";
      const detail=shop.notes||"";
      const map=mapSearch(shop.address||shop.name);
      return '<article class="food-card '+(kouri?"featured":"")+'" data-bucket="'+shop.bucket+'">'+
        '<div class="food-card-header"><div><div class="food-type">'+esc(category)+'</div><h3>'+esc(shop.name)+'</h3><div class="food-area">'+esc(shop.groupArea)+'</div></div>'+
        (priority?pill(kouri?"Day 3 必吃":"回程優先採買","accent"):pill(shop.fit,""))+'</div>'+
        '<p>'+esc(detail.length>105?detail.slice(0,102)+"…":detail)+'</p>'+
        '<div class="food-actions"><a class="text-link" href="'+map+'" target="_blank" rel="noopener">Google Maps ↗</a>'+(shop.source?'<a class="text-link" href="'+esc(shop.source)+'" target="_blank" rel="noopener">店家／參考來源 ↗</a>':"")+'</div>'+
        '<details><summary>展開店址、營業資訊與行程備註</summary><div class="food-detail-body">'+
        '<p><b>地址：</b>'+esc(address)+'</p><p><b>營業時間：</b>'+esc(hours)+'</p><p><b>價格：</b>'+esc(price)+'</p>'+(kouri?'<p><b>電話：</b>'+esc(state.data.days[2].tour.kouri_shrimp.phone)+'</p>':"")+
        '<p><b>行程適配：</b>'+esc(shop.fit||"未標記")+'</p><p><b>補充：</b>'+esc(detail)+'</p>'+
        '<div class="food-actions"><a class="text-link" href="'+map+'" target="_blank" rel="noopener">開啟地圖 ↗</a>'+(shop.source?'<a class="text-link" href="'+esc(shop.source)+'" target="_blank" rel="noopener">原始資料 ↗</a>':"")+'</div>'+
        '</div></details></article>';
    }).join("");
    $("#page-food").innerHTML=
      pageHeader("A TASTE OF OKINAWA","美食地圖","依旅程區域篩選 13 間餐廳與特色美食。價格、營業時間與店址只在原始資料有記錄時呈現。")+
      '<div class="inline-note">美國村自由活動約 50 分鐘，建議挑 1–2 間；古宇利島蝦蝦飯為 Day 3 必吃重點，但 20 分鐘停留是否足以往返店舖仍待供應商確認。</div>'+
      '<div class="food-filters" role="group" aria-label="依地區篩選美食">'+filters+'</div>'+
      '<div class="food-grid" id="food-grid">'+cards+'</div>'+
      '<p class="micro" style="margin-top:14px">店家營業資訊來自先前整理；出發前請再次核對。原始資料未記錄的價格不自行填入。</p>';
    applyFoodFilter();
  }
  function applyFoodFilter(){
    $$(".food-card").forEach(card=>card.hidden=state.foodFilter!=="all"&&card.dataset.bucket!==state.foodFilter);
    $$("[data-food-filter]").forEach(b=>b.classList.toggle("active",b.dataset.foodFilter===state.foodFilter));
  }

  function renderBookings(){
    const data=state.data;
    const list=data.bookings.map(b=>{
      const kind=statusClass(b.status);
      let date=fmtDate(b.date);
      const expenseMatch=state.data.expenses.find(e=>e.item.includes("吉伊卡哇餐廳")&&b.item.includes("吉伊卡哇"));
      const paid=b.paid?money(b.paid.amount,b.paid.currency):expenseMatch?money(expenseMatch.amount,expenseMatch.currency):"付款狀態未確認";
      const seats=b.seats?b.seats+" 人":(b.item.includes("巴士")?"4 人同行，尚未確認結帳":"未記錄");
      const time=b.time||b.booking_time||"尚未記錄";
      let place=b.item.includes("吉伊")?"PARCO CITY 1F":b.item.includes("首里城")?"首里城":b.item.includes("Buchi")?"那霸久茂地":"中北部一日遊";
      let note=b.note||"";
      if(b.voucher)note+=(note?" ":"")+"餐券面額 "+money(b.voucher.amount,b.voucher.currency)+"。";
      if(b.status==="not_purchased")note+="商品起價不是確認結帳金額。";
      return '<article class="status-row"><div><h3>'+esc(b.item)+'</h3><p>'+esc(note||"依目前行程資料記錄。")+'</p>'+
        '<div class="status-meta"><span class="pill">'+esc(date)+'</span><span class="pill">'+esc(time)+'</span><span class="pill">'+esc(seats)+'</span></div>'+
        '<div class="booking-kv"><div><span>地點</span><b>'+esc(place)+'</b></div><div><span>付款紀錄</span><b>'+esc(paid)+'</b></div><div><span>狀態來源</span><b>原始專案資料</b></div></div></div>'+
        pill(statusLabel(b.status),kind)+'</article>';
    }).join("");
    const tour=data.days[2].tour;
    const kouri=tour.kouri_shrimp;
    const altMeetings=tour.alternative_meeting_points.map(p=>'<div class="expense-row"><div><b>'+esc(p.place)+'</b><small>集合 '+esc(p.meeting_time)+' · 出發 '+esc(p.departure_time)+'</small></div><div class="expense-amount">備選</div></div>').join("");
    const altReturn=tour.alternative_return_point?'<div class="expense-row"><div><b>'+esc(tour.alternative_return_point.place)+'</b><small>'+esc(tour.alternative_return_point.status)+'</small></div><div class="expense-amount">'+esc(tour.alternative_return_point.time)+'</div></div>':"";
    const tourNotes=tour.listing_notes.map(n=>'<p>• '+esc(n)+'</p>').join("");
    const confirmedTotal=tour.confirmed_total?money(tour.confirmed_total.amount,tour.confirmed_total.currency):"尚未提供";
    const cancellation=tour.cancellation_policy;
    const cancellationMarkup=cancellation
      ?'<div class="inline-note warning" style="margin-top:12px"><b>取消與更改政策｜'+esc(cancellation.type)+'</b><br>'+esc(cancellation.summary)+'<br>'+esc(cancellation.discount_rule)+'</div>'
      :"";

    $("#page-bookings").innerHTML=
      pageHeader("RESERVATIONS & TICKETS","預約資訊","已完成、尚未完成及仍需確認的預約集中於此。未取得憑證的項目不標示為已付款。")+
      '<div class="section-head"><div><div class="eyebrow">BOOKING STATUS</div><h2>預約與票券</h2><p>'+data.bookings.filter(b=>["purchased_and_reserved","paid_and_booked_by_user"].includes(b.status)).length+' 項已完成；其餘項目需確認。</p></div></div>'+
      '<div class="status-list">'+list+'</div>'+
      '<details class="accordion"><summary>第三天巴士一日遊｜集合與備選地點</summary><div class="accordion-body">'+
        '<p><b>商品：</b>'+esc(tour.title)+' · ID '+esc(tour.product_id)+'</p>'+
        '<p><b>首選集合：</b>'+esc(tour.preferred_meeting_point)+'；'+esc(tour.meeting_time)+' 集合，'+esc(tour.departure_time)+' 出發。</p>'+
        '<p><b>訂購狀態：</b>'+esc(statusLabel(tour.status))+'；<b>四人確認總價：</b>'+esc(confirmedTotal)+'</p>'+
        '<p><b>計畫解散：</b>'+esc(tour.estimated_return.time)+' · '+esc(tour.estimated_return.place)+'。</p>'+
        cancellationMarkup+
        '<div class="task-group-title">備選集合點（以已確認的 Palette Kumoji 為主）</div>'+altMeetings+
        '<div class="task-group-title">備選解散點</div>'+altReturn+
        '<div class="task-group-title">商品頁注意事項</div>'+tourNotes+
      '</div></details>'+
      '<div class="section-head"><div><div class="eyebrow">SPECIAL PICKUP</div><h2>KOURI SHRIMP 官方 App 取餐</h2></div>'+pill("12/17 · 當日 11:00 起","accent")+'</div>'+
      '<section class="card"><div class="card-title">'+esc(kouri.name)+' · Mobile Order</div>'+
        '<p class="small">'+esc(kouri.status==="app_installed_order_not_yet_placed"?"官方 App 已安裝，尚未下單。":statusLabel(kouri.status))+'</p>'+
        '<div class="booking-kv"><div><span>下單開放</span><b>日本時間 11:00</b></div><div><span>取餐位置</span><b>店舖 2F</b></div><div><span>原行程停留</span><b>約 20 分鐘</b></div></div>'+
        '<p class="small"><b>地址：</b>'+esc(kouri.address)+'<br><b>電話：</b>'+esc(kouri.phone)+'</p>'+
        '<details class="accordion"><summary>App 下單與取餐步驟</summary><div class="accordion-body">'+kouri.pickup_process.map((step,i)=>'<p>'+(i+1)+'. '+esc(step)+'</p>').join("")+'</div></details>'+
        '<div class="inline-note" style="margin-top:13px">'+esc(kouri.critical_notes[2])+'</div>'+
        '<p class="small">'+esc(kouri.critical_notes[3])+'</p>'+
        '<div class="food-actions"><a class="text-link" target="_blank" rel="noopener" href="'+esc(kouri.official_mobile_order_info)+'">官方 App 點餐說明 ↗</a><a class="text-link" target="_blank" rel="noopener" href="'+esc(kouri.official_website)+'">官方網站 ↗</a></div></section>';
  }

  function expenseCategory(item){
    if(item.includes("機票"))return "機票";
    if(item.includes("住宿"))return "住宿";
    if(item.includes("餐廳")||item.includes("餐券"))return "餐飲";
    if(item.includes("巴士")||item.includes("交通"))return "交通";
    if(item.includes("萬座毛")||item.includes("首里城")||item.includes("門票"))return "門票";
    return "其他";
  }

  function paymentText(status){
    const map={
      paid_and_booked_by_user:"已付款／已預約",
      not_purchased:"尚未購買",
      pay_on_site_if_tour_taken:"現場支付（若參加此行程）",
      payment_status_not_reconfirmed:"付款狀態未重新確認"
    };
    return map[status]||status||"尚待確認";
  }
  function renderBudget(){
    const expenses=state.data.expenses;
    const currencies=["TWD","JPY","USD"];
    const currencyNames={TWD:"新台幣",JPY:"日圓",USD:"美元"};
    const groups=currencies.map(currency=>{
      const entries=expenses.filter(x=>x.currency===currency);
      if(!entries.length)return "";
      return '<section class="currency-section"><div class="currency-heading"><h3>'+currency+'</h3><span class="small">'+currencyNames[currency]+' · 不換算、不混加</span></div>'+
        entries.map(e=>{
          let amount=money(e.amount,e.currency);
          let basis=e.per_person?"每人 "+money(e.per_person,e.currency):"";
          if(e.basis)basis=e.basis;
          let group=e.group_estimate? "四人估算 "+money(e.group_estimate,e.group_currency):"";
          let voucher=e.voucher_face_value?"餐券面額 "+money(e.voucher_face_value,e.voucher_currency):"";
          return '<div class="expense-row"><div><span class="pill" style="margin-bottom:5px">'+esc(expenseCategory(e.item))+'</span><b>'+esc(e.item)+'</b><small>'+esc(paymentText(e.payment_status))+(basis?" · "+esc(basis):"")+(group?" · "+esc(group):"")+(voucher?" · "+esc(voucher):"")+'</small></div><div class="expense-amount">'+esc(amount)+'</div></div>';
        }).join("")+'</section>';
    }).join("");
    const transport=state.data.transport.known_reference_quotes;
    const routeLines=transport.map(x=>'<div class="expense-row"><div><b>'+esc(x.route)+'</b><small>'+esc(x.status)+'</small></div><div class="expense-amount">'+(x.price_per_person_one_way?esc(money(x.price_per_person_one_way,x.currency))+"/人":x.vehicle_price_min?esc(money(x.vehicle_price_min,x.currency))+"–"+esc(money(x.vehicle_price_max,x.currency))+"/車":"未記錄")+'</div></div>').join("");
    $("#page-budget").innerHTML=
      pageHeader("TRIP EXPENSES","旅費管理","依原始幣別分開顯示，區分已付款、待付款與預估金額。不推定匯率，也不把不同幣別合併。")+
      '<div class="grid"><div class="card span-4 stat-card"><div class="stat-label">已知 TWD 項目</div><div class="stat-value">TWD</div><p class="small">機票與吉伊卡哇餐券／預約等原幣別項目。</p></div><div class="card span-4 stat-card"><div class="stat-label">已知 JPY 項目</div><div class="stat-value">JPY</div><p class="small">萬座毛入場費與餐券面額等記錄分開列示。</p></div><div class="card span-4 stat-card"><div class="stat-label">已知 USD 項目</div><div class="stat-value">USD</div><p class="small">THE NEST NAHA 三晚住宿總額。</p></div></div>'+
      groups+
      '<div class="section-head"><div><div class="eyebrow">TRANSPORT ESTIMATES</div><h2>交通費用參考</h2><p>歷史票價與 App 報價，不是固定車資。</p></div></div>'+
      '<section class="card">'+routeLines+'<div class="inline-note warning" style="margin-top:12px">交通總額尚未建立可靠數值。Uber 價格依時段、車型及需求變動，請以當下 App 為準。</div></section>';
  }

  function loadChecks(){
    try{
      state.checks=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}");
      if(!state.checks||typeof state.checks!=="object")state.checks={};
    }catch(e){state.checks={};}
  }
  function saveChecks(){
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state.checks));}
    catch(e){showToast("此瀏覽器無法儲存勾選狀態");}
    updateTaskProgress();
  }
  function updateTaskProgress(){
    const all=state.data.to_do||[];
    const done=all.filter(t=>Object.prototype.hasOwnProperty.call(state.checks,t.id)?state.checks[t.id]===true:t.status==="done").length;
    const count=$("#task-progress-count");
    const bar=$("#task-progress-fill");
    const text=$("#task-progress-text");
    if(count)count.textContent=done+" / "+all.length;
    if(text)text.textContent=done+" 項完成，尚餘 "+(all.length-done)+" 項";
    if(bar)bar.style.width=(all.length?done/all.length*100:0)+"%";
  }
  function renderTask(t){
    const checked=Object.prototype.hasOwnProperty.call(state.checks,t.id)?state.checks[t.id]===true:t.status==="done";
    const desc=t.priority==="high"?"優先處理":t.priority==="medium"?"一般確認":"低優先級";
    return '<label class="task-item '+(checked?"done":"")+'"><input type="checkbox" data-task="'+esc(t.id)+'" '+(checked?"checked":"")+'><span><b>'+esc(t.task)+'</b><small>'+desc+' · '+esc(t.status==="pending"?"尚未完成":"")+'</small></span>'+pill(checked?"已完成":desc,checked?"done":t.priority==="high"?"pending":"estimate")+'</label>';
  }
  function renderPreparation(){
    const d=state.data;
    const todo=d.to_do||[];
    const high=todo.filter(t=>t.priority==="high"),medium=todo.filter(t=>t.priority==="medium"),low=todo.filter(t=>t.priority==="low");
    const prep=d.site_support.preparation;
    const weather=d.site_support.weather;
    const sourceList=[...weather.sources,...d.site_support.reference_links].map(s=>'<div class="source-row"><span>'+esc(s.label)+'</span><a class="text-link" href="'+esc(s.url)+'" target="_blank" rel="noopener">來源 ↗</a></div>').join("");
    const categories=[
      ["衣物與天氣",prep.entry_and_documents.slice(0,0).concat(weather.clothing)],
      ["入境與重要文件",prep.entry_and_documents],
      ["付款與現金",prep.payment],
      ["網路與電源",prep.connectivity_and_power],
      ["常備用品",prep.health_and_essentials],
      ["行李整理",prep.luggage]
    ];
    $("#page-preparation").innerHTML=
      pageHeader("BEFORE YOU GO","行前準備","天氣、入境、付款、網路與待辦集中整理。勾選狀態保存在目前使用的裝置與瀏覽器。")+
      '<div class="grid"><div class="card span-7"><div class="card-title">🌦 那霸 12 月氣候基準</div><div class="booking-kv"><div><span>月平均氣溫</span><b>19.0°C</b></div><div><span>日最高均溫</span><b>21.5°C</b></div><div><span>日最低均溫</span><b>16.8°C</b></div></div><p class="small">月降水量平年值約 110 mm · 季節風向以北北東風為參考。</p>'+
      '<div class="rule"></div><div class="card-title">12/15–12/18 逐日趨勢參考</div><div class="overview-days">'+weather.daily_reference.map(w=>'<div class="day-preview"><span class="day-no">'+esc(fmtDate(w.date))+'</span><div class="day-date">'+w.high_c+'° / '+w.low_c+'°</div><p>'+esc(w.description)+'</p></div>').join("")+'</div><p class="micro" style="margin-top:12px">'+esc(weather.disclaimer)+'</p></div>'+
      '<div class="card span-5"><div class="card-title">行前提醒</div><div class="action-list">'+categories[0][1].map(x=>'<div class="action-row"><span class="action-index">✦</span><div><b>'+esc(x)+'</b></div></div>').join("")+'</div><div class="inline-note warning" style="margin-top:12px">天氣數值為歷史趨勢估算，不是即時預報。出發前 2–3 天重新確認。</div></div></div>'+
      '<div class="section-head"><div><div class="eyebrow">CHECKLIST</div><h2>共同出發清單</h2><p>每個人都能在自己的裝置勾選；目前不會自動同步其他人的手機。</p></div><div class="pill" id="task-progress-count">0 / '+todo.length+'</div></div>'+
      '<div class="card"><div class="small" id="task-progress-text"></div><div class="progress-track"><div class="progress-fill" id="task-progress-fill"></div></div>'+
      '<div class="task-group-title">優先處理</div><div class="task-list">'+high.map(renderTask).join("")+'</div>'+
      '<details class="accordion"><summary>其他待辦 · '+(medium.length+low.length)+' 項</summary><div class="accordion-body"><div class="task-group-title">一般確認</div><div class="task-list">'+medium.map(renderTask).join("")+'</div><div class="task-group-title">低優先級</div><div class="task-list">'+low.map(renderTask).join("")+'</div></div></details></div>'+
      '<div class="section-head"><div><div class="eyebrow">TRAVEL ESSENTIALS</div><h2>旅行準備資訊</h2></div></div>'+
      categories.slice(1).map((cat,i)=>'<details class="accordion"><summary>'+esc(cat[0])+'</summary><div class="accordion-body">'+cat[1].map(x=>'<p>• '+esc(x)+'</p>').join("")+'</div></details>').join("")+
      '<details class="accordion"><summary>免稅資訊</summary><div class="accordion-body"><p>'+esc(prep.tax_free.status)+'</p><p>'+esc(prep.tax_free.note)+'</p></div></details>'+
      '<details class="accordion"><summary>緊急聯絡資訊</summary><div class="accordion-body"><p>'+esc(prep.emergency_contacts.status)+'</p><p>'+esc(prep.emergency_contacts.note)+'</p></div></details>'+
      '<details class="accordion"><summary>旅行相關檔案</summary><div class="accordion-body">'+(d.site_support.project_files||[]).map(f=>'<p><b>'+esc(f.label)+'</b> · '+esc(f.description)+'<br><a class="text-link" href="'+esc(f.path)+'" target="_blank" rel="noopener">開啟檔案 ↗</a></p>').join("")+'</div></details>'+
      '<details class="accordion"><summary>資料來源與待確認資訊</summary><div class="accordion-body"><div class="source-list">'+sourceList+'</div><p class="micro">原始專案沒有提供的聯絡電話、免稅店清單與未確認的交通時間，均保留為待補資料。</p></div></details>';
    updateTaskProgress();
  }

  function openMore(){
    $("#more-backdrop").classList.add("open");
    $("#more-sheet").classList.add("open");
    const trigger=$("[data-open-more]");
    if(trigger)trigger.setAttribute("aria-expanded","true");
    $("#more-backdrop").setAttribute("aria-hidden","false");
    $("#more-sheet").setAttribute("aria-hidden","false");
  }
  function closeMore(){
    $("#more-backdrop").classList.remove("open");
    $("#more-sheet").classList.remove("open");
    const trigger=$("[data-open-more]");
    if(trigger)trigger.setAttribute("aria-expanded","false");
    $("#more-backdrop").setAttribute("aria-hidden","true");
    $("#more-sheet").setAttribute("aria-hidden","true");
  }
  function setPage(page,updateHash){
    if(!PAGE_META[page])return;
    state.page=page;
    $$(".page").forEach(el=>el.classList.toggle("active",el.id==="page-"+page));
    $$("[data-nav]").forEach(el=>el.classList.toggle("active",el.dataset.nav===page));
    const moreButton=$("[data-open-more]");
    if(moreButton)moreButton.classList.toggle("active",["bookings","budget","preparation"].includes(page));
    $("#mobile-page-label").textContent=PAGE_META[page].zh;
    $("#desktop-page-label").textContent=PAGE_META[page].en;
    if(updateHash!==false)history.replaceState(null,"","#"+page);
    closeMore();
    // The richer particle scene is mounted by ocean-life.js.
    if(page==="itinerary")renderDay();
    window.scrollTo({top:0,behavior:state.reduceMotion?"auto":"smooth"});
  }
  function showToast(text){
    const toast=$("#toast");
    if(!toast)return;
    toast.textContent=text;toast.classList.add("show");
    window.clearTimeout(state.toastTimer);
    state.toastTimer=window.setTimeout(()=>toast.classList.remove("show"),2200);
  }
  function bindEvents(){
    document.addEventListener("click",function(e){
      const nav=e.target.closest("[data-nav]");
      if(nav){setPage(nav.dataset.nav);return;}
      const day=e.target.closest("[data-day]");
      if(day){state.day=Number(day.dataset.day);if(day.closest("#page-home"))setPage("itinerary");else renderDay();return;}
      const filter=e.target.closest("[data-food-filter]");
      if(filter){state.foodFilter=filter.dataset.foodFilter;applyFoodFilter();return;}
      if(e.target.closest("[data-open-more]")){openMore();return;}
      if(e.target.closest("[data-close-more]")){closeMore();return;}
      if(e.target.closest("[data-refresh]")){location.reload();return;}
    });
    document.addEventListener("change",function(e){
      if(e.target.matches("[data-task]")){
        const id=e.target.dataset.task;
        state.checks[id]=e.target.checked;
        e.target.closest(".task-item").classList.toggle("done",e.target.checked);
        saveChecks();
        const task=state.data.to_do.find(t=>t.id===id);
        if(task)showToast(e.target.checked?"已完成："+task.task:"已取消完成狀態");
      }
    });
    document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMore();});
    window.addEventListener("hashchange",function(){
      const page=location.hash.replace("#","");
      if(PAGE_META[page])setPage(page,false);
    });
  }

  function startSeaCanvas(){
    const canvas=$("#ink-sea-canvas");if(!canvas)return;
    if(canvas.dataset.ready==="true"){if(canvas._seaRun)canvas._seaRun();return;}
    canvas.dataset.ready="true";const ctx=canvas.getContext("2d",{alpha:true});if(!ctx)return;
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");state.reduceMotion=media.matches;
    let width=0,height=0,dpr=1,points=[],fish=[],raf=0,last=0;
    function makePoints(){
      points=[];fish=[];const cols=Math.max(28,Math.min(64,Math.round(width/10))),rows=Math.max(13,Math.min(30,Math.round(height/9)));
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const z=(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;points.push({x:(x+z*.28)*width/cols,y:y*height/rows,r:.55+((x*3+y*5)%5)*.12,p:x*.17+y*.11});}
      const step=width<360?8:7;
      for(let gy=-30;gy<=30;gy+=step)for(let gx=-76;gx<=65;gx+=step){
        const body=gx*gx/3721+gy*gy/625<=1,tail=gx>48&&gx<78&&Math.abs(gy)<(gx-48)*.72,fin=gx>0&&gx<28&&gy>19&&gy<37-gx*.25;
        if(body||tail||fin){const z=Math.sin(gx*12.9898+gy*78.233)*43758.5453;fish.push({x:gx,y:gy,p:Math.abs(z%6),r:.8+Math.abs(z%8)*.1,tail:gx>48});}
      }
    }
    function resize(){const r=canvas.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,1.35);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);makePoints();draw(0);}
    function draw(t){
      ctx.clearRect(0,0,width,height);const time=t*.00022;
      for(const p of points){const wave=Math.sin(p.x*.018+time+p.p)*7+Math.cos(p.x*.009-time*.7+p.p)*5,depth=(Math.sin(p.x*.012+time*1.2+p.p)+1)/2;ctx.beginPath();ctx.arc(p.x,p.y+wave,p.r,0,Math.PI*2);ctx.fillStyle="rgba(20,37,58,"+(.12+depth*.25)+")";ctx.fill();}
      const scale=Math.min(width*.0035,height*.0032,1.08),cx=width*.53,cy=height*.51;
      for(const p of fish){const tail=p.tail?Math.sin(time*4.2+p.p)*8:0,x=cx+p.x*scale*1.8+tail*scale,y=cy+p.y*scale*1.8+Math.sin(time*2.1)*4+Math.sin(time*1.4)*3;ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fillStyle=p.tail?"rgba(44,118,134,.72)":"rgba(20,37,58,.76)";ctx.fill();}
      ctx.beginPath();ctx.moveTo(0,height*.76);for(let x=0;x<=width;x+=5)ctx.lineTo(x,height*.76+Math.sin(x*.012+time*1.4)*8+Math.sin(x*.026-time)*3);ctx.strokeStyle="rgba(44,118,134,.15)";ctx.stroke();
    }
    function tick(now){if(document.hidden||state.page!=="home"){raf=0;return;}if(now-last>48){draw(now);last=now;}raf=requestAnimationFrame(tick);}
    function run(){if(media.matches){draw(0);return;}if(!raf&&!document.hidden&&state.page==="home")raf=requestAnimationFrame(tick);}
    canvas._seaRun=run;resize();if(!media.matches)run();document.addEventListener("visibilitychange",()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;}else run();});
    if(media.addEventListener)media.addEventListener("change",()=>{if(media.matches){if(raf)cancelAnimationFrame(raf);raf=0;draw(0);}else run();});window.addEventListener("resize",()=>{resize();if(!media.matches)run();},{passive:true});
  }
  async function init(){
    try{
      const response=await fetch("./trip-data.json",{cache:"no-cache"});
      if(!response.ok)throw new Error("HTTP "+response.status);
      state.data=await response.json();
    }catch(error){
      $("#app-content").innerHTML='<div class="loading-shell"><h1>旅行資料暫時無法載入</h1><p>請確認網路連線後重新整理。若持續發生，請回報資料載入錯誤。</p><button class="primary-button" onclick="location.reload()">重新載入</button></div>';
      return;
    }
    loadChecks();
    const pages=["home","itinerary","transport","food","bookings","budget","preparation"];
    renderHome();renderItinerary();renderTransport();renderFood();renderBookings();renderBudget();renderPreparation();
    bindEvents();
    const initial=location.hash.replace("#","");
    setPage(PAGE_META[initial]?initial:"home",false);
    if("serviceWorker" in navigator){
      window.addEventListener("load",function(){
        navigator.serviceWorker.register("./sw.js").then(reg=>reg.update()).catch(()=>{});
      });
    }
  }

  document.addEventListener("DOMContentLoaded",init);
})();
