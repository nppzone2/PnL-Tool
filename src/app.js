// ---- Phân quyền (ROLE do trang đăng nhập gán: "admin" | "npp")
const ROLE=window.__ROLE||"npp",IS_ADMIN=ROLE==="admin",NPP_TABS=["pl","price","ops","dep"];
const tabOk=t=>IS_ADMIN||NPP_TABS.includes(t);
const GIS_SKUS=[["BVC","Bia Viet Can 24s (330)"],["BVP","Bia Viet Bottle 20s (355)"],["H025","Heineken 0.0 MalBev Sleek Can 4x6s (250)"],["HP","Heineken Bottle 24s (330)"],["HS","Heineken Sleek Can 24s (330)"],["HS2","Heineken Silver Sleek Can 24s (250)"],["HSB","Heineken Silver Bottle 24s (330)"],["HSC","Heineken Silver Sleek Can 24s (330)"],["HSD","Heineken Silver Draught Keg (20L)"],["SB6","Strongbow Berries Sleek Can 4x6s (320)"],["SD6","SB Dark Fruit Sleek Can 4x6s (320)"],["SM32","Strongbow Mixed Sleek Can 24s (320)"],["TC25","Tiger Sleek Can 24s (250)"],["TCS","Tiger Sleek Can 24s (330)"],["TD","Tiger Draught Keg (20L)"],["TMC","Tiger Smooth Can 24s (330)"],["TP","Tiger Bottle 24s (330)"],["TS","Tiger Crystal Bottle 24s (330)"],["TS25","Tiger Crystal Sleek Can 24s (250)"],["TSS","Tiger Crystal Sleek Can 24s (330)"]];
const EXTRA_NAMES={HA12:"Heineken Silver 12 chai nhôm 330",LC:"Larue thùng 24 lon 330",BIX:"Bivina Export thùng 24 lon 330",SG6:"SB táo khay 4x6 lon 320",SPB:"SB Dứa Lựu thùng 24 chai 330"};
const SKU_NAME=Object.assign({},EXTRA_NAMES,Object.fromEntries(GIS_SKUS));
const ON_FORM=new Set(GIS_SKUS.map(s=>s[0]));
const DEFAULT_CHAN={"Grocery Store":"OFF","Sub Distributor":"SDIS","Wholesaler":"OFF","Quan Nhau Mainstream":"ON","Grocery Store - Home Delivery":"OFF","Beverage Retail Store":"OFF","Group Social":"ON","Quan Nhau Top":"ON","Quan An":"ON","Quan Nhau Economy":"ON","Food Caterer":"ON","Independent Minimart":"OFF","Beer Café":"OFF","Quan Nhau":"ON"};
const CH=["SDIS","OFF","ON"];
const OPS=[["depTruck","Depreciation truck/3 wheels","Khấu hao xe tải, 3 bánh","tr"],["depFork","Depreciation Forklift","Khấu hao xe nâng","wh"],["depTools","Depreciation/Tools","Khấu hao thiết bị văn phòng","mg"],["petro","Transport Petro fees (truck)","Phí xăng dầu xe tải, 3 bánh","tr"],["bike","Transport fees (Bike)","Phí giao hàng xe máy","tr"],["trOther","Transporation other fee","Chi phí khác cho giao hàng","tr"],["hireWh","Hiring Warehouse","Thuê kho (m² × chi phí/m²)","wh"],["driver","Delivery & Driver","Tài xế & giao hàng (Qty = số người, VND = tổng tiền)","tr"],["whKeeper","WH Keeper & Accountant","Lương nhân viên Kế toán, Thủ kho","mg"],["dsm","DSM cost","Nhân viên DSM","mg"],["mgmt","Management cost","Lương nhân viên Quản lý","mg"],["office","Office expenses","Điện / nước / văn phòng phẩm","mg"],["otherFee","Other fees","Chi phí phát sinh, giao tế…","mg"]];
const MKS=[["mkWs","Wholesales","Chiết khấu khách hàng sỉ","mk"],["mkRt","Retailers","Chiết khấu khách hàng lẻ","mk"],["mkOt","Others","CK bán hàng khác / chương trình","mk"],["capInt","Interest expenses","Lãi vay (số tiền & % lãi suất/tháng)","cap"],["capBad","Bad debt provision","Dự phòng nợ xấu","cap"],["capOt","Others","Chi phí vốn khác","cap"]];
const OIS=[["cdAmt","CD Amount","Hệ thống HVN","Detail"],["cdInt","CD Interest","Hệ thống HVN","Detail"],["dip","DIP Amount","Hệ thống HVN","Detail"],["oiOther","Other (Increase price/Promotion)","Thu nhập từ tăng giá, KM","Detail"],["cit","Income Tax (CIT) %","Thuế thu nhập DN","GIS"]];
const ICS=[["curAcc","Current account","Tài khoản thanh toán","GIS"],["credit","Credit for Outlets","Công nợ thị trường","GIS"],["fixed","Remaining value fixed assets","Giá trị TS còn lại (số nhập EDE)","GIS"],["inv","Inventory","Tồn kho","Detail"],["cdHold","CD hold","Hệ thống HVN","Detail"],["deposit","Cash deposit & DMF","Hệ thống HVN","Detail"]];
const GRP={wh:"Warehouse",tr:"Transportation",mg:"Management",mk:"Market investment",cap:"Capital cost"};
const GRPKEYS={wh:["hireWh","depFork"],tr:["depTruck","petro","bike","trOther","driver"],mg:["whKeeper","dsm","mgmt","office","otherFee","depTools"],mk:["mkWs","mkRt","mkOt"],cap:["capInt","capBad","capOt"]};

const $=s=>document.querySelector(s);
const fmt=(n,d=0)=>(n!=null&&isFinite(n))?n.toLocaleString("vi-VN",{maximumFractionDigits:d,minimumFractionDigits:d}):"–";
const inp=(id,ph)=>`<input class="v" id="${id}" inputmode="decimal"${ph?` placeholder="${ph}"`:""}>`;
const mLbl=m=>"T"+(+m.slice(5))+"/"+m.slice(0,4);
const addM=(m,k)=>{let y=+m.slice(0,4),mo=+m.slice(5)+k;while(mo<1){mo+=12;y--}while(mo>12){mo-=12;y++}return y+"-"+String(mo).padStart(2,"0")};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const LS={get(k,d){try{const v=localStorage.getItem("npppl:"+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem("npppl:"+k,JSON.stringify(v))}catch(e){}}};

// ---- state
// Gói dữ liệu EDE Input + SaleOut by Segment nhúng lúc build (GitHub Actions); số Admin nạp tay trên máy sẽ ghi đè
const BUN=(typeof BUNDLE!=="undefined"&&BUNDLE)||{};
// Số Admin nạp tay trên máy chỉ được dùng khi mới hơn gói dữ liệu trong bản build (số nạp trước đây không có mốc thời gian thì lấy bản build)
const pickSrc=k=>{const g=LS.get(k,null),b=BUN[k]||null;return g&&g.file&&(!b||(g.ts&&(!BUN.ts||g.ts>BUN.ts)))?g:b};
const isBuild=k=>!!BUN[k]&&pickSrc(k)===BUN[k];
// PnL Detail trong gói dữ liệu (hoặc Admin nạp tay trên máy) ghi đè số tháng của NPP trong bản build, không cần DATA_KEY
const PNL_SRC=pickSrc("pnl");
const CUR_PL=(()=>{const d=new Date();let y=d.getFullYear(),m=d.getMonth();m-=1;if(m<0){m+=12;y-=1}return y+"-"+String(m+1).padStart(2,"0")})();
if(PNL_SRC)for(const id in PNL_SRC.data){const x=PNL_SRC.data[id];let n=NPP.find(z=>z.id===id);
  if(!n){n={code:x.code,id,region:"",area:"",months:{}};NPP.push(n)}
  Object.assign(n.months,x.months);
  // Tháng đang làm P&L luôn là M-1 so với hôm nay: tháng đó và các tháng sau luôn mở (chưa chốt) dù đã có dòng PnL Detail
  for(const k of Object.keys(n.months))if(k>=CUR_PL)n.months[k].open=true;
  // Tháng mở (chưa chốt) chỉ giữ một tháng ngay sau tháng chốt cuối cùng
  const ks=Object.keys(n.months).filter(k=>!n.months[k].open).sort(),last=ks[ks.length-1];
  if(last)for(const k of Object.keys(n.months))if(n.months[k].open&&k<=last)delete n.months[k]}
const S={fuelAdj:LS.get("fuelAdj",{}),tmsSum:LS.get("tmsSum",{}),fuel:LS.get("fuel",{}),fuelW:LS.get("fuelW",50),soSum:LS.get("soSum",{}),so:LS.get("so",null)||SO_DEFAULT,gis:pickSrc("gis")||{file:null,prices:{}},soseg:pickSrc("soseg"),sibuy:pickSrc("sibuy"),chan:LS.get("chan",null)||{...DEFAULT_CHAN},prices:LS.get("prices",{})};

// ---- benchmarks (closed months only)
const gsum=(m,g)=>GRPKEYS[g].reduce((a,k)=>a+(m[k]||0),0);
function agg(list){const V=list.reduce((a,m)=>a+m.vol,0),s=k=>list.reduce((a,m)=>a+m[k],0);
  const o={V,pat:s("pat")/V,gc:(s("rev")-s("cogs")-s("disc"))/V,oi:(s("cdAmt")+s("cdInt")+s("dip")+s("oiOther"))/V,roi:list.reduce((a,m)=>a+m.roi,0)/list.length*100,patPct:s("pat")/s("rev")*100};
  for(const g in GRPKEYS)o[g]=list.reduce((a,m)=>a+gsum(m,g),0)/V;o.opex=o.wh+o.tr+o.mg+o.mk+o.cap;return o}
const closed=n=>Object.entries(n.months).filter(([k,m])=>!m.open);
const BM=agg(NPP.flatMap(n=>closed(n).map(e=>e[1])));
NPP.forEach(n=>{n.avg=agg(closed(n).map(e=>e[1]));const c=closed(n).sort((a,b)=>a[0]<b[0]?1:-1)[0][1];n.lastSell=c.rev/c.vol});

const daysIn=m=>new Date(+m.slice(0,4),+m.slice(5),0).getDate();
NPP.forEach(n=>{const c=closed(n).sort((a,b)=>a[0]<b[0]?1:-1).slice(0,3);n.credHist=c.map(([k,m])=>[k,m.credit/(m.rev/daysIn(k))]).reverse();n.credDays=n.credHist.reduce((a,x)=>a+x[1],0)/n.credHist.length;
  const [lk,lm]=c[0];n.curCheck={m:lk,act:lm.curAcc,est:lm.rev/workDays(lk)*1.5}});
const GRP_CRED=NPP.reduce((a,n)=>a+n.credDays,0)/NPP.length;
// ---- helpers
const cur=()=>NPP[+$("#selNpp").value];
const mon=()=>$("#selMon").value;
// Một phần lỗi không được làm trống cả trang: báo lỗi ngay trong khung P&L để dễ kiểm tra
function showErr(e){const m=(e&&e.message)||String(e);console.error(e);const o=$("#out");if(o&&!o.innerHTML.trim())o.innerHTML=`<p class="errtxt">Chưa hiển thị được số liệu: ${esc(m)}. Thử chọn lại NPP hoặc tháng; nếu vẫn lỗi, gửi dòng thông báo này cho người phát triển.</p>`}
function safe(f){try{return f()}catch(e){showErr(e)}}
window.addEventListener("error",e=>showErr(e.error||e.message));
const parseNum=v=>{if(typeof v==="number")return v;let s=String(v??"").replace(/[^\d.,-]/g,"");if(!s)return 0;
  if(/^-?\d{1,3}([.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,"");else if(s.includes(",")&&s.includes("."))s=s.lastIndexOf(",")>s.lastIndexOf(".")?s.replace(/\./g,"").replace(",","."):s.replace(/,/g,"");else s=s.replace(",",".");
  const n=parseFloat(s);return isFinite(n)?n:0};
const parse=s=>{s=String(s??"").replace(/\s/g,"").replace(/\./g,"").replace(",",".");const n=parseFloat(s);return isFinite(n)?n:0};
const isBlank=id=>{const el=$("#"+id);return !el||el.value.trim()===""};
const set=(id,n)=>{const el=$("#"+id);if(el)el.value=(n===""||n==null||!isFinite(n))?"":fmt(n,Math.abs(n%1)>1e-9?2:0)};
const val=id=>{const el=$("#"+id);if(!el)return 0;if(el.value.trim()===""&&el.dataset.ref)return parse(el.dataset.ref);return parse(el.value)};
document.addEventListener("focusout",e=>{const el=e.target;if(el.id&&el.matches&&el.matches("input.v[inputmode]")&&el.value.trim()!=="")set(el.id,parse(el.value))});
document.addEventListener("focusin",e=>{if(e.target.matches&&e.target.matches("input.v"))e.target.select()});

// SO volume by sku × channel for current NPP & month
// Ưu tiên file SaleOut by Segment (nhiều tháng); tháng không có trong file này mới dùng file SO theo ngày giao
const segHas=m=>!!(S.soseg&&S.soseg.months&&S.soseg.months.includes(m));
function soFor(dis,m){
  let d;if(segHas(m))d=(S.soseg.data[dis]||{})[m];else{if(!S.so||S.so.month!==m)return null;d=S.so.data[dis]}
  if(!d)return {};
  const out={};for(const sku in d){const r=out[sku]={SDIS:0,OFF:0,ON:0,NA:0};for(const t in d[sku]){const c=S.chan[t];r[c&&CH.includes(c)?c:"NA"]+=d[sku][t]}}
  return out}
// reference prices: collected prices of earlier months first, then GIS input (pnl-month keyed)
function refPrice(dis,m,sku){
  for(let k=1;k<=12;k++){const mm=addM(m,-k),c=(S.prices[dis+"|"+mm]||{})[sku];
    if(c&&(c.SDIS||c.OFF||c.ON))return {SDIS:c.SDIS||null,OFF:c.OFF||null,ON:c.ON||null,lag:k,month:mm,src:"Collect"};
    const g=((S.gis.prices[dis]||{})[mm]||{})[sku];if(g)return {SDIS:g.ws||null,OFF:g.rt||null,ON:g.rt||null,lag:k,month:mm,src:"GIS"}}
  return null}
const pkey=()=>cur().id+"|"+mon();
function typed(sku,ch){const p=S.prices[pkey()];return p&&p[sku]&&p[sku][ch]?p[sku][ch]:null}
function effPrice(sku,ch){const t=typed(sku,ch);if(t)return {v:t,src:"input"};
  const r=refPrice(cur().id,mon(),sku);if(r&&r[ch])return {v:r[ch],src:"ref"}
  return {v:cur().lastSell,src:"avg"}}
function skuList(so,all){const set=new Set();if(so)Object.keys(so).forEach(k=>set.add(k));if(all)GIS_SKUS.forEach(s=>set.add(s[0]));
  const order=GIS_SKUS.map(s=>s[0]);return [...set].sort((a,b)=>{const ia=order.indexOf(a),ib=order.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b)})}
// SKU có giao dịch SO trong tháng (kể cả khi SO và CO cùng tháng bù nhau về 0) vẫn hiện để nhập giá; sắp A-Z
const soSkus=so=>skuList(so,false).sort((x,y)=>x.localeCompare(y,"en",{numeric:true}));
function retailBlend(sku,so){const r=so&&so[sku]||{OFF:0,ON:0};let wo=r.OFF,wn=r.ON;
  if(wo+wn<=0){wo=0;wn=0;for(const k in so||{}){wo+=so[k].OFF;wn+=so[k].ON}}
  const off=typed(sku,"OFF"),on=typed(sku,"ON");if(!off&&!on)return {v:null,share:wo+wn?wo/(wo+wn):NaN};
  if(off&&!on)return {v:off,share:1};if(on&&!off)return {v:on,share:0};
  const sh=wo+wn?wo/(wo+wn):.5;return {v:off*sh+on*(1-sh),share:sh}}

// ---- static form
const zoneOf=n=>n.region||"Khác",zoneOfDis=id=>{const n=NPP.find(x=>x.id===id);return n?zoneOf(n):"Khác"};
const ZONES=[...new Set(NPP.map(zoneOf))].sort();
[$("#selZone"),$("#subZone")].forEach(el=>{el.innerHTML=`<option value="">Tất cả khu vực</option>`+ZONES.map(z=>`<option value="${esc(z)}">${esc(z)}</option>`).join("")});
function fillNpp(keep){const z=$("#selZone").value,list=NPP.map((n,i)=>[n,i]).filter(([n])=>IS_ADMIN?(!z||zoneOf(n)===z):n.id===window.__USER);
  $("#selNpp").innerHTML=list.map(([n,i])=>`<option value="${i}">${n.code}</option>`).join("");
  $("#selNpp").value=list.some(([,i])=>i===keep)?keep:(list[0]?list[0][1]:0);
  if(!IS_ADMIN){$("#selZone").closest("div").hidden=true;$("#selNpp").disabled=true}}
fillNpp(0);
function setNpp(i){$("#selZone").value=zoneOf(NPP[i]);fillNpp(i)}
$("#opT tbody").innerHTML=OPS.map(o=>`<tr><td class="lbl">${o[1]}<small>${o[2]} · ${GRP[o[3]]}</small></td><td>${inp(o[0]+"_q")}</td><td>${inp(o[0]+"_v")}</td><td>${inp(o[0]+"_s")}</td></tr>`).join("");
$("#mkT tbody").innerHTML=MKS.map(o=>`<tr><td class="lbl">${o[1]}<small>${o[2]}</small></td><td>${inp(o[0]+"_v")}</td><td>${inp(o[0]+"_p")}</td></tr>`).join("");
const row=o=>`<div class="row2"><label for="${o[0]}">${o[1]}<small>${o[2]} <span class="src">${o[3]==="GIS"?"EDE Input":"PnL Detail"}</span></small></label>${inp(o[0])}</div>${o[0]==="fixed"?`<p class="hint" id="fixedHint" hidden></p>`:""}`;
$("#onoffP").readOnly=true;
$("#oiB").innerHTML=OIS.map(row).join("");$("#icB").innerHTML=`<details class="autosec"${IS_ADMIN?" open":" hidden"}><summary>Tự tính Current account · Credit for Outlets</summary><div class="autobox">
  <div class="arow"><label class="sw"><input type="checkbox" id="autoCur"><span>Tự tính <b>Current account</b></span></label>
    <div class="f">Giá trị mua hàng SI ÷ ${inp("wDays")} ngày làm việc × ${inp("bufDays")} ngày dự phòng <label class="sw" style="font-size:12.5px"><input type="checkbox" id="siVat" checked>+ VAT (H025 8%, còn lại 10%)</label></div></div>
  <div class="arow"><label class="sw"><input type="checkbox" id="autoCred"><span>Tự tính <b>Credit for Outlets</b></span></label>
    <div class="f">Sản lượng × giá bán BQ ÷ số ngày trong tháng × ${inp("credDays")} ngày công nợ</div></div>
  <p class="hint" id="autoHint"></p></div></details>`+ICS.map(row).join("");
["autoCur","autoCred","siVat"].forEach(id=>$("#"+id).addEventListener("change",()=>render(calc())));

function fillMonths(keep){const n=cur(),ms=Object.keys(n.months).sort();
  $("#selMon").innerHTML=ms.map(m=>`<option value="${m}">${mLbl(m)}${n.months[m].open?" · chưa chốt":""}</option>`).join("");
  const dm=defMon(ms);
  $("#selMon").value=keep&&ms.includes(keep)?keep:(dm||(S.so&&ms.includes(S.so.month)?S.so.month:ms[ms.length-1]));CONF_MON=mon();updMonNote()}
// NPP: tháng mặc định là M-1 so với tháng hiện tại; Admin giữ cách chọn cũ
const mPrev=()=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
let CONF_MON=null; // tháng đã được xác nhận; Hủy trong hộp thoại sẽ quay về tháng này
function defMon(ms){if(IS_ADMIN)return ms.includes(CUR_PL)?CUR_PL:null;const m1=CUR_PL;return ms.includes(m1)?m1:(ms.filter(m=>m<=m1).pop()||null)}
// Box lưu ý khi NPP chọn tháng khác tháng mặc định
function updMonNote(){const el=$("#monNote");if(!el)return;const dm=defMon(Object.keys(cur().months).sort());
  if(!dm||mon()===dm){el.hidden=true;el.innerHTML="";return}
  el.hidden=false;el.innerHTML=`<b>Lưu ý tháng nhập:</b> bạn đang chọn <b>${mLbl(mon())}</b>. Tháng mặc định là ${mLbl(dm)} (M-1). Kiểm tra đúng tháng trước khi nhập và bấm Hoàn tất.`}

// Dòng chi phí trong file PnL GIS Input (nhóm "3. Operation cost"): Val01 = Qty, Val02 = VND, Val03 = % share
// Dòng thị trường và vốn: Val01 = VND, Val02 = %
const GIS_COST_MAP=[[/^Depreciation truck/,"depTruck","ops"],[/^Depreciation Forklift/,"depFork","ops"],[/^Depreciation\/Tools/,"depTools","ops"],[/^Transport Petro fees/,"petro","ops"],[/^Transport fees \(Bike\)/,"bike","ops"],[/^Transporation other fee/,"trOther","ops"],[/^Hiring Warehouse/,"hireWh","ops"],[/^Delivery & Driver/,"driver","ops"],[/^WH Keeper/,"whKeeper","ops"],[/^DSM cost/,"dsm","ops"],[/^Management cost/,"mgmt","ops"],[/^Office expenses/,"office","ops"],[/^Other fees/,"otherFee","ops"],[/^Wholesales/,"mkWs","mk"],[/^Retailers/,"mkRt","mk"],[/^Others - (Chiết|CK)/,"mkOt","mk"],[/^Interest expenses/,"capInt","mk"],[/^Bad debt/,"capBad","mk"],[/^Others - Chi phí vốn/,"capOt","mk"]];
// Nhóm 2, 4, 5 của EDE: Val01 là số tiền (CIT là %), lấy 100% không nhân tỷ lệ
const EDE_MAP=[[/^Discount for WholeSales/i,"discWs"],[/^Income Tax/i,"cit"],[/^Other \(Increase price/i,"oiOther"],[/^Current account/i,"curAcc"],[/^Credit for Outlets/i,"credit"],[/^Rema(i)?ng value fixed assets/i,"fixed"]];
const edeKey=name=>{const hit=EDE_MAP.find(([re])=>re.test(name));return hit?hit[1]:null};
const gisCostKey=name=>{const hit=GIS_COST_MAP.find(([re])=>re.test(name));return hit?{k:hit[1],kind:hit[2]}:null};
// Chi phí của một NPP trong một tháng P&L lấy từ file GIS (null nếu file không có dòng nào của tháng đó)
const gisCostsFor=(dis,m)=>((S.gis.costs||{})[dis]||{})[m]||null;
function loadNpp(){
  const n=cur(),m=n.months[mon()],V=m.vol;
  set("totVol",V);set("totBuy",m.cogs/V);set("totSell",m.rev/V);set("discWs",m.disc/V);
  OPS.forEach(o=>{const v=m[o[0]]||0;set(o[0]+"_q",v?1:"");set(o[0]+"_v",v||"");set(o[0]+"_s",v?100:"")});
  MKS.forEach(o=>{set(o[0]+"_v",m[o[0]]||"");set(o[0]+"_p","")});
  ["cdAmt","cdInt","dip","oiOther"].forEach(k=>set(k,m[k]));set("cit",m.cit);
  ICS.forEach(o=>set(o[0],m[o[0]]));
  delete $("#fixed").dataset.fx;delete $("#fixed").dataset.fxt;
  const gc=!m.open&&gisCostsFor(n.id,mon());
  if(gc){ // tháng đã chốt: Qty, VND, % share lấy từ GIS input; dòng không có trong file để trống
    // Qty = Val01 (chỉ để xem), VND = Val02 là số tổng, % share = Val03. Riêng thuê kho: m² × đơn giá × % share
    OPS.forEach(o=>{const g=gc[o[0]]||{};set(o[0]+"_q",g.v?(g.q||""):"");set(o[0]+"_v",g.v||"");set(o[0]+"_s",g.v?(g.s??100):"")});
    MKS.forEach(o=>{const g=gc[o[0]]||{};set(o[0]+"_v",g.v||"");set(o[0]+"_p",g.v?(g.p??100):"")});
    // CIT, Current account, Credit for Outlets, Remaining value: Val01 của EDE
    const ev=k=>gc[k]&&gc[k].v!=null?gc[k].v:null;
    if(ev("cit")!=null)set("cit",ev("cit"));["curAcc","credit"].forEach(k=>{if(ev(k)!=null)set(k,ev(k))});
    // Remaining value tính P&L = Val01 × bình quân % share của 3 dòng khấu hao (xe tải, xe nâng, thiết bị VP; dòng trống = 0%)
    if(ev("fixed")!=null){set("fixed",ev("fixed"));const sh=["depTruck","depFork","depTools"].map(k=>+((gc[k]||{}).s)||0);
      Object.assign($("#fixed").dataset,{fx:String(sh.reduce((a,b)=>a+b,0)/300),fxt:`× (${sh.map(x=>fmt(x)+"%").join(" + ")}) ÷ 3`})}
  }
  set("wDays",workDays(mon()));set("bufDays",1.5);set("credDays",Math.round(n.credDays*100)/100);
  $("#autoCur").checked=!!m.open&&siAmount(n.id,mon())!=null;$("#autoCred").checked=false;$("#autoCred").closest(".arow").hidden=true;
  document.querySelectorAll("input[data-ref]").forEach(el=>{delete el.dataset.ref;el.placeholder=""});
  applyDepRefs(true);
  const so=soFor(n.id,mon());
  $("#modeSo").disabled=!so||!Object.keys(so).length;$("#modeEde").disabled=!edeOk();
  ($("#modeEde").disabled?(so&&Object.keys(so).length?$("#modeSo"):$("#modeTot")):$("#modeEde")).checked=true;
  toggleMode();
  $("#costHint").textContent=m.open?`${mLbl(mon())} chưa chốt trên PnL Detail: chi phí và vốn đang lấy theo ${mLbl(addM(mon(),-1))}, CD/DIP và Inventory lấy theo ${mLbl(mon())}.`:`${gc?"Số nạp từ EDE Input":"Số nạp sẵn là chi phí tháng thực tế"}: chi phí = VND × % share (Qty chỉ để xem; thuê kho = m² × đơn giá × % share). Market investment và Capital cost = VND × % share (bỏ trống % thì lấy nguyên VND).`;
  $("#meta").innerHTML=`<span>DisID <b>${n.id}</b></span><span>${n.region||"Ngoài phạm vi GIS export"} · <b>${n.area}</b></span>`+
    (n.gisLast?`<span>GIS nhập gần nhất <b>${n.gisLast}</b>${n.ddt?" · "+esc(n.ddt):""}</span>`:"")+
    `<span>SO: <b>${so?(Object.keys(so).length?fmt(Object.values(so).reduce((a,r)=>a+r.SDIS+r.OFF+r.ON+r.NA,0))+" thùng":"không có dòng của NPP"):"chưa có file "+mLbl(mon())}</b></span>`;
  refreshAll();
}
const modeOf=()=>$("#modeEde").checked&&!$("#modeEde").disabled?"ede":$("#modeSo").checked&&!$("#modeSo").disabled?"so":"tot";
function toggleMode(){const md=modeOf();$("#soBox").hidden=md!=="so";$("#edeBox").hidden=md!=="ede";$("#totBox").hidden=md!=="tot";$("#volTag").textContent=md==="so"?"SO × Giá bán":md==="ede"?"SO kênh × giá EDE":"PnL Detail";renderEde()}
// ---- Doanh thu theo kênh (tháng đã chốt có EDE). Tổng sản lượng giữ theo PnL Detail, phần chênh so với SaleOut by Segment tính vào On-Off.
// SDIS × Val01 (EDE). OFF/ON = giá mua tháng (SaleIn, có VAT) + biên T9 của SKU ở kênh đó (giá NPP nhập trên web − giá mua T9),
// cộng/trừ đều một mức cho OFF và ON để khớp doanh thu PnL Detail; OFF làm tròn 500 đ, ON làm tròn 1.000 đ;
// phần lệch còn lại cộng/trừ vào giá kênh ON (SKU sản lượng ON lớn trước, làm tròn 1.000 đ).
const edePr=(dis,m)=>((S.gis.prices||{})[dis]||{})[m]||null;
const r1k=v=>Math.round(v/1000)*1000,r500=v=>Math.round(v/500)*500;
// Từ T9 trở đi doanh thu lấy giá chính thức NPP nhập (SO × giá bán), không dùng logic cân đối EDE của T1–T8
const EDE_REV_LAST="2026-08";
function edeOk(){const n=cur(),mm=mon(),m=n.months[mm];if(!m||m.open||mm>EDE_REV_LAST||!m.vol||!segHas(mm)||!edePr(n.id,mm))return false;const so=soFor(n.id,mm);return !!(so&&Object.keys(so).length)}
// Giá NPP nhập trên web (tab Giá bán) của tháng gần nhất có số; chưa có thì lấy giá On-Off (Val02) của lần nhập EDE mới nhất
const TPL_M="2026-09"; // giá mẫu cố định: giá NPP nhập tháng T9
function tplPrices(dis){const k0=dis+"|"+TPL_M;if(S.prices[k0]&&Object.values(S.prices[k0]).some(p=>p&&(p.OFF||p.ON)))return {m:TPL_M,p:S.prices[k0],src:"web"};const t9=(typeof TPL_T9!=="undefined"&&TPL_T9||{})[k0];if(t9&&Object.values(t9).some(p=>p&&(p.OFF||p.ON)))return {m:TPL_M,p:t9,src:"web"};const ks=Object.keys(S.prices||{}).filter(k=>k.startsWith(dis+"|")&&Object.values(S.prices[k]||{}).some(p=>p&&(p.OFF||p.ON))).sort();
  const k=ks.pop();if(k)return {m:k.split("|")[1],p:S.prices[k],src:"web"};
  const g=(S.gis.prices||{})[dis]||{},em=Object.keys(g).sort().pop();if(!em)return null;
  const p={};for(const sku in g[em]){const r=g[em][sku];if(r&&r.rt)p[sku]={OFF:r.rt,ON:r.rt}}return {m:em,p,src:"EDE"}}
// Giá mua có VAT (10%, H025 8%) theo SaleIn Amount; tháng không mua SKU đó thì lấy tháng gần nhất trước đó, rồi sau đó
const buyVat=(dis,m,sku)=>{const g=(S.sibuy&&S.sibuy.data[dis])||{},ms=Object.keys(g).sort(),vat=sku==="H025"?1.08:1.1;
  const hit=[...ms.filter(x=>x<=m).reverse(),...ms.filter(x=>x>m)].find(x=>g[x][sku]);return hit?g[hit][sku]*vat:null};
function edeRev(){const n=cur(),mm=mon(),m=n.months[mm],so=soFor(n.id,mm)||{},pr=edePr(n.id,mm)||{},tp=tplPrices(n.id);
  let Vs=0,sRev=0,Vso=0;const rows=[],miss=[];
  for(const sku of skuList(so,false)){const r=so[sku],qs=r.SDIS,qf=r.OFF+r.NA,qn=r.ON,qo=qf+qn;if(!qs&&!qo)continue;const p=pr[sku]||{};let ws=p.ws||null,rt=p.rt||null;
    if(!ws||!rt){miss.push(sku);const ref=refPrice(n.id,mm,sku);ws=ws||(ref&&ref.SDIS)||rt||n.lastSell;rt=rt||(ref&&ref.OFF)||ws||n.lastSell}
    const t=tp&&tp.p[sku]||{},tOff=t.OFF||t.ON||null,tOn=t.ON||t.OFF||null,bM=buyVat(n.id,mm,sku),bT=tp?buyVat(n.id,tp.m,sku):null;
    // có giá mua tháng M và T9: giá = giá mua M + biên T9; thiếu thì lấy thẳng giá mẫu T9, không có mẫu thì Val02
    const mg=bM&&bT&&tOff,bOff=mg?bM+(tOff-bT):(tOff||rt),bOn=mg?bM+(tOn-bT):(tOn||rt);
    Vs+=qs;sRev+=qs*ws;Vso+=qo;rows.push({sku,qs,qo,qf,qn,ws,rt,bM,mOff:mg?tOff-bT:null,mOn:mg?tOn-bT:null,bOff,bOn,tpl:!!tOff,mg:!!mg})}
  const V=m.vol,Vo=V-Vs,f=Vso?Vo/Vso:0,T=m.rev-sRev;
  const sb=rows.reduce((a,r)=>a+r.qf*r.bOff+r.qn*r.bOn,0),c0=Vso&&f?(T/f-sb)/Vso:0;
  const onRows=rows.filter(r=>r.qn>0).sort((a,b)=>b.qn-a.qn);
  const revOf=()=>sRev+f*rows.reduce((a,r)=>a+r.qf*r.off+r.qn*r.on,0);
  const apply=c=>{rows.forEach(r=>{r.off=r500(r.bOff+c);r.on=r1k(r.bOn+c);r.adj=0});
    // mỗi lượt mỗi SKU kênh ON cộng/trừ 1.000 đ (tổng tối đa ±3.000 đ), đi từ SKU sản lượng ON lớn xuống, dừng khi phần lệch không còn đủ 1 bước
    if(f)for(let pass=0;pass<3;pass++){let moved=false;
      for(const r of onRows){const a=Math.max(-1000,Math.min(1000,r1k((m.rev-revOf())/(f*r.qn))));if(a&&Math.abs(r.adj+a)<=3000){r.on+=a;r.adj+=a;moved=true}}
      if(!moved)break}
    return Math.abs(m.rev-revOf())};
  // Dò mức cộng/trừ quanh c0 (±1.000 đ, bước 10 đ) để phần lệch còn lại nhỏ nhất
  let c=c0;if(f&&rows.length){let best=Infinity;for(let x=-1000;x<=1000;x+=10){const e=apply(c0+x);if(e<best-1||(Math.abs(e-best)<=1&&Math.abs(x)<Math.abs(c-c0))){best=Math.min(best,e);c=c0+x}}}
  apply(c);
  const rev=Vso&&f?revOf():m.rev,Po=Vo>0?(rev-sRev)/Vo:NaN,avgRt=Vso?rows.reduce((a,r)=>a+r.qo*r.rt,0)/Vso:NaN,nMg=rows.filter(r=>r.mg).length;
  return {V,Vs,sRev,Vso,Vo,f,c,avgRt,Po,rev,rows,miss,tp,nMg,act:m.rev,Vseg:Vs+Vso}}
function renderEde(){const box=$("#edeSum");if(!box||$("#edeBox").hidden)return;const e=edeRev(),d=e.rev-e.act,ok=Math.abs(d)<=Math.max(1e3,Math.abs(e.act)*1e-4);
  set("onoffP",e.Po);const sAvg=e.Vs?e.sRev/e.Vs:NaN,gap=e.V-e.Vseg,nAdj=e.rows.filter(r=>r.adj).length,tl=e.tp?mLbl(e.tp.m):"";
  box.innerHTML=`<div class="stats"><div class="stat"><div class="k"><span class="chip SDIS">SDIS</span> giá Val01</div><div class="v">${fmt(e.Vs)}</div><small class="muted">${fmt(sAvg)} đ/thùng</small></div>
    <div class="stat"><div class="k">On-Off</div><div class="v">${fmt(e.Vo)}</div><small class="muted">Val02 ${fmt(e.avgRt)} → P&amp;L ${fmt(e.Po)} đ (${e.Po-e.avgRt>0?"+":""}${fmt(e.Po-e.avgRt)})</small></div>
    <div class="stat"><div class="k">Biên On-Off so với ${tl||"mẫu"}</div><div class="v">${e.c>0?"+":""}${fmt(e.c)} đ</div><small class="muted">cộng/trừ đều mỗi thùng OFF, ON</small></div>
    <div class="stat"><div class="k">Doanh thu</div><div class="v">${fmt(e.rev/1e6,1)} tr</div><small class="${ok?"muted":"neg"}">${ok?`✓ khớp PnL Detail${Math.abs(d)>=1e3?` (lệch ${d>0?"+":""}${fmt(d)} đ do làm tròn)`:""}`:"chênh "+(d>0?"+":"")+fmt(d/1e6,2)+" tr do làm tròn"}</small></div></div>
    <p class="hint">${e.tp?`OFF/ON = giá mua ${mLbl(mon())} (SaleIn, có VAT) + biên ${e.tp.src==="web"?"giá NPP nhập trên web":"giá Val02 EDE"} ${tl} (${e.nMg}/${e.rows.length} SKU có đủ giá mua)`:"Chưa có giá NPP nhập trên web: dùng Val02"}, ${e.c>0?"cộng":"trừ"} đều ${fmt(Math.abs(e.c))} đ/thùng; OFF làm tròn 500 đ, ON làm tròn 1.000 đ${nAdj?`; phần lệch còn lại cộng/trừ vào giá ON của ${nAdj} SKU`:""}.
    Sản lượng PnL Detail ${fmt(e.V)} thùng · SaleOut by Segment ${fmt(e.Vseg)} thùng${gap?` (chênh ${gap>0?"+":""}${fmt(gap)} thùng, tính vào On-Off)`:""}.${Math.abs(gap)>e.V*0.1?` <b>SaleOut lệch PnL Detail hơn 10%: nên kiểm tra lại file SaleOut tháng này.</b>`:""}${e.miss.length?` SKU chưa có giá EDE, đang dùng giá tham chiếu: ${e.miss.join(", ")}.`:""}${S.sibuy?"":" Chưa nạp file SaleIn Amount nên chưa có giá mua."}</p>`;
  $("#edeSku").innerHTML=`<table class="dt"><thead><tr><th class="l">SKU</th><th>SL SDIS</th><th>Sdis (Val01)</th><th>SL OFF</th><th>SL ON</th><th>Giá mua ${mLbl(mon())}</th><th>Biên OFF ${tl}</th><th>Biên ON ${tl}</th><th>OFF P&amp;L</th><th>ON P&amp;L</th></tr></thead><tbody>${e.rows.map(r=>`<tr><td class="l">${esc(r.sku)}</td><td>${fmt(r.qs)}</td><td>${fmt(r.ws)}</td><td>${fmt(r.qf)}</td><td>${fmt(r.qn)}</td><td class="${r.bM?"":"muted"}">${r.bM?fmt(r.bM):"–"}</td><td>${r.mOff!=null?fmt(r.mOff):"–"}</td><td>${r.mOn!=null?fmt(r.mOn):"–"}</td><td><b>${r.qf?fmt(r.off):"–"}</b></td><td><b>${r.qn?fmt(r.on):"–"}</b>${r.adj?` <small class="muted">(${r.adj>0?"+":""}${fmt(r.adj)})</small>`:""}</td></tr>`).join("")}</tbody></table>`}
document.querySelectorAll("input[name=mode]").forEach(r=>r.addEventListener("change",()=>{toggleMode();render(calc())}));

// ---- revenue from SO
function soRevenue(){const so=soFor(cur().id,mon())||{};let V=0,rev=0;const ch={SDIS:0,OFF:0,ON:0,NA:0},src={input:0,ref:0,avg:0};
  for(const sku in so){const r=so[sku];for(const c of [...CH,"NA"]){const q=r[c];if(!q)continue;const p=effPrice(sku,c==="NA"?"OFF":c);V+=q;ch[c]+=q;rev+=q*p.v;src[p.src]+=q}}
  return {V,rev,ch,src}}
function renderSoSummary(){const r=soRevenue();const pct=k=>r.V?fmt(r.src[k]/r.V*100,0)+"%":"–";
  $("#soSummary").innerHTML=`<div class="stats">${CH.map(c=>`<div class="stat"><div class="k"><span class="chip ${c}">${c}</span></div><div class="v">${fmt(r.ch[c])}</div></div>`).join("")}
  <div class="stat"><div class="k">Giá bán BQ / thùng</div><div class="v">${fmt(r.V?r.rev/r.V:NaN)}</div></div></div>
  <p class="hint">Tổng ${fmt(r.V)} thùng${r.ch.NA?`, trong đó ${fmt(r.ch.NA)} thùng chưa gán Channel (tạm tính giá OFF)`:""}. Nguồn giá theo sản lượng: đã collect ${pct("input")}, giá tham chiếu ${pct("ref")}, giá BQ tháng gần nhất ${pct("avg")}. Nhập giá ở tab <b>Collect price</b>.</p>`}

// Remaining value: hiển thị số nhập EDE (Val01); P&L tính = Val01 × (tổng % share 3 dòng khấu hao) ÷ 3, khớp PnL Detail
function fixedCalc(){const el=$("#fixed"),v=val("fixed"),h=$("#fixedHint");const fx=el.dataset.fx?+el.dataset.fx:null;
  if(h){h.hidden=fx==null;if(fx!=null)h.textContent=`Tính P&L: ${fmt(v)} ${el.dataset.fxt} = ${fmt(v*fx)} đ`}
  return fx==null?v:v*fx}
function calc(){
  let V,rev,cogs;const md=modeOf(),soMode=md==="so",edeMode=md==="ede";
  if(soMode){const r=soRevenue();V=r.V;rev=r.rev}
  else if(edeMode){const e=edeRev();V=e.V;rev=isFinite(e.rev)?e.rev:e.act}
  else{V=val("totVol");rev=V*val("totSell")}
  cogs=V*val("totBuy");
  const disc=V*val("discWs"),gc=rev-cogs-disc,g={wh:0,tr:0,mg:0,mk:0,cap:0};
  OPS.forEach(o=>{const sh=isBlank(o[0]+"_s")?100:val(o[0]+"_s"),q=o[0]==="hireWh"?val(o[0]+"_q"):1;g[o[3]]+=q*val(o[0]+"_v")*sh/100});
  MKS.forEach(o=>{const v=val(o[0]+"_v"),p=val(o[0]+"_p");g[o[3]]+=isBlank(o[0]+"_p")?v:v*p/100});
  const opex=g.wh+g.tr+g.mg+g.mk+g.cap,oi=val("cdAmt")+val("cdInt")+val("dip")+val("oiOther");
  const D=daysIn(mon()),amt=siAmount(cur().id,mon());const base=amt==null?null:($("#siVat").checked?(sibuyVat(cur().id,mon())??amt*1.1):amt);let autoInfo={amt,base,D};
  const ac=$("#autoCur").checked,ar=$("#autoCred").checked;$("#curAcc").readOnly=ac;$("#credit").readOnly=ar;
  if(ac&&val("wDays")>0&&base!=null)set("curAcc",Math.round(base/val("wDays")*val("bufDays")/1e3)*1e3);
  if(ar)set("credit",Math.round(rev/D*val("credDays")/1e3)*1e3);
  renderAutoHint(autoInfo,rev);
  const pbt=gc-opex+oi,cit=val("cit"),tax=pbt>0?pbt*cit/100:0,pat=pbt-tax,invest=ICS.reduce((a,o)=>a+(o[0]==="fixed"?fixedCalc():val(o[0])),0);
  return{soMode,edeMode,V,rev,cogs,disc,gc,g,opex,oi,pbt,cit,tax,pat,invest,roi:invest?pat/invest*100:NaN,patPct:rev?pat/rev*100:NaN};
}
const pc=(n,V)=>V?n/V:NaN;
function pill(v,bm,hi=true){if(!isFinite(v)||!bm)return"";const r=hi?v/bm:bm/v;const c=r>=1?"ok":r>=.85?"warn":"bad";
  return `<span class="pill ${c}">${r>=1?"Tốt hơn BM":r>=.85?"Sát BM":"Dưới BM"}</span>`}
function suggestions(r){
  const n=cur(),A=n.avg,V=r.V,out=[];if(!V)return out;
  if(r.roi<BM.roi){const need=(BM.roi/100*r.invest-r.pat)/(1-r.cit/100)/V;
    out.push(["bad","!",`ROI ${fmt(r.roi,2)}% thấp hơn BM nhóm ${fmt(BM.roi,2)}%. Để chạm BM cần thêm khoảng <b>${fmt(need)} đ/thùng</b> lợi nhuận trước thuế (tăng giá bán hoặc giảm chi phí), tương đương ${fmt(need*V/1e6,1)} tr/tháng.`]);}
  else out.push(["ok","✓",`ROI ${fmt(r.roi,2)}% đang trên BM nhóm ${fmt(BM.roi,2)}%.`]);
  [["tr","Transportation"],["wh","Warehouse"],["mg","Management"]].forEach(([k,nm])=>{const v=pc(r.g[k],V),b=BM[k];
    if(v>b*1.1)out.push(["warn","↓",`${nm} ${fmt(v)} đ/thùng, cao hơn BM ${fmt(b)} đ. Kéo về BM tiết kiệm khoảng <b>${fmt((v-b)*V/1e6,1)} tr/tháng</b>.`])});
  const invDays=r.cogs?val("inv")/r.cogs*30:NaN,credDays=r.rev?val("credit")/r.rev*30:NaN;
  if(invDays>12)out.push(["warn","↓",`Tồn kho tương đương <b>${fmt(invDays,1)} ngày</b> giá vốn. Giảm về 10 ngày giải phóng khoảng ${fmt((invDays-10)/30*r.cogs/1e6,0)} tr vốn.`]);
  if(credDays>3)out.push(["warn","↓",`Công nợ thị trường ≈ <b>${fmt(credDays,1)} ngày</b> doanh thu, nên siết thu hồi nợ.`]);
  if(val("cdHold")>.4*r.invest)out.push(["warn","i",`CD hold chiếm ${fmt(val("cdHold")/r.invest*100,0)}% vốn đầu tư, là nguyên nhân chính kéo ROI xuống.`]);
  if(r.soMode){const s=soRevenue();if(s.src.avg/s.V>.2)out.push(["warn","i",`${fmt(s.src.avg/s.V*100,0)}% sản lượng chưa có giá nhập và chưa có tham chiếu GIS, đang tạm dùng giá bán BQ ${fmt(n.lastSell)} đ. Collect giá ở tab Collect price để số chính xác hơn.`])}
  const pcs=pc(r.pat,V);out.push([pcs>=A.pat?"ok":"warn",pcs>=A.pat?"✓":"i",`So với chính NPP bình quân các tháng đã chốt: PAT ${fmt(pcs)} vs ${fmt(A.pat)} đ/thùng.`]);
  return out}

// Nguyên nhân thay đổi ROI so với tháng trước: chỉ hiện khi lệch quá ±1 điểm %
// ROI = PAT / vốn đầu tư. Tách ΔROI = ΔPAT ÷ vốn hiện tại + hiệu ứng vốn (PAT tháng trước × thay đổi vốn)
const ROI_TH=1;
function recFields(rec){const g={wh:0,tr:0,mg:0,mk:0,cap:0};
  OPS.forEach(o=>{g[o[3]]+=(rec[o[0]]||0)});MKS.forEach(o=>{g[o[3]]+=(rec[o[0]]||0)});
  const rev=rec.rev||0,cogs=rec.cogs||0,disc=rec.disc||0,oi=(rec.cdAmt||0)+(rec.cdInt||0)+(rec.dip||0)+(rec.oiOther||0);
  const invest=["curAcc","credit","fixed","inv","cdHold","deposit"].reduce((a,k)=>a+(rec[k]||0),0);
  return {rev,cogs,disc,g,oi,tax:rec.tax||0,pat:rec.pat||0,invest}}
function roiCauses(r){
  const n=cur(),mm=mon(),pmK=addM(mm,-1),pm=n.months[pmK];
  if(!pm||pm.open||!r.invest||!isFinite(r.roi))return `<div class="block roi-why"><p class="lead">Chưa có tháng trước đã chốt để so sánh ROI ${mLbl(mm)}.</p></div>`;
  const p=recFields(pm);if(!p.invest)return "";
  const I=r.invest,Ip=p.invest,roiP=p.pat/Ip*100,d=r.roi-roiP;
  const openNote=n.months[mm]&&n.months[mm].open?" Số tháng này còn dự phóng, sẽ đổi khi chốt.":"";
  if(Math.abs(d)<=ROI_TH)return `<div class="block roi-why"><p class="lead">ROI ${mLbl(mm)} ${fmt(r.roi,2)}% so với ${mLbl(pmK)} ${fmt(roiP,2)}%: lệch ${d>0?"+":""}${fmt(d,2)} điểm, trong ngưỡng ±${ROI_TH} điểm, chưa cần phân tích nguyên nhân.${openNote}</p></div>`;
  const pt=x=>x/I*100,sg=x=>(x>0?"+":"")+fmt(x,2);
  const V=r.V||0,pV=pm.vol||0;
  const per=(x,v)=>v?fmt(x/v,0)+" đ/thùng":"–";
  const mny=v=>Math.abs(v)>=1e9?fmt(v/1e9,2)+" tỷ":fmt(v/1e6,0)+" tr";
  const B=[];const add=(label,p2,text)=>{if(Math.abs(p2)>=.05)B.push({label,pt:p2,text})};
  // Front margin và sản lượng
  const gcP=p.rev-p.cogs-p.disc,vq=pV?(V-pV)/pV*100:NaN;
  add("Front margin & sản lượng",pt(r.gc-gcP),`Front margin ${per(gcP,pV)} → ${per(r.gc,V)}, sản lượng ${isFinite(vq)?(vq>0?"+":"")+fmt(vq,1)+"%":"–"}`);
  // Chi phí theo thùng
  add("Vận chuyển",-pt(r.g.tr-p.g.tr),`Chi phí vận chuyển (gồm khấu hao xe) ${per(p.g.tr,pV)} → ${per(r.g.tr,V)}`);
  add("Kho",-pt(r.g.wh-p.g.wh),`Chi phí kho ${per(p.g.wh,pV)} → ${per(r.g.wh,V)}`);
  add("Nhân sự & quản lý",-pt(r.g.mg-p.g.mg),`Chi phí nhân sự & quản lý ${per(p.g.mg,pV)} → ${per(r.g.mg,V)}`);
  add("Thị trường",-pt(r.g.mk-p.g.mk),r.g.mk===0&&p.g.mk>0?`Không còn chi phí thị trường (trước ${mny(p.g.mk)})`:`Chi phí thị trường ${per(p.g.mk,pV)} → ${per(r.g.mk,V)}`);
  add("Chi phí vốn",-pt(r.g.cap-p.g.cap),`Chi phí vốn ${mny(p.g.cap)} → ${mny(r.g.cap)}`);
  add("Back margin",pt(r.oi-p.oi),`Back margin & thu nhập khác ${mny(p.oi)} → ${mny(r.oi)}`);
  add("Thuế",-pt(r.tax-p.tax),`Thuế TNDN ${mny(p.tax)} → ${mny(r.tax)}`);
  // Vốn đầu tư: phần mẫu số, tách theo từng khoản
  const comps=[["tồn kho","inv"],["credit for outlets","credit"],["current account","curAcc"],["CD hold","cdHold"],["tiền đặt cọc","deposit"],["tài sản còn lại","fixed"]];
  const det=[];let capTot=0;
  comps.forEach(([lb,k])=>{const cv=k==="fixed"?fixedCalc():val(k),pv=pm[k]||0,dI=cv-pv;capTot+=p.pat*(-dI)/(I*Ip)*100;if(Math.abs(dI)>=1e6)det.push(`${lb} ${mny(pv)} → ${mny(cv)} (${sg(p.pat*(-dI)/(I*Ip)*100)})`)});
  add("Vốn đầu tư",capTot,`Vốn đầu tư ${mny(Ip)} → ${mny(I)}${det.length?": "+det.join("; "):""}`);
  // Phần còn lại không giải thích được
  const dPat=r.pat-p.pat,explained=B.reduce((a,b)=>a+b.pt,0)+0;
  const resid=(d-explained);add("Khác",resid,"Chênh lệch cấu trúc số liệu");
  B.sort((a,b)=>Math.abs(b.pt)-Math.abs(a.pt));
  const top=B.slice(0,3);
  return `<div class="block roi-why"><h3>Đánh giá nguyên nhân ROI ${mLbl(mm)}</h3>
    <p class="lead">ROI ${fmt(r.roi,2)}% so với ${fmt(roiP,2)}% (${mLbl(pmK)}), ${d>0?"tăng":"giảm"} ${fmt(Math.abs(d),2)} điểm.${openNote}</p>
    <ul class="roi-list"><li><b>${n.code} (${sg(d)}):</b> chủ yếu do ${top.map(b=>`${b.label.toLowerCase()} (${sg(b.pt)})`).join(", ")}.
      <ul>${B.map(b=>`<li>${b.text} <b class="${b.pt<0?"d-dn":""}">(${sg(b.pt)} điểm)</b></li>`).join("")}</ul></li></ul></div>`;
}
function render(r){
  const V=r.V,M=n=>fmt(n/1e6,1),sgn=n=>n<0?' class="neg"':"",n=cur(),mm=mon(),act=n.months[mm];
  const costs=[["Warehouse","wh"],["Transportation","tr"],["Management","mg"],["Market investment","mk"],["Capital cost","cap"]];
  const maxC=Math.max(...costs.map(c=>pc(r.g[c[1]],V)||0),BM.tr,1);
  const front=pc(r.gc,V),back=pc(r.oi,V),fb=Math.max(r.gc,0)+Math.max(r.oi,0)||1;
  const ms=Object.keys(n.months).sort(),vals=ms.map(m=>n.months[m].open?null:n.months[m].pat/n.months[m].vol),mx=Math.max(...vals.filter(v=>v!=null),pc(r.pat,V)||0,1);
  // Biểu đồ đường ROI (trục trái) và Profit % doanh thu (trục phải); tháng đang tính dùng số dự phóng
  const roiV=ms.map(m=>m===mm?r.roi:(n.months[m].open||n.months[m].roi==null)?null:n.months[m].roi*100);
  const pctV=ms.map(m=>m===mm?r.patPct:(n.months[m].open||!n.months[m].rev)?null:n.months[m].pat/n.months[m].rev*100);
  const lineChart=()=>{const W=320,H=170,pl=34,pr=12,pt=16,pb=22,k=ms.length;
    const xs=i=>k<2?(pl+W-pr)/2:pl+i*(W-pl-pr)/(k-1);
    const sc=vals=>{const nn=vals.filter(v=>v!=null),lo=Math.min(0,...nn),hi=Math.max(...nn,lo+0.01)*1.1;return {lo,hi,y:v=>pt+(H-pt-pb)*(1-(v-lo)/(hi-lo))}};
    const sR=sc(roiV.concat(pctV)),sP=sR;
    const pathOf=(vals,sg)=>{let d="",pen=false;vals.forEach((v,i)=>{if(v==null){pen=false;return}d+=`${pen?"L":"M"}${xs(i).toFixed(1)},${sg.y(v).toFixed(1)} `;pen=true});return d};
    const pts=ms.map((m,i)=>({m,label:mLbl(m)+(m===mm?" (dự phóng)":""),roi:roiV[i],pct:pctV[i],x:+xs(i).toFixed(1),yR:roiV[i]==null?null:+sR.y(roiV[i]).toFixed(1),yP:pctV[i]==null?null:+sP.y(pctV[i]).toFixed(1)}));
    const grid=[0,.5,1].map(f=>{const y=(pt+(H-pt-pb)*f).toFixed(1);return `<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" class="lc-grid"/>`}).join("");
    const ax=`<text x="${pl-6}" y="${pt+4}" text-anchor="end">${fmt(sR.hi,1)}%</text>`;
    const xl=pts.map(p=>`<text x="${p.x}" y="${H-6}" text-anchor="middle">T${+p.m.slice(5)}</text>`).join("");
    // Giá trị hiển thị trực tiếp trên điểm; đường nào cao hơn thì nhãn của nó nằm phía trên, tránh đè nhau
    const dots=pts.map(p=>{if(p.yR==null&&p.yP==null)return "";
      const rUp=p.yR!=null&&p.yP!=null?p.yR<=p.yP:true;let h="";
      if(p.yR!=null)h+=`<circle cx="${p.x}" cy="${p.yR}" r="2.6" class="lc-r"/><text x="${p.x}" y="${(rUp?p.yR-7:p.yR+12).toFixed(1)}" text-anchor="middle" class="lc-v lc-v-r">${fmt(p.roi,1)}</text>`;
      if(p.yP!=null)h+=`<circle cx="${p.x}" cy="${p.yP}" r="2.6" class="lc-p"/><text x="${p.x}" y="${(rUp?p.yP+12:p.yP-7).toFixed(1)}" text-anchor="middle" class="lc-v lc-v-p">${fmt(p.pct,2)}</text>`;
      return h}).join("");
    return `<div class="lc"><div class="lc-legend"><span><i class="lc-key-r"></i>ROI %/tháng</span><span><i class="lc-key-p"></i>Profit % doanh thu</span></div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ ROI và Profit theo tháng" data-pts='${JSON.stringify(pts).replace(/'/g,"&#39;")}'>
        ${grid}${ax}
        <path d="${pathOf(roiV,sR)}" class="lc-line-r" fill="none"/>
        <path d="${pathOf(pctV,sP)}" class="lc-line-p" fill="none"/>
        ${dots}${xl}
        <line class="lc-guide" x1="0" x2="0" y1="${pt}" y2="${H-pb}" style="display:none"/>
        <circle class="lc-hr" r="4.5" style="display:none"/><circle class="lc-hp" r="4.5" style="display:none"/>
      </svg><div class="lc-tip" hidden></div></div>`};
  const bestIdx=a=>{let b=-1;a.forEach((v,i)=>{if(v!=null&&(b<0||v>a[b]))b=i});return b};
  const bR=bestIdx(roiV),bP=bestIdx(pctV);
  const lcNote=bR>=0&&bP>=0?`ROI cao nhất ${mLbl(ms[bR])} (${fmt(roiV[bR],2)}%), Profit cao nhất ${mLbl(ms[bP])} (${fmt(pctV[bP],2)}%).`:"";
  const Sg=suggestions(r);
  const chk=act.open?`${mLbl(mm)} chưa có số chốt trên PnL Detail, đây là số dự phóng từ SO và giá bán.`:
    (Math.abs(r.pat-act.pat)<Math.max(1000,Math.abs(act.pat)*.0005)?`✓ Khớp PnL Detail ${mLbl(mm)}: PAT ${M(act.pat)} tr, ROI ${fmt(act.roi*100,2)}%.`:`Chênh so với thực tế ${mLbl(mm)}: PAT ${r.pat-act.pat>0?"+":""}${M(r.pat-act.pat)} tr (thực tế ${M(act.pat)} tr, ROI ${fmt(act.roi*100,2)}%).`);
  $("#out").innerHTML=`
  <h2>${n.code} · ${mLbl(mm)}</h2><div class="stamp">${r.soMode?"Sản lượng SO × giá bán":r.edeMode?"SO theo kênh × giá EDE":"Theo PnL Detail"} · ${fmt(V)} thùng · BM = bình quân ${NPP.length} NPP, các tháng đã chốt</div>
  ${IS_ADMIN?dataSrcLine():""}
  ${checklist()}
  <div class="kpis">
    <div class="kpi hero-k"><div class="k">ROI (tháng)</div><div class="v num">${fmt(r.roi,2)}%</div><div class="s">≈ ${fmt(r.roi*12,1)}%/năm ${pill(r.roi,BM.roi)}</div></div>
    <div class="kpi"><div class="k">PAT</div><div class="v num"${sgn(r.pat)}>${M(r.pat)} tr</div><div class="s">${fmt(r.patPct,2)}% doanh thu ${pill(r.patPct,BM.patPct)}</div></div>
    <div class="kpi"><div class="k">PAT / thùng</div><div class="v num"${sgn(r.pat)}>${fmt(pc(r.pat,V))} đ</div><div class="s">BM ${fmt(BM.pat)} đ ${pill(pc(r.pat,V),BM.pat)}</div></div>
    <div class="kpi"><div class="k">Cost / thùng</div><div class="v num">${fmt(pc(r.opex,V))} đ</div><div class="s">BM ${fmt(BM.opex)} đ ${pill(pc(r.opex,V),BM.opex,false)}</div></div>
  </div>
  ${roiCauses(r)}
  <div class="block"><h3>PAT/thùng theo tháng · ${n.code}</h3>
    <div class="trend">${ms.map((m,i)=>{const v=m===mm?pc(r.pat,V):vals[i];return `<span class="${m===mm?"on":vals[i]==null?"open":""}" style="height:${Math.max(v||0,0)/mx*100}%" title="${mLbl(m)}: ${fmt(v)} đ"></span>`}).join("")}</div>
    <div class="trendlbl">${ms.map(m=>`<i>T${+m.slice(5)}</i>`).join("")}</div></div>
  <div class="block"><h3>ROI & Profit theo tháng · ${n.code}</h3>
    ${lineChart()}
    <p class="lc-note">${lcNote}</p></div>
  <div class="block"><h3>Front margin vs Back margin</h3>
    <div class="margin">
      <div class="mcard"><div class="k">Front margin <small>· giá bán − giá mua</small></div><div class="v num"${sgn(front)}>${fmt(front)} đ/thùng</div><div class="s">${M(r.gc)} tr · BM ${fmt(BM.gc)} đ</div></div>
      <div class="mcard"><div class="k">Back margin <small>· CD, DIP, KM</small></div><div class="v num">${fmt(back)} đ/thùng</div><div class="s">${M(r.oi)} tr · BM ${fmt(BM.oi)} đ</div></div>
    </div>
    <div class="bar" aria-hidden="true"><span style="width:${Math.max(r.gc,0)/fb*100}%;background:var(--green)"></span><span style="width:${Math.max(r.oi,0)/fb*100}%;background:var(--red)"></span></div></div>
  <div class="block"><h3>Chi phí vận hành / thùng (BM nhóm)</h3>
    ${costs.map(c=>`<div class="costrow"><span>${c[0]} <small style="color:var(--muted)">· BM ${fmt(BM[c[1]])}</small></span><span class="r">${fmt(pc(r.g[c[1]],V))} đ</span><span class="r"><small>${M(r.g[c[1]])} tr</small></span><div class="track"><i style="width:${(pc(r.g[c[1]],V)||0)/maxC*100}%"></i></div></div>`).join("")}
    <div class="costrow total"><span>Tổng Operating cost</span><span class="r">${fmt(pc(r.opex,V))} đ</span><span class="r"><small>${M(r.opex)} tr</small></span></div></div>
  <div class="sugg"><h3>Gợi ý cho ${n.code}</h3>${Sg.map(s=>`<div class="sitem"><span class="dot ${s[0]}">${s[1]}</span><span>${s[2]}</span></div>`).join("")}</div>
  <div class="block"><h3>Bảng P&amp;L (triệu VND)</h3>
  <table class="pl">
    <tr><td>1. Total Volume (thùng)</td><td class="n">${fmt(V)}</td><td class="pc"></td></tr>
    <tr><td>2. Sales revenue</td><td class="n">${M(r.rev)}</td><td class="pc">${fmt(pc(r.rev,V))}/th</td></tr>
    <tr class="ind"><td>3. COGS</td><td class="n">${M(r.cogs)}</td><td class="pc">${fmt(pc(r.cogs,V))}/th</td></tr>
    <tr class="ind"><td>4. Discount for WholeSales</td><td class="n">${M(r.disc)}</td><td class="pc"></td></tr>
    <tr class="strong"><td>5. Gross Contribution</td><td class="n"${sgn(r.gc)}>${M(r.gc)}</td><td class="pc">${fmt(front)}/th</td></tr>
    <tr class="ind"><td>6. Operating cost</td><td class="n">${M(r.opex)}</td><td class="pc">${fmt(pc(r.opex,V))}/th</td></tr>
    <tr class="ind"><td>7. Other incomes</td><td class="n">${M(r.oi)}</td><td class="pc">${fmt(back)}/th</td></tr>
    <tr class="strong"><td>8. Profit before tax</td><td class="n"${sgn(r.pbt)}>${M(r.pbt)}</td><td class="pc"></td></tr>
    <tr class="ind"><td>9. Income tax (CIT ${fmt(r.cit)}%)</td><td class="n">${M(r.tax)}</td><td class="pc"></td></tr>
    <tr class="strong"><td>10. Profit after tax</td><td class="n"${sgn(r.pat)}>${M(r.pat)}</td><td class="pc">${fmt(pc(r.pat,V))}/th</td></tr>
    <tr><td>14. Investment capital</td><td class="n">${M(r.invest)}</td><td class="pc"></td></tr>
  </table><div class="check">${chk}</div></div>
  <div class="conclusion"><h3>Kết luận</h3><ul>
    <li>${n.code} ${mLbl(mm)} đạt ROI <b>${fmt(r.roi,2)}%/tháng</b>, mỗi thùng lãi <b>${fmt(pc(r.pat,V))} đ</b> sau thuế.</li>
    <li>Back margin đóng góp <b>${fmt(Math.max(r.oi,0)/fb*100,0)}%</b> nguồn thu biên, ${Math.max(r.oi,0)/fb>.25?"NPP phụ thuộc đáng kể vào hỗ trợ CD/DIP.":"phần lớn lợi nhuận đến từ chênh lệch giá bán."}</li>
    ${Sg.filter(s=>s[0]!=="ok").length?`<li>Có ${Sg.filter(s=>s[0]!=="ok").length} điểm cần xử lý trong phần gợi ý.</li>`:""}
  </ul></div>`;
}

// ---- Collect price tab
S.buyVat=LS.get("buyVat",true);
const vatOf=sku=>/^H0\d/.test(sku)?0.08:0.10; // Heineken 0.0 (không cồn) 8%, bia 10%
function buyPrice(sku){const t=typed(sku,"BUY");if(t)return {v:t,src:"input"};const p=siBuyPrice(cur().id,mon(),sku);
  if(p)return {v:Math.round(p*(S.buyVat?1+vatOf(sku):1)),src:"SI"};return null}
function siBuyPrice(dis,m,sku){const d=(S.sibuy&&S.sibuy.data[dis])||{};const same=d[m]&&d[m][sku];if(same)return same;const ms=Object.keys(d).filter(x=>x!==m&&d[x][sku]).sort();const prev=ms.filter(x=>x<m).pop();const hit=prev||ms.find(x=>x>m);return hit?d[hit][sku]:null}
// Số đầy đủ, 3 số cuối hiển thị nhỏ
const fT=v=>{if(v==null||!isFinite(v))return "–";if(Math.round(v)===0)return "0";const neg=v<0,d=String(Math.round(Math.abs(v))),last=d.slice(-3).padStart(3,"0"),head=d.length>3?d.slice(0,-3).replace(/\B(?=(\d{3})+(?!\d))/g,"."):"";return `${neg?"-":""}${head}${head?".":""}<span class="l3">${last}</span>`};
function renderPriceKpi(buyT,rv){const el=$("#priceKpi");if(!el)return;const c=calc(),closed=!isOpen(),pr=cur().months[mon()]||{};
  // Tháng đã chốt: không có file SO nên lấy doanh thu và giá nhập (COGS) từ P&L Detail
  const tr=closed?(pr.rev||0):CH.reduce((x,k)=>x+(rv[k]||0),0),buy=closed?(pr.cogs||0):buyT;
  const tile=(k,v,s)=>`<div><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
  const mk=c.g&&c.g.mk||0;el.innerHTML=tile("Tổng giá nhập",fT(buy),closed?"COGS theo P&L Detail":"Sản lượng SO × giá nhập")+tile("Tổng doanh thu",fT(tr),closed?"Doanh thu theo P&L Detail":"Sản lượng × giá bán theo kênh")+tile("Đầu tư thị trường",fT(mk),"Market Invest")+tile("COGS",fT(tr-buy-mk),"Doanh thu − giá nhập − đầu tư thị trường")}
function renderPrice(){
  const n=cur(),mo=n.months[mon()],so=soFor(n.id,mon()),list=soSkus(so);
  // Tháng đã chốt có EDE: Sdis/OFF/ON lấy theo EDE đã cân đối với doanh thu PnL; số nhập tay vẫn ưu tiên
  const EX=mo&&!mo.open&&edeOk()?Object.fromEntries(edeRev().rows.map(r=>[r.sku,r])):{};
  const pv=(sku,c)=>{const e=EX[sku];if(e){const x=c==="SDIS"?e.ws:c==="OFF"?e.off:e.on;return x?{v:x,src:"ede"}:null}const t=typed(sku,c);return t?{v:t,src:"input"}:null}; // tháng đã chốt EDE: khoá, không lấy số nhập tay
  const pvv=(sku,c)=>{const p=pv(sku,c);return p?p.v:null};
  let tot={SDIS:0,OFF:0,ON:0,NA:0},rv={SDIS:0,OFF:0,ON:0},buyT=0;
  const showNA=list.some(s=>so[s].NA>0); // SKU chỉ có sản lượng chưa gán Channel vẫn hiện, không để dấu –
  $("#skuCount").textContent=so?`${list.length} SKU có sản lượng SO trong ${mLbl(mon())}`:"";
  let below=0;
  const rows=list.map(sku=>{const r=so&&so[sku]||{SDIS:0,OFF:0,ON:0,NA:0},ref=refPrice(n.id,mon(),sku),bp=buyPrice(sku);tot.NA+=r.NA;CH.forEach(c=>{tot[c]+=r[c];const v=pvv(sku,c);if(v&&r[c])rv[c]+=r[c]*v});buyT+=(bp?bp.v:0)*CH.reduce((x,c)=>x+(r[c]||0),0);
    const ph=c=>ref&&ref[c]?fmt(ref[c]):"";const lo=c=>bp&&pvv(sku,c)&&pvv(sku,c)<bp.v,hi=c=>bp&&pvv(sku,c)&&pvv(sku,c)>bp.v*1.1,wl=c=>c!=="SDIS"&&pvv(sku,c)&&pvv(sku,"SDIS")&&pvv(sku,c)<pvv(sku,"SDIS");
    const red=c=>lo(c)||hi(c),anyLo=CH.some(lo),anyRed=CH.some(red);if(anyLo)below++;
    const pcls=c=>red(c)?"lowp":wl(c)?"warnp":"",ptip=c=>lo(c)?`Thấp hơn giá nhập ${fmt(bp.v)} đ`:hi(c)?`Cao hơn giá nhập 10% (${fmt(bp.v)} đ)`:wl(c)?`Thấp hơn giá Sdis ${fmt(pvv(sku,"SDIS"))} đ`:"";
    return `<tr${anyRed||CH.some(wl)?' class="hotrow"':""}><td class="l"><b>${sku}${ON_FORM.has(sku)?"":' <span class="chip">ngoài form GIS</span>'}</b><small>${esc(SKU_NAME[sku]||"")}</small></td>
      ${CH.map(c=>`<td>${r[c]?fmt(r[c]):'<span class="muted">–</span>'}</td>`).join("")}${showNA?`<td>${r.NA?fmt(r.NA):'<span class="muted">–</span>'}</td>`:""}
      <td><input class="v buy" inputmode="decimal" id="p_${sku}_BUY" data-sku="${sku}" data-ch="BUY" placeholder="nhập" value="${bp?fmt(bp.v):""}" title="${bp&&bp.src==="SI"?`Từ file SaleIn Amount${S.buyVat?`, cộng VAT ${vatOf(sku)*100}%`:""}`:"Nhập tay"}"></td>
      ${CH.map(c=>{const p=pv(sku,c),ed=p&&p.src==="ede";return `<td><input class="v ${pcls(c)}${ed?" ede":""}"${ed?" readonly":""} inputmode="decimal" id="p_${sku}_${c}" data-sku="${sku}" data-ch="${c}" placeholder="${ph(c)}" value="${p?fmt(p.v):""}"${ptip(c)?` title="${ptip(c)}"`:ed?' title="Khoá: giá EDE đã chốt theo doanh thu PnL"':""}></td>`}).join("")}
</tr>`}).join("");
  $("#priceT").innerHTML=`<thead><tr class="grp"><th class="l"></th><th colspan="${showNA?4:3}">Sản lượng SO (thùng)</th><th>Giá nhập</th><th colspan="3">Giá bán / thùng</th></tr>
    <tr><th class="l">SKU</th>${CH.map(c=>`<th><span class="chip ${c}">${c}</span></th>`).join("")}${showNA?'<th><span class="chip">Chưa gán</span></th>':""}<th>${S.buyVat?"Gồm VAT":"Chưa VAT"}</th><th>Giá Sdis</th><th>Giá OFF</th><th>Giá ON</th></tr></thead>
    <tbody>${rows||`<tr><td class="l" colspan="8">${so?`${cur().code} không có dòng nào trong file SO ${mLbl(mon())}.`:`Chưa có file SO cho ${mLbl(mon())}. Nạp file SO ở tab Dữ liệu nguồn hoặc chọn tháng có dữ liệu SO.`}</td></tr>`}</tbody>
    <tfoot><tr><td class="l">Tổng sản lượng</td>${CH.map(c=>`<td>${fmt(tot[c])}</td>`).join("")}${showNA?`<td>${fmt(tot.NA)}</td>`:""}<td colspan="4"></td></tr><tr class="revrow"><td class="l">Doanh thu theo kênh (đ)</td><td colspan="${showNA?5:4}"></td>${CH.map(c=>`<td>${fmt(rv[c])}</td>`).join("")}</tr></tfoot>`;
  renderPriceKpi(buyT,rv);
  $("#skuCount").innerHTML=so?`${list.length} SKU có sản lượng SO trong ${mLbl(mon())}${below?` · <b style="color:var(--red)">${below} SKU có giá bán thấp hơn giá nhập</b>`:""}`:"";
  if(Object.keys(EX).length)$("#skuCount").innerHTML+=" · giá OFF/ON/Sdis khoá theo EDE đã chốt (màu xanh)";
}
$("#priceT").addEventListener("change",e=>{const el=e.target;if(!el.dataset.sku)return;const k=pkey();S.prices[k]=S.prices[k]||{};S.prices[k][el.dataset.sku]=S.prices[k][el.dataset.sku]||{};
  const v=parse(el.value);if(v)S.prices[k][el.dataset.sku][el.dataset.ch]=v;else delete S.prices[k][el.dataset.sku][el.dataset.ch];LS.set("prices",S.prices);renderPrice();refreshDerived()});
$("#buyVat").checked=S.buyVat;$("#buyVat").addEventListener("change",e=>{S.buyVat=e.target.checked;LS.set("buyVat",S.buyVat);renderPrice()});
$("#fillRef").onclick=()=>{const n=cur(),k=pkey();S.prices[k]=S.prices[k]||{};let c=0;
  skuList(soFor(n.id,mon()),true).forEach(sku=>{const ref=refPrice(n.id,mon(),sku);if(!ref)return;const p=S.prices[k][sku]=S.prices[k][sku]||{};
    CH.forEach(ch=>{if(!p[ch]){const v=ref[ch];if(v){p[ch]=v;c++}}})});
  LS.set("prices",S.prices);refreshAll();if(!c)$("#fillRef").textContent="Chưa có giá tham chiếu tháng trước";};
$("#clearPrice").onclick=()=>{delete S.prices[pkey()];LS.set("prices",S.prices);refreshAll()};

// ---- GIS input tab (reference sheet, same layout as company form)
function gisRows(){const n=cur(),so=soFor(n.id,mon());
  return soSkus(so).map(sku=>{const ws=typed(sku,"SDIS"),b=retailBlend(sku,so),r=so&&so[sku]||{};
    return {sku,name:`${sku} - ${SKU_NAME[sku]||""}`,ws:finPrice(sku,"ws")??ws,rt:finPrice(sku,"rt")??rt1k(b.v),share:b.share,vol:(r.SDIS||0)+(r.OFF||0)+(r.ON||0)}})}
const GIS_OPS=[["Total Depreciation / Tổng khấu hao",["depTruck","depFork","depTools"]],["Total Transportation - Tổng CP vận chuyển",["petro","bike","trOther"]],["Total management cost - Chi phí nhân sự",["hireWh","driver","whKeeper","dsm","mgmt","office","otherFee"]]];
const OPS_SHARED=new Set(["petro","bike","trOther","hireWh","driver"]),OPS_SHARE_ID={petro:"petro",bike:"bike",trOther:"rent",hireWh:"wh",driver:"drv"};
const GIS_MK=[["Total market investment - Chi phí đầu tư thị trường",["mkWs","mkRt","mkOt"]],["Capital cost - Chi phí vốn",["capInt","capBad","capOt"]]];
const opName=k=>{const o=OPS.find(x=>x[0]===k)||MKS.find(x=>x[0]===k);return `${o[1]} - ${o[2]}`};
function gisSheet(){const rows=gisRows(),L=[];const v=id=>{const el=$("#"+id);return isBlank(id)&&!(el&&el.dataset.ref)?null:val(id)};
  L.push({h:"1. Giá Bán Sales out",cols:["Wholesale","Retail"]});
  rows.forEach(r=>L.push({n:r.name,c:[r.ws,r.rt],extra:ON_FORM.has(r.sku)?"":"ngoài form",miss:!r.ws||!r.rt}));
  L.push({h:"2. Sale revenue - Doanh thu",cols:["Wholesale","Retail"]});
  L.push({n:"Discount for WholeSales - Chiết khấu bán hàng (Toàn bộ outlet)",c:[v("discWs"),v("discWs")]});
  L.push({h:"3. Operation cost - Chi phí cho HVN",cols:["Qty","VND","% share"]});
  GIS_OPS.forEach(([g,ks])=>{L.push({g});ks.forEach(k=>L.push({n:opName(k),k,c:[v(k+"_q"),v(k+"_v"),v(k+"_s")]}))});
  GIS_MK.forEach(([g,ks])=>{L.push({g,cols:["","VND","%"]});ks.forEach(k=>L.push({n:opName(k),c:[null,v(k+"_v"),v(k+"_p")]}))});
  L.push({h:"4. Other incomes - Thu nhập khác từ kinh doanh HVN",cols:["","","VND / %"]});
  L.push({n:"Other (Increase price/Promotion) - Thu nhập từ tăng giá, KM",c:[null,null,v("oiOther")]});
  L.push({n:"Income Tax (CIT) - Thuế thu nhập DN (%)",c:[null,null,v("cit")]});
  L.push({h:"5. Investment Capital / Vốn đầu tư",cols:["","","VND"]});
  [["curAcc","Current account - Tài khoản thanh toán"],["credit","Credit for Outlets - Công nợ thị trường"],["fixed","Remaing value fixed assets - Giá trị tài sản còn lại theo tỉ trọng"]].forEach(([k,n])=>L.push({n,c:[null,null,v(k)]}));
  return L}
// Tháng đã chốt có EDE: % share hiển thị và khoá theo EDE (Val03); tháng mở dùng số nhập tay
const gcLocked=()=>{const m=cur().months[mon()];return !!m&&!m.open&&!!gisCostsFor(cur().id,mon())};
function shareShown(k){if(gcLocked()){const el=$("#"+k+"_s");return el&&!isBlank(k+"_s")?fmt(val(k+"_s")):""}const v=OPV(OPS_SHARE_ID[k]+"_sh");return v!=null&&v!==""?fmt(v):""}
let GIS_HIDE=LS.get("gisHide",false); // ẩn các SKU chưa có giá ở mục 1
function renderGis(){const L=gisSheet();let cols=3,html="";
  $("#gisHideMiss").textContent=GIS_HIDE?"Hiện tất cả dòng":"Ẩn dòng chưa có giá";
  L.forEach(x=>{if(GIS_HIDE&&x.miss)return;if(x.h){const c=x.cols;html+=`<tr class="sech"><th class="l" colspan="${4-c.length}">${esc(x.h)}</th>${c.map(t=>`<th>${t}</th>`).join("")}</tr>`}
    else if(x.g){html+=`<tr class="subh"><td class="l" colspan="4">${esc(x.g)}</td></tr>`}
    else{const c=x.c;const cells=c.length===2?[null,...c]:c;
      html+=`<tr${x.miss?' class="miss"':""}><td class="l">${esc(x.n)}${x.extra?` <span class="chip">${x.extra}</span>`:""}</td>${cells.map((z,i)=>x.k&&i===2&&OPS_SHARED.has(x.k)?`<td><input class="v" inputmode="decimal" data-gshare="${x.k}" value="${shareShown(x.k)}"${gcLocked()?" readonly":""}" placeholder="100%" style="max-width:90px;min-width:70px" title="Đồng bộ với %Share ở tab Chi phí vận hành"></td>`:x.k&&i===2?`<td><input class="v" inputmode="decimal" data-gshare="${x.k}" value="${z!=null?fmt(z,Math.abs(z%1)>1e-9?2:0):""}" placeholder="%" style="max-width:90px;min-width:70px"></td>`:`<td>${z==null?(c.length===2&&i===0?"":'<span class="muted">–</span>'):fmt(z,Math.abs(z%1)>1e-9?2:0)}</td>`).join("")}</tr>`}});
  $("#gisT").innerHTML=`<tbody>${html}</tbody>`;
  const miss=L.filter(x=>x.miss).length;$("#gisMiss").textContent=miss?`${miss} SKU chưa đủ giá, bổ sung ở tab Giá bán.`:"Đã đủ giá cho tất cả SKU.";}
$("#gisHideMiss").onclick=()=>{GIS_HIDE=!GIS_HIDE;LS.set("gisHide",GIS_HIDE);renderGis()};
$("#copyGis").onclick=async()=>{const t=gisSheet().map(x=>x.h?[x.h,...(x.cols.length===2?["",...x.cols]:x.cols)].join("\t"):x.g?x.g:[x.n,...x.c.map(z=>z==null?"":Math.round(z*100)/100)].join("\t")).join("\n");
  try{await navigator.clipboard.writeText(t);$("#copyMsg").textContent="Đã copy, dán vào Excel."}catch(e){$("#copyMsg").textContent="Trình duyệt chặn copy, hãy bôi đen bảng và copy thủ công."}};

// Tải Excel số liệu do NPP tự nhập, bố cục giống màn hình: Collect price và Chi phí vận hành
$("#nppXlsx").onclick=async()=>{const msg=$("#xMsg");msg.textContent="Đang tạo file…";
  try{const X=await loadXlsx(),wb=X.utils.book_new(),n=cur(),m=mon(),T={font:{bold:true,sz:14,color:{rgb:"0B4F2A"}}},GRP={font:{bold:true},fill:{fgColor:{rgb:"EEF3EF"}}};
    const nv=z=>z==null||z===""||(typeof z==="number"&&!isFinite(z))?null:z;
    const pr=S.prices[pkey()]||{},skus=Object.keys(pr).sort(),o=S.ops[okey()]||{};
    const hasOps=Object.keys(o).some(k=>!["done","sentAt","_at"].includes(k)&&o[k]!=null&&o[k]!=="");
    if(!skus.length&&!hasOps){msg.textContent=`NPP chưa gửi số liệu cho ${mLbl(m)}, chưa có file để tải.`;return}
    // Sheet 1 - Collect price: cùng cột với bảng trên màn hình
    const S1=[xrow([`Collect price · ${n.code} · ${mLbl(m)}`],T),[],xrow(["","","Giá bán / thùng",""," "],GRP),xrow(["SKU","Giá nhập","Giá Sdis","Giá OFF","Giá ON"],HEAD)];
    skus.forEach(sku=>S1.push([`${sku}${SKU_NAME[sku]?" - "+SKU_NAME[sku]:""}`,nv(typed(sku,"BUY")),nv(typed(sku,"SDIS")),nv(typed(sku,"OFF")),nv(typed(sku,"ON"))]));
    if(!skus.length)S1.push(["Chưa có giá nhập trong tháng này"]);
    X.utils.book_append_sheet(wb,mkSheet(X,S1,[52,16,16,16,16]),"Giá bán");
    // Sheet 2 - Chi phí vận hành: cùng cột với bảng trên màn hình
    const r=refM(),HD=["Hạng mục","Số lượng","Đơn giá / Lương căn bản","Phụ cấp","Thưởng","%Share","Tổng tiền "+mLbl(m),"Tham chiếu M-2","Chênh lệch"];
    const S2=[xrow([`Chi phí vận hành · ${n.code} · ${mLbl(m)}`],T),[],xrow(HD,HEAD)];
    let pre=0,post=0;
    OPS_UI.forEach(u=>{const c={};u.f.forEach(([k])=>c[OP_SLOT[k]]=k);
      const t=opsTotal(u),raw=opsRaw(u),tIn=c.t?nv(o[c.t]):null;
      const val=sl=>c[sl]?nv(o[c[sl]]):null;
      const rv=r?u.ref(r):null,tc=u.id==="drv"?(t!=null?t+(opsTotal(OPS_UI.find(x=>x.id==="asst"))||0):null):t,d=tc!=null&&rv?tc-rv:null;
      if(raw!=null)pre+=raw;if(t!=null)post+=t;
      S2.push([u.t,val("q"),val("p"),val("a"),val("b"),u.req?null:nv(o[u.id+"_sh"]),nv(tIn!=null?tIn:t),nv(rv),nv(d)]);});
    S2.push([],xrow(["Tổng chi phí trước share",null,null,null,null,null,nv(pre)],GRP),xrow(["Tổng chi phí sau share",null,null,null,null,null,nv(post)],GRP));
    X.utils.book_append_sheet(wb,mkSheet(X,S2,[40,12,22,14,14,10,18,18,16]),"Chi phí");
    const buf=X.write(wb,{bookType:"xlsx",type:"array"});
    await saveBlob(`NPP_${n.code}_${m.replace("-","")}.xlsx`,new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
    msg.textContent="Đã lưu file.";
  }catch(e){msg.textContent=e&&e.code==="declined"?"Đã huỷ lưu file.":"Không tạo được file: "+(e&&e.message||e)}};

// ---- Compare tab
const TH=2000;
const rt1k=v=>v?Math.round(v/1000)*1000:null;
// reference Wholesale / Retail: GIS input first (the system source), then earlier collected prices; M-1 → M-3
function refWR(dis,m,sku,share){
  for(let k=1;k<=3;k++){const mm=addM(m,-k);
    const g=((S.gis.prices[dis]||{})[mm]||{})[sku];if(g&&(g.ws||g.rt))return {ws:g.ws||null,rt:g.rt||null,lag:k,month:mm,src:"GIS"};
    const c=(S.prices[dis+"|"+mm]||{})[sku];
    if(c&&(c.SDIS||c.OFF||c.ON)){const sh=isFinite(share)?share:.5;const rt=c.OFF&&c.ON?c.OFF*sh+c.ON*(1-sh):(c.OFF||c.ON||null);
      return {ws:c.SDIS||null,rt:rt1k(rt),lag:k,month:mm,src:"Collect"}}}
  return null}
function cmpRows(){const n=cur(),so=soFor(n.id,mon());
  return soSkus(so||{}).map(sku=>{const b=retailBlend(sku,so),bp=buyPrice(sku),buy=bp?bp.v:null;
    const cws=typed(sku,"SDIS"),crt=rt1k(b.v),fws=finPrice(sku,"ws"),frt=finPrice(sku,"rt"),ws=fws??cws,rt=frt??crt;
    const mW=buy&&ws?ws-buy:null,mR=buy&&rt?rt-buy:null,loW=mW!=null&&mW<0,loR=mR!=null&&mR<0;
    const r=so[sku];return {sku,buy,off:typed(sku,"OFF"),on:typed(sku,"ON"),share:b.share,cws,crt,fws,frt,ws,rt,mW,mR,loW,loR,lo:loW||loR,vol:r.SDIS+r.OFF+r.ON+r.NA}})}
const mcell=x=>x==null?'<td class="muted">–</td>':`<td class="${x<0?"hot":""}">${x>0?"+":""}${fmt(x)}<br><small class="muted">${""}</small></td>`;
function renderCmp(){const rows=cmpRows(),lo=rows.filter(r=>r.lo);
  $("#cmpCnt").hidden=!lo.length;$("#cmpCnt").textContent=lo.length;
  $("#cmpLead").innerHTML=`Giá bán ${mLbl(mon())} sau tính toán: Wholesale = giá Sdis, Retail = OFF và ON bình quân theo tỷ lệ sản lượng, làm tròn 1.000 đ. Bạn sửa trực tiếp ở 2 cột Giá bán nếu cần chốt số khác; GIS Input lấy theo 2 cột này. Giá bán thấp hơn giá nhập tô đỏ.`;
  const vol=rows.reduce((a,r)=>a+r.vol,0),wm=(k)=>{let s=0,v=0;rows.forEach(r=>{if(r[k]!=null){s+=r[k]*r.vol;v+=r.vol}});return v?s/v:null};
  $("#cmpStats").innerHTML=`<div class="stat"><div class="k">SKU bán dưới giá nhập</div><div class="v d-dn">${lo.length}</div></div><div class="stat"><div class="k">Lợi nhuận BQ Wholesale</div><div class="v">${wm("mW")!=null?fmt(wm("mW"))+" đ":"–"}</div></div><div class="stat"><div class="k">Lợi nhuận BQ Retail</div><div class="v">${wm("mR")!=null?fmt(wm("mR"))+" đ":"–"}</div></div><div class="stat"><div class="k">SKU chưa có giá bán</div><div class="v">${rows.filter(r=>!r.ws&&!r.rt).length}</div></div>`;
  $("#cmpT").innerHTML=`<thead><tr class="grp"><th class="l"></th><th>Giá nhập</th><th colspan="2">Giá bán sau tính toán</th><th colspan="2">Lợi nhuận / thùng</th></tr>
  <tr><th class="l">SKU</th><th>${S.buyVat?"Gồm VAT":"Chưa VAT"}</th><th>Wholesale</th><th>Retail</th><th>Wholesale</th><th>Retail</th></tr></thead>
  <tbody>${rows.length?rows.map(r=>`<tr${r.lo?' class="hotrow"':""}><td class="l"><b>${r.sku}</b><small>${fmt(r.vol)} thùng${isFinite(r.share)?` · OFF:ON ${fmt(r.share*100,0)}:${fmt((1-r.share)*100,0)}`:""}</small></td>
    <td>${r.buy?fmt(r.buy):"–"}</td>
    <td><input class="v${r.loW?" lowp":""}" inputmode="decimal" data-fws="${r.sku}" value="${r.ws?fmt(r.ws):""}" style="min-width:110px"${r.fws!=null?' title="Đã chỉnh tay"':""}></td>
    <td><input class="v${r.loR?" lowp":""}" inputmode="decimal" data-frt="${r.sku}" value="${r.rt?fmt(r.rt):""}" style="min-width:110px"${r.frt!=null?' title="Đã chỉnh tay"':""}></td>
    ${[r.mW,r.mR].map(x=>x==null?'<td class="muted">–</td>':`<td class="${x<0?"hot":""}">${x>0?"+":""}${fmt(x)}</td>`).join("")}</tr>`).join(""):`<tr><td class="l" colspan="6">Chưa có SKU có sản lượng SO cho ${cur().code} ở ${mLbl(mon())}.</td></tr>`}</tbody>`}

// ---- Channel tab
function soTypeVol(dis){const out={};if(!S.so)return out;const src=dis?{[dis]:S.so.data[dis]||{}}:S.so.data;
  for(const d in src)for(const sku in src[d])for(const t in src[d][sku])out[t]=(out[t]||0)+src[d][sku][t];return out}
let CHAN_SORT={k:"all",d:-1}; // mặc định: SL toàn vùng giảm dần
function renderChan(){const mine=soTypeVol(cur().id),all=soTypeVol(null);const types=[...new Set([...Object.keys(S.chan),...Object.keys(all)])];
  const sv=(t,k)=>k==="type"?t:k==="ch"?(S.chan[t]||""):k==="mine"?(mine[t]||0):(all[t]||0);
  types.sort((a,b)=>{const x=sv(a,CHAN_SORT.k),y=sv(b,CHAN_SORT.k),c=typeof x==="string"?x.localeCompare(y,"vi"):x-y;return c*CHAN_SORT.d||a.localeCompare(b,"vi")});
  const th=(k,lbl,cls="")=>{const on=CHAN_SORT.k===k;return `<th class="${cls}" data-sort="${k}" aria-sort="${on?(CHAN_SORT.d>0?"ascending":"descending"):"none"}" style="cursor:pointer;user-select:none;white-space:nowrap">${lbl} <span class="muted" style="opacity:${on?1:.35}">${on?(CHAN_SORT.d>0?"▲":"▼"):"↕"}</span></th>`};
  const un=types.filter(t=>!S.chan[t]&&all[t]);$("#chanCnt").hidden=!un.length;$("#chanCnt").textContent=un.length;
  $("#chanT").innerHTML=`<thead><tr>${th("type","Outlet type","l")}${th("ch","Channel","l")}${th("mine","SL "+cur().code)}${th("all","SL toàn vùng")}<th></th></tr></thead><tbody>${types.map(t=>`<tr>
    <td class="l">${esc(t)}${S.chan[t]?"":' <span class="pill bad">chưa gán</span>'}</td>
    <td class="l"><select class="ch" data-type="${esc(t)}"><option value="">—</option>${CH.map(c=>`<option${S.chan[t]===c?" selected":""}>${c}</option>`).join("")}</select></td>
    <td>${mine[t]?fmt(mine[t]):"–"}</td><td>${all[t]?fmt(all[t]):"–"}</td>
    <td>${DEFAULT_CHAN[t]||all[t]?"":`<button type="button" class="del" data-type="${esc(t)}" style="padding:4px 10px;font-size:12px">Xoá</button>`}</td></tr>`).join("")}</tbody>`}
$("#chanT").addEventListener("change",e=>{const t=e.target.dataset.type;if(t==null)return;if(e.target.value)S.chan[t]=e.target.value;else delete S.chan[t];LS.set("chan",S.chan);refreshAll()});
$("#chanT").addEventListener("click",e=>{const h=e.target.closest&&e.target.closest("th[data-sort]");if(h){const k=h.dataset.sort;CHAN_SORT=CHAN_SORT.k===k?{k,d:-CHAN_SORT.d}:{k,d:k==="type"||k==="ch"?1:-1};renderChan();return}
  const t=e.target.dataset&&e.target.dataset.type;if(!e.target.classList.contains("del"))return;delete S.chan[t];LS.set("chan",S.chan);refreshAll()});
$("#addType").onclick=()=>{const t=$("#newType").value.trim();if(!t)return;S.chan[t]=$("#newCh").value;$("#newType").value="";LS.set("chan",S.chan);refreshAll()};
$("#resetChan").onclick=()=>{S.chan={...DEFAULT_CHAN};LS.set("chan",S.chan);refreshAll()};

function sibuyVat(dis,m){const b=S.sibuy;return b&&b.amtVat&&b.amtVat[dis]&&b.amtVat[dis][m]!=null?b.amtVat[dis][m]:null}
// Số ngày làm việc của tháng = số ngày trừ Chủ nhật
function workDays(m){const d=new Date(+m.slice(0,4),+m.slice(5)-1,1);let c=0;while(d.getMonth()===+m.slice(5)-1){if(d.getDay()!==0)c++;d.setDate(d.getDate()+1)}return c}
function siAmount(dis,m){const b=S.sibuy;return b&&b.amt&&b.amt[dis]&&b.amt[dis][m]!=null?b.amt[dis][m]:null}
function renderAutoHint(a,rev){const n=cur();
  $("#autoHint").innerHTML=`Giá trị mua hàng (SaleIn Amount) tháng ${mLbl(mon())}: ${a.amt!=null?`<b>${fmt(a.base/1e9,2)} tỷ</b>${$("#siVat").checked?" (đã cộng VAT 10%)":" (chưa VAT)"} từ file ${esc(S.sibuy.file)} → bình quân ${fmt(a.base/val("wDays")/1e6,0)} tr/ngày`:`<b>chưa có</b> trong file SaleIn Amount (cần nạp đúng tháng này), Current account giữ số đang nhập`}.<br>
  Ngày công nợ của ${n.code} các tháng gần nhất: ${n.credHist.map(([k,v])=>`${mLbl(k)} ${fmt(v,2)}`).join(" · ")} ngày. Bình quân nhóm ${fmt(GRP_CRED,2)} ngày.`}
// ---- uploads
let xlsxP=null;
const XLSX_SRC=["xlsx.bundle.js","https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js"];
const loadXlsx=()=>xlsxP||(xlsxP=new Promise((ok,no)=>{const tryAt=i=>{if(i>=XLSX_SRC.length){xlsxP=null;return no(new Error("Không tải được thư viện đọc Excel"))}
  const s=document.createElement("script");s.src=XLSX_SRC[i];s.onload=()=>window.XLSX?ok(window.XLSX):tryAt(i+1);s.onerror=()=>{s.remove();tryAt(i+1)};document.head.appendChild(s)};tryAt(0)}));
async function readRows(file){if(/\.(txt|tsv)$/i.test(file.name)){return (await file.text()).split(/\r?\n/).map(l=>l.split("\t"))}
  const X=await loadXlsx(),wb=X.read(await file.arrayBuffer(),{type:"array",dense:true});return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:null})}
const findHdr=(rows,must)=>rows.findIndex(r=>r&&must.every(k=>r.includes(k)));
const toDate=v=>{if(v instanceof Date)return v;if(typeof v==="number")return new Date(Math.round((v-25569)*864e5));if(v==null||v==="")return null;const t=String(v).trim();
  if(/^\d+(\.\d+)?$/.test(t))return new Date(Math.round((+t-25569)*864e5));
  const m=t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);if(m)return new Date(Date.UTC(+m[3],+m[2]-1,+m[1],+(m[4]||0),+(m[5]||0)));
  const d=new Date(t);return isNaN(d)?null:d};
const ym=d=>d&&!isNaN(d)?d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0"):null;
function status(el,cls,msg){el.className="status "+cls;el.innerHTML=msg}
$("#fileGis").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;const st=$("#gisStatus");status(st,"","Đang đọc file…");
  try{const rows=await readRows(f),h=findHdr(rows,["Discode","Name","Val01"]);if(h<0)throw new Error("Không thấy các cột Discode, Name, Val01");
    const H=rows[h],ix=k=>H.indexOf(k),iD=ix("Discode"),iN=ix("Name"),i1=ix("Val01"),i2=ix("Val02"),iT=ix("InputDate"),iG=ix("GroupLvl01");
    const prices={},fuelG={},costs={};let n=0,nf=0,nc=0;const i3=ix("Val03");
    for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||!r[iN])continue;const name=String(r[iN]),m=name.match(/^\s*([A-Z0-9]+)\s+-\s+/);
      const cg=String(r[iG]||"");
      if(/^[245]\./.test(cg)&&iT>=0){const ek=edeKey(name);if(ek){const d=toDate(r[iT]),pm=d&&ym(d)?addM(ym(d),-1):null;
        if(pm){const dis=String(r[iD]),slot=((costs[dis]=costs[dis]||{})[pm]=costs[dis][pm]||{}),t=+d;if(!slot[ek]||slot[ek].t<=t)slot[ek]={v:parseNum(r[i1]),t};nc++}}continue}
      if(/^3\./.test(cg)&&iT>=0){const ck=gisCostKey(name);if(ck){const d=toDate(r[iT]),pm=d&&ym(d)?addM(ym(d),-1):null;
        if(pm){const dis=String(r[iD]),slot=((costs[dis]=costs[dis]||{})[pm]=costs[dis][pm]||{}),t=+d;
          if(!slot[ck.k]||slot[ck.k].t<=t){const v1=parseNum(r[i1]),v2=parseNum(r[i2]),v3=i3>=0&&r[i3]!=null&&r[i3]!==""?parseNum(r[i3]):null;
            slot[ck.k]=ck.kind==="ops"?{q:v1,v:v2,s:v3,t}:{v:v1,p:v2,t}}
          nc++}}continue}
      const fk=/^\s*Transport Petro fees/i.test(name)?"petro":/^\s*Transport fees \(Bike\)/i.test(name)?"bike":null;
      if(fk){const d=toDate(r[iT]),pm=d&&ym(d)?addM(ym(d),-1):null;if(pm){const q=parseNum(r[i1]),p=parseNum(r[i2]),sh=i3>=0&&r[i3]!=null&&r[i3]!==""?parseNum(r[i3]):100;
        if(q||p){const slot=((fuelG[String(r[iD])]=fuelG[String(r[iD])]||{})[pm]=fuelG[String(r[iD])][pm]||{});if(!slot[fk]||slot[fk].t<=+d){slot[fk]={q,p,s:sh||100,t:+d};nf++}}}continue}
      const g=iG>=0?String(r[iG]||""):"";if(!m||!(g.startsWith("1")||/gi[aá]/i.test(g)||!g))continue;
      if(/ - (Khấu|Chi phí|Thuế|Thu nhập|Tài khoản|Công nợ|Giá trị)/.test(name))continue;
      const d=toDate(r[iT]),pm=d&&ym(d)?addM(ym(d),-1):null;if(!pm)continue;
      const dis=String(r[iD]),sku=m[1],ws=parseNum(r[i1]),rt=parseNum(r[i2]);if(!ws&&!rt)continue;
      const slot=((prices[dis]=prices[dis]||{})[pm]=prices[dis][pm]||{});const t=+d;if(!slot[sku]||slot[sku].t<=t)slot[sku]={ws,rt,t};n++}
    if(!n&&!nf&&!nc)throw new Error("File không có dòng giá bán (Name dạng “HS - Heineken…”, có Val01/Val02). Hãy export đầy đủ, không giới hạn 1.000 dòng.");
    const og=S.gis&&S.gis.file?S.gis:null;
    S.gis=og?{file:joinFiles(og.file,f.name),prices:mergeDM(og.prices,prices),fuel:mergeDM(og.fuel,fuelG),costs:mergeDM(og.costs,costs)}:{file:f.name,prices,fuel:fuelG,costs};
    S.gis.ts=Date.now();LS.set("gis",S.gis);status(st,"ok",`${og?"Đã nạp tiếp nối":"Đã nạp"} ${fmt(n)} dòng giá của ${Object.keys(prices).length} NPP, ${fmt(nf)} dòng Petro fee (số lít × giá), ${fmt(nc)} dòng chi phí của ${Object.keys(costs).length} NPP.`);refreshAll();
  }catch(err){status(st,"bad",esc(err.message))}});
$("#fileTms").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;const st=$("#tmsStatus");status(st,"","Đang đọc file…");
  try{const rows=await readRows(f),h=findHdr(rows,["TenantName","PlanNumber"]);if(h<0)throw new Error("Không thấy cột TenantName, PlanNumber");
    const H=rows[h],ix=k=>H.indexOf(k),iT=ix("TenantName"),iP=ix("PlanNumber"),iU=ix("username"),iQ=ix("Assigned_Quantity"),iS=ix("Status"),iD=ix("Date")>=0?ix("Date"):ix("DeliverDate"),iK=ix("TMS_Planned_Distance"),iC=ix("TruckCategory"),iDr=ix("DriverName");
    const code2id=Object.fromEntries(NPP.map(n=>[n.code,n.id])),A={};let n=0;
    for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||!r[iT])continue;if(iS>=0&&/cancel/i.test(String(r[iS]||"")))continue;
      const dis=code2id[String(r[iT]).trim()],m=ym(toDate(r[iD]));if(!dis||!m)continue;
      const a=((A[m]=A[m]||{})[dis]=A[m][dis]||{t:new Set,dt:new Set,o:0,q:0,dq:0,km:0,ck:{},dv:{}});
      const dsa=/DSA/i.test(String(iU>=0?r[iU]||"":"")),q=parseNum(r[iQ]);
      if(dsa){a.dt.add(r[iP]);a.dq+=q}else{a.t.add(r[iP]);a.o++;a.q+=q;const km=(iK>=0?parseNum(r[iK]):0)/1000,c=iC>=0?String(r[iC]||"Khác"):"Khác";a.km+=km;a.ck[c]=(a.ck[c]||0)+km;if(iDr>=0){const dn=String(r[iDr]||"").trim();if(dn){const dd=toDate(r[iD]);(a.dv[dn]=a.dv[dn]||new Set).add(dd?dd.toISOString().slice(0,10):"")}}}n++}
    const ms=Object.keys(A).sort();if(!ms.length)throw new Error("Không đọc được dòng nào có ngày và NPP hợp lệ");
    S.tmsSum=S.tmsSum||{};ms.forEach(m=>{const sum={};for(const d in A[m]){const a=A[m][d];sum[d]={trips:a.t.size,orders:a.o,cases:a.q,km:a.km,dsaTrips:a.dt.size,dsaCases:a.dq,catKm:a.ck,drivers:Object.keys(a.dv).length,driverDays:Object.values(a.dv).reduce((x,s)=>x+s.size,0)}}S.tmsSum[m]=sum});
    LS.set("tmsSum",S.tmsSum);status(st,"ok",`Đã nạp ${fmt(n)} dòng TMS các tháng ${ms.map(mLbl).join(", ")}.`);refreshAll();
  }catch(err){status(st,"bad",esc(err.message))}});
$("#tmsReset").onclick=()=>{S.tmsSum={};LS.set("tmsSum",{});refreshAll()};
$("#gisReset").onclick=()=>{S.gis=BUN.gis||{file:null,prices:{}};LS.set("gis",null);refreshAll();loadNpp()};
// SaleOut by Segment: cộng UOM theo Seller_ID × Calendar_Month × ShortCode × Outlet_Segment
$("#fileSeg").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;const st=$("#segStatus");status(st,"","Đang đọc file…");
  try{const rows=await readRows(f),h=findHdr(rows,["Seller_ID","Outlet_Segment","ShortCode"]);if(h<0)throw new Error("Không thấy các cột Seller_ID, Outlet_Segment, ShortCode");
    const H=rows[h],ix=k=>H.indexOf(k),iS=ix("Seller_ID"),iO=ix("Outlet_Segment"),iM=ix("Calendar_Month")>=0?ix("Calendar_Month"):ix("FullDelivDateTime_Month"),iK=ix("ShortCode"),iQ=ix("UOM")>=0?ix("UOM"):ix("Quantity"),iT=ix("Sales_Type"),iF=ix("FullDelivDateTime")>=0?ix("FullDelivDateTime"):ix("FullDelivDateTime - Month"),iOD=ix("OrderDate");if(iQ<0)throw new Error("Không thấy cột UOM / Quantity (sản lượng thùng)");
    if(iF<0&&iM<0)throw new Error("Cần cột Calendar_Month, FullDelivDateTime_Month hoặc FullDelivDateTime");
    // PnL Detail ghi sản lượng theo tháng giao đủ hàng: file chi tiết đơn có FullDelivDateTime thì lấy tháng giao.
    // Tháng giao đầu tiên của file thiếu đơn đặt từ tháng trước (vd. đơn T12 giao T1) nên bỏ qua, giữ số cũ.
    // Ngày dạng số (Excel) tính theo UTC; ngày dạng chữ trình duyệt hiểu theo giờ máy nên lấy tháng theo giờ máy
    const mOf=v=>{if(v instanceof Date||typeof v==="number"||/^\d+(\.\d+)?$/.test(String(v||"").trim()))return ym(toDate(v));const d=toDate(v);return d&&!isNaN(d)?d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"):null};
    // Cột "FullDelivDateTime - Month" chỉ có tên tháng: lấy năm theo ngày đặt (tháng giao nhỏ hơn tháng đặt thì sang năm sau)
    const MNAME=["january","february","march","april","may","june","july","august","september","october","november","december"];
    const delivM=r=>{const v=r[iF],t=String(v??"").trim().toLowerCase(),k=MNAME.indexOf(t);if(k<0)return mOf(v);const om=iOD>=0?mOf(r[iOD]):null;if(!om)return null;
      let y=+om.slice(0,4);if(k+1<+om.slice(5,7))y++;return y+"-"+String(k+1).padStart(2,"0")};
    // File có cả OrderDate và tháng giao: lưu theo tháng đặt × tháng giao, để nạp tháng sau vẫn cộng được đơn đặt tháng trước giao tháng sau
    const byDeliv=iF>=0&&iOD>=0,data={},od={},ms=new Set();let n=0,cp=0;
    const add=(o,keys,sku,seg,q)=>{let x=o;for(const k of keys)x=x[k]=x[k]||{};x=x[sku]=x[sku]||{};x[seg]=(x[seg]||0)+q};
    for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||r[iS]==null||r[iK]==null)continue;
      const dis=String(r[iS]).trim(),sku=String(r[iK]).trim(),seg=String(r[iO]||"(trống)").trim();let q=parseNum(r[iQ]);if(!q)continue;
      // Dòng âm (CO) giữ nguyên số âm như PnL Detail
      if(byDeliv){const om=mOf(r[iOD]),dm=delivM(r);if(!om||!dm)continue;add(od,[dis,om,dm],sku,seg,q)}
      else{let m;if(iF>=0)m=delivM(r);else{const mm=String(r[iM]).replace(/\D/g,"");if(mm.length<6)continue;m=mm.slice(0,4)+"-"+mm.slice(4,6)}if(!m)continue;add(data,[dis,m],sku,seg,q);ms.add(m)}
      n++}
    if(!n)throw new Error("File không có dòng sản lượng nào");
    // Nạp tiếp nối: ghi đè đúng NPP × tháng (tháng đặt với file chi tiết đơn), giữ phần còn lại
    const old=S.soseg,part=!!old,odAll=mergeDM(old&&old.od,od),dataAll=mergeDM(old&&old.data,data),files=part?joinFiles(old.file,f.name):f.name,note=[];
    // Tháng giao M đủ số khi đã có đơn đặt của tháng trước M và của chính tháng M (bỏ vài đơn lẻ đặt sớm)
    for(const dis in od){const o=odAll[dis],vol=k=>Object.values(o[k]).reduce((a,x)=>a+Object.values(x).reduce((b,y)=>b+Object.values(y).reduce((c,z)=>c+z,0),0),0);
      const ks=Object.keys(o).sort(),v=ks.map(vol),avg=v.reduce((a,b)=>a+b,0)/Math.max(1,ks.length),big=ks.filter((k,i)=>v[i]>=avg*0.05),first=big[0],last=big[big.length-1];
      const dms=[...new Set(ks.flatMap(k=>Object.keys(o[k])))].filter(m=>m>first&&m<=last).sort();
      for(const m of dms){const agg={};for(const k of ks)if(o[k][m])for(const sku in o[k][m])for(const sg in o[k][m][sku])add(agg,[],sku,sg,o[k][m][sku][sg]);(dataAll[dis]=dataAll[dis]||{})[m]=agg;ms.add(m)}
      note.push(`${(NPP.find(z=>z.id===dis)||{}).code||dis}: đơn đặt ${mLbl(first)}–${mLbl(last)}, tháng giao đủ ${dms.length?mLbl(dms[0])+"–"+mLbl(dms[dms.length-1]):"chưa có"}`)}
    S.soseg={file:files,months:[...new Set([...(part?old.months:[]),...ms])].sort(),data:dataAll,od:odAll};S.soseg.ts=Date.now();LS.set("soseg",S.soseg);
    status(st,"ok",`Đã nạp ${fmt(n)} dòng của ${Object.keys(byDeliv?od:data).length} NPP${part?" (nạp tiếp nối)":""}.${byDeliv?` Tính theo tháng giao đủ hàng · ${note.join(" · ")}.`:` Các tháng ${[...ms].sort().map(mLbl).join(", ")}.`}`);refreshAll();loadNpp();
  }catch(err){status(st,"bad",esc(err.message))}});
// PnL Detail 2026: mỗi dòng Year_Month × DisID, cột theo mẫu báo cáo PnL Detail
const PNL_COL={vol:"1. Total_Volume",rev:"2. Sales_revenue",cogs:"3. COGS",disc:"4. Discount_for_Whole_Sales",hireWh:"6.1a Hiring Warehouse",depFork:"6.1b Depreciation Forklift",depTruck:"6.2a Depreciation truck/3 wheels",petro:"6.2b Transport Petro fees (truck)",bike:"6.2c Transport fees (Bike)",trOther:"6.2d Transporation other fee",driver:"6.2e Delivery & Driver",whKeeper:"6.3a WH Keeper, FLT driver & Accountant",dsm:"6.3b DSM cost",mgmt:"6.3c Management cost",office:"6.3d Office expenses",otherFee:"6.3e Other fees",mkWs:"6.4a Wholesales",mkRt:"6.4b Retailers",mkOt:"6.4c Others - Total Makert",capInt:"6.5a Interest expenses",capBad:"6.5b Bad debt provision",capOt:"6.5c Others - Capital cost",cdInt:"7.a CD_Interest",cdAmt:"7.b CD_Amount",dip:"7.c DIP_Amount",oiOther:"7.d Other (Increase price/Promotion)",pbt:"8. Profit_Before_Tax",tax:"9. Income Tax (CIT)",pat:"10. Profit_After_Tax",curAcc:"14.a Current account",credit:"14.b Credit for Outlets",inv:"14.c Inventory",cdHold:"14.d CD_hold",deposit:"14.e Cash deposit & DMF",fixed:"14.f Remaing value fixed assets",roi:"15 ROI(%)",opex:"6.Operating Cost"};
$("#filePnl").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;const st=$("#pnlStatus");status(st,"","Đang đọc file…");
  try{const rows=await readRows(f),h=findHdr(rows,["Year_Month","DisID","TenantName"]);if(h<0)throw new Error("Không thấy các cột Year_Month, DisID, TenantName");
    const H=rows[h].map(x=>String(x??"").trim()),ix=k=>H.indexOf(k),miss=Object.values(PNL_COL).filter(c=>ix(c)<0);if(miss.length)throw new Error("Thiếu cột: "+miss.join(", "));
    const data={};let n=0;
    for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||r[ix("DisID")]==null)continue;const d=toDate(r[ix("Year_Month")]),m=d&&!isNaN(d)?ym(new Date(+d+2*864e5)):null;if(!m)continue; // Year_Month là ngày 1, cộng 2 ngày để không lệch tháng do múi giờ
      const id=String(r[ix("DisID")]).trim(),o={open:false};for(const k in PNL_COL)o[k]=parseNum(r[ix(PNL_COL[k])]);
      o.depTools=Math.max(0,Math.round(o.opex-[...OPS,...MKS].reduce((a,x)=>a+(x[0]==="depTools"?0:o[x[0]]||0),0)));
      o.cit=o.pbt>0?Math.round(o.tax/o.pbt*100):20;delete o.opex;delete o.tax;delete o.pbt;
      const x=data[id]=data[id]||{code:String(r[ix("TenantName")]).trim(),months:{}};x.months[m]=o;n++}
    if(!n)throw new Error("File không có dòng nào");
    const op=PNL_SRC,md=op?JSON.parse(JSON.stringify(op.data)):{};for(const id in data){const x=md[id]=md[id]||{code:data[id].code,months:{}};Object.assign(x.months,data[id].months)}
    LS.set("pnl",{file:op?joinFiles(op.file,f.name):f.name,data:md,ts:Date.now()});status(st,"ok",`${op?"Đã nạp tiếp nối":"Đã nạp"} ${fmt(n)} dòng của ${Object.keys(data).length} NPP. Đang tải lại trang…`);setTimeout(()=>location.reload(),900);
  }catch(err){status(st,"bad",esc(err.message))}});
$("#pnlReset").onclick=()=>{LS.set("pnl",null);location.reload()};
// SaleIn Amount: giá mua chưa VAT theo Distributor_ID × tháng × ShortCode, lấy giá của ngày mua cuối cùng trong tháng (bỏ hàng tặng giá 0)
$("#fileSi").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;const st=$("#siStatus");status(st,"","Đang đọc file…");
  try{const rows=await readRows(f),h=findHdr(rows,["Distributor_ID","Date_ID","ShortCode","Sales_Volume","Sales_Amount"]);if(h<0)throw new Error("Không thấy các cột Distributor_ID, Date_ID, ShortCode, Sales_Volume, Sales_Amount");
    const H=rows[h],ix=k=>H.indexOf(k),iD=ix("Distributor_ID"),iT=ix("Date_ID"),iK=ix("ShortCode"),iV=ix("Sales_Volume"),iA=ix("Sales_Amount"),iP=ix("Sales_Unit_Price");
    const acc={},tot={},tv={},ms=new Set();let n=0;
    for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||r[iD]==null||r[iD]==="")continue;const dt=String(r[iT]).replace(/\D/g,"");if(dt.length<6)continue;
      const v=parseNum(r[iV]),a=parseNum(r[iA]),up=iP>=0?parseNum(r[iP]):(v?a/v:0),dis=String(r[iD]).trim(),m=dt.slice(0,4)+"-"+dt.slice(4,6);
      ms.add(m);n++;
      // Tổng Sales_Amount theo NPP × tháng (mọi dòng, kể cả hàng tặng) để tính Current account
      (tot[dis]=tot[dis]||{})[m]=(tot[dis][m]||0)+a;
      // Có VAT theo SKU: H025 (Heineken 0.0) 8%, còn lại 10%
      (tv[dis]=tv[dis]||{})[m]=(tv[dis][m]||0)+a*(String(r[iK]||"").trim()==="H025"?1.08:1.1);
      if(r[iK]==null||!v||!(up>0))continue;
      // Giá mua hiệu lực cuối tháng (ngày mua gần nhất): tháng tăng giá giữa tháng thì giá bán cả tháng theo giá mới
      const k=dis+"|"+m+"|"+String(r[iK]).trim(),day=+dt.slice(0,8),x=acc[k]=acc[k]||{d:0,a:0,v:0};
      if(day>x.d){x.d=day;x.a=0;x.v=0}if(day===x.d){x.a+=a;x.v+=v}}
    if(!n)throw new Error("File không có dòng mua hàng nào");
    const data={};for(const k in acc){const [d,m,sku]=k.split("|");((data[d]=data[d]||{})[m]=data[d][m]||{})[sku]=Math.round(acc[k].a/acc[k].v)}
    const ob=S.sibuy;S.sibuy=ob?{file:joinFiles(ob.file,f.name),months:[...new Set([...ob.months,...ms])].sort(),data:mergeDM(ob.data,data),amt:mergeDM(ob.amt,tot),amtVat:mergeDM(ob.amtVat,tv)}:{file:f.name,months:[...ms].sort(),data,amt:tot,amtVat:tv};S.sibuy.ts=Date.now();LS.set("sibuy",S.sibuy);status(st,"ok",`Đã nạp ${fmt(n)} dòng của ${Object.keys(data).length} NPP, các tháng ${S.sibuy.months.map(mLbl).join(", ")}.`);refreshAll();loadNpp();
  }catch(err){status(st,"bad",esc(err.message))}});
$("#siReset").onclick=()=>{S.sibuy=BUN.sibuy||null;LS.set("sibuy",null);refreshAll();loadNpp()};
$("#segReset").onclick=()=>{S.soseg=BUN.soseg||null;LS.set("soseg",null);refreshAll();loadNpp()};
// Mã hoá gói dữ liệu bằng khoá công khai (RSA-OAEP + AES-GCM); chỉ GitHub Actions có khoá bí mật INBOX_KEY để mở
$("#packBtn").addEventListener("click",async()=>{const st=$("#packStatus");
  try{if(!edeCount())throw new Error("Chưa có dữ liệu EDE: nạp file EDE Input PnL trước.");if(!S.soseg)throw new Error("Chưa có dữ liệu SaleOut by Segment: nạp file trước.");
    if(!PNL_SRC)throw new Error("Chưa có dữ liệu PnL Detail: nạp file PnL Detail trước.");
    status(st,"","Đang mã hoá…");const at=new Date().toLocaleString("vi-VN"),body=new TextEncoder().encode(JSON.stringify({at,ts:Date.now(),gis:S.gis,soseg:S.soseg,pnl:PNL_SRC,sibuy:S.sibuy}));
    const ak=await crypto.subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt"]),iv=crypto.getRandomValues(new Uint8Array(12));
    const ct=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},ak,body));
    const pub=await crypto.subtle.importKey("jwk",{...INBOX_PUB,ext:true},{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
    const wk=new Uint8Array(await crypto.subtle.encrypt({name:"RSA-OAEP"},pub,await crypto.subtle.exportKey("raw",ak)));
    const b64=u=>{let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
    await saveBlob("inbox.sealed",new Blob([JSON.stringify({v:1,at,wk:b64(wk),iv:b64(iv),ct:b64(ct)})],{type:"application/json"}));
    status(st,"ok",`Đã tạo inbox.sealed (${fmt(ct.length/1024)} KB, đóng gói lúc ${at}). Upload vào thư mục src trên GitHub để cập nhật trang.`);
  }catch(err){status(st,"bad",esc(err.message))}});
// Nạp tiếp nối: số mới ghi đè đúng NPP × tháng có trong file, giữ nguyên các tháng/NPP khác
const mergeDM=(old,neu)=>{const o=old?JSON.parse(JSON.stringify(old)):{};for(const d in neu)for(const m in neu[d])(o[d]=o[d]||{})[m]=neu[d][m];return o};
const joinFiles=(a,b)=>a?[...new Set(String(a).split(" + ").concat(b))].join(" + "):b;
const edeCount=()=>Object.keys(S.gis.costs||{}).length;
function renderSrc(){
  const sb=S.sibuy;status($("#siStatus"),sb?"ok":"bad",sb?`Đang dùng: <b>${esc(sb.file)}</b>${isBuild("sibuy")?" (bản build)":" (nạp trên máy này)"} · ${Object.keys(sb.data).length} NPP · ${sb.months.map(mLbl).join(", ")}`:"Chưa nạp file SaleIn Amount.");
  const pn=PNL_SRC;status($("#pnlStatus"),pn?"ok":"",pn?`Đang dùng: <b>${esc(pn.file)}</b>${isBuild("pnl")?" (bản build)":" (nạp trên máy này)"} · ${Object.keys(pn.data).length} NPP · ${[...new Set(Object.values(pn.data).flatMap(x=>Object.keys(x.months)))].sort().map(mLbl).join(", ")}`:"Đang dùng PnL Detail có sẵn trong bản build (data.enc).");
  const sg=S.soseg;status($("#segStatus"),sg?"ok":"bad",sg?`Đang dùng: <b>${esc(sg.file)}</b>${isBuild("soseg")?" (bản build)":" (nạp trên máy này)"} · ${Object.keys(sg.data).length} NPP · ${sg.months.map(mLbl).join(", ")}`:"Chưa nạp file SaleOut by Segment.");
  status($("#packStatus"),BUN.at?"ok":"",BUN.at?`Bản build đang dùng gói dữ liệu đóng gói lúc <b>${esc(BUN.at)}</b>.`:"Bản build chưa có gói dữ liệu EDE / SaleOut.");
  const tm=Object.keys(Object.assign({},TMS_SUM_DEFAULT,S.tmsSum||{})).sort();status($("#tmsStatus"),"ok",`Đã có số chuyến các tháng: ${tm.map(mLbl).join(", ")} (T6–T9 nạp sẵn từ file bạn gửi).`);

  const g=S.gis,nd=Object.keys(g.prices||{}).length,nf=Object.keys(g.fuel||{}).length;status($("#gisStatus"),nd||nf?"ok":"bad",nd||nf?`Đang dùng: <b>${esc(g.file)}</b>${isBuild("gis")?" (bản build)":" (nạp trên máy này)"} · giá bán của ${nd} NPP · chi phí EDE của ${Object.keys(g.costs||{}).length} NPP`:"Chưa nạp file GIS có dòng giá. Hãy nạp file .xlsx gốc (giá dạng text vẫn đọc được).")}

// ---- Export Excel
let DL=null;
(async()=>{try{DL=window.claude&&window.claude.use?await window.claude.use("downloads"):null}catch(e){DL=null}
  document.querySelectorAll(".xbtn:not(#nppXlsx)").forEach(b=>b.hidden=false);$("#nppXlsx").hidden=false})();
// Ngoài claude.ai: tải file trực tiếp bằng trình duyệt
function saveBlob(name,blob){if(DL)return DL.save({filename:name,data:blob});
  const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},1500);return Promise.resolve({status:"saved"})}
const HEAD={font:{bold:true,color:{rgb:"FFFFFF"}},fill:{fgColor:{rgb:"00843D"}},alignment:{vertical:"center",wrapText:true}};
const SEC={font:{bold:true,color:{rgb:"FFFFFF"}},fill:{fgColor:{rgb:"5F6B66"}}};
const SUB={font:{bold:true,color:{rgb:"B86E00"}},fill:{fgColor:{rgb:"EEF3EF"}}};
const HOT={font:{bold:true,color:{rgb:"D81E2C"}},fill:{fgColor:{rgb:"FDE6E8"}}};
const COOL={font:{bold:true,color:{rgb:"C2560C"}},fill:{fgColor:{rgb:"FFE8D1"}}};
const BOLD={font:{bold:true}};
const NUM="#,##0",NUM2="#,##0.00",PCT="0.00%";
function mkSheet(X,rows,widths){const ws=X.utils.aoa_to_sheet(rows.map(r=>r.map(c=>c&&typeof c==="object"&&"v" in c?c.v:c)));
  rows.forEach((r,i)=>{r.forEach((c,j)=>{const a=X.utils.encode_cell({r:i,c:j});if(!ws[a])return;
    if(typeof ws[a].v==="number"&&!(c&&c.z))ws[a].z=Math.abs(ws[a].v%1)>1e-9?NUM2:NUM;
    if(c&&typeof c==="object"&&"v" in c){if(c.s)ws[a].s=c.s;if(c.z)ws[a].z=c.z}
    if(r.style&&!(c&&c.s))ws[a].s=r.style})});
  ws["!cols"]=widths.map(w=>({wch:w}));return ws}
const xrow=(cells,style)=>{cells.style=style;return cells};
const n0=v=>v==null||!isFinite(v)?null:v;
async function exportExcel(btn){
  if(isOpen()&&!creditOk()){$("#xMsg").textContent="Chưa thể xuất: công nợ thị trường ở tab Chi phí vận hành phải được nhập và lớn hơn 100 triệu.";return}
  const msg=$("#xMsg");msg.textContent="Đang tạo file…";btn.disabled=true;
  try{const X=await loadXlsx(),wb=X.utils.book_new(),n=cur(),m=mon(),r=calc(),V=r.V,M=x=>n0(x);
    // 1. P&L
    const S1=[xrow([`P&L ${n.code} · ${mLbl(m)}`],{font:{bold:true,sz:14,color:{rgb:"0B4F2A"}}}),
      [`DisID ${n.id} · ${n.area} · ${r.soMode?"Sản lượng SO × giá collect":"Theo PnL Detail"} · xuất lúc ${new Date().toLocaleString("vi-VN")}`],[],
      xrow(["Chỉ số","Giá trị","Benchmark nhóm"],HEAD),
      ["ROI (tháng)",{v:n0(r.roi/100),z:PCT},{v:BM.roi/100,z:PCT}],["PAT (VND)",M(r.pat),null],["PAT / thùng",M(r.pat/V),BM.pat],
      ["PAT % doanh thu",{v:n0(r.patPct/100),z:PCT},{v:BM.patPct/100,z:PCT}],["Front margin / thùng",M(r.gc/V),BM.gc],["Back margin / thùng",M(r.oi/V),BM.oi],
      ["Cost / thùng",M(r.opex/V),BM.opex],["Warehouse / thùng",M(r.g.wh/V),BM.wh],["Transportation / thùng",M(r.g.tr/V),BM.tr],["Management / thùng",M(r.g.mg/V),BM.mg],
      ["Market investment / thùng",M(r.g.mk/V),BM.mk],["Capital cost / thùng",M(r.g.cap/V),BM.cap],[],
      xrow(["Khoản mục P&L","VND","VND / thùng"],HEAD),
      ["1. Total Volume (thùng)",M(V),null],["2. Sales revenue",M(r.rev),M(r.rev/V)],["3. COGS",M(r.cogs),M(r.cogs/V)],["4. Discount for WholeSales",M(r.disc),M(r.disc/V)],
      xrow(["5. Gross Contribution",M(r.gc),M(r.gc/V)],BOLD),["6. Operating cost",M(r.opex),M(r.opex/V)],
      ["   6.1 Warehouse",M(r.g.wh),M(r.g.wh/V)],["   6.2 Transportation",M(r.g.tr),M(r.g.tr/V)],["   6.3 Management",M(r.g.mg),M(r.g.mg/V)],["   6.4 Market investment",M(r.g.mk),M(r.g.mk/V)],["   6.5 Capital cost",M(r.g.cap),M(r.g.cap/V)],
      ["7. Other incomes",M(r.oi),M(r.oi/V)],xrow(["8. Profit before tax",M(r.pbt),null],BOLD),[`9. Income tax (CIT ${r.cit}%)`,M(r.tax),null],
      xrow(["10. Profit after tax",M(r.pat),M(r.pat/V)],BOLD),["14. Investment capital",M(r.invest),null],[],
      xrow(["Gợi ý"],HEAD),...suggestions(r).map(s=>[s[2].replace(/<[^>]+>/g,"")])];
    X.utils.book_append_sheet(wb,mkSheet(X,S1,[46,20,18]),"P&L");
    // Giá bán (SKU, giá collect và giá nhập)
    const so=soFor(n.id,m),S3=[xrow(["SKU","Tên","SL SDIS","SL OFF","SL ON","Giá nhập","Giá Sdis","Giá OFF","Giá ON","Retail OFF-ON (làm tròn 1.000)"],HEAD)];
    soSkus(so).forEach(sku=>{const q=so&&so[sku]||{};S3.push([sku,SKU_NAME[sku]||"",n0(q.SDIS)||null,n0(q.OFF)||null,n0(q.ON)||null,buyPrice(sku)?buyPrice(sku).v:null,...CH.map(c=>{const v=typed(sku,c),bp=buyPrice(sku);return v&&bp&&v<bp.v?{v,s:HOT}:v}),n0(rt1k(retailBlend(sku,so).v))])});
    X.utils.book_append_sheet(wb,mkSheet(X,S3,[8,40,11,11,11,13,13,13,14]),"Giá bán");
    // Chi phí vận hành (Qty, VND, % share) lấy từ mục 3 của GIS Input
    const LG=gisSheet(),gPart=(a,b)=>{const i=LG.findIndex(x=>x.h&&x.h.startsWith(a)),j=LG.findIndex(x=>x.h&&x.h.startsWith(b));return LG.slice(i+1,j<0?undefined:j)};
    const SC=[xrow([`Chi phí vận hành · ${n.code} · ${mLbl(m)}`],{font:{bold:true,sz:14,color:{rgb:"0B4F2A"}}}),[],xrow(["Hạng mục","Qty","VND","% share"],HEAD)];
    gPart("3.","4.").forEach(x=>{if(x.g)SC.push(xrow([x.g],SUB));else if(x.n)SC.push([x.n,...x.c.map(n0)])});
    X.utils.book_append_sheet(wb,mkSheet(X,SC,[62,14,18,14]),"Chi phí");
    // Khấu hao (VND sau share)
    const DEP=["depTruck","depFork","depTools"],dv=k=>{const q=isBlank(k+"_q")?null:val(k+"_q"),v=isBlank(k+"_v")?null:val(k+"_v"),sh=isBlank(k+"_s")?100:val(k+"_s");return [opName(k),q,v,sh,v==null?null:(q==null?1:q)*v*sh/100]},
      SD=[xrow([`Khấu hao · ${n.code} · ${mLbl(m)}`],{font:{bold:true,sz:14,color:{rgb:"0B4F2A"}}}),[],xrow(["Hạng mục","Qty","VND","% share","Sau share (VND)"],HEAD),...DEP.map(dv)];
    SD.push(xrow(["Tổng khấu hao",null,null,null,DEP.reduce((a,k)=>a+(dv(k)[4]||0),0)],BOLD));
    X.utils.book_append_sheet(wb,mkSheet(X,SD,[46,10,18,10,18]),"Khấu hao");
    const buf=X.write(wb,{bookType:"xlsx",type:"array"});
    await saveBlob(`PnL_${n.code}_${m.replace("-","")}.xlsx`,new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
    msg.textContent="Đã lưu file.";
  }catch(e){msg.textContent=e&&e.code==="declined"?"Đã huỷ lưu file.":e&&e.code==="rate_limited"?"Đang có hộp thoại lưu file, thử lại sau giây lát.":"Không tạo được file: "+(e&&e.message||e)}
  finally{btn.disabled=false}}
document.querySelectorAll(".xbtn:not(#nppXlsx)").forEach(b=>b.addEventListener("click",()=>exportExcel(b)));

// ---- shared data helpers (SO / TMS / fuel)
const SO_SUM_DEFAULT={"2026-09":SO_SEP_SUM};
function soSum(m){const all=Object.assign({},SO_SUM_DEFAULT,S.soSum||{});return all[m]||null}
const TMS_SUM_DEFAULT=TMS_SUM_EMB;
function tmsSum(m){const all=Object.assign({},TMS_SUM_DEFAULT,S.tmsSum||{});return all[m]||null}
// Giá xăng dầu độc lập theo từng NPP: lưu theo "DisID|loại xe". Giá chung cũ (không có DisID) chỉ dùng khi NPP chưa nhập giá riêng.
const fuelKey=v=>cur().id+"|"+v;
const fuelAdjOf=k=>+(((S.fuelAdj||{})[cur().id+"|"+k])||0);
const fuel=(v,m)=>{const own=((S.fuel||{})[fuelKey(v)]||{})[m];return own!=null?own:(((S.fuel||{})[v]||{})[m]||null)};
const NORM_DEFAULT={"Truck 1 Ton":12,"Truck 1.25 Ton":12.5,"Truck 1.5 Ton":13,"Truck 2 Ton":14.5,"Truck 2.5 Ton":16,"Truck 3.5 Ton":18,"Truck 5 Ton":21,"Truck 8 Ton":26,"Truck 10 Ton":29,"Truck 15 Ton":35};
S.norm=Object.assign({},NORM_DEFAULT,LS.get("norm2",{}));S.kmF=LS.get("kmF",1.3);
const normOf=c=>S.norm[c]??15;
function truckLitres(t){if(!t)return null;let L=0;for(const c in t.catKm||{})L+=t.catKm[c]*S.kmF*normOf(c)/100;return {L,km:(t.km||0)*S.kmF}}
function hist(n,m){return Object.keys(n.months).filter(k=>k<m&&!n.months[k].open).sort().slice(-3)}

// ---- workflow state
S.ops=LS.get("ops",{});S.fin=LS.get("fin",{});
const okey=()=>cur().id+"|"+mon();
const OPV=k=>(S.ops[okey()]||{})[k];
const FIN=k=>(S.fin[okey()]||{})[k];
const refM=()=>cur().months[addM(mon(),-1)]||null;
const isOpen=()=>!!cur().months[mon()].open;
const CREDIT_MIN=100e6;
const OPS_UI=[
  {id:"petro",t:"Chi phí xăng dầu xe tải",f:[["petroN","Số lượng xe"],["petroT","Tổng tiền (VND)"]],tot:o=>o.petroT,ref:m=>m.petro,priceNote:"VND → Tổng chi phí (đ)"},
  {id:"bike",t:"Chi phí xăng dầu xe máy",f:[["bikeN","Số lượng xe"],["bikeT","Tổng tiền (VND)"]],tot:o=>o.bikeT,ref:m=>m.bike,priceNote:"VND → Tổng chi phí (đ)"},
  {id:"rent",t:"Chi phí thuê xe ngoài",f:[["rent","Chi phí thuê (VND)"]],tot:o=>o.rent,ref:m=>m.trOther,priceNote:"VND → Tổng chi phí (đ)"},
  {id:"wh",t:"Phí thuê kho",f:[["whArea","Diện tích (m²)"],["whPrice","Đơn giá (đ/m²)"]],tot:o=>o.whArea*o.whPrice,ref:m=>m.hireWh},
  {id:"drv",t:"Lương thưởng tài xế",f:[["drvN","Số người"],["drvBase","Lương căn bản"],["drvAllow","Phụ cấp"],["drvBonus","Thưởng"]],tot:o=>o.drvN*((o.drvBase||0)+(o.drvAllow||0)+(o.drvBonus||0)),ref:m=>m.driver,priceNote:"VND → Lương/người (đ)"},
  {id:"asst",t:"Lương thưởng phụ xế",f:[["asstN","Số người"],["asstBase","Lương căn bản"],["asstAllow","Phụ cấp"],["asstBonus","Thưởng"]],tot:o=>o.asstN*((o.asstBase||0)+(o.asstAllow||0)+(o.asstBonus||0)),ref:()=>null,opt:true,priceNote:"VND → Lương/người (đ)"},
  {id:"dsm",t:"Lương nhân viên DSM",f:[["dsmN","Số người"],["dsmBase","Lương căn bản"],["dsmAllow","Phụ cấp"],["dsmBonus","Thưởng"]],tot:o=>o.dsmN*((o.dsmBase||0)+(o.dsmAllow||0)+(o.dsmBonus||0)),ref:m=>m.dsm,priceNote:"VND → Lương/người (đ)"},
  {id:"whKeeper",t:"Lương nhân viên Kế toán, Thủ kho",f:[["acctN","Số người"],["acctBase","Lương căn bản"],["acctAllow","Phụ cấp"],["acctBonus","Thưởng"]],tot:o=>o.acctN*((o.acctBase||0)+(o.acctAllow||0)+(o.acctBonus||0)),ref:m=>m.whKeeper,priceNote:"VND → Lương/người (đ)"},
  {id:"mgmt",t:"Lương nhân viên Quản lý",f:[["mgmtN","Số người"],["mgmtBase","Lương căn bản"],["mgmtAllow","Phụ cấp"],["mgmtBonus","Thưởng"]],tot:o=>o.mgmtN*((o.mgmtBase||0)+(o.mgmtAllow||0)+(o.mgmtBonus||0)),ref:m=>m.mgmt,priceNote:"VND → Lương/người (đ)"},
  {id:"office",t:"Chi phí điện, nước, văn phòng phẩm",f:[["office","Tổng tiền (VND)"]],tot:o=>o.office,ref:m=>m.office,priceNote:"VND → Tổng chi phí (đ)"},
  {id:"otherFee",t:"Chi phí phát sinh khác, giao tế",f:[["otherFee","Tổng tiền (VND)"]],tot:o=>o.otherFee,ref:m=>m.otherFee,priceNote:"VND → Tổng chi phí (đ)"},
  {id:"promo",t:"Chi phí thúc đẩy bán ra",refNote:"Chi phí dùng để làm chương trình bán hàng (ví dụ: chương trình cho SKU slow moving, chương trình cho mùa thấp điểm…)",f:[["promo","Chi phí (VND)"]],tot:o=>o.promo,ref:m=>(m.mkWs||0)+(m.mkRt||0)+(m.mkOt||0)},
  {id:"credit",t:"Công nợ thị trường",f:[["credit","Số dư công nợ (VND)"]],tot:o=>o.credit,ref:m=>m.credit,req:true}];
function opsRaw(u){const o=S.ops[okey()]||{};if(u.f.some(([k])=>o[k]==null||o[k]===""))return null;return u.tot(o)}
const opsShare=u=>{const v=(S.ops[okey()]||{})[u.id+"_sh"];return v==null||v===""||!isFinite(v)?100:Math.min(Math.max(v,0),100)};
function opsTotal(u){const t=opsRaw(u);return t==null?null:u.req?t:t*opsShare(u)/100}
// Số đã điều chỉnh ở tab Verify (nhập đè lên số NPP), dùng cho P&L và các bảng Verify
const ovOps=()=>((S.fin[okey()]||{}).ops)||{};
const effO=()=>({...(S.ops[okey()]||{}),...ovOps()});
function opsRawE(u){const o=effO();if(u.f.some(([k])=>o[k]==null||o[k]===""))return null;return u.tot(o)}
const creditOk=()=>{const c=OPV("credit");return c!=null&&c>CREDIT_MIN};
// Cột đơn giá có số thì % share bắt buộc nhập (mặc định 100% chỉ dùng để tính, không đủ để hoàn tất form)
const priceKeyOf=u=>{if(u.req)return null;const c={};u.f.forEach(([k])=>c[OP_SLOT[k]]=k);return c.p||c.t||null};
const shareMissing=u=>{const o=S.ops[okey()]||{},pk=priceKeyOf(u),sh=o[u.id+"_sh"];return !!pk&&o[pk]!=null&&o[pk]!==""&&(sh==null||sh==="")};
function opsMissing(){const o=S.ops[okey()]||{};return OPS_UI.filter(u=>!u.opt&&opsTotal(u)==null).map(u=>u.t).concat(OPS_UI.filter(shareMissing).map(u=>u.t+" (chưa nhập % share)"))}

const OP_SLOT={"dsmN":"q","dsmBase":"p","dsmAllow":"a","dsmBonus":"b","petroN":"q","bikeN":"q","acctN":"q","acctBase":"p","acctAllow":"a","acctBonus":"b","mgmtN":"q","mgmtBase":"p","mgmtAllow":"a","mgmtBonus":"b","office":"t","otherFee":"t","petroT": "t", "bikeT": "t", "rent": "t", "promo": "t", "credit": "t", "whArea": "q", "whPrice": "p", "drvN": "q", "drvBase": "p", "drvAllow": "a", "drvBonus": "b", "asstN": "q", "asstBase": "p", "asstAllow": "a", "asstBonus": "b"};
const OP_PH={mgmtN:"người",mgmtBase:"VND",mgmtAllow:"VND",mgmtBonus:"VND",dsmN:"người",dsmBase:"VND",dsmAllow:"VND",dsmBonus:"VND",petroN:"xe",bikeN:"xe",whArea:"m²",whPrice:"đ/m²",drvN:"người",asstN:"người",acctN:"người",acctBase:"VND",acctAllow:"VND",acctBonus:"VND",drvBase:"VND",asstBase:"VND",drvAllow:"VND",asstAllow:"VND",drvBonus:"VND",asstBonus:"VND"};
OPS_UI.forEach(u=>{OP_PH[u.id+"_sh"]="%"});
function renderOps(){const n=cur(),m=mon(),r=refM(),o=S.ops[okey()]||{},V=r?r.vol:0,SV=soTotal()||V;
  const closedNote=isOpen()?"":`<p class="lead">${mLbl(m)} đã chốt trên PnL Detail. Số nhập ở đây chỉ để đối chiếu, không thay đổi P&amp;L.</p>`;
  const inp=(k,bad)=>`<input class="v${bad?" lowp":""}" inputmode="decimal" data-op="${k}" value="${o[k]!=null&&o[k]!==""?fmt(o[k]):""}" placeholder="${OP_PH[k]||"VND"}">`;
  $("#opsOut").innerHTML=`${closedNote}<div class="scroll"><table class="dt ops"><thead><tr><th class="l">Hạng mục</th><th>Số lượng</th><th>Đơn giá / Lương căn bản</th><th>Phụ cấp</th><th>Thưởng</th><th>%Share</th><th>Tổng tiền ${mLbl(m)}</th><th>Tham chiếu M-2</th><th>Chênh lệch</th></tr></thead><tbody>
  ${OPS_UI.map(u=>{const t=opsTotal(u),rv=r?u.ref(r):null,bad=u.req&&!creditOk(),cell={};
    // So sánh tài xế với PnL Detail gồm cả phụ xế (vẫn nhập tách hai dòng)
    const tc=u.id==="drv"?(t!=null?t+(opsTotal(OPS_UI.find(x=>x.id==="asst"))||0):null):t,d=tc!=null&&rv?tc-rv:null;u.f.forEach(([k])=>cell[OP_SLOT[k]]=k);
    const totIsInput=!!cell.t&&u.req;
    const slot=c=>cell[c]?inp(cell[c]):(c==="p"&&cell.t&&!u.req?inp(cell.t):"");
    return `<tr class="${bad?"badrow":""}"><td class="l"><b>${u.t}</b>${u.req?'<span class="req" title="Bắt buộc nhập">*</span>':""}${u.refNote?`<small>${u.refNote}</small>`:""}</td>
      ${["q","p","a","b"].map(c=>`<td>${slot(c)}${c==="p"&&u.priceNote&&slot(c)?`<br><small class="muted">${u.priceNote}</small>`:""}</td>`).join("")}
      <td>${u.req?'<span class="muted">–</span>':inp(u.id+"_sh",shareMissing(u))}</td>
      <td>${totIsInput?inp(cell.t,bad):`<b>${t!=null?fmt(t):'<span class="muted">chưa đủ</span>'}</b>`}${t!=null&&!u.req&&SV?`<small class="muted">${fmt(t/SV)} đ/thùng</small>`:""}</td>
      <td>${rv!=null?fmt(rv):"–"}${rv&&!u.req&&V?`<small class="muted">${fmt(rv/V)} đ/thùng</small>`:""}</td>
      <td>${d!=null?`<span class="${Math.abs(d)/rv>.1?"d-dn":""}">${d>0?"+":""}${fmt(d/rv*100,1)}%</span>${u.id==="drv"?'<small class="muted">gồm phụ xế</small>':""}`:"–"}</td></tr>`}).join("")}</tbody>
  <tfoot>${(()=>{const cs=OPS_UI.filter(u=>u.id!=="credit"),pre=cs.reduce((a,u)=>a+(opsRaw(u)||0),0),post=cs.reduce((a,u)=>a+(opsTotal(u)||0),0),nm=cs.filter(u=>opsTotal(u)==null).length,note=nm?` <small class="muted">(${nm} mục chưa nhập)</small>`:"";
    return `<tr class="sumrow"><td class="l" colspan="6"><b>Tổng chi phí trước share</b>${note}</td><td><b>${fmt(pre)}</b></td><td colspan="2"></td></tr>
    <tr class="sumrow"><td class="l" colspan="6"><b>Tổng chi phí sau share</b></td><td><b>${fmt(post)}</b></td><td colspan="2"></td></tr>`})()}</tfoot></table></div>
`;
  const miss=opsMissing();$("#opsMsg").innerHTML=!creditOk()?(OPV("credit")==null?"":`<span class="errtxt">Công nợ thị trường phải lớn hơn 100 triệu đồng.</span>`):miss.length?`<span class="muted">Còn thiếu: ${miss.join(", ")}.</span>`:`<span class="d-up">Đã nhập đủ. Bấm Hoàn tất để chuyển sang Verify data.</span>`;
  $("#opsSubmit").disabled=!creditOk()||OPS_UI.some(shareMissing);
}
const soTotal=()=>{const so=soFor(cur().id,mon());return so?Object.values(so).reduce((a,r)=>a+r.SDIS+r.OFF+r.ON+r.NA,0):0};
$("#opsOut").addEventListener("change",e=>{const k=e.target.dataset.op;if(!k)return;const key=okey();S.ops[key]=S.ops[key]||{};const v=e.target.value.trim()===""?null:parse(e.target.value);
  if(v==null)delete S.ops[key][k];else S.ops[key][k]=v;LS.set("ops",S.ops);renderOps();refreshDerived()});
$("#opsSubmit").addEventListener("click",async()=>{if(!creditOk()||OPS_UI.some(shareMissing)){renderOps();$("#opsMsg").scrollIntoView({block:"center"});return}
  const key=okey(),btn=$("#opsSubmit");S.ops[key]=S.ops[key]||{};S.ops[key].done=true;LS.set("ops",S.ops);
  btn.disabled=true;btn.textContent="Đang gửi…";
  try{const j=await api("submit",{sub:buildSubmission()});S.ops[key].sentAt=j.at;S.ops[key]._at=j.at;LS.set("ops",S.ops);
    flash(`Đã gửi về hệ thống lúc ${tLbl(j.at)} (lần ${j.n}). Admin đã xem được số liệu.`,"ok");
    if(IS_ADMIN)loadSubs();goTab(IS_ADMIN?"verify":"pl")}
  catch(e){flash("Chưa gửi được về hệ thống: "+e.message+" Số liệu vẫn lưu trên máy này, bấm Hoàn tất để gửi lại.","bad");$("#opsMsg").scrollIntoView({block:"center"})}
  finally{btn.textContent="Hoàn tất";refreshDerived()}});

// push ops + verify finals into the P&L engine fields (open month only)
const ENG_KEYS=["petro","bike","trOther","hireWh","driver","whKeeper","dsm","mgmt","office","otherFee"];
S.gshare=LS.get("gshare",{});
function applyShares(){const g=S.gshare[okey()]||{};for(const k in g)if(!OPS_SHARED.has(k))set(k+"_s",g[k])}
$("#gisT").addEventListener("change",e=>{const k=e.target.dataset.gshare;if(!k)return;const key=okey();
  if(OPS_SHARED.has(k)){const id=OPS_SHARE_ID[k];S.ops[key]=S.ops[key]||{};const v=e.target.value.trim()===""?null:parse(e.target.value);
    if(v==null)delete S.ops[key][id+"_sh"];else S.ops[key][id+"_sh"]=Math.min(Math.max(v,0),100);LS.set("ops",S.ops);refreshDerived();return}
  S.gshare[key]=S.gshare[key]||{};
  const v=e.target.value.trim()===""?null:parse(e.target.value);if(v==null)delete S.gshare[key][k];else S.gshare[key][k]=Math.min(Math.max(v,0),100);LS.set("gshare",S.gshare);refreshDerived()});
function applyOps(){const open=isOpen();
  // Mục 2 (chi phí vận hành, đầu tư thị trường): tháng đã chốt lấy số từ GIS input nên khóa không cho sửa
  ENG_KEYS.forEach(k=>["_q","_v","_s"].forEach(x=>{const el=$("#"+k+x);if(el)el.readOnly=true}));["mkWs_v","mkRt_v","mkOt_v","mkWs_p","mkRt_p","mkOt_p"].forEach(id=>$("#"+id).readOnly=true);
  // Khấu hao và chi phí vốn: tháng mở vẫn cho nhập tay, tháng đã chốt khóa theo GIS input
  ["depTruck","depFork","depTools","capInt","capBad","capOt"].forEach(k=>["_q","_v","_s","_p"].forEach(x=>{const el=$("#"+k+x);if(el)el.readOnly=!open}));
  ["credit"].forEach(id=>$("#"+id).readOnly=open);
  if(!open)return;const o=S.ops[okey()]||{};
  const put=(k,q,v,sh=100)=>{set(k+"_q",q??"");set(k+"_v",v??"");set(k+"_s",v!=null?sh:"")};
  const fp=FIN("petro"),fb=FIN("bike"),shu=i=>opsShare(OPS_UI[i]);
  put("petro",fp!=null||o.petroT!=null?(o.petroN??1):null,fp??o.petroT,shu(0));
  put("bike",fb!=null||o.bikeT!=null?(o.bikeN??1):null,fb??o.bikeT,shu(1));
  put("trOther",o.rent!=null?1:null,o.rent,shu(2));put("hireWh",o.whArea,o.whPrice,shu(3));
  const eo=effO(),dRaw=opsRawE(OPS_UI[4]),aRaw=opsRawE(OPS_UI[5])||0,heads=(eo.drvN||0)+(eo.asstN||0);
  const daRaw=(dRaw||0)+aRaw,dShare=daRaw?((dRaw||0)*shu(4)+aRaw*shu(5))/daRaw:100;
  put("driver",heads||null,dRaw!=null?daRaw:null,dShare);
  const acU=OPS_UI.find(u=>u.id==="whKeeper"),mgU=OPS_UI.find(u=>u.id==="mgmt"),ofU=OPS_UI.find(u=>u.id==="office"),ocU=OPS_UI.find(u=>u.id==="otherFee");
  const pt=(k,u,q)=>{const raw=opsRawE(u);put(k,raw!=null?q:null,raw,opsShare(u))};
  pt("dsm",OPS_UI.find(u=>u.id==="dsm"),eo.dsmN);
  pt("whKeeper",acU,eo.acctN);pt("mgmt",mgU,eo.mgmtN);pt("office",ofU,1);pt("otherFee",ocU,1);
  set("mkWs_v",o.promo!=null?o.promo*opsShare(OPS_UI.find(u=>u.id==="promo"))/100:"");set("mkRt_v","");set("mkOt_v","");["mkWs_p","mkRt_p","mkOt_p"].forEach(id=>set(id,""));
  set("credit",o.credit??"");}

// ---- Verify: fuel
const DO_MAX={"2026-10":30246,"2026-11":28696};
// Giá xăng tối đa cao nhất trong tháng (Bộ Công Thương), dùng cho xe máy
const GAS_MAX={"2026-10":{e5:27703,e10:28254},"2026-11":{e5:20898,e10:21156}};
function fuelMonths(n,m){return [addM(m,-1),m]}
function fuelLatestBefore(v,m){const ks=new Set([...Object.keys((S.fuel||{})[fuelKey(v)]||{}),...Object.keys((S.fuel||{})[v]||{})]);const k=[...ks].filter(x=>x<m&&fuel(v,x)!=null).sort().pop();return k?{k,p:fuel(v,k)}:null}
function renderVerify(){const n=cur(),m=mon(),o=S.ops[okey()]||{},r=refM();
  if(!isOpen()){$("#vFuel").innerHTML=$("#vStaff").innerHTML=$("#vMgmt").innerHTML=`<p class="lead">${mLbl(m)} đã chốt, không cần verify.</p>`;return}
  const ms=fuelMonths(n,m),npp=opsTotal(OPS_UI[0]),nppRaw=opsRaw(OPS_UI[0]),sP=opsShare(OPS_UI[0]);
  // Ghi chú dưới mỗi Final: chi phí tháng trước theo P&L EDE (trước và sau share)
  const doMaxOpts=DO_MAX[m]?`<option value="${fmt(DO_MAX[m])}">DO cao nhất ${mLbl(m)}</option>`:"";
  const gs=GAS_MAX[m]||{},gasMaxOpts=(gs.e5?`<option value="${fmt(gs.e5)}">E5 RON 92 cao nhất ${mLbl(m)}</option>`:"")+(gs.e10?`<option value="${fmt(gs.e10)}">E10 RON 95-III cao nhất ${mLbl(m)}</option>`:"");
  const pmE=k=>{const pk=addM(m,-1),g=(gisCostsFor(n.id,pk)||{})[k];if(!g||!g.v)return `${mLbl(pk)} theo P&amp;L EDE: chưa có số`;const sh=g.s??100;return `${mLbl(pk)} theo P&amp;L EDE: trước share ${fmt(g.v)} · sau share ${fmt(g.v*sh/100)}`};
  const rows=ms.map(k=>{const t=((tmsSum(k)||{})[n.id])||null,l=t?truckLitres(t):{L:null,km:null},po=fuel("truck",k),lb=k===m&&po==null?fuelLatestBefore("truck",m):null,p=po!=null?po:(lb?lb.p:null),prov=lb?lb.k:null,adj=fuelAdjOf(k),L2=t?l.L*(1+adj/100):null,c=(t&&p)?L2*p:null,mm=n.months[k],gp=(gisCostsFor(n.id,k)||{}).petro||{};
    const shv=k===m?(S.ops[okey()]||{}).petro_sh:gp.s;
    const sh=shv==null||shv===""||!isFinite(shv)?null:+shv,cs=c!=null&&sh!=null?c*sh/100:null;
    const act=k===m?npp:(mm&&!mm.open?mm.petro:null),pre=k===m?nppRaw:(mm&&!mm.open&&gp.v!=null?gp.v:null);return {k,t,l,po,p,prov,adj,L2,c,sh,cs,act,pre}});
  const cur9=rows.find(x=>x.k===m),fp=FIN("petro"),outs=hist(n,m).every(k=>!(n.months[k].petro>0))&&hist(n,m).some(k=>n.months[k].trOther>0);
  $("#vFuel").innerHTML=`${outs?`<p class="hint"><b style="color:var(--amber)">${n.code} thuê ngoài vận chuyển</b>, chi phí xăng dầu nằm trong mục Thuê xe ngoài. Số tính từ TMS chỉ để tham khảo.</p>`:""}
  <div class="scroll"><table class="dt fuel"><thead><tr><th class="l">Tháng</th><th>Chuyến / Km</th><th>Số lít TMS</th><th>Điều chỉnh %</th><th>Giá DO (đ/lít)</th><th>% share NPP</th><th>Chi phí TMS sau share</th><th>Chi phí NPP sau share</th><th>Chênh lệch</th></tr></thead><tbody>
  ${rows.map(x=>{const d=x.cs!=null&&x.act!=null?x.act-x.cs:null;return `<tr${x.k===m?' style="background:var(--green-soft)"':""}><td class="l"><b>${mLbl(x.k)}</b>${x.k===m?"<small>tháng làm P&amp;L</small>":""}</td><td data-label="Chuyến / Km">${x.t?fmt(x.t.trips)+" / "+fmt(x.l.km):'<span class="muted">chưa có TMS</span>'}</td>
    <td data-label="Số lít TMS">${x.L2!=null?fmt(x.L2):"–"}${x.adj&&x.l.L!=null?`<br><small class="muted">gốc ${fmt(x.l.L)}</small>`:""}</td>
    <td data-label="Điều chỉnh %"><input class="v" inputmode="decimal" data-fadj="${x.k}" value="${x.adj?fmt(x.adj,1):""}" placeholder="0"></td>
    <td data-label="Giá DO (đ/lít)"><input class="v" inputmode="decimal" data-fuel="truck" data-m="${x.k}" value="${x.po!=null?fmt(x.po):""}" placeholder="${x.prov?fmt(x.p):"nhập giá"}">${x.prov?`<br><small class="muted">tạm tính theo ${mLbl(x.prov)}</small>`:""}${x.k===m&&DO_MAX[m]?`<select class="pick" data-pick="do" data-m="${m}"><option value="">Chọn giá cao nhất…</option>${doMaxOpts}</select>`:""}</td>
    <td data-label="% share NPP">${x.sh!=null?`${fmt(x.sh,0)}%`:'<span class="muted">chưa nhập</span>'}</td>
    <td data-label="Chi phí TMS sau share"><b>${x.cs!=null?fmt(x.cs):"–"}</b>${x.c!=null?`<br><small class="muted">${fmt(x.c)}</small>`:""}</td>
    <td data-label="Chi phí NPP sau share">${x.act!=null?`<b>${fmt(x.act)}</b>`:'<span class="muted">chưa nhập</span>'}${x.pre!=null?`<br><small class="muted">${fmt(x.pre)}</small>`:""}</td>
    <td data-label="Chênh lệch">${d!=null?`<span class="${Math.abs(d)/x.cs>.15?"d-dn":""}"><b>${d>0?"+":""}${fmt(d)}</b><br><small>${d>0?"+":""}${fmt(d/x.cs*100,1)}%</small></span>`:"–"}</td></tr>`}).join("")}
  </tbody></table></div>
  ${(()=>{const line=x=>!x?"":x.c==null?`${mLbl(x.k)}: ${x.L2==null?"chưa có dữ liệu TMS":"chưa có giá xăng"}`:x.pre==null?`${mLbl(x.k)}: TMS trước share ${fmt(x.c)}, NPP chưa nhập`:`${mLbl(x.k)}: TMS trước share ${fmt(x.c)}, NPP trước share ${fmt(x.pre)}, chênh ${x.pre-x.c>0?"+":""}${fmt((x.pre-x.c)/x.c*100,1)}%${x.prov?` (giá tạm tính theo ${mLbl(x.prov)})`:""}`;
const pm=rows.find(x=>x.k!==m)||null;return `<p class="hint">${[line(cur9),line(pm)].filter(Boolean).join("<br>")}</p>`})()}
  <div class="vfinal"><span>Final xăng dầu xe tải ${mLbl(m)}</span><input class="v" inputmode="decimal" data-fin="petro" value="${fp!=null?fmt(fp):""}" placeholder="${nppRaw!=null?fmt(nppRaw):"nhập số final"}">
    <span class="muted">Để trống = dùng số NPP nhập</span></div>
  <p class="hint">${pmE("petro")}</p>
  <div class="vfinal"><span>Final xăng dầu xe máy ${mLbl(m)}</span><input class="v" inputmode="decimal" data-fin="bike" value="${FIN("bike")!=null?fmt(FIN("bike")):""}" placeholder="${opsTotal(OPS_UI[1])!=null?fmt(opsTotal(OPS_UI[1])):"nhập số final"}">
    <span class="muted">NPP nhập: ${opsTotal(OPS_UI[1])!=null?fmt(opsTotal(OPS_UI[1])):"–"} (trước share: ${opsRaw(OPS_UI[1])!=null?fmt(opsRaw(OPS_UI[1])):"–"}) · Tham chiếu M-2: ${r?fmt(r.bike||0):"–"}</span></div>
  <p class="hint">${pmE("bike")}</p>
  ${gasMaxOpts?`<select class="pick" data-pick="bike"><option value="">Chọn giá xăng cao nhất…</option>${gasMaxOpts}</select>`:""}
  <details class="sec" style="margin-top:10px"><summary><span class="t">Định mức tiêu hao &amp; hệ số quãng đường</span><span class="tag">lít / 100 km</span></summary><div class="body">
    <div class="toolbar"><label class="chk" for="kmF">Hệ số quãng đường</label><input class="v" id="kmF" inputmode="decimal" value="${fmt(S.kmF,2)}" style="max-width:80px"><span class="muted">× km kế hoạch TMS (TMS_Planned_Distance), bù đường về kho</span></div>
    <div class="scroll"><table class="dt"><tbody>${Object.keys(S.norm).map(c=>`<tr><td class="l">${esc(c)}</td><td><input class="v" inputmode="decimal" data-norm="${esc(c)}" value="${fmt(S.norm[c],1)}" style="max-width:90px"></td></tr>`).join("")}</tbody></table></div>
    <p class="hint">Định mức cho xe chở nặng, chạy nội thành, dừng đỗ nhiều điểm. Số lít = km × hệ số × định mức theo loại xe, đã loại chuyến DSA.</p></div></details>`;
  // Nhân sự: số người, lương, phụ cấp, thưởng sửa được; tổng và sau share tự tính
  const eo=effO(),ov=ovOps(),tM=(tmsSum(m)||{})[n.id],tR=r?(tmsSum(addM(m,-1))||{})[n.id]:null,rD=r?r.driver:null;
  const rowT=p=>(eo[p+"N"]||0)*((eo[p+"Base"]||0)+(eo[p+"Allow"]||0)+(eo[p+"Bonus"]||0));
  const anyV=ks=>ks.some(k=>eo[k]!=null&&eo[k]!=="");
  const dCell=(d,base)=>d==null||!base?"<td>–</td>":`<td style="text-align:right;white-space:nowrap"><div class="${Math.abs(d)/base>.1?"d-dn":""}">${d>0?"+":""}${fmt(d)}</div><small class="${Math.abs(d)/base>.1?"d-dn":"muted"}">${d>0?"+":""}${fmt(d/base*100,1)}%</small></td>`;
  const inpO=k=>`<input class="v" inputmode="decimal" data-ov="${k}" value="${ov[k]!=null?fmt(ov[k]):""}" placeholder="${o[k]!=null&&o[k]!==""?fmt(o[k]):"–"}" style="min-width:100px">`;
  const sRow=(lbl,p,u)=>{const ks=[p+"N",p+"Base",p+"Allow",p+"Bonus"],t=rowT(p),sh=opsShare(u),has=anyV(ks);
    return `<tr><td class="l"><b>${lbl}</b></td>${["N","Base","Allow","Bonus"].map(x=>`<td>${inpO(p+x)}</td>`).join("")}<td><b>${has?fmt(t):"–"}</b></td><td>${has?fmt(t*sh/100):"–"}</td><td>${has&&eo[p+"N"]?fmt(t/eo[p+"N"]):"–"}</td></tr>`};
  const drvU=OPS_UI[4],asU=OPS_UI[5];
  const sD=rowT("drv"),sA=rowT("asst"),anyS=anyV(["drvN","drvBase","drvAllow","drvBonus","asstN","asstBase","asstAllow","asstBonus"]);
  const heads=(eo.drvN||0)+(eo.asstN||0),preS=sD+sA,postS=sD*opsShare(drvU)/100+sA*opsShare(asU)/100;
  $("#vStaff").innerHTML=`<div class="scroll"><table class="dt"><thead><tr><th class="l">${mLbl(m)} · NPP nhập</th><th>Số người</th><th>Lương căn bản</th><th>Phụ cấp</th><th>Thưởng</th><th>Tổng trước share</th><th>Sau share</th><th>BQ / người</th></tr></thead><tbody>
    ${sRow("Tài xế","drv",drvU)}${sRow("Phụ xế","asst",asU)}
    <tr class="sumrow"><td class="l"><b>Tổng ${mLbl(m)}</b></td><td>${heads?fmt(heads):"–"}</td><td colspan="3"></td><td><b>${anyS?fmt(preS):"–"}</b></td><td><b>${anyS?fmt(postS):"–"}</b></td><td>${anyS&&heads?fmt(preS/heads):"–"}</td></tr>
    <tr><td class="l"><b>${r?mLbl(addM(m,-1)):"M-2"} · PnL Detail</b><small>Delivery &amp; Driver</small></td><td>${tR?fmt(tR.drivers)+" <small class=\"muted\">TMS</small>":"–"}</td><td colspan="4"></td><td><b>${rD!=null?fmt(rD):"–"}</b></td><td>${rD&&tR&&tR.driverDays?fmt(rD/(tR.driverDays/26))+' <small class="muted">/FTE</small>':"–"}</td></tr>
    <tr><td class="l"><b>Chênh lệch</b></td><td colspan="5"></td>${anyS?dCell(postS-rD,rD):"<td>–</td>"}<td></td></tr>
  </tbody></table></div>
  <p class="hint">Tài xế có giao hàng trên TMS: ${tR?`${mLbl(addM(m,-1))} ${fmt(tR.drivers)} người (${fmt(tR.driverDays/26,1)} FTE)`:"–"} · ${tM?`${mLbl(m)} ${fmt(tM.drivers)} người (${fmt(tM.driverDays/26,1)} FTE)`:"–"}. Chi phí/thùng ${mLbl(m)} (sau share): ${anyS&&tM?fmt(postS/tM.cases):"–"} đ · ${r?mLbl(addM(m,-1)):"M-2"}: ${rD&&tR?fmt(rD/tR.cases):"–"} đ.</p>`;
  // Nhân sự Quản lý, Kế toán, Thủ kho, DSM
  const uW=OPS_UI.find(u=>u.id==="whKeeper"),uD=OPS_UI.find(u=>u.id==="dsm"),uM=OPS_UI.find(u=>u.id==="mgmt");
  const aT=rowT("acct"),dT=rowT("dsm"),mT=rowT("mgmt"),anyM=anyV(["acctN","acctBase","acctAllow","acctBonus","dsmN","dsmBase","dsmAllow","dsmBonus","mgmtN","mgmtBase","mgmtAllow","mgmtBonus"]);
  const preM=aT+dT+mT,postM=aT*opsShare(uW)/100+dT*opsShare(uD)/100+mT*opsShare(uM)/100;
  const rM=r?(r.whKeeper||0)+(r.dsm||0)+(r.mgmt||0):null,dM=anyM&&rM?postM-rM:null;
  $("#vMgmt").innerHTML=`<div class="scroll"><table class="dt"><thead><tr><th class="l">${mLbl(m)} · NPP nhập</th><th>Số người</th><th>Lương căn bản</th><th>Phụ cấp</th><th>Thưởng</th><th>Tổng trước share</th><th>Sau share</th><th>BQ / người</th></tr></thead><tbody>
    ${sRow("Kế toán, Thủ kho","acct",uW)}${sRow("Nhân viên DSM","dsm",uD)}${sRow("Quản lý","mgmt",uM)}
    <tr class="sumrow"><td class="l"><b>Tổng ${mLbl(m)}</b></td><td colspan="4"></td><td><b>${anyM?fmt(preM):"–"}</b></td><td><b>${anyM?fmt(postM):"–"}</b></td><td></td></tr>
    <tr><td class="l"><b>${r?mLbl(addM(m,-1)):"M-2"} · PnL Detail</b><small>Kế toán, Thủ kho + DSM + Quản lý</small></td><td colspan="5"></td><td><b>${rM!=null?fmt(rM):"–"}</b></td><td></td></tr>
    <tr><td class="l"><b>Chênh lệch</b></td><td colspan="5"></td>${dCell(dM,rM)}<td></td></tr>
  </tbody></table></div>`;
}
document.addEventListener("change",e=>{const el=e.target;if(!el.closest||!el.closest("#tab-verify"))return;
  if(el.dataset.ov){const k=okey();S.fin[k]=S.fin[k]||{};S.fin[k].ops=S.fin[k].ops||{};const v=el.value.trim()===""?null:parse(el.value);if(v==null)delete S.fin[k].ops[el.dataset.ov];else S.fin[k].ops[el.dataset.ov]=v;LS.set("fin",S.fin);refreshDerived();return}
  if(el.dataset.fin){const k=okey();S.fin[k]=S.fin[k]||{};const v=el.value.trim()===""?null:parse(el.value);if(v==null)delete S.fin[k][el.dataset.fin];else S.fin[k][el.dataset.fin]=v;LS.set("fin",S.fin);refreshDerived();return}
  if(el.dataset.fadj){S.fuelAdj=S.fuelAdj||{};const ak=cur().id+"|"+el.dataset.fadj,v=parse(el.value);if(v)S.fuelAdj[ak]=v;else delete S.fuelAdj[ak];LS.set("fuelAdj",S.fuelAdj);renderVerify();refreshDerived();saveVerify();return}
  if(el.dataset.fuel){S.fuel=S.fuel||{};const fk=fuelKey(el.dataset.fuel);S.fuel[fk]=S.fuel[fk]||{};const v=parse(el.value);if(v)S.fuel[fk][el.dataset.m]=v;else delete S.fuel[fk][el.dataset.m];LS.set("fuel",S.fuel);refreshDerived();saveVerify();return}
  if(el.dataset.norm){S.norm[el.dataset.norm]=parse(el.value)||0;LS.set("norm2",S.norm);refreshDerived();return}
  if(el.id==="kmF"){S.kmF=parse(el.value)||1;LS.set("kmF",S.kmF);refreshDerived();return}
  if(el.dataset.fws||el.dataset.frt){const k=okey();S.fin[k]=S.fin[k]||{};const P=S.fin[k].prices=S.fin[k].prices||{};const sku=el.dataset.fws||el.dataset.frt,f=el.dataset.fws?"ws":"rt";P[sku]=P[sku]||{};
    const v=el.value.trim()===""?null:parse(el.value);if(v==null)delete P[sku][f];else P[sku][f]=v;LS.set("fin",S.fin);refreshDerived()}});
const finPrice=(sku,f)=>(((FIN("prices")||{})[sku])||{})[f]??null;

// ---- P&L checklist
// Admin: các file nạp tay được lưu riêng trên từng trình duyệt (không đồng bộ lên máy chủ), hiển thị để so sánh giữa các máy
function dataSrcLine(){
  const so=S.so||{},gis=S.gis||{},ms=Object.keys(S.tmsSum||{}).sort(),ch=Object.keys(S.chan||{}).length;
  const parts=[
    `SO: ${so.file?esc(so.file)+" · "+mLbl(so.month):"mặc định"}`,
    `TMS: ${ms.length?ms.map(mLbl).join(", "):"chưa nạp"}`,
    `GIS: ${gis.file?esc(gis.file):"chưa nạp"}`,
    `SaleIn: ${S.sibuy&&S.sibuy.file?esc(S.sibuy.file):"chưa nạp"}`,
    `Kênh: ${ch} loại`];
  return `<div class="stamp">Dữ liệu nạp tay trên máy này (không đồng bộ) · ${parts.join(" · ")}</div>`}
function checklist(){if(!isOpen())return "";const so=soRevenue(),miss=opsMissing(),items=[];
  const pc=so.V?so.src.input/so.V*100:0;
  items.push([pc>=95?"ok":"warn",`Giá bán: đã collect ${fmt(pc,0)}% sản lượng SO`]);
  items.push([miss.length?"warn":"ok",miss.length?`Chi phí vận hành còn thiếu: ${miss.join(", ")}`:"Chi phí vận hành: đã nhập đủ"]);
  items.push([creditOk()?"ok":"bad",creditOk()?`Công nợ thị trường: ${fmt(OPV("credit"))} đ`:(OPV("credit")==null?"Chưa nhập công nợ thị trường (bắt buộc)":"Công nợ thị trường chưa đạt mức tối thiểu 100 triệu")]);
  const fc=[FIN("petro")!=null,FIN("bike")!=null,Object.keys(ovOps()).some(k=>/^(drv|asst)/.test(k))].filter(Boolean).length;if(IS_ADMIN)items.push([fc===3?"ok":"warn",`Verify data: đã chốt ${fc}/3 mục chi phí (xăng xe tải, xe máy, nhân sự)`]);
  const sent=(S.ops[okey()]||{}).sentAt;items.push([sent?"ok":"warn",sent?`Đã gửi về hệ thống lúc ${tLbl(sent)}`:"Chưa gửi về hệ thống: bấm Hoàn tất ở tab Chi phí vận hành"]);
  const usingRef=["depTruck_v","depFork_v","depTools_v","fixed"].filter(id=>isBlank(id)&&$("#"+id).dataset.ref);
  if(usingRef.length)items.push(["warn",`Khấu hao / tài sản còn lại đang lấy từ tab Khấu hao · ${mLbl(mon())}${depReport(cur().id,mon()).n?"":" (chưa có sổ TSCĐ, lấy số tháng trước)"}`]);
  return `<div class="sugg" style="margin:12px 0 0"><h3>Tiến độ hoàn thiện ${mLbl(mon())}</h3>${items.map(i=>`<div class="sitem"><span class="dot ${i[0]}">${i[0]==="ok"?"✓":"!"}</span><span>${i[1]}</span></div>`).join("")}</div>`}

// ---- orchestration
function refreshDerived(){renderOps();applyOps();applyShares();renderVerify();renderSoSummary();renderGis();renderCmp();render(calc())}
function refreshAll(){renderPrice();renderChan();renderSrc();renderDep();refreshDerived()}
// ---- Khấu hao theo sổ TSCĐ (tháng làm P&L)
const DEP_LIFE=60; // mặc định 5 năm theo sổ TSCĐ của HVN; hợp đồng thuê tài chính nhập số tháng riêng
const DEP_GROUPS=[["truck","06.1.a Depreciation truck/3 wheels","Phương tiện vận tải & xe 3 bánh"],["fork","06.1.b Depreciation Forklift","Xe nâng"],["tools","06.1.c Depreciation/Tools","Thiết bị văn phòng"]];
const depGroup=c=>/nâng/i.test(c)?"fork":/bánh|phương tiện/i.test(c)?"truck":"tools";
const FA_SEED=(typeof FA_DATA!=="undefined"?FA_DATA:[]).map((x,i)=>({k:"b"+i,d:String(x.d),n:x.n,c:x.c,v:x.v,s:x.s,l:+x.l||DEP_LIFE}));
let FA=[],FA_SAVED=false,FA_DIRTY=false,FA_ERR="";
// Sổ đang dùng: sổ nạp sẵn trong bản build, hoặc sổ đã lưu trên hệ thống
function setFA(items){FA=items.map(x=>({k:String(x.k),id:String(x.d),name:x.n,cat:x.c,group:depGroup(x.c),cost:+x.v,s:x.s,y:+x.s.slice(0,4),m:+x.s.slice(5,7),day:+x.s.slice(8,10),life:+x.l||DEP_LIFE}))}
const faRaw=()=>FA.map(a=>({k:a.k,d:a.id,n:a.name,c:a.cat,v:a.cost,s:a.s,l:a.life}));
setFA(FA_SEED);
const depIdx=(y,m)=>y*12+(m-1);
// Làm tròn KH/tháng đến 100.000 đ; tài sản từ ngày 1 tính từ tháng đó, ngày khác tính từ tháng kế tiếp
function depRow(a,m){const [y,mo]=m.split("-").map(Number);const start=depIdx(a.y,a.m)+(a.day>1?1:0),el=depIdx(y,mo)-start+1;
  const L=a.life,monthly=Math.round(a.cost/L/1e5)*1e5;
  if(el<1)return {...a,monthly:0,rem:L,value:a.cost,status:"notstarted"};
  const rem=Math.max(0,L-el);
  return rem>0?{...a,monthly,rem,value:monthly*rem,status:"active"}:{...a,monthly:0,rem:0,value:0,status:"done"}}
function depReport(id,m){const rows=FA.filter(a=>a.id===String(id)).map(a=>depRow(a,m));const g={};
  DEP_GROUPS.forEach(([k])=>g[k]={amt:0,cnt:0});
  rows.forEach(r=>{if(r.status==="active"){g[r.group].amt+=r.monthly;g[r.group].cnt++}});
  return {rows,g,n:rows.length,amt:DEP_GROUPS.reduce((s,[k])=>s+g[k].amt,0),active:rows.filter(r=>r.status==="active").length,
    value:rows.reduce((s,r)=>s+r.value,0),done:rows.filter(r=>r.status==="done").length}}
const depDate=a=>`${String(a.day).padStart(2,"0")}/${String(a.m).padStart(2,"0")}/${a.y}`;
// Khấu hao và tài sản còn lại lấy từ tab Khấu hao theo tháng làm P&L; chưa có sổ TSCĐ thì lấy số tháng trước
// reset: xoá số đang nhập để dùng số tham chiếu (khi đổi NPP/tháng); không reset thì giữ số người dùng đã nhập
// Từ tháng này trở đi, khấu hao P&L và tài sản còn lại (thẻ GIS) lấy theo sổ TSCĐ; T1–T8 giữ logic EDE đã chốt
const DEP_FA_FROM="2026-09";
function applyDepRefs(reset){const n=cur(),m=n.months[mon()];
  ["depTruck_q","depTruck_v","depTruck_s","depFork_q","depFork_v","depFork_s","depTools_q","depTools_v","depTools_s","fixed"].forEach(id=>{const el=$("#"+id);delete el.dataset.ref;el.placeholder=""});
  if(!m)return;
  const d=depReport(n.id,mon()),r=n.months[addM(mon(),-1)],useFa=d.n>0;
  if(!m.open){ // tháng đã chốt từ T9: ghi đè số EDE bằng số theo sổ TSCĐ (khoá, không sửa)
    if(!(useFa&&mon()>=DEP_FA_FROM))return;
    const amt={depTruck:d.g.truck.amt,depFork:d.g.fork.amt,depTools:d.g.tools.amt};
    ["depTruck","depFork","depTools"].forEach(k=>{const v=amt[k];$("#"+k+"_q").value=v?"1":"0";$("#"+k+"_v").value=v?fmt(v):"";$("#"+k+"_s").value=v?"100":"0"});
    const ef=$("#fixed");ef.value=fmt(d.value);delete ef.dataset.fx;delete ef.dataset.fxt;return;
  }
  const dv={depTruck:useFa?d.g.truck.amt:(r?r.depTruck||0:0),depFork:useFa?d.g.fork.amt:(r?r.depFork||0:0),depTools:useFa?d.g.tools.amt:(r?r.depTools||0:0)};
  ["depTruck","depFork","depTools"].forEach(k=>{const v=dv[k];[["_q",v?1:0],["_v",v],["_s",v?100:0]].forEach(([x,rv])=>{const el=$("#"+k+x);if(reset)el.value="";el.dataset.ref=String(rv);el.placeholder=fmt(rv)})});
  const fx=useFa?d.value:(r?(r.fixed||0)-(r.depTruck||0)-(r.depFork||0)-(r.depTools||0):0);
  const ef=$("#fixed");if(reset)ef.value="";ef.dataset.ref=String(fx);ef.placeholder=fmt(fx)}
// Quản trị sổ TSCĐ: trạng thái, thêm/xoá dòng, lưu lên hệ thống
function faStatus(){const el=$("#faMsg");if(!el)return;$("#faSave").disabled=!FA_DIRTY;
  el.textContent=FA_DIRTY?"Có thay đổi chưa lưu lên hệ thống":FA_ERR||(FA_SAVED?"Sổ TSCĐ đã đồng bộ với hệ thống":"Đang dùng sổ nạp sẵn trong bản build")}
function faChanged(){FA_DIRTY=true;renderDep();applyDepRefs(false);refreshDerived()}
$("#faAdd").addEventListener("click",()=>{const n=cur(),name=$("#faName").value.trim(),cost=+$("#faCost").value,s=$("#faDate").value,L=Math.round(+$("#faLife").value);
  if(!name||!(cost>0)||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!(L>=1&&L<=240)){$("#faMsg").textContent="Nhập đủ tên, nguyên giá, ngày bắt đầu và số tháng KH (1–240).";return}
  setFA([...faRaw(),{k:"n"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),d:n.id,n:name,c:$("#faCat").value,v:cost,s,l:L}]);
  $("#faName").value="";$("#faCost").value="";faChanged()});
$("#depOut").addEventListener("click",e=>{const b=e.target.closest("[data-fa-del]");if(!b||!confirm("Xoá tài sản này khỏi sổ TSCĐ?"))return;setFA(faRaw().filter(x=>x.k!==b.dataset.faDel));faChanged()});
$("#faSave").addEventListener("click",async()=>{const b=$("#faSave");b.disabled=true;$("#faMsg").textContent="Đang lưu…";
  try{await api("fa_save",{items:faRaw()});FA_SAVED=true;FA_DIRTY=false;FA_ERR="";faStatus()}
  catch(err){$("#faMsg").textContent="Chưa lưu được: "+err.message;b.disabled=!FA_DIRTY}});
// Chỉ vẽ lại khi sổ thật sự khác bản nạp sẵn, tránh làm mất con trỏ khi đang nhập liệu
async function loadFA(){if(!API_URL||!window.__AUTH)return;
  try{const j=await api("fa_list",{});if(j.saved){setFA(j.items);FA_SAVED=true;renderDep();applyDepRefs(false);refreshDerived()}}
  catch(err){FA_ERR="Chưa đồng bộ được sổ TSCĐ lên hệ thống (cần cập nhật Apps Script). Đang dùng sổ nạp sẵn.";faStatus()}}
function renderDep(){const out=$("#depOut");if(!out)return;const n=cur(),m=mon();
  if(IS_ADMIN){const z=$("#depZone"),p=$("#depNpp");z.innerHTML=$("#selZone").innerHTML;z.value=$("#selZone").value;p.innerHTML=$("#selNpp").innerHTML;p.value=$("#selNpp").value}
  $("#depFilter").hidden=!IS_ADMIN;$("#depAdmin").hidden=!IS_ADMIN;faStatus();
  const d=depReport(n.id,m);
  $("#depTitle").textContent=`Tháng tính KH: ${mLbl(m)} · ${n.code} · DisID ${n.id}`;
  if(!d.n){out.innerHTML=`<p class="lead">${IS_ADMIN?`Chưa có tài sản nào của ${n.code}. Thêm bằng form phía trên.`:"Chưa có sổ TSCĐ cho NPP của bạn. Vui lòng liên hệ Admin."}</p>`;return}
  const cards=DEP_GROUPS.map(([k,t,s])=>`<div class="stat"><div class="k">${t}</div><div class="v">${fmt(d.g[k].amt)} đ</div><div class="s">${s} · ${d.g[k].cnt} tài sản</div></div>`).join("");
  const act=d.rows.filter(r=>r.status==="active");const longest=act.reduce((a,r)=>(!a||r.rem>a.rem)?r:a,null);
  const intro=`${n.code} đang có <b>${d.active}</b> tài sản khấu hao, tổng <b>${fmt(d.amt)} đ/tháng</b> tính đến ${mLbl(m)}.`;
  const concl=`Giá trị còn lại <b>${fmt(d.value)} đ</b>. ${d.done?`${d.done} tài sản đã hết khấu hao. `:""}${longest?`Tài sản còn lâu nhất đến ${mLbl(addM(m,longest.rem))} (${longest.rem} tháng).`:"Không còn tài sản nào đang khấu hao."}`;
  const trs=d.rows.map((r,i)=>`<tr${r.status!=="active"?' class="dimrow"':""}><td>${i+1}</td><td class="l">${esc(r.name)}</td><td class="l">${esc(r.cat)}</td><td>${fmt(r.cost)}</td><td>${depDate(r)}</td><td>${r.life}</td>
    <td>${r.monthly?fmt(r.monthly):'<span class="muted">–</span>'}</td><td>${r.status==="active"?r.rem:r.status==="done"?"Hết KH":"Chưa KH"}</td><td>${r.value?fmt(r.value):'<span class="muted">–</span>'}</td>${IS_ADMIN?`<td><button type="button" class="linkdel" data-fa-del="${r.k}">Xoá</button></td>`:""}</tr>`).join("");
  out.innerHTML=`<p class="lead">${intro}</p><div class="stats dep-stats">${cards}<div class="stat"><div class="k">Tổng KH / tháng</div><div class="v">${fmt(d.amt)} đ</div><div class="s">${d.active} tài sản đang khấu hao</div></div><div class="stat"><div class="k">Giá trị còn lại</div><div class="v">${fmt(d.value)} đ</div><div class="s">KH/tháng × số tháng còn lại</div></div></div>
  <div class="scroll"><table class="dt dep"><thead><tr><th>STT</th><th class="l">Tên TSCĐ</th><th class="l">Loại TSCĐ</th><th>Nguyên giá</th><th>Ngày bắt đầu sử dụng</th><th>Số tháng KH</th><th>Số tiền KH/tháng</th><th>Số tháng còn lại</th><th>Số tiền còn lại</th>${IS_ADMIN?"<th></th>":""}</tr></thead>
  <tbody>${trs}</tbody><tfoot><tr><td class="l" colspan="6">Tổng</td><td>${fmt(d.amt)}</td><td></td><td>${fmt(d.value)}</td></tr></tfoot></table></div>
  <p class="conclusion-line">${concl}</p>`;
}
// Rê chuột hoặc chạm vào biểu đồ ROI & Profit: hiện số liệu của tháng gần nhất
function lcHide(){document.querySelectorAll("#out .lc").forEach(w=>{w.querySelector(".lc-tip").hidden=true;w.querySelectorAll(".lc-guide,.lc-hr,.lc-hp").forEach(c=>c.style.display="none")})}
function lcShow(e){const svg=e.target.closest&&e.target.closest("#out .lc svg");if(!svg){lcHide();return}
  const wrap=svg.parentElement,tip=wrap.querySelector(".lc-tip"),pts=JSON.parse(svg.dataset.pts);
  const rc=svg.getBoundingClientRect(),vx=(e.clientX-rc.left)/rc.width*320;
  let bi=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.abs(p.x-vx);if(d<bd){bd=d;bi=i}});
  const p=pts[bi];
  const hl=(sel,y)=>{const c=svg.querySelector(sel);if(y==null){c.style.display="none";return}c.style.display="";c.setAttribute("cx",p.x);c.setAttribute("cy",y)};
  hl(".lc-hr",p.yR);hl(".lc-hp",p.yP);
  const g=svg.querySelector(".lc-guide");g.style.display="";g.setAttribute("x1",p.x);g.setAttribute("x2",p.x);
  tip.hidden=false;
  tip.innerHTML=`<b>${esc(p.label)}</b><div><i class="lc-key-r"></i>ROI: ${p.roi==null?"chưa chốt":fmt(p.roi,2)+"%"}</div><div><i class="lc-key-p"></i>Profit: ${p.pct==null?"chưa chốt":fmt(p.pct,2)+"%"}</div>`;
  const left=Math.min(Math.max(p.x/320*rc.width,70),wrap.getBoundingClientRect().width-70);tip.style.left=left+"px"}
$("#out").addEventListener("pointermove",lcShow);
$("#out").addEventListener("pointerdown",lcShow);
$("#out").addEventListener("pointerleave",lcHide);
$("#depZone").addEventListener("change",e=>{$("#selZone").value=e.target.value;$("#selZone").dispatchEvent(new Event("change"))});
$("#depNpp").addEventListener("change",e=>{$("#selNpp").value=e.target.value;$("#selNpp").dispatchEvent(new Event("change"))});

function goTab(t){if(!tabOk(t))t="pl";if(t==="sub"&&IS_ADMIN)safe(renderSubs);document.querySelectorAll(".tabs button").forEach(x=>x.setAttribute("aria-selected",x.dataset.tab===t));
  document.querySelectorAll(".tabpane").forEach(p=>p.hidden=p.id!=="tab-"+t);window.scrollTo({top:0})}
// Giữ con trỏ khi bảng được vẽ lại sau khi đổi giá trị: nhấn Tab sang ô kế tiếp thì không bị đưa về đầu trang
// Ô nằm trong mục đang đóng (details chưa mở) không nhận được focus nên bỏ qua
const tabStop=x=>!x.disabled&&!x.readOnly&&x.type!=="hidden"&&x.type!=="file"&&x.offsetParent!==null&&!x.closest("details:not([open])");
const paneInputs=pane=>[...pane.querySelectorAll("input")].filter(tabStop);
let _tabNext=null;
document.addEventListener("change",e=>{const el=e.target;if(!el||el.tagName!=="INPUT")return;const pane=el.closest(".tabpane");if(!pane)return;
  _tabNext={pane,i:paneInputs(pane).indexOf(el)};setTimeout(restoreTabFocus,0)},true);
function restoreTabFocus(){const s=_tabNext;_tabNext=null;if(!s||s.i<0)return;
  const a=document.activeElement;if(a&&a!==document.body&&a.isConnected)return;
  const next=paneInputs(s.pane)[s.i+1];if(next)next.focus();}
// Nhấn Tab ở phần tử cuối của tab thì sang tab kế tiếp (ô trống đầu tiên); hết tab thì quay vòng về tab đầu, không rơi về đầu trang
const paneFocusables=pane=>[...pane.querySelectorAll("input,select,textarea,button")].filter(tabStop);
const tabHasInputs=t=>{const p2=document.getElementById("tab-"+t);return !!(p2&&[...p2.querySelectorAll("input:not([readonly]):not([disabled]):not([type=hidden]):not([type=file])")].some(x=>!x.closest("[hidden]:not(.tabpane)")&&!x.closest("details:not([open])")))};
// Enter trong ô nhập hoạt động như Tab: chuyển sang ô kế tiếp
document.addEventListener("keydown",e=>{const el=e.target;if(!el||!el.closest)return;
  const isTab=e.key==="Tab"&&!e.shiftKey;
  const isEnter=e.key==="Enter"&&el.tagName==="INPUT"&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey;
  if(!isTab&&!isEnter)return;
  const pane=el.closest(".tabpane");if(!pane)return;const f=paneFocusables(pane),idx=f.indexOf(el);if(idx<0)return;
  // Ô giữa tab: tự chuyển focus sau khi bảng vẽ lại (ô kế tiếp có thể bị thay thế khi đổi giá trị)
  if(idx<f.length-1){e.preventDefault();el.blur();setTimeout(()=>{const g=paneFocusables(pane);const t=g[idx+1]||g[g.length-1];if(t)t.focus()},0);return}
  const btns=[...document.querySelectorAll(".tabs button")].filter(b=>!b.hidden);
  const ci=btns.findIndex(b=>b.dataset.tab===pane.id.replace("tab-",""));
  const order=[...btns.slice(ci+1),...btns.slice(0,ci+1)];
  const nb=order.find(b=>b.dataset.tab!==pane.id.replace("tab-","")&&tabHasInputs(b.dataset.tab));
  if(!nb)return;e.preventDefault();el.blur();nb.click()});
// Chuyển tab bằng chuột: con trỏ nhảy vào ô trống đầu tiên của tab đó
function focusNext(t){const pane=document.getElementById("tab-"+t);if(!pane)return;
  const els=[...pane.querySelectorAll("input.v,input[type=text],input[type=number]")].filter(tabStop);
  const target=els.find(e=>e.value.trim()==="")||els[0];if(target)try{target.focus({preventScroll:true});target.scrollIntoView({block:"center",behavior:"smooth"})}catch(e){}}
document.querySelectorAll(".tabs button").forEach(b=>b.addEventListener("click",()=>{goTab(b.dataset.tab);focusNext(b.dataset.tab)}));
$("#selNpp").addEventListener("change",()=>{fillMonths(mon());loadNpp()});
$("#selZone").addEventListener("change",()=>{fillNpp(+$("#selNpp").value);fillMonths(mon());loadNpp()});
// NPP chọn tháng khác M-1: hỏi xác nhận; Hủy thì quay lại tháng đã chọn trước đó
function askMonth(m,dm){const d=$("#monDlg");$("#monDlgTxt").innerHTML=`Bạn đang chọn tháng <b>${mLbl(m)}</b>.<br>Tháng mặc định <b>${mLbl(dm)}</b> (M-1).<br>Tiếp tục nhập số liệu cho <b>${mLbl(m)}</b>?`;
  return new Promise(res=>{let fin=false;const end=v=>{if(fin)return;fin=true;res(v);if(d.open)d.close()};
    $("#monDlgOk").onclick=()=>end(true);$("#monDlgCancel").onclick=()=>end(false);d.oncancel=()=>end(false);
    d.showModal();$("#monDlgCancel").focus()})}
$("#selMon").addEventListener("change",async()=>{const m=mon(),dm=defMon(Object.keys(cur().months).sort());
  if(dm&&m!==dm&&!(await askMonth(m,dm))){$("#selMon").value=CONF_MON||dm;updMonNote();return}
  CONF_MON=m;updMonNote();loadNpp()});
$("#f").addEventListener("submit",e=>{e.preventDefault();render(calc());const o=$("#out");o.classList.remove("flash");void o.offsetWidth;o.classList.add("flash");
  if(window.innerWidth<900)o.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})});
$("#reset").onclick=loadNpp;
safe(()=>{fillMonths();loadNpp()});
syncMine();
loadVerify();

// ---- Đồng bộ bài nộp với hệ thống (Google Apps Script → Google Sheet)
const tLbl=t=>new Date(t).toLocaleString("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"});
function flash(msg,kind){const el=$("#opsMsg"),x=$("#xMsg"),h=`<span class="${kind==="bad"?"errtxt":""}">${esc(msg)}</span>`;if(el)el.innerHTML=h;if(x)x.textContent=msg}
async function api(action,body){
  if(!API_URL)throw new Error("Hệ thống chưa được cấu hình (thiếu API_URL).");
  if(!window.__AUTH)throw new Error("Phiên đăng nhập cũ, hãy đăng xuất và đăng nhập lại.");
  const r=await fetch(API_URL,{method:"POST",body:JSON.stringify({action,auth:window.__AUTH,...body})});
  if(!r.ok)throw new Error("Máy chủ trả lỗi "+r.status+".");
  const j=await r.json();if(!j.ok)throw new Error(j.error||"Lỗi máy chủ.");return j}
function buildSubmission(){const n=cur(),key=okey(),o=S.ops[key]||{},r=calc(),costs={},pr=S.prices[pkey()]||{};
  OPS_UI.forEach(u=>{if(u.id!=="credit")costs[u.id]=u.f.some(([k])=>o[k]==null||o[k]==="")?null:u.tot(o)});
  const ops={...o};delete ops.sentAt;delete ops._at;
  return{key,disId:n.id,code:n.code,area:n.area,month:mon(),
    summary:{vol:r.V,rev:r.rev,opex:r.opex,pat:r.pat,roi:r.roi,credit:o.credit,costs,skus:Object.keys(pr).length},
    data:{ops,prices:pr,fin:S.fin[key]||{},fuel:{truck:S.fuel[fuelKey("truck")]||{}}}}}
// Nạp bài nộp vào state cục bộ (chỉ khi mới hơn bản đang có)
function applySub(x,force){const loc=S.ops[x.key]||{},seen=Math.max(loc._at||0,loc.sentAt||0);
  if(!force&&x.at<=seen)return false;
  S.ops[x.key]={...(x.data.ops||{}),done:true,_at:x.at,sentAt:x.at};S.prices[x.key]=x.data.prices||{};
  if(x.data.fin)S.fin[x.key]=x.data.fin;
  if(x.data.fuel&&x.data.fuel.truck){const fk=x.disId+"|truck";S.fuel=S.fuel||{};S.fuel[fk]={...(S.fuel[fk]||{}),...x.data.fuel.truck}}
  return true}
// Đồng bộ tab Verify (±% số lít, giá DO xe tải) lên máy chủ; admin mở tool sẽ nạp lại từ máy chủ
let VF_T=null;
function saveVerify(){if(!IS_ADMIN||!API_URL||!window.__AUTH)return;clearTimeout(VF_T);
  VF_T=setTimeout(async()=>{const map={},put=(d,m)=>{const k=d+"|"+m;map[k]=map[k]||{k,d,m,adj:0,p:0};return map[k]};
    Object.entries(S.fuelAdj||{}).forEach(([k,v])=>{const [d,m]=k.split("|");put(d,m).adj=+v||0});
    Object.entries(S.fuel||{}).forEach(([k,months])=>{if(!k.endsWith("|truck"))return;const d=k.split("|")[0];Object.entries(months||{}).forEach(([m,v])=>{put(d,m).p=+v||0})});
    try{await api("vf_save",{items:Object.values(map)})}
    catch(e){flash("Chưa lưu được điều chỉnh xăng dầu lên hệ thống: "+e.message+" (cần cập nhật Apps Script).","bad")}},600)}
async function loadVerify(){if(!IS_ADMIN||!API_URL||!window.__AUTH)return;
  try{const j=await api("vf_list",{});let changed=false;(j.items||[]).forEach(x=>{
      if(x.adj){S.fuelAdj=S.fuelAdj||{};S.fuelAdj[x.d+"|"+x.m]=x.adj;changed=true}
      if(x.p){S.fuel=S.fuel||{};const fk=x.d+"|truck";S.fuel[fk]=S.fuel[fk]||{};S.fuel[fk][x.m]=x.p;changed=true}});
    if(changed){LS.set("fuelAdj",S.fuelAdj);LS.set("fuel",S.fuel);renderVerify();refreshDerived()}}
  catch(e){console.warn("Chưa nạp được Verify từ máy chủ:",e.message)}}
// NPP đăng nhập trên máy khác: nạp lại bài nộp đã gửi của chính NPP đó (theo từng tháng)
async function syncMine(){if(IS_ADMIN||!API_URL||!window.__AUTH)return;
  try{let k=0,found=0;for(const m of Object.keys(cur().months)){const j=await api("get",{key:cur().id+"|"+m});if(j.item){found++;if(applySub(j.item))k++}}
    if(k){LS.set("ops",S.ops);LS.set("prices",S.prices);LS.set("fin",S.fin);LS.set("fuel",S.fuel);fillMonths(mon());loadNpp();refreshAll()}
    flash(found?`Đã đồng bộ số liệu đã gửi của ${cur().code} (${found} tháng trên hệ thống${k?`, nạp mới ${k} tháng`:""}).`:`Chưa có số liệu đã gửi của ${cur().code} trên hệ thống.`,"ok")}
  catch(e){flash(`Chưa tải được số liệu đã gửi từ hệ thống: ${e.message} Kiểm tra Apps Script đã deploy phiên bản mới (New version).`,"bad")}}
let SUBS=[];
async function loadSubs(){if(!IS_ADMIN)return;const msg=$("#subMsg");msg.textContent="Đang tải…";
  try{const j=await api("list",{});SUBS=j.items||[];let k=0;SUBS.forEach(x=>{if(applySub(x))k++});
    if(k){LS.set("ops",S.ops);LS.set("prices",S.prices);refreshAll();if(modeOf()==="ede"){renderEde();render(calc())}} // giá OFF/ON NPP nhập làm khung giá On-Off thẻ P&L
    msg.textContent=`${SUBS.length} bài nộp · cập nhật lúc ${tLbl(Date.now())}${k?` · vừa nạp ${k} bài mới vào tool`:""}`}
  catch(e){msg.innerHTML=`<span class="errtxt">${esc(e.message)}</span>`}
  renderSubs()}
function renderSubs(){if(!IS_ADMIN)return;const sel=$("#subMon"),ms=[...new Set(SUBS.map(x=>x.month).concat([CUR_PL,mon()]))].sort().reverse();
  const keep=sel.value||CUR_PL;sel.innerHTML=ms.length?ms.map(m=>`<option value="${m}">${mLbl(m)}</option>`).join(""):`<option value="">Chưa có</option>`;
  sel.value=ms.includes(keep)?keep:(ms[0]||"");const m=sel.value,z=$("#subZone")?$("#subZone").value:"",rows=SUBS.filter(x=>x.month===m&&(!z||zoneOfDis(x.disId)===z)).sort((a,b)=>b.at-a.at);
  const sent=new Set(rows.map(x=>x.disId)),pending=NPP.filter(n=>n.months[m]&&n.months[m].open&&!sent.has(n.id)&&(!z||zoneOf(n)===z));
  const c=$("#subCnt");c.textContent=rows.length;c.hidden=!rows.length;
  const f=v=>v===""||v==null?"–":fmt(v);
  const tot=rows.length+pending.length;
  $("#subT").innerHTML=`${tot?`<caption class="l" style="text-align:left;font-weight:700;padding:6px 0 10px">${rows.length}/${tot} NPP đã nộp ${mLbl(m)}</caption>`:""}<thead><tr><th class="l">NPP</th><th>Gửi lúc</th><th>Lần</th><th>Sản lượng</th><th>Chi phí vận hành</th><th>PAT</th><th>ROI</th><th>Công nợ</th><th></th></tr></thead><tbody>${
    rows.map(x=>`<tr><td class="l"><b>${esc(x.code)}</b> <span class="muted">${esc(x.area||"")}</span>${x.by==="admin"?' <span class="pill warn">Admin sửa</span>':""}</td>
      <td>${tLbl(x.at)}</td><td>${x.n}</td><td>${f(x.summary.vol)}</td><td>${f(x.summary.opex)}</td><td>${f(x.summary.pat)}</td>
      <td>${x.summary.roi===""||x.summary.roi==null?"–":fmt(x.summary.roi,2)+"%"}</td><td>${f(x.summary.credit)}</td>
      <td><button type="button" data-sub="${esc(x.key)}">Xem</button></td></tr>`).join("")}${
    pending.map(n=>`<tr class="miss"><td class="l"><b>${esc(n.code)}</b> <span class="muted">${esc(n.area||"")}</span></td><td colspan="8" class="l muted">Chưa nộp</td></tr>`).join("")}</tbody>`}
$("#subT").addEventListener("click",e=>{const k=e.target.dataset&&e.target.dataset.sub;if(!k)return;const x=SUBS.find(s=>s.key===k);if(!x)return;
  applySub(x,true);LS.set("ops",S.ops);LS.set("prices",S.prices);
  const i=NPP.findIndex(n=>n.id===x.disId);if(i<0)return;setNpp(i);fillMonths(x.month);loadNpp();refreshAll();goTab("pl")});
$("#subRefresh").onclick=loadSubs;$("#subMon").onchange=renderSubs;$("#subZone").onchange=renderSubs;
$("#subXlsx").onclick=()=>exportRecon("Bai_nop_"+$("#subMon").value.replace("-",""),subsRows(SUBS.filter(x=>x.month===$("#subMon").value&&(!$("#subZone").value||zoneOfDis(x.disId)===$("#subZone").value))),false);
safe(loadFA);
safe(()=>{if(IS_ADMIN&&API_URL)loadSubs();else if(IS_ADMIN)$("#subMsg").textContent="Chưa cấu hình API_URL nên chưa nhận được bài nộp."});

// ===== Đối chiếu chi phí vận hành (Admin) =====
// Dòng chi phí của một bài nộp: trước share, sau share, và số P&L hiện tại (cùng cách so với "Tham chiếu M-2")
function subsRows(subs){const out=[];
  subs.forEach(x=>{const o=(x.data&&x.data.ops)||{},n=NPP.find(q=>q.id===x.disId),ref=(n&&n.months[x.month])||{};
    const raw=u=>u.f.some(([k])=>o[k]==null||o[k]==="")?null:u.tot(o),sh=u=>{const v=o[u.id+"_sh"];return v==null||v===""||!isFinite(v)?100:Math.min(Math.max(v,0),100)};
    const pick=(u,slot)=>{const f=u.f.find(([k])=>OP_SLOT[k]===slot);return f?o[f[0]]:null};
    const A=OPS_UI.find(w=>w.id==="asst"),part=(v,w)=>v==null?null:(w.req?v:v*sh(w)/100);
    OPS_UI.filter(u=>u.id!=="credit"&&u.id!=="asst").forEach(u=>{
      const isD=u.id==="drv",rw=raw(u),ra=isD?raw(A):null;
      const pre=isD?(rw==null?null:rw+(ra||0)):rw;
      const post=isD?(rw==null?null:part(rw,u)+(ra==null?0:part(ra,A))):part(rw,u);
      const pl=u.ref?u.ref(ref):null,plv=pl==null||isNaN(pl)?null:pl;
      const diff=post!=null&&plv!=null?post-plv:null,pct=diff==null?null:(plv?diff/plv:(diff?1:0));
      const miss=post==null,flag=miss||(pct!=null&&Math.abs(pct)>RE_TH()/100);
      out.push({key:x.key,month:x.month,code:x.code||"",area:zoneOfDis(x.disId),t:isD?"Tài xế + phụ xế":u.t,
        q:pick(u,"q"),p:pick(u,"p"),a:pick(u,"a"),b:pick(u,"b"),sh:u.req?null:sh(u),pre,post,pl:plv,diff,pct,miss,flag})})});
  return out}
const RE_TH=()=>{const v=parse($("#reTh").value);return isFinite(v)&&v>=0?v:10};
function renderRecon(){if(!IS_ADMIN||!$("#reT"))return;
  const sF=$("#reFrom"),sT=$("#reTo"),sZ=$("#reZone"),sN=$("#reNpp"),ms=[...new Set(NPP.flatMap(n=>Object.keys(n.months)))].sort();
  if(!sF.options.length){sF.innerHTML=sT.innerHTML=ms.map(m=>`<option value="${m}">${mLbl(m)}</option>`).join("");
    sF.value=ms.includes("2026-01")?"2026-01":ms[0];sT.value=ms.includes("2026-08")?"2026-08":ms[ms.length-1];
    sZ.innerHTML=`<option value="">Tất cả</option>`+[...new Set(NPP.map(zoneOf))].sort().map(z=>`<option value="${esc(z)}">${esc(z)}</option>`).join("")}
  const z=sZ.value,list=NPP.filter(n=>!z||zoneOf(n)===z).sort((a,b)=>String(a.code).localeCompare(String(b.code))),keepN=sN.value;
  sN.innerHTML=`<option value="">Tất cả NPP</option>`+list.map(n=>`<option value="${n.id}">${esc(n.code)} · ${esc(n.area||"")}</option>`).join("");
  sN.value=list.some(n=>n.id===keepN)?keepN:"";
  const from=sF.value,to=sT.value,nid=sN.value,inRange=m=>m>=from&&m<=to;
  const subs=SUBS.filter(x=>inRange(x.month)&&(!z||zoneOfDis(x.disId)===z)&&(!nid||x.disId===nid));
  const all=subsRows(subs),onlyD=$("#reOnly").checked,shown=all.filter(r=>!onlyD||r.flag);
  const pairs=new Set();NPP.filter(n=>(!z||zoneOf(n)===z)&&(!nid||n.id===nid)).forEach(n=>Object.keys(n.months).forEach(m=>{if(inRange(m))pairs.add(n.id+"|"+m)}));
  const got=new Set(subs.map(x=>x.disId+"|"+x.month)),gotN=[...pairs].filter(k=>got.has(k)).length;
  const flagN=all.filter(r=>r.flag).length,sumD=all.reduce((a,r)=>a+(r.diff||0),0);
  $("#reKpi").innerHTML=`<div class="stat"><div class="k">Bài nộp đã nhận</div><div class="v">${gotN}/${pairs.size}</div></div>
    <div class="stat"><div class="k">Dòng lệch hoặc chưa nhập</div><div class="v d-dn">${flagN}</div></div>
    <div class="stat"><div class="k">Tổng chênh lệch (sau share − P&amp;L)</div><div class="v ${sumD<0?"d-dn":""}">${sumD>0?"+":""}${fmt(sumD)}</div></div>`;
  const cn=v=>v==null||v===""||(typeof v==="number"&&!isFinite(v))?"–":fmt(v),sg=v=>v==null?"–":(v>0?"+":"")+fmt(v);
  const tot=k=>shown.reduce((a,r)=>a+(r[k]||0),0);
  $("#reT").innerHTML=`<thead><tr><th class="l">Tháng</th><th class="l">NPP</th><th class="l">Hạng mục</th><th>Số lượng</th><th>Đơn giá / Lương</th><th>Phụ cấp</th><th>Thưởng</th><th>%Share</th><th>Trước share</th><th>Sau share</th><th>P&amp;L hiện tại</th><th>Chênh lệch</th><th>%</th></tr></thead><tbody>${
    shown.length?shown.map(r=>`<tr><td class="l">${mLbl(r.month)}</td><td class="l"><b>${esc(r.code)}</b> <span class="muted">${esc(r.area)}</span></td><td class="l">${esc(r.t)}</td>
      <td>${cn(r.q)}</td><td>${cn(r.p)}</td><td>${cn(r.a)}</td><td>${cn(r.b)}</td><td>${r.sh==null?"–":fmt(r.sh)+"%"}</td>
      <td>${r.miss?'<span class="muted">chưa nhập</span>':cn(r.pre)}</td><td><b>${r.miss?"–":cn(r.post)}</b></td><td>${cn(r.pl)}</td>
      <td class="${r.flag&&r.diff?"d-dn":""}">${sg(r.diff)}</td><td class="${r.flag?"d-dn":""}">${r.pct==null?"–":sg(r.pct*100)+"%"}</td></tr>`).join(""):`<tr><td colspan="13" class="l muted">Không có dòng nào theo bộ lọc.</td></tr>`}</tbody>
    ${shown.length?`<tfoot><tr class="sumrow"><td class="l" colspan="8"><b>Tổng ${shown.length} dòng</b></td><td><b>${cn(tot("pre"))}</b></td><td><b>${cn(tot("post"))}</b></td><td><b>${cn(tot("pl"))}</b></td><td><b>${sg(tot("diff"))}</b></td><td></td></tr></tfoot>`:""}`;
}
const RE_HEAD=["Tháng","NPP","Khu vực","Hạng mục","Số lượng","Đơn giá / Lương","Phụ cấp","Thưởng","%Share","Trước share","Sau share","P&L hiện tại","Chênh lệch","Lệch %","Cần kiểm tra"];
async function exportRecon(name,rows,fromScreen){const msg=fromScreen===false?null:$("#reMsg");if(msg)msg.textContent="Đang tạo file…";
  try{const X=await loadXlsx(),n0x=v=>v==null||v===""||(typeof v==="number"&&!isFinite(v))?"":v,
    aoa=[RE_HEAD,...rows.map(r=>[mLbl(r.month),r.code,r.area,r.t,n0x(r.q),n0x(r.p),n0x(r.a),n0x(r.b),r.sh==null?"":r.sh,n0x(r.pre),n0x(r.post),n0x(r.pl),n0x(r.diff),r.pct==null?"":r.pct*100,r.flag?"Có":""])],
    ws=X.utils.aoa_to_sheet(aoa),wb=X.utils.book_new();ws["!cols"]=[9,10,14,32,11,16,12,12,9,14,14,14,14,10,12].map(w=>({wch:w}));
    X.utils.book_append_sheet(wb,ws,"Đối chiếu CPVH");
    const buf=X.write(wb,{bookType:"xlsx",type:"array"});
    await saveBlob(name+".xlsx",new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
    if(msg)msg.textContent=`Đã xuất ${rows.length} dòng.`}
  catch(e){if(msg)msg.textContent="Không xuất được: "+e.message}}
["reFrom","reTo","reZone","reNpp","reOnly"].forEach(id=>$("#"+id).addEventListener("change",renderRecon));
$("#reTh").addEventListener("input",renderRecon);
$("#reXlsx").onclick=()=>{const z=$("#reZone").value,nid=$("#reNpp").value,f=$("#reFrom").value,t=$("#reTo").value;
  const rows=subsRows(SUBS.filter(x=>x.month>=f&&x.month<=t&&(!z||zoneOfDis(x.disId)===z)&&(!nid||x.disId===nid)));
  exportRecon("Doi_chieu_CPVH_"+f.replace("-","")+"_"+t.replace("-",""),rows)};

safe(renderRecon);
// Ẩn tab ngoài phạm vi quyền
document.querySelectorAll(".tabs button").forEach(b=>{if(!tabOk(b.dataset.tab)){b.hidden=true;b.style.setProperty("display","none","important")}});
goTab("pl");
// Chọn giá tối đa từ danh sách: điền vào ô tương ứng và tính lại
document.addEventListener("change",e=>{const sel=e.target;if(!(sel instanceof HTMLSelectElement)||!sel.classList.contains("pick")||!sel.value)return;
  const inp=sel.dataset.pick==="do"?document.querySelector('input[data-fuel="truck"][data-m="'+sel.dataset.m+'"]'):document.querySelector('input[data-fin="bike"]');
  if(inp){inp.value=sel.value;inp.dispatchEvent(new Event("change",{bubbles:true}))}
  sel.value="";});
