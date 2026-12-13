// ---- Bộ đọc file nguồn dùng chung: trình duyệt (nhúng trước app.js) và GitHub Actions (scripts/ingest.mjs).
// Mỗi hàm nhận mảng 2 chiều của sheet (dòng × cột, ngày dạng số Excel) cùng phần dữ liệu cũ, trả về phần dữ liệu mới đã gộp.
// Nạp tiếp nối: số mới ghi đè đúng NPP × tháng có trong file, giữ nguyên các NPP / tháng khác.
const PARSE=(()=>{
const parseNum=v=>{if(typeof v==="number")return v;let s=String(v??"").replace(/[^\d.,-]/g,"");if(!s)return 0;
  if(/^-?\d{1,3}([.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,"");else if(s.includes(",")&&s.includes("."))s=s.lastIndexOf(",")>s.lastIndexOf(".")?s.replace(/\./g,"").replace(",","."):s.replace(/,/g,"");else s=s.replace(",",".");
  const n=parseFloat(s);return isFinite(n)?n:0};
const toDate=v=>{if(v instanceof Date)return v;if(typeof v==="number")return new Date(Math.round((v-25569)*864e5));if(v==null||v==="")return null;const t=String(v).trim();
  if(/^\d+(\.\d+)?$/.test(t))return new Date(Math.round((+t-25569)*864e5));
  const m=t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);if(m)return new Date(Date.UTC(+m[3],+m[2]-1,+m[1],+(m[4]||0),+(m[5]||0)));
  const d=new Date(t);return isNaN(d)?null:d};
const ym=d=>d&&!isNaN(d)?d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0"):null;
const addM=(m,k)=>{let y=+m.slice(0,4),mo=+m.slice(5)+k;while(mo<1){mo+=12;y--}while(mo>12){mo-=12;y++}return y+"-"+String(mo).padStart(2,"0")};
const mLbl=m=>"T"+(+m.slice(5))+"/"+m.slice(0,4);
const findHdr=(rows,must)=>rows.findIndex(r=>r&&must.every(k=>r.map(x=>String(x??"").trim()).includes(k)));
const hdr=(rows,h)=>rows[h].map(x=>String(x??"").trim());
const mergeDM=(old,neu)=>{const o=old?JSON.parse(JSON.stringify(old)):{};for(const d in neu)for(const m in neu[d])(o[d]=o[d]||{})[m]=neu[d][m];return o};
const joinFiles=(a,b)=>a?[...new Set(String(a).split(" + ").concat(b))].join(" + "):b;
const fmtN=n=>Number(n).toLocaleString("vi-VN");

// Dòng chi phí trong file PnL GIS Input (nhóm "3. Operation cost"): Val01 = Qty, Val02 = VND, Val03 = % share
// Dòng thị trường và vốn: Val01 = VND, Val02 = %
const GIS_COST_MAP=[[/^Depreciation truck/,"depTruck","ops"],[/^Depreciation Forklift/,"depFork","ops"],[/^Depreciation\/Tools/,"depTools","ops"],[/^Transport Petro fees/,"petro","ops"],[/^Transport fees \(Bike\)/,"bike","ops"],[/^Transporation other fee/,"trOther","ops"],[/^Hiring Warehouse/,"hireWh","ops"],[/^Delivery & Driver/,"driver","ops"],[/^WH Keeper/,"whKeeper","ops"],[/^DSM cost/,"dsm","ops"],[/^Management cost/,"mgmt","ops"],[/^Office expenses/,"office","ops"],[/^Other fees/,"otherFee","ops"],[/^Wholesales/,"mkWs","mk"],[/^Retailers/,"mkRt","mk"],[/^Others - (Chiết|CK)/,"mkOt","mk"],[/^Interest expenses/,"capInt","mk"],[/^Bad debt/,"capBad","mk"],[/^Others - Chi phí vốn/,"capOt","mk"]];
// Nhóm 2, 4, 5 của EDE: Val01 là số tiền (CIT là %), lấy 100% không nhân tỷ lệ
const EDE_MAP=[[/^Discount for WholeSales/i,"discWs"],[/^Income Tax/i,"cit"],[/^Other \(Increase price/i,"oiOther"],[/^Current account/i,"curAcc"],[/^Credit for Outlets/i,"credit"],[/^Rema(i)?ng value fixed assets/i,"fixed"]];
const edeKey=name=>{const hit=EDE_MAP.find(([re])=>re.test(name));return hit?hit[1]:null};
const gisCostKey=name=>{const hit=GIS_COST_MAP.find(([re])=>re.test(name));return hit?{k:hit[1],kind:hit[2]}:null};

// PnL Detail: mỗi dòng Year_Month × DisID, cột theo mẫu báo cáo PnL Detail
const PNL_COL={vol:"1. Total_Volume",rev:"2. Sales_revenue",cogs:"3. COGS",disc:"4. Discount_for_Whole_Sales",hireWh:"6.1a Hiring Warehouse",depFork:"6.1b Depreciation Forklift",depTruck:"6.2a Depreciation truck/3 wheels",petro:"6.2b Transport Petro fees (truck)",bike:"6.2c Transport fees (Bike)",trOther:"6.2d Transporation other fee",driver:"6.2e Delivery & Driver",whKeeper:"6.3a WH Keeper, FLT driver & Accountant",dsm:"6.3b DSM cost",mgmt:"6.3c Management cost",office:"6.3d Office expenses",otherFee:"6.3e Other fees",mkWs:"6.4a Wholesales",mkRt:"6.4b Retailers",mkOt:"6.4c Others - Total Makert",capInt:"6.5a Interest expenses",capBad:"6.5b Bad debt provision",capOt:"6.5c Others - Capital cost",cdInt:"7.a CD_Interest",cdAmt:"7.b CD_Amount",dip:"7.c DIP_Amount",oiOther:"7.d Other (Increase price/Promotion)",pbt:"8. Profit_Before_Tax",tax:"9. Income Tax (CIT)",pat:"10. Profit_After_Tax",curAcc:"14.a Current account",credit:"14.b Credit for Outlets",inv:"14.c Inventory",cdHold:"14.d CD_hold",deposit:"14.e Cash deposit & DMF",fixed:"14.f Remaing value fixed assets",roi:"15 ROI(%)",opex:"6.Operating Cost"};
// Các khoản chi phí vận hành + thị trường + vốn (trừ khấu hao thiết bị VP, được tính ngược từ tổng 6.Operating Cost)
const OPEX_KEYS=["depTruck","depFork","petro","bike","trOther","hireWh","driver","whKeeper","dsm","mgmt","office","otherFee","mkWs","mkRt","mkOt","capInt","capBad","capOt"];

// Nhận loại file theo tiêu đề cột, không theo tên file
const TYPES=[
  {k:"pnl",name:"PnL Detail",must:["Year_Month","DisID","TenantName"]},
  {k:"gis",name:"EDE Input PnL",must:["Discode","Name","Val01"]},
  {k:"sibuy",name:"SaleIn Amount",must:["Distributor_ID","Date_ID","ShortCode","Sales_Volume","Sales_Amount"]},
  {k:"soseg",name:"SaleOut by Segment",must:["Seller_ID","Outlet_Segment","ShortCode"]},
  {k:"tms",name:"TMS Order Detail",must:["TenantName","PlanNumber"]}];
const detect=rows=>{const head=rows.slice(0,30);for(const t of TYPES)if(findHdr(head,t.must)>=0)return t;return null};

// ---- EDE Input PnL (PnL GIS Input): giá bán, Petro fee, chi phí. Tháng P&L = tháng của InputDate − 1
function gis(rows,old,file){const h=findHdr(rows,["Discode","Name","Val01"]);if(h<0)throw new Error("Không thấy các cột Discode, Name, Val01");
  const H=hdr(rows,h),ix=k=>H.indexOf(k),iD=ix("Discode"),iN=ix("Name"),i1=ix("Val01"),i2=ix("Val02"),iT=ix("InputDate"),iG=ix("GroupLvl01"),i3=ix("Val03");
  const prices={},fuelG={},costs={},ms=new Set();let n=0,nf=0,nc=0;
  for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||!r[iN])continue;const name=String(r[iN]),m=name.match(/^\s*([A-Z0-9]+)\s+-\s+/);
    const cg=String(r[iG]||"");
    if(/^[245]\./.test(cg)&&iT>=0){const ek=edeKey(name);if(ek){const d=toDate(r[iT]),pm=d&&ym(d)?addM(ym(d),-1):null;
      if(pm){const dis=String(r[iD]),slot=((costs[dis]=costs[dis]||{})[pm]=costs[dis][pm]||{}),t=+d;if(!slot[ek]||slot[ek].t<=t)slot[ek]={v:parseNum(r[i1]),t};nc++;ms.add(pm)}}continue}
    if(/^3\./.test(cg)&&iT>=0){const ck=gisCostKey(name);if(ck){const d=toDate(r[iT]),pm=d&&ym(d)?addM(ym(d),-1):null;
      if(pm){const dis=String(r[iD]),slot=((costs[dis]=costs[dis]||{})[pm]=costs[dis][pm]||{}),t=+d;
        if(!slot[ck.k]||slot[ck.k].t<=t){const v1=parseNum(r[i1]),v2=parseNum(r[i2]),v3=i3>=0&&r[i3]!=null&&r[i3]!==""?parseNum(r[i3]):null;
          slot[ck.k]=ck.kind==="ops"?{q:v1,v:v2,s:v3,t}:{v:v1,p:v2,t}}
        nc++;ms.add(pm)}}continue}
    const fk=/^\s*Transport Petro fees/i.test(name)?"petro":/^\s*Transport fees \(Bike\)/i.test(name)?"bike":null;
    if(fk){const d=toDate(r[iT]),pm=d&&ym(d)?addM(ym(d),-1):null;if(pm){const q=parseNum(r[i1]),p=parseNum(r[i2]),sh=i3>=0&&r[i3]!=null&&r[i3]!==""?parseNum(r[i3]):100;
      if(q||p){const slot=((fuelG[String(r[iD])]=fuelG[String(r[iD])]||{})[pm]=fuelG[String(r[iD])][pm]||{});if(!slot[fk]||slot[fk].t<=+d){slot[fk]={q,p,s:sh||100,t:+d};nf++;ms.add(pm)}}}continue}
    const g=iG>=0?String(r[iG]||""):"";if(!m||!(g.startsWith("1")||/gi[aá]/i.test(g)||!g))continue;
    if(/ - (Khấu|Chi phí|Thuế|Thu nhập|Tài khoản|Công nợ|Giá trị)/.test(name))continue;
    const d=toDate(r[iT]),pm=d&&ym(d)?addM(ym(d),-1):null;if(!pm)continue;
    const dis=String(r[iD]),sku=m[1],ws=parseNum(r[i1]),rt=parseNum(r[i2]);if(!ws&&!rt)continue;
    const slot=((prices[dis]=prices[dis]||{})[pm]=prices[dis][pm]||{});const t=+d;if(!slot[sku]||slot[sku].t<=t)slot[sku]={ws,rt,t};n++;ms.add(pm)}
  if(!n&&!nf&&!nc)throw new Error("File không có dòng giá bán (Name dạng “HS - Heineken…”, có Val01/Val02). Hãy export đầy đủ, không giới hạn 1.000 dòng.");
  const og=old&&old.file?old:null;
  const out=og?{file:joinFiles(og.file,file),prices:mergeDM(og.prices,prices),fuel:mergeDM(og.fuel,fuelG),costs:mergeDM(og.costs,costs)}:{file,prices,fuel:fuelG,costs};
  return {data:out,months:[...ms].sort(),msg:`${fmtN(n)} dòng giá của ${Object.keys(prices).length} NPP, ${fmtN(nf)} dòng Petro fee, ${fmtN(nc)} dòng chi phí của ${Object.keys(costs).length} NPP`}}

// ---- PnL Detail: ghi đè số tháng đã chốt
function pnl(rows,old,file){const h=findHdr(rows,["Year_Month","DisID","TenantName"]);if(h<0)throw new Error("Không thấy các cột Year_Month, DisID, TenantName");
  const H=hdr(rows,h),ix=k=>H.indexOf(k),miss=Object.values(PNL_COL).filter(c=>ix(c)<0);if(miss.length)throw new Error("Thiếu cột: "+miss.join(", "));
  const data={},ms=new Set();let n=0;
  for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||r[ix("DisID")]==null||r[ix("DisID")]==="")continue;const d=toDate(r[ix("Year_Month")]),m=d&&!isNaN(d)?ym(new Date(+d+2*864e5)):null;if(!m)continue; // Year_Month là ngày 1, cộng 2 ngày để không lệch tháng do múi giờ
    const id=String(r[ix("DisID")]).trim(),o={open:false};for(const k in PNL_COL)o[k]=parseNum(r[ix(PNL_COL[k])]);
    o.depTools=Math.max(0,Math.round(o.opex-OPEX_KEYS.reduce((a,k)=>a+(o[k]||0),0)));
    o.cit=o.pbt>0?Math.round(o.tax/o.pbt*100):20;delete o.opex;delete o.tax;delete o.pbt;
    const x=data[id]=data[id]||{code:String(r[ix("TenantName")]).trim(),months:{}};x.months[m]=o;n++;ms.add(m)}
  if(!n)throw new Error("File không có dòng nào");
  const md=old&&old.data?JSON.parse(JSON.stringify(old.data)):{};for(const id in data){const x=md[id]=md[id]||{code:data[id].code,months:{}};Object.assign(x.months,data[id].months)}
  return {data:{file:old&&old.file?joinFiles(old.file,file):file,data:md},months:[...ms].sort(),msg:`${fmtN(n)} dòng của ${Object.keys(data).length} NPP`}}

// ---- SaleIn Amount: giá mua chưa VAT theo Distributor_ID × tháng × ShortCode, lấy giá của ngày mua cuối cùng trong tháng (bỏ hàng tặng giá 0)
function sibuy(rows,old,file){const h=findHdr(rows,["Distributor_ID","Date_ID","ShortCode","Sales_Volume","Sales_Amount"]);if(h<0)throw new Error("Không thấy các cột Distributor_ID, Date_ID, ShortCode, Sales_Volume, Sales_Amount");
  const H=hdr(rows,h),ix=k=>H.indexOf(k),iD=ix("Distributor_ID"),iT=ix("Date_ID"),iK=ix("ShortCode"),iV=ix("Sales_Volume"),iA=ix("Sales_Amount"),iP=ix("Sales_Unit_Price");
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
  const ob=old;const out=ob?{file:joinFiles(ob.file,file),months:[...new Set([...(ob.months||[]),...ms])].sort(),data:mergeDM(ob.data,data),amt:mergeDM(ob.amt,tot),amtVat:mergeDM(ob.amtVat,tv)}:{file,months:[...ms].sort(),data,amt:tot,amtVat:tv};
  return {data:out,months:[...ms].sort(),msg:`${fmtN(n)} dòng của ${Object.keys(data).length} NPP`}}

// ---- SaleOut by Segment: cộng sản lượng theo Seller_ID × tháng × ShortCode × Outlet_Segment
function soseg(rows,old,file,codeOf){codeOf=codeOf||(x=>x);const h=findHdr(rows,["Seller_ID","Outlet_Segment","ShortCode"]);if(h<0)throw new Error("Không thấy các cột Seller_ID, Outlet_Segment, ShortCode");
  const H=hdr(rows,h),ix=k=>H.indexOf(k),iS=ix("Seller_ID"),iO=ix("Outlet_Segment"),iM=["Calendar_Month","FullDelivDateTime_Month","FullDeliveryMonth"].map(ix).find(i=>i>=0)??-1,iK=ix("ShortCode"),iQ=ix("UOM")>=0?ix("UOM"):ix("Quantity"),iF=ix("FullDelivDateTime")>=0?ix("FullDelivDateTime"):ix("FullDelivDateTime - Month"),iOD=ix("OrderDate");if(iQ<0)throw new Error("Không thấy cột UOM / Quantity (sản lượng thùng)");
  if(iF<0&&iM<0)throw new Error("Cần cột FullDeliveryMonth, FullDelivDateTime_Month, Calendar_Month hoặc FullDelivDateTime");
  // PnL Detail ghi sản lượng theo tháng giao đủ hàng: file chi tiết đơn có FullDelivDateTime thì lấy tháng giao.
  // Ngày dạng số (Excel) tính theo UTC; ngày dạng chữ hiểu theo giờ máy (GitHub Actions đặt giờ Việt Nam)
  const mOf=v=>{if(v instanceof Date||typeof v==="number"||/^\d+(\.\d+)?$/.test(String(v||"").trim()))return ym(toDate(v));const d=toDate(v);return d&&!isNaN(d)?d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"):null};
  // Cột "FullDelivDateTime - Month" chỉ có tên tháng: lấy năm theo ngày đặt (tháng giao nhỏ hơn tháng đặt thì sang năm sau)
  const MNAME=["january","february","march","april","may","june","july","august","september","october","november","december"];
  const delivM=r=>{const v=r[iF],t=String(v??"").trim().toLowerCase(),k=MNAME.indexOf(t);if(k<0)return mOf(v);const om=iOD>=0?mOf(r[iOD]):null;if(!om)return null;
    let y=+om.slice(0,4);if(k+1<+om.slice(5,7))y++;return y+"-"+String(k+1).padStart(2,"0")};
  // File có cả OrderDate và tháng giao: lưu theo tháng đặt × tháng giao, để nạp tháng sau vẫn cộng được đơn đặt tháng trước giao tháng sau
  const byDeliv=iF>=0&&iOD>=0,data={},od={},ms=new Set();let n=0;
  const add=(o,keys,sku,seg,q)=>{let x=o;for(const k of keys)x=x[k]=x[k]||{};x=x[sku]=x[sku]||{};x[seg]=(x[seg]||0)+q};
  for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||r[iS]==null||r[iK]==null)continue;
    const dis=String(r[iS]).trim(),sku=String(r[iK]).trim(),seg=String(r[iO]||"(trống)").trim();let q=parseNum(r[iQ]);if(!q)continue;
    // Dòng âm (CO) giữ nguyên số âm như PnL Detail
    if(byDeliv){const om=mOf(r[iOD]),dm=delivM(r);if(!om||!dm)continue;add(od,[dis,om,dm],sku,seg,q)}
    else{let m;if(iF>=0)m=delivM(r);else{const mm=String(r[iM]).replace(/\D/g,"");if(mm.length<6)continue;m=mm.slice(0,4)+"-"+mm.slice(4,6)}if(!m)continue;add(data,[dis,m],sku,seg,q);ms.add(m)}
    n++}
  if(!n)throw new Error("File không có dòng sản lượng nào");
  const part=!!old,odAll=mergeDM(old&&old.od,od),dataAll=mergeDM(old&&old.data,data),files=part?joinFiles(old.file,file):file,note=[];
  // Tháng giao M đủ số khi đã có đơn đặt của tháng trước M và của chính tháng M (bỏ vài đơn lẻ đặt sớm)
  for(const dis in od){const o=odAll[dis],vol=k=>Object.values(o[k]).reduce((a,x)=>a+Object.values(x).reduce((b,y)=>b+Object.values(y).reduce((c,z)=>c+z,0),0),0);
    const ks=Object.keys(o).sort(),v=ks.map(vol),avg=v.reduce((a,b)=>a+b,0)/Math.max(1,ks.length),big=ks.filter((k,i)=>v[i]>=avg*0.05),first=big[0],last=big[big.length-1];
    const dms=[...new Set(ks.flatMap(k=>Object.keys(o[k])))].filter(m=>m>first&&m<=last).sort();
    for(const m of dms){const agg={};for(const k of ks)if(o[k][m])for(const sku in o[k][m])for(const sg in o[k][m][sku])add(agg,[],sku,sg,o[k][m][sku][sg]);(dataAll[dis]=dataAll[dis]||{})[m]=agg;ms.add(m)}
    note.push(`${codeOf(dis)}: tháng giao đủ ${dms.length?mLbl(dms[0])+"–"+mLbl(dms[dms.length-1]):"chưa có"}`)}
  const out={file:files,months:[...new Set([...(part?old.months||[]:[]),...ms])].sort(),data:dataAll,od:odAll};
  return {data:out,months:[...ms].sort(),msg:`${fmtN(n)} dòng của ${Object.keys(byDeliv?od:data).length} NPP${byDeliv?" · tính theo tháng giao đủ hàng · "+note.join(" · "):""}`}}

// ---- TMS Order Detail: số chuyến, số thùng, km kế hoạch, tài xế theo NPP × tháng (chuyến DSA tách riêng)
function tms(rows,old,file,code2id){const h=findHdr(rows,["TenantName","PlanNumber"]);if(h<0)throw new Error("Không thấy cột TenantName, PlanNumber");
  const H=hdr(rows,h),ix=k=>H.indexOf(k),iT=ix("TenantName"),iP=ix("PlanNumber"),iU=ix("username"),iQ=ix("Assigned_Quantity"),iS=ix("Status"),iD=ix("Date")>=0?ix("Date"):ix("DeliverDate"),iK=ix("TMS_Planned_Distance"),iC=ix("TruckCategory"),iDr=ix("DriverName");
  const A={};let n=0;
  for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r||!r[iT])continue;if(iS>=0&&/cancel/i.test(String(r[iS]||"")))continue;
    const dis=code2id[String(r[iT]).trim()],m=ym(toDate(r[iD]));if(!dis||!m)continue;
    const a=((A[m]=A[m]||{})[dis]=A[m][dis]||{t:new Set,dt:new Set,o:0,q:0,dq:0,km:0,ck:{},dv:{}});
    const dsa=/DSA/i.test(String(iU>=0?r[iU]||"":"")),q=parseNum(r[iQ]);
    if(dsa){a.dt.add(r[iP]);a.dq+=q}else{a.t.add(r[iP]);a.o++;a.q+=q;const km=(iK>=0?parseNum(r[iK]):0)/1000,c=iC>=0?String(r[iC]||"Khác"):"Khác";a.km+=km;a.ck[c]=(a.ck[c]||0)+km;if(iDr>=0){const dn=String(r[iDr]||"").trim();if(dn){const dd=toDate(r[iD]);(a.dv[dn]=a.dv[dn]||new Set).add(dd?dd.toISOString().slice(0,10):"")}}}n++}
  const ms=Object.keys(A).sort();if(!ms.length)throw new Error("Không đọc được dòng nào có ngày và NPP hợp lệ");
  const sums=JSON.parse(JSON.stringify((old&&old.sums)||{}));
  ms.forEach(m=>{const sum={};for(const d in A[m]){const a=A[m][d];sum[d]={trips:a.t.size,orders:a.o,cases:a.q,km:a.km,dsaTrips:a.dt.size,dsaCases:a.dq,catKm:a.ck,drivers:Object.keys(a.dv).length,driverDays:Object.values(a.dv).reduce((x,s)=>x+s.size,0)}}sums[m]=sum});
  return {data:{file:old&&old.file?joinFiles(old.file,file):file,months:Object.keys(sums).sort(),sums},months:ms,msg:`${fmtN(n)} dòng TMS`}}

return {parseNum,toDate,ym,addM,mLbl,findHdr,mergeDM,joinFiles,edeKey,gisCostKey,PNL_COL,TYPES,detect,gis,pnl,sibuy,soseg,tms};
})();
if(typeof module!=="undefined")module.exports=PARSE;
