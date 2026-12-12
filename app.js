'use strict';
/* حصّالة — تطبيق شخصي لمتابعة المصروفات والديون. كل البيانات محفوظة على الموبايل نفسه. */
const KEY='masroofi.v1';
const $=s=>document.querySelector(s);
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const pad2=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
const today=()=>iso(new Date());
const parseD=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return iso(d)};
const diffDays=(a,b)=>Math.round((parseD(a)-parseD(b))/864e5);
const monthOf=s=>s.slice(0,7);
const addMonths=(ym,n)=>{let [y,m]=ym.split('-').map(Number);m+=n;while(m>12){m-=12;y++}while(m<1){m+=12;y--}return y+'-'+pad2(m)};
const daysInMonth=ym=>{const [y,m]=ym.split('-').map(Number);return new Date(y,m,0).getDate()};
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const fmtD=s=>{if(!s)return'';const d=parseD(s);return d.getDate()+' '+MONTHS[d.getMonth()]};
const fmtM=ym=>MONTHS[Number(ym.slice(5,7))-1]+' '+ym.slice(0,4);
const money=n=>{n=Math.round((+n||0)*100)/100;return '<span class="num">'+n.toLocaleString('en-US',{maximumFractionDigits:2})+'</span> ج'};
const plain=n=>Math.round(+n||0).toLocaleString('en-US');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- التصنيفات ---------- */
const CATS={
  food:{n:'أكل وشرب',e:'🍔',c:'#338ced',kw:['اكل','غدا','غداء','عشا','عشاء','فطار','مطعم','طلبات','طلبت','talabat','سوبرماركت','سوبر ماركت','ماركت','خضار','فاكهه','لحمه','فراخ','عيش','بقاله','قهوه','شاي','مشروب','مشروبات','ساقع','حلويات','سندوتش','سندويتش','بيتزا','كشري','فول','بيض','لبن','جبنه','مياه معدنيه','كارفور','هايبر']},
  out:{n:'خروجات',e:'🎉',c:'#e76624',kw:['خروجه','خرجنا','خرجت','سينما','كافيه','كافيه','نادي','فسحه','مول','بولينج','سهره','قعده']},
  trans:{n:'مواصلات',e:'🚕',c:'#00a888',kw:['اوبر','uber','اندرايف','ان درايف','indrive','تاكسي','مواصلات','بنزين','كريم','ديدي','didi','مترو','ميكروباص','توكتوك','باص','سواق','جراج','ركنه']},
  clothes:{n:'هدوم',e:'👕',c:'#d28e05',kw:['هدوم','لبس','جزمه','كوتشي','قميص','بنطلون','فستان','شنطه','جاكيت','تيشيرت','ترينج','شوز','عبايه']},
  home:{n:'البيت',e:'🏠',c:'#e24d8b',kw:['منظفات','تنظيف','مطبخ','ادوات','مفروشات','حاجات البيت','للبيت','صيانه','سباك','كهربائي','نجار']},
  health:{n:'صحة',e:'💊',c:'#0aac23',kw:['دكتور','دوا','دواء','صيدليه','علاج','تحاليل','مستشفي','اشعه','كشف','اسنان']},
  gifts:{n:'هدايا ومناسبات',e:'🎁',c:'#9887ef',kw:['هديه','هدايا','عيد ميلاد','نقطه','مناسبه','عزومه','عيديه','فرح']},
  personal:{n:'شخصي',e:'💈',c:'#eb6263',kw:['حلاق','حلاقه','سجاير','سجائر','عطر','برفان','كوافير','جيم','اشتراك الجيم']},
  rent:{n:'إيجار',e:'🔑',c:'#7d86b3',fixed:1,kw:['ايجار','الشقه']},
  bills:{n:'فواتير البيت',e:'💡',c:'#7d86b3',fixed:1,kw:['كهربا','كهرباء','مايه','ميه','مياه','غاز','نت','انترنت','راوتر']},
  mobile:{n:'موبايل',e:'📱',c:'#7d86b3',fixed:1,kw:['موبايل','رصيد','كارت شحن','فودافون','اورنج','اتصالات']},
  subs:{n:'اشتراكات',e:'🎧',c:'#7d86b3',fixed:1,kw:['اشتراك','انغامي','spotify','سبوتيفاي','icloud','نتفليكس','netflix','شاهد','watch it','يوتيوب']},
  inst:{n:'أقساط',e:'🧾',c:'#7d86b3',fixed:1,kw:['قسط','اقساط','فاليو','valu']},
  debt:{n:'سداد ديون',e:'💳',c:'#7d86b3',fixed:1,kw:[]},
  other:{n:'تانية',e:'📦',c:'#6f7596',kw:[]}
};
const VAR_CATS=['food','out','trans','clothes','home','health','gifts','personal','other'];
const METHODS={instapay:'إنستاباي',cash:'كاش',visa:'فيزا',credit:'كريديت كارد'};
const DEBT_TYPES={credit:'كريديت كارد',overdraft:'حساب جاري مدين',loan:'قرض بنك',installment:'تقسيط',personal:'سلفة من حد'};
const OWNERS={me:'أنا',wife:'مراتي'};
const FREQ={monthly:'كل شهر',quarterly:'كل ٣ شهور تقريبًا',flex:'مش بميعاد ثابت'};

/* ---------- البيانات ---------- */
function blank(){return{v:1,settings:{name:'',pinHash:null,salt:uid()+uid(),webauthnId:null,openingBalance:0,openingDate:today(),expectedPayday:null,cycleDays:30,defaultMethod:'instapay',notif:false,lastNotif:null,lastBackup:null,setupDone:false},tx:[],obligations:[],debts:[],wishes:[],budgets:{}}}
let DB=load();
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.v)return Object.assign(blank(),d,{settings:Object.assign(blank().settings,d.settings)})}catch(e){}return blank()}
/* ---------- تتبع التعديلات (عشان المزامنة تدمج من غير ما يضيع حاجة) ---------- */
const COLS=['tx','obligations','debts','wishes'];
const LOCAL_KEYS=['pinHash','salt','webauthnId','notif','lastNotif','setupDone','lastBackup'];
function sharedSettings(s){const o={...s};LOCAL_KEYS.forEach(k=>delete o[k]);delete o.u;return o}
const stripU=x=>JSON.stringify(Object.assign({},x,{u:undefined}));
function snapshot(){const m={};for(const c of COLS)for(const x of DB[c]||[])m[c+':'+x.id]=stripU(x);m.$settings=JSON.stringify(sharedSettings(DB.settings));m.$budgets=JSON.stringify(DB.budgets||{});return m}
let SNAP=null;
function stamp(){if(!SNAP){SNAP=snapshot();return}const now=Date.now();DB.del=DB.del||{};const seen=new Set();
  for(const c of COLS)for(const x of DB[c]||[]){const k=c+':'+x.id;seen.add(k);if(SNAP[k]!==stripU(x))x.u=now}
  for(const k of Object.keys(SNAP))if(k[0]!=='$'&&!seen.has(k))DB.del[k.slice(k.indexOf(':')+1)]=now;
  if(SNAP.$settings!==JSON.stringify(sharedSettings(DB.settings)))DB.settings.u=now;
  if(SNAP.$budgets!==JSON.stringify(DB.budgets||{}))DB.budgetsU=now;
  SNAP=snapshot()}
function save(){stamp();localStorage.setItem(KEY,JSON.stringify(DB));if(typeof scheduleSync==='function')scheduleSync()}
function mergeDB(L,R){if(!R)return L;const out=Object.assign({},L);const del=Object.assign({},R.del||{});for(const[k,v]of Object.entries(L.del||{}))del[k]=Math.max(del[k]||0,v);
  for(const c of COLS){const m=new Map();for(const x of R[c]||[])m.set(x.id,x);for(const x of L[c]||[]){const y=m.get(x.id);if(!y||(x.u||0)>=(y.u||0))m.set(x.id,x)}out[c]=[...m.values()].filter(x=>!(del[x.id]>=(x.u||0)))}
  const cut=Date.now()-120*864e5;for(const k of Object.keys(del))if(del[k]<cut)delete del[k];out.del=del;
  const ls=L.settings||{},rs=R.settings||{};const sh=(rs.u||0)>(ls.u||0)?sharedSettings(rs):sharedSettings(ls);const loc={};LOCAL_KEYS.forEach(k=>{if(k in ls)loc[k]=ls[k]});
  out.settings=Object.assign(blank().settings,sh,loc,{u:Math.max(ls.u||0,rs.u||0)});
  if((R.budgetsU||0)>(L.budgetsU||0)){out.budgets=R.budgets||{};out.budgetsU=R.budgetsU}
  return out}

/* ---------- تطبيع العربي ---------- */
function digits(s){return String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.').replace(/٬/g,',')}
function norm(s){return digits(String(s).toLowerCase()).replace(/[إأآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[ًٌٍَُِّْـ]/g,'').replace(/[^\p{L}\p{N}.\s]/gu,' ').replace(/\s+/g,' ').trim()}
function has(text,alias){const a=norm(alias);if(!a)return false;const re=new RegExp('(^|\\s)(و|ب|ل|ف|ك)?(ال|لل)?'+a.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(\\s|$)');return re.test(' '+text+' ')}

/* ---------- قراءة الكلام الحر ---------- */
function parseAmount(t){
  t=digits(t).replace(/(\d),(\d{3})/g,'$1$2');
  const n=norm(t);
  let m=n.match(/(\d+(?:\.\d+)?)\s*(الف|الاف|k)(?=\s|$)/);if(m)return parseFloat(m[1])*1000;
  m=n.match(/(\d+(?:\.\d+)?)/);let base=m?parseFloat(m[1]):null;
  if(base==null){if(/(^|\s)الفين(\s|$)/.test(n))return 2000;if(/(^|\s)الف(\s|$)/.test(n))return 1000;}
  if(base!=null&&/الف و/.test(n)&&base<1000)base+=1000;
  return base;
}
function splitEntries(text){
  const parts=digits(text).split(/\n|،|؛|;|\+/).map(s=>s.trim()).filter(Boolean);const out=[];
  for(const p of parts){
    const nums=(p.match(/\d+(\.\d+)?/g)||[]).length;
    if(nums<=1){out.push(p);continue}
    const bits=p.split(/\s+و\s+|\s+و(?=\S)|,/);let cur='';
    for(const b of bits){if(cur&&/\d/.test(cur)&&/\d/.test(b)){out.push(cur.trim());cur=b}else cur+=(cur?' و':'')+b}
    if(cur.trim())out.push(cur.trim());
  }
  return out;
}
function guessMethod(n){if(/انستا|instapay|انستاباي/.test(n))return'instapay';if(/(^|\s)(كاش|نقدي|نقدا|cash)(\s|$)/.test(n))return'cash';if(/(بالكريديت|بالكريدت|ع الكريديت|على الكريديت|علي الكريديت)/.test(n))return'credit';if(/فيزا|visa|ديبت/.test(n))return'visa';return null}
function guessDate(n){if(/اول امبارح/.test(n))return addDays(today(),-2);if(/امبارح|امس/.test(n))return addDays(today(),-1);return null}
function matchDebt(n){
  let best=null,bs=0;const wife=/مراتي|مرتي|زوجتي/.test(n);
  for(const d of DB.debts){let s=0;for(const a of [d.name,...(d.aliases||[])]){if(has(n,a))s=Math.max(s,norm(a).split(' ').length*2)}
    if(!s)continue;if(wife&&d.owner==='wife')s+=3;if(!wife&&d.owner==='me')s+=1;if(s>bs){bs=s;best=d}}
  return best;
}
function matchObl(n){let best=null,bs=0;for(const o of DB.obligations){for(const a of [o.name,...(o.aliases||[])]){if(has(n,a)){const s=norm(a).length;if(s>bs){bs=s;best=o}}}}return best}
function guessCat(n){
  let best='other',bs=0;
  for(const [k,c] of Object.entries(CATS)){for(const w of c.kw){if(has(n,w)){const s=norm(w).length+(c.fixed?0:1);if(s>bs){bs=s;best=k}}}}
  return best;
}
function parseLine(raw){
  const n=norm(raw);const amt=parseAmount(raw);
  const e={id:uid(),d:guessDate(n)||today(),amt:amt||0,note:raw.trim(),method:guessMethod(n)||DB.settings.defaultMethod,kind:'expense',cat:'other'};
  if(/(^|\s)(قبضت|المرتب|مرتب|المرتبات|راتب|الراتب)(\s|$)/.test(n)&&!/(ايجار|فايد)/.test(n)){e.kind='income';e.inc='salary';e.cat='income';return e}
  if(/(مكافا|مكافاه|بونص|bonus|حافز|حوافز|بريمو|شغل جانبي|دخلي|جالي|اتحولي|اتحولتلي|استلمت|قبضت)/.test(n)){e.kind='income';e.inc='extra';e.cat='income';return e}
  const debt=matchDebt(n);
  if(debt&&/(فايد|فوايد|فائد|سداد|سددت|سدد|دفعت|رجعت|حولت|قسط|اديت|ادي)/.test(n)){
    e.kind='debtpay';e.debtId=debt.id;e.cat='debt';
    if(/(فايد|فوايد|فائد)/.test(n))e.payKind='interest';
    else if(/(اصل|من الدين|من الحساب|تخفيض|سددت من)/.test(n))e.payKind='principal';
    else e.payKind=debt.interestDay&&debt.type!=='personal'?'interest':'principal';
    e.forMonth=forMonthDefault(e.d,1);return e;
  }
  const o=matchObl(n);
  if(o){e.oblId=o.id;e.cat=o.cat;if(!amt)e.amt=o.amount;if(!guessMethod(n))e.method=o.method||e.method;e.forMonth=forMonthDefault(e.d,o.dueDay||1);return e}
  e.cat=guessCat(n);return e;
}
function forMonthDefault(d,dueDay){const day=+d.slice(8,10);if(day>=24&&(dueDay||1)<=7)return addMonths(monthOf(d),1);return monthOf(d)}

/* ---------- حسابات ---------- */
const sum=(a,f=x=>x.amt)=>a.reduce((s,x)=>s+(+f(x)||0),0);
function cashOut(t){return t.kind!=='income'&&t.method!=='credit'}
function balance(){const s=DB.settings;let b=+s.openingBalance||0;for(const t of DB.tx){if(t.d<s.openingDate)continue;if(t.kind==='income')b+=t.amt;else if(cashOut(t))b-=t.amt}return b}
function debtBalance(d){let b=+d.principal||0;for(const t of DB.tx){if(t.d<(d.startDate||'0000'))continue;if(t.kind==='debtpay'&&t.debtId===d.id&&t.payKind==='principal')b-=t.amt;if(t.kind==='expense'&&t.method==='credit'&&t.cardId===d.id)b+=t.amt}return Math.max(0,b)}
function reserved(){return sum((DB.wishes||[]).filter(w=>w.status!=='bought'),w=>+w.saved||0)}
function salaries(){return DB.tx.filter(t=>t.kind==='income'&&t.inc==='salary').sort((a,b)=>a.d.localeCompare(b.d))}
function periods(){
  const sal=salaries();const out=[];
  if(!sal.length)return[{start:DB.settings.openingDate,end:null,salary:null,current:true}];
  if(DB.settings.openingDate<sal[0].d)out.push({start:DB.settings.openingDate,end:addDays(sal[0].d,-1),salary:null,pre:true});
  sal.forEach((s,i)=>out.push({start:s.d,end:sal[i+1]?addDays(sal[i+1].d,-1):null,salary:s,current:!sal[i+1]}));
  // لو أكتر من مرتب في نفس اليوم
  return out.filter((p,i,a)=>!(a[i+1]&&a[i+1].start===p.start));
}
function inPeriod(t,p){return t.d>=p.start&&(!p.end||t.d<=p.end)}
function periodStats(p){
  const tx=DB.tx.filter(t=>inPeriod(t,p));const end=p.end||today();
  const days=Math.max(1,diffDays(end,p.start)+1);
  const exp=tx.filter(t=>t.kind!=='income');
  const byCat={};for(const t of exp){byCat[t.cat]=(byCat[t.cat]||0)+t.amt}
  const variable=sum(exp.filter(t=>VAR_CATS.includes(t.cat)));
  const salary=sum(tx.filter(t=>t.kind==='income'&&t.inc==='salary'));
  const extra=sum(tx.filter(t=>t.kind==='income'&&t.inc!=='salary'));
  return{tx,days,spent:sum(exp),variable,byCat,salary,extra,interest:sum(exp.filter(t=>t.payKind==='interest')),principal:sum(exp.filter(t=>t.payKind==='principal'))};
}
function expectedPayday(){
  const s=DB.settings;const sal=salaries();const last=sal[sal.length-1];
  if(s.expectedPayday&&(!last||s.expectedPayday>last.d))return s.expectedPayday;
  if(last)return addDays(last.d,s.cycleDays||30);return null;
}
function avgDaily(){
  const ps=periods();const cur=ps[ps.length-1];const st=periodStats(cur);
  if(st.days>=5&&st.variable>0)return st.variable/st.days;
  const prev=ps.length>1?periodStats(ps[ps.length-2]):null;
  if(prev&&prev.variable>0)return prev.variable/prev.days;
  const b=sum(VAR_CATS.map(k=>({amt:DB.budgets[k]||0})));if(b)return b/30;
  return null; // لسه بدري نحكم
}

/* ---------- الالتزامات والمواعيد ---------- */
function oblStatus(o,ref=today()){
  const ym=monthOf(ref);
  if(o.endMonth&&ym>o.endMonth)return{st:'done',label:'خلص 🎉',cls:'paid'};
  if(o.startMonth&&ym<o.startMonth)return{st:'future',label:'يبدأ '+fmtM(o.startMonth),cls:'mute'};
  const pays=DB.tx.filter(t=>t.oblId===o.id).sort((a,b)=>b.d.localeCompare(a.d));
  if(o.freq==='flex'){const m=pays.filter(t=>monthOf(t.d)===ym);return{st:'flex',label:m.length?('دفعت '+m.length+' مرة الشهر ده'):'مفيش دفع الشهر ده',cls:m.length?'paid':'mute',paidAmt:sum(m)}}
  if(o.freq==='quarterly'){
    const last=pays[0];if(!last&&!o.nextDue)return{st:'unknown',label:'سجّل أول شحنة',cls:'mute'};const due=last?addDays(last.d,o.everyDays||90):o.nextDue;
    const dl=diffDays(due,ref);
    if(dl>7)return{st:'paid',label:'آخر مرة '+fmtD(last?last.d:due),cls:'paid',due};
    if(dl>=0)return{st:'soon',label:'غالبًا هتحتاج تشحن خلال '+dl+' يوم',cls:'soon',due,days:dl};
    return{st:'late',label:'عدّى '+(-dl)+' يوم على الميعاد المتوقع',cls:'due',due,days:-dl};
  }
  const paid=pays.filter(t=>(t.forMonth||monthOf(t.d))===ym);
  if(paid.length)return{st:'paid',label:'اتسدد ✓',cls:'paid',paidAmt:sum(paid)};
  if(o.autoPay)return{st:'auto',label:'بيتخصم أوتوماتيك يوم '+(o.dueDay||1),cls:'mute'};
  const dd=Math.min(o.dueDay||1,daysInMonth(ym));const due=ym+'-'+pad2(dd);
  const ge=Math.min(o.graceDay||dd,daysInMonth(ym));const grace=ym+'-'+pad2(ge);
  if(grace<DB.settings.openingDate)return{st:'pre',label:'الجاي '+fmtD(addMonths(ym,1)+'-'+pad2(o.dueDay||1)),cls:'mute'};
  const d1=diffDays(due,ref),d2=diffDays(grace,ref);
  if(d1>0)return{st:'soon',label:'باقي '+d1+' يوم',cls:'soon',due,days:d1};
  if(d2>=0)return{st:'due',label:d2===0?'آخر يوم النهارده':'مستحق — آخر ميعاد '+fmtD(grace),cls:'due',due};
  return{st:'late',label:'متأخر '+(-d2)+' يوم',cls:'late',due,days:-d2};
}
function debtStatus(d,ref=today()){
  if(!d.interestDay)return null;const ym=monthOf(ref);
  const paid=DB.tx.filter(t=>t.debtId===d.id&&t.payKind==='interest'&&(t.forMonth||monthOf(t.d))===ym);
  if(paid.length)return{st:'paid',label:'الفايدة اتدفعت ✓',cls:'paid',paidAmt:sum(paid)};
  const due=ym+'-'+pad2(Math.min(d.interestDay,daysInMonth(ym)));if(due<DB.settings.openingDate)return{st:'pre',label:'الفايدة الجاية '+fmtD(addMonths(ym,1)+'-'+pad2(d.interestDay)),cls:'mute'};const dl=diffDays(due,ref);
  if(dl>0)return{st:'soon',label:'الفايدة بعد '+dl+' يوم',cls:'soon',due};
  if(dl===0)return{st:'due',label:'الفايدة النهارده',cls:'due',due};
  return{st:'late',label:'الفايدة متأخرة '+(-dl)+' يوم',cls:'late',due,days:-dl};
}
function deadlineInfo(d){if(!d.deadline)return null;const dl=diffDays(d.deadline,today());return dl<0?{cls:'late',label:'عدّى ميعاده بـ '+(-dl)+' يوم'}:{cls:dl<=21?'due':'soon',label:'لازم يتسدد خلال '+dl+' يوم'}}
function allReminders(){
  const r=[];
  for(const o of DB.obligations){const s=oblStatus(o);if(['late','due','soon'].includes(s.st)&&(s.st!=='soon'||(s.days??99)<=5))r.push({who:o.name,e:CATS[o.cat]?.e||'📅',s,amt:o.amount,type:'obl',id:o.id});
    if(o.alertDate&&diffDays(o.alertDate,today())<=60)r.push({who:o.name,e:'⏰',s:{st:'soon',cls:'due',label:o.alertNote||('افتكر: '+fmtD(o.alertDate))},type:'obl',id:o.id});}
  for(const d of DB.debts){if(debtBalance(d)<=0)continue;const s=debtStatus(d);if(s&&!['paid','pre'].includes(s.st)&&(s.st!=='soon'||diffDays(s.due,today())<=5))r.push({who:'فايدة '+d.name,e:'💳',s,amt:d.interestEst,type:'debt',id:d.id});
    const dl=deadlineInfo(d);if(dl&&dl.cls!=='soon')r.push({who:d.name,e:'🤝',s:{st:dl.cls==='late'?'late':'due',cls:dl.cls,label:dl.label},amt:debtBalance(d),type:'debt',id:d.id});}
  const order={late:0,due:1,soon:2};return r.sort((a,b)=>order[a.s.st]-order[b.s.st]);
}
/* اشتراكات بتتخصم أوتوماتيك: نسجلها لوحدها لما ميعادها يعدي */
function runAutoPay(){
  let changed=false;const t=today();
  for(const o of DB.obligations){if(!o.autoPay)continue;const ym=monthOf(t);
    if(o.endMonth&&ym>o.endMonth)continue;const due=ym+'-'+pad2(Math.min(o.dueDay||1,daysInMonth(ym)));
    if(t<due||due<DB.settings.openingDate)continue;
    if(DB.tx.some(x=>x.oblId===o.id&&(x.forMonth||monthOf(x.d))===ym)||(DB.del||{})['auto-'+o.id+'-'+ym])continue;
    DB.tx.push({id:'auto-'+o.id+'-'+ym,d:due,amt:+o.amount,kind:'expense',cat:o.cat,method:o.method,cardId:o.method==='credit'?(o.cardId||defaultCard()):undefined,oblId:o.id,forMonth:ym,note:o.name+' (اتسجل أوتوماتيك)',auto:true});changed=true}
  if(changed)save();
}
function defaultCard(){const c=DB.debts.find(d=>d.type==='credit'&&d.owner==='me')||DB.debts.find(d=>d.type==='credit');return c?c.id:undefined}

/* ---------- المستشار ---------- */
function advisor(){
  const A=[];const ps=periods();const cur=ps[ps.length-1];const st=periodStats(cur);const prev=ps.length>1?periodStats(ps[ps.length-2]):null;
  const bal=balance()-reserved();const daily=avgDaily()||0;const pay=expectedPayday();const nm=DB.settings.name||'يا صاحبي';
  const late=allReminders().filter(r=>r.s.st==='late');
  if(late.length)A.push({k:'bad',e:'🚨',t:`<b>${esc(late[0].who)}</b> ${esc(late[0].s.label)}. ده يتدفع الأول قبل أي مصروف تاني، الغرامات والفوايد مش بتستنى حد.`+(late.length>1?` وعندك كمان ${late.length-1} حاجة متأخرة.`:'')});
  if(pay){const left=diffDays(pay,today());const runway=daily>0?Math.floor(Math.max(bal,0)/daily):null;
    if(left<0)A.push({k:'bad',e:'⏳',t:`المرتب متأخر <b>${-left} يوم</b>. ${runway!=null?`بمعدل صرفك (${plain(daily)} ج في اليوم) الفلوس اللي معاك تكفي <b>${runway} يوم</b>.`:''} اقفل على الضروري بس لحد ما ييجي.`});
    else if(runway!=null&&runway<left)A.push({k:'warn',e:'✋',t:`تمسك إيدك هنا: فاضل ${left} يوم على المرتب والفلوس على المعدل ده تكفي ${runway} يوم بس. لازم تنزل لـ <b>${plain(Math.max(bal,0)/Math.max(left,1))} ج في اليوم</b>.`});
  }
  const elapsed=pay&&cur.start?Math.min(1,st.days/Math.max(1,diffDays(pay,cur.start))):st.days/30;
  for(const k of VAR_CATS){const b=DB.budgets[k];const s=st.byCat[k]||0;if(!b||!s)continue;const r=s/b;
    if(r>1)A.push({k:'bad',e:CATS[k].e,t:`عدّيت ميزانية <b>${CATS[k].n}</b> بـ ${plain(s-b)} ج. من هنا لحد المرتب البند ده مقفول.`});
    else if(r>elapsed+0.2&&r>0.5)A.push({k:'warn',e:CATS[k].e,t:`تمسك إيدك في <b>${CATS[k].n}</b>: صرفت ${Math.round(r*100)}% من الميزانية وإحنا لسه في ${Math.round(elapsed*100)}% من الدورة.`});}
  const tr=st.byCat.trans||0;if(tr>0&&st.variable>0&&tr/st.variable>0.25)A.push({k:'warn',e:'🚕',t:`أوبر وإن درايف واخدين ${Math.round(tr/st.variable*100)}% من مصروفك المتغير (${plain(tr)} ج). جمّع مشاويرك أو شوف بديل في المشاوير المتكررة.`});
  const rev=DB.obligations.filter(o=>o.review&&(!o.endMonth||monthOf(today())<=o.endMonth));if(rev.length){const tot=sum(rev,o=>o.amount);A.push({k:'info',e:'🎧',t:`عندك ${rev.length} اشتراكات بـ <b>${plain(tot)} ج في الشهر</b> (${rev.map(o=>esc(o.name)).join('، ')}) كاتب إنها محتاجة مراجعة. يعني ${plain(tot*12)} ج في السنة على كريديت عليه فايدة. الغي اللي مش بتفتحه كل أسبوع.`})}
  const debts=DB.debts.filter(d=>debtBalance(d)>0);
  const urgent=debts.filter(d=>d.deadline).sort((a,b)=>a.deadline.localeCompare(b.deadline))[0];
  if(urgent){const dl=diffDays(urgent.deadline,today());A.push({k:dl<30?'warn':'info',e:'🤝',t:`<b>${esc(urgent.name)}</b> (${plain(debtBalance(urgent))} ج) ميعاده بعد ${dl} يوم. لو قسمته على ${Math.max(1,Math.ceil(dl/30))} مرتب يبقى ${plain(debtBalance(urgent)/Math.max(1,Math.ceil(dl/30)))} ج كل مرة.`})}
  const intr=debts.filter(d=>d.interestDay);if(intr.length){A.push({k:'info',e:'💳',t:`الفوايد الشهرية على ${intr.map(d=>esc(d.name)).join(' و')} هي أغلى فلوس بتدفعها. أي دخل إضافي يروح يخفّض الأصل في أغلى واحد فيهم، مش في المصروف.`})}
  if(st.extra>0)A.push({k:'good',e:'💰',t:`دخلك ${plain(st.extra)} ج إضافي الدورة دي. متحسبهوش من المصروف؛ حطه في دين أو سيبه احتياطي.`});
  if(prev){for(const k of VAR_CATS){const a=st.byCat[k]||0,b=prev.byCat[k]||0;if(cur.end===null&&b>200&&a<b*0.7&&st.days>=prev.days*0.8)A.push({k:'good',e:'👏',t:`عاش! ${CATS[k].n} نازل عن الدورة اللي فاتت (${plain(a)} مقابل ${plain(b)} ج).`})}}
  if(!A.length)A.push({k:'good',e:'😎',t:`لحد دلوقتي ماشي كويس يا ${esc(nm)}. سجّل مصاريفك كل يوم بالليل عشان أقدر أنصحك صح.`});
  return A;
}
function suggestBudgets(){
  const ps=periods().filter(p=>p.end);const last=ps.slice(-3).map(periodStats);const out={};
  for(const k of VAR_CATS){if(last.length){const avg=sum(last,s=>(s.byCat[k]||0)*30/s.days)/last.length;out[k]=Math.round(avg*0.9/50)*50}else out[k]=DB.budgets[k]||0}
  return out;
}

/* ---------- الواجهة ---------- */
let TAB='home';let statsSeg='review';let debtSeg='debts';
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2200)}
function openSheet(html,onMount){$('#sheetBody').innerHTML=html;$('#sheet').classList.remove('hidden');onMount&&onMount($('#sheetBody'))}
function closeSheet(){$('#sheet').classList.add('hidden');$('#sheetBody').innerHTML=''}
document.addEventListener('click',e=>{if(e.target.classList.contains('sheet-bg'))closeSheet()});
document.querySelectorAll('.tabbar button').forEach(b=>b.onclick=()=>{if(b.dataset.tab==='add')return openAdd();TAB=b.dataset.tab;render()});
function render(){runAutoPay();document.querySelectorAll('.tabbar button').forEach(b=>b.classList.toggle('on',b.dataset.tab===TAB));
  const v=$('#view');v.innerHTML=({home:viewHome,bills:viewBills,debts:viewDebts,stats:viewStats,tx:viewTx,settings:viewSettings,wish:viewWish}[TAB])();window.scrollTo(0,0);bindView(v)}
function txIcon(t){if(t.kind==='income')return{e:t.inc==='salary'?'💵':'✨',c:'#2fbf71'};return{e:CATS[t.cat]?.e||'📦',c:CATS[t.cat]?.c||'#6f7596'}}
function txTitle(t){if(t.kind==='debtpay'){const d=DB.debts.find(x=>x.id===t.debtId);return(t.payKind==='interest'?'فايدة ':'سداد ')+(d?d.name:'دين')}if(t.oblId){const o=DB.obligations.find(x=>x.id===t.oblId);if(o)return o.name}if(t.kind==='income')return t.inc==='salary'?'المرتب':(t.inc==='loan'?'فلوس سلفة':'دخل إضافي');return CATS[t.cat]?.n||'مصروف'}
function txRow(t){const i=txIcon(t);return`<div class="it" data-tx="${t.id}"><div class="ic" style="background:${i.c}26">${i.e}</div><div class="mid"><div class="t">${esc(txTitle(t))}</div><div class="s">${fmtD(t.d)} · ${METHODS[t.method]||''}${t.note&&t.note!==txTitle(t)?' · '+esc(t.note):''}</div></div><div class="amt ${t.kind==='income'?'down':''}">${t.kind==='income'?'+':''}${money(t.amt)}</div></div>`}

function viewHome(){
  const s=DB.settings;const bal=balance()-reserved();const ps=periods();const cur=ps[ps.length-1];const st=periodStats(cur);
  const pay=expectedPayday();const daily=avgDaily()||0;const runway=daily>0?Math.floor(Math.max(bal,0)/daily):null;
  const since=cur.salary?diffDays(today(),cur.salary.d):null;const left=pay?diffDays(pay,today()):null;
  let banner='';
  if(left!=null&&left<0)banner=`<div class="banner bad">⏳<div>المرتب متأخر <b>${-left} يوم</b>${runway!=null?` — فلوسك تكفي <b>${runway} يوم</b> بمعدل ${plain(daily)} ج في اليوم`:''}. <button class="btn ghost" data-act="payday">غيّر الميعاد المتوقع</button></div></div>`;
  const rem=allReminders();const recent=[...DB.tx].sort((a,b)=>b.d.localeCompare(a.d)||0).slice(0,6);
  const adv=advisor()[0];
  return`<div class="top"><div><div class="sub">أهلًا${s.name?' يا '+esc(s.name):''} 👋 ${syncDot()}</div><h1>حصّالة</h1></div><button class="iconbtn" data-go="settings">⚙️</button></div>
  ${banner}${!DB.debts.length&&!DB.obligations.length?vaultCard():''}
  <div class="hero g1"><div style="opacity:.85;font-weight:600">الفلوس المتاحة معاك</div><div class="big">${money(bal)}</div>${reserved()?`<div style="position:relative;z-index:1;margin-top:6px;background:#ffffff1f;border-radius:14px;padding:8px 12px;font-size:13.5px">${DB.wishes.filter(w=>w.status!=='bought'&&+w.saved).map(w=>`🐷 <b>${money(w.saved)}</b> متحوّشين عشان تشتري <b>${esc(w.name)}</b>`).join('<br>')}<div style="opacity:.8;font-size:12px;margin-top:2px">مفصولين عن الفلوس المتاحة</div></div>`:''}
  <div class="row">${since!=null?`<span class="pill">${since} يوم من آخر مرتب</span>`:'<span class="pill">لسه مسجلتش مرتب</span>'}
  ${left!=null&&left>=0?`<span class="pill">المرتب بعد ${left} يوم</span>`:''}${runway!=null?`<span class="pill">تكفي ~${runway} يوم</span>`:''}</div></div>
  <div class="grid2"><div class="mini g2"><div class="l">صرفت من آخر مرتب</div><div class="v">${money(st.spent)}</div></div>
  <div class="mini g3"><div class="l">المتوسط اليومي</div><div class="v">${daily?money(Math.round(daily)):'<span style="font-size:14px">بعد كام يوم تسجيل</span>'}</div></div></div>
  ${adv?`<div class="advice ${adv.k}"><div class="e">${adv.e}</div><div>${adv.t}<div><button class="btn ghost" data-go="stats">المستشار ←</button></div></div></div>`:''}
  <h2>محتاج انتباهك <button class="btn ghost" data-go="bills">كل الالتزامات</button></h2>
  <div class="card list">${rem.length?rem.slice(0,5).map(r=>`<div class="it" data-pay="${r.type}:${r.id}"><div class="ic" style="background:#ffffff10">${r.e}</div><div class="mid"><div class="t">${esc(r.who)}</div><div class="s">${r.amt?money(r.amt):''}</div></div><span class="tag ${r.s.cls}">${esc(r.s.label)}</span></div>`).join(''):'<div class="empty">مفيش حاجة متأخرة أو قريبة 👌</div>'}</div>
  <h2>🎁 نفسي أشتري <button class="btn ghost" data-go="wish">الـ Wish List</button></h2>
  <div class="card list">${(DB.wishes||[]).filter(w=>w.status!=='bought').sort(wishSort).slice(0,3).map(wishRow).join('')||'<div class="empty">ضيف الحاجات اللي نفسك تشتريها<br><button class="btn small" data-act="addWish" style="margin-top:10px">＋ ضيف حاجة</button></div>'}</div>
  <h2>آخر العمليات <button class="btn ghost" data-go="tx">الكل</button></h2>
  <div class="card list">${recent.length?recent.map(txRow).join(''):'<div class="empty">لسه مسجلتش حاجة. دوس ＋ تحت.</div>'}</div>`;
}

function viewBills(){
  const groups=[['شهرية',o=>o.freq==='monthly'&&o.cat!=='subs'],['اشتراكات',o=>o.cat==='subs'],['بالشحن / من غير ميعاد ثابت',o=>o.freq!=='monthly'&&o.cat!=='subs']];
  const monthly=DB.obligations.filter(o=>o.freq!=='flex'&&oblStatus(o).st!=='done');
  const tot=sum(monthly,o=>o.freq==='quarterly'?o.amount/3:o.amount);
  const paid=DB.obligations.filter(o=>['paid'].includes(oblStatus(o).st)&&o.freq==='monthly').length;
  const intr=DB.debts.filter(d=>d.interestDay&&debtBalance(d)>0);
  return`<div class="top"><div><h1>الالتزامات</h1><div class="sub">${fmtM(monthOf(today()))}</div></div><button class="iconbtn" data-act="addObl">＋</button></div>
  <div class="grid2"><div class="mini g4"><div class="l">التزامات الشهر (تقريبًا)</div><div class="v">${money(Math.round(tot))}</div></div><div class="mini g3"><div class="l">اتسدد الشهر ده</div><div class="v"><span class="num">${paid}/${DB.obligations.filter(o=>o.freq==='monthly'&&oblStatus(o).st!=='done').length}</span></div></div></div>
  ${groups.map(([t,f])=>{const l=DB.obligations.filter(f);if(!l.length)return'';return`<h2>${t}</h2><div class="card list">${l.map(o=>{const s=oblStatus(o);return`<div class="it" data-obl="${o.id}"><div class="ic" style="background:${CATS[o.cat]?.c||'#555'}30">${CATS[o.cat]?.e||'📅'}</div><div class="mid"><div class="t">${esc(o.name)}${o.review?' 🔍':''}</div><div class="s">${o.variable?'حوالي ':''}${money(o.amount)} · ${o.freq==='monthly'?'يوم '+(o.dueDay||1)+(o.graceDay&&o.graceDay!==o.dueDay?'–'+o.graceDay:''):FREQ[o.freq]} · ${METHODS[o.method]||''}${o.endMonth?' · آخره '+fmtM(o.endMonth):''}</div></div><span class="tag ${s.cls}">${esc(s.label)}</span></div>`}).join('')}</div>`}).join('')}
  ${intr.length?`<h2>فوايد الديون الشهرية</h2><div class="card list">${intr.map(d=>{const s=debtStatus(d);return`<div class="it" data-debt="${d.id}"><div class="ic" style="background:#ffffff10">💳</div><div class="mid"><div class="t">فايدة ${esc(d.name)}</div><div class="s">${d.interestEst?'حوالي '+money(d.interestEst)+' · ':''}يوم ${d.interestDay}</div></div><span class="tag ${s.cls}">${esc(s.label)}</span></div>`}).join('')}</div>`:''}
  ${DB.obligations.length?'':'<div class="card empty">مفيش التزامات لسه<br><button class="btn small" data-act="code" style="margin-top:10px">📋 الصق كود البيانات</button></div>'}
  ${preItems().length?`<button class="btn" data-act="prePaid" style="margin:4px 0 10px;background:var(--g3)">✓ دفعت التزامات ${fmtM(monthOf(today()))} قبل ما أبدأ التطبيق</button>`:''}
  <button class="btn sec" data-act="addObl" style="margin-top:8px">＋ ضيف التزام جديد</button>
  <button class="btn sec" data-act="ics" style="margin-top:10px">📅 ضيف المواعيد لتقويم الآيفون (تنبيهات)</button>`;
}

function viewDebts(){
  const ds=DB.debts;const tot=sum(ds,debtBalance);const orig=sum(ds,d=>+d.principal||0);
  const plan=debtPlan();
  return`<div class="top"><div><h1>الديون</h1><div class="sub">${ds.filter(d=>debtBalance(d)>0).length} ديون مفتوحة</div></div><button class="iconbtn" data-act="addDebt">＋</button></div>
  <div class="hero g6"><div style="opacity:.85;font-weight:600">إجمالي الديون</div><div class="big">${money(tot)}</div><div class="row"><span class="pill">اتسدد من الأصل ${money(Math.max(0,orig-tot))}</span><span class="pill">فوايد اتدفعت ${money(sum(DB.tx.filter(t=>t.payKind==='interest')))}</span></div></div>
  <div class="seg"><button data-seg="debts" class="${debtSeg==='debts'?'on':''}">الديون</button><button data-seg="plan" class="${debtSeg==='plan'?'on':''}">خطة السداد</button></div>
  ${debtSeg==='debts'?ds.map(d=>{const b=debtBalance(d);const p=d.principal?Math.min(100,(1-b/d.principal)*100):0;const s=debtStatus(d);const dl=deadlineInfo(d);
    return`<div class="card" data-debt="${d.id}"><div class="row" style="align-items:flex-start"><div><h3>${esc(d.name)}</h3><div class="sub">${DEBT_TYPES[d.type]||''}${d.owner&&d.type==='credit'?' · '+OWNERS[d.owner]:''}${d.rate?' · فايدة ~'+d.rate+'% في الشهر':(d.interestDay?'':' · من غير فايدة')}</div></div><div style="text-align:left;flex:none"><div style="font-weight:800;font-size:18px">${money(b)}</div>${b<=0?'<span class="tag paid">خلص 🎉</span>':''}</div></div>
    <div class="bar"><i style="width:${p}%;background:var(--good)"></i></div>
    <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px;justify-content:flex-start">${s&&b>0?`<span class="tag ${s.cls}" style="flex:none">${esc(s.label)}</span>`:''}${dl&&b>0?`<span class="tag ${dl.cls}" style="flex:none">${esc(dl.label)}</span>`:''}${d.onSalary&&b>0?'<span class="tag due" style="flex:none">يتسدد من أول مرتب</span>':''}</div>
    ${d.note?`<div class="sub" style="margin-top:6px">${esc(d.note)}</div>`:''}</div>`}).join('')||'<div class="empty">مفيش ديون متسجلة<br><button class="btn small" data-act="code" style="margin-top:10px">📋 الصق كود البيانات</button></div>'
  :`<div class="card"><h3>الترتيب المقترح</h3><div class="sub" style="margin-bottom:8px">اللي ليه ميعاد قريب الأول (عشان العلاقات والوعد)، بعدين الأغلى فايدة، وآخر حاجة اللي من غير فايدة ومن غير ميعاد.</div><div class="list">${plan.map((d,i)=>`<div class="it"><div class="ic g${(i%6)+1}" style="color:#fff;font-weight:800">${i+1}</div><div class="mid"><div class="t">${esc(d.name)}</div><div class="s">${esc(d.why)}</div></div><div class="amt">${money(debtBalance(d))}</div></div>`).join('')}</div></div>
  <div class="card"><h3>احسب خطتك</h3><label class="f"><span>هتقدر تحط كام في الديون كل مرتب (فوق الفوايد)؟</span><input id="planAmt" inputmode="decimal" placeholder="مثلًا 5000" value="${DB.settings.planAmt||''}"></label><div id="planOut"></div></div>`}
  <button class="btn sec" data-act="addDebt" style="margin-top:6px">＋ ضيف دين جديد</button>`;
}
function debtPlan(){
  const ds=DB.debts.filter(d=>debtBalance(d)>0);const rank=d=>d.deadline?0:d.onSalary?1:d.interestDay?2-(+d.rate||0)/100:d.type==='installment'?5:6;
  return ds.map(d=>({...d,why:d.deadline?'ميعاده '+fmtD(d.deadline):d.onSalary?'وعدت تسدده من أول مرتب':d.interestDay?('فايدة شهرية'+(d.rate?' حوالي '+d.rate+'%':'')+(d.interestEst?' (~'+plain(d.interestEst)+' ج في الشهر)':'')):'من غير فايدة — تتسدد لما تتجمع فلوس'})).sort((a,b)=>rank(a)-rank(b)||(a.deadline||'').localeCompare(b.deadline||'')||debtBalance(a)-debtBalance(b));
}
function simulatePlan(perSalary){
  const list=debtPlan().map(d=>({name:d.name,b:debtBalance(d)}));const out=[];let n=0;
  while(list.some(d=>d.b>0)&&n<120){n++;let m=perSalary;for(const d of list){if(d.b<=0)continue;const p=Math.min(m,d.b);d.b-=p;m-=p;if(d.b<=0)out.push({name:d.name,n});if(m<=0)break}}
  return out;
}

function viewStats(){
  const ps=periods();const cur=ps[ps.length-1];const st=periodStats(cur);const prev=ps.length>1?periodStats(ps[ps.length-2]):null;
  let body='';
  if(statsSeg==='advisor'){
    const sug=suggestBudgets();
    body=`${advisor().map(a=>`<div class="advice ${a.k}"><div class="e">${a.e}</div><div>${a.t}</div></div>`).join('')}
    <h2>الميزانية المقترحة للمرتب الجاي</h2><div class="card"><div class="sub" style="margin-bottom:10px">${periods().some(p=>p.end)?'محسوبة من متوسط آخر دورات ناقص ١٠٪. غيّر أي رقم مش عاجبك واحفظ.':'لسه مفيش دورة كاملة. حط أرقام مبدئية وأنا هعدلها لما يبقى عندنا بيانات.'}</div>
    ${VAR_CATS.map(k=>`<label class="f row" style="margin-bottom:8px;display:flex"><span style="flex:1.3;margin:0">${CATS[k].e} ${CATS[k].n}</span><input data-bud="${k}" inputmode="decimal" value="${DB.budgets[k]||''}" placeholder="${sug[k]?'مقترح '+sug[k]:'0'}"></label>`).join('')}
    <button class="btn" data-act="saveBud">احفظ الميزانية</button> <button class="btn ghost" data-act="useSug">استخدم المقترح</button></div>`;
  }else if(statsSeg==='review'){
    const cats=Object.keys(CATS).filter(k=>(st.byCat[k]||0)>0||(prev&&(prev.byCat[k]||0)>0));
    body=`<div class="card"><h3>الدورة دي: من ${fmtD(cur.start)} (${st.days} يوم)</h3>
    <div class="kv"><span>المرتب</span><span>${money(st.salary)}</span></div><div class="kv"><span>دخل إضافي (برا التحليل)</span><span>${money(st.extra)}</span></div>
    <div class="kv"><span>المصروف كله</span><span>${money(st.spent)}</span></div><div class="kv"><span>منه متغير</span><span>${money(st.variable)}</span></div><div class="kv"><span>فوايد ديون</span><span>${money(st.interest)}</span></div>
    ${st.salary?`<div class="kv"><span>صرفت من المرتب</span><span><b>${Math.round(st.spent/st.salary*100)}%</b></span></div>`:''}</div>
    <h2>بالتصنيف</h2><div class="card">${donut(st.byCat)}</div>
    ${prev?`<h2>مقارنة بالمرتب اللي فات</h2><div class="card">${compareBars(st.byCat,prev.byCat,st.days,prev.days)}<table class="t" style="margin-top:10px"><tr><th>البند</th><th>اللي فات</th><th>دلوقتي</th><th></th></tr>${cats.map(k=>{const a=st.byCat[k]||0,b=prev.byCat[k]||0;const d=a-b;return`<tr><td>${CATS[k].e} ${CATS[k].n}</td><td>${plain(b)}</td><td>${plain(a)}</td><td class="${d>0?'up':'down'}">${d===0?'—':(d>0?'▲ ':'▼ ')+plain(Math.abs(d))}</td></tr>`}).join('')}</table>${cur.end===null?'<div class="sub" style="margin-top:8px">الدورة الحالية لسه مخلصتش، فالمقارنة هتتغير.</div>':''}</div>`:'<div class="card empty">المقارنة هتظهر بعد ما تسجل مرتبين.</div>'}
    <h2>الصرف اليومي</h2><div class="card">${dailyBars(cur)}</div>`;
  }else{
    const rows=ps.slice(-6).map(p=>({p,s:periodStats(p)}));
    body=`<div class="card">${periodBars(rows)}</div><div class="card"><table class="t"><tr><th>الدورة</th><th>المرتب</th><th>المصروف</th><th>الفرق</th></tr>${rows.map(({p,s})=>`<tr><td>${fmtD(p.start)}</td><td>${plain(s.salary)}</td><td>${plain(s.spent)}</td><td class="${s.salary-s.spent<0?'up':'down'}">${plain(s.salary-s.spent)}</td></tr>`).join('')}</table></div>`;
  }
  return`<div class="top"><div><h1>التحليل</h1><div class="sub">من مرتب لمرتب</div></div><button class="iconbtn" data-go="tx">🧾</button></div>
  <div class="seg"><button data-sseg="review" class="${statsSeg==='review'?'on':''}">مراجعة المرتب</button><button data-sseg="advisor" class="${statsSeg==='advisor'?'on':''}">المستشار</button><button data-sseg="history" class="${statsSeg==='history'?'on':''}">الدورات</button></div>${body}`;
}

/* ---------- الرسوم ---------- */
function donut(byCat){
  const items=Object.entries(byCat).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);const tot=sum(items,x=>x[1]);
  if(!tot)return'<div class="empty">لسه مفيش مصاريف الدورة دي</div>';
  const R=70,r=48,cx=90,cy=90;let a0=-Math.PI/2;let paths='';
  const pal=['#338ced','#e76624','#00a888','#d28e05','#e24d8b','#0aac23','#9887ef','#eb6263'];
  const top=items.slice(0,7);const rest=items.slice(7);if(rest.length)top.push(['__other',sum(rest,x=>x[1])]);
  const color=(k,i)=>CATS[k]&&!CATS[k].fixed?CATS[k].c:(k==='__other'?'#6f7596':pal[i%8]);
  top.forEach(([k,v],i)=>{const a1=a0+v/tot*Math.PI*2-0.02;const big=a1-a0>Math.PI?1:0;const p=(a,rad)=>[cx+rad*Math.cos(a),cy+rad*Math.sin(a)];const[x0,y0]=p(a0,R),[x1,y1]=p(a1,R),[x2,y2]=p(a1,r),[x3,y3]=p(a0,r);
    const nm=k==='__other'?'تانية':CATS[k]?.n||k;paths+=`<path d="M${x0},${y0}A${R},${R} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${r},${r} 0 ${big} 0 ${x3},${y3}Z" fill="${color(k,i)}" data-tip="${nm}: ${plain(v)} ج (${Math.round(v/tot*100)}%)"/>`;a0=a1+0.02});
  return`<svg class="chart" viewBox="0 0 180 180" style="max-width:220px;margin:0 auto">${paths}<text x="90" y="86" text-anchor="middle" fill="#9aa0bd" font-size="11">الإجمالي</text><text x="90" y="104" text-anchor="middle" fill="#f1f2f8" font-size="17" font-weight="800">${plain(tot)}</text></svg>
  <div class="legend">${top.map(([k,v],i)=>`<span><i style="background:${color(k,i)}"></i>${k==='__other'?'تانية':CATS[k]?.n} <b class="num">${plain(v)}</b></span>`).join('')}</div>`;
}
function compareBars(a,b,da,db){
  const keys=VAR_CATS.filter(k=>(a[k]||0)+(b[k]||0)>0);if(!keys.length)return'<div class="empty">مفيش مصاريف متغيرة للمقارنة</div>';
  const mx=Math.max(...keys.map(k=>Math.max(a[k]||0,b[k]||0)));const W=320,rowH=34,lab=88;
  return`<svg class="chart" viewBox="0 0 ${W} ${keys.length*rowH+4}">${keys.map((k,i)=>{const y=i*rowH;const wa=(a[k]||0)/mx*(W-lab-50),wb=(b[k]||0)/mx*(W-lab-50);
  return`<text x="${W}" y="${y+17}" text-anchor="end" fill="#9aa0bd" font-size="11.5">${CATS[k].n}</text>
  <rect x="${W-lab-wb}" y="${y+4}" width="${Math.max(wb,2)}" height="10" rx="4" fill="#4a5078" data-tip="${CATS[k].n} — اللي فات: ${plain(b[k]||0)} ج"/>
  <rect x="${W-lab-wa}" y="${y+16}" width="${Math.max(wa,2)}" height="10" rx="4" fill="${CATS[k].c}" data-tip="${CATS[k].n} — دلوقتي: ${plain(a[k]||0)} ج"/>
  <text x="${W-lab-Math.max(wa,wb)-6}" y="${y+20}" text-anchor="end" fill="#f1f2f8" font-size="11">${plain(a[k]||0)}</text>`}).join('')}</svg>
  <div class="legend"><span><i style="background:#4a5078"></i>المرتب اللي فات</span><span><i style="background:#338ced"></i>دلوقتي (لون البند)</span></div>`;
}
function dailyBars(p){
  const end=p.end||today();const n=Math.min(45,diffDays(end,p.start)+1);const days=[];for(let i=0;i<n;i++){const d=addDays(p.start,i);days.push({d,v:sum(DB.tx.filter(t=>t.d===d&&t.kind==='expense'&&VAR_CATS.includes(t.cat)))})}
  const mx=Math.max(1,...days.map(x=>x.v));const W=320,H=130,bw=Math.min(24,Math.max(3,(W-10)/n-2));const avg=sum(days,x=>x.v)/n;const ay=H-20-(avg/mx)*(H-30);
  return`<svg class="chart" viewBox="0 0 ${W} ${H}"><line x1="0" x2="${W}" y1="${H-20}" y2="${H-20}" stroke="#2a3052"/>
  ${days.map((x,i)=>{const h=(x.v/mx)*(H-30);const xx=W-5-(i+1)*(bw+2);return`<rect x="${xx}" y="${H-20-h}" width="${bw}" height="${Math.max(h,x.v?2:0)}" rx="${Math.min(3,bw/2)}" fill="#338ced" data-tip="${fmtD(x.d)}: ${plain(x.v)} ج"/><rect x="${xx-1}" y="0" width="${bw+2}" height="${H-20}" fill="transparent" data-tip="${fmtD(x.d)}: ${plain(x.v)} ج"/>`}).join('')}
  <line x1="0" x2="${W}" y1="${ay}" y2="${ay}" stroke="#f0a500" stroke-dasharray="4 4"/><text x="4" y="${ay-4}" fill="#f0a500" font-size="10.5">المتوسط ${plain(avg)}</text>
  <text x="${W-4}" y="${H-5}" text-anchor="end" fill="#9aa0bd" font-size="10.5">${fmtD(p.start)}</text><text x="4" y="${H-5}" fill="#9aa0bd" font-size="10.5">${fmtD(end)}</text></svg><div class="sub">المصروف المتغير بس (من غير الإيجار والفواتير والديون)</div>`;
}
function periodBars(rows){
  if(!rows.length)return'';const mx=Math.max(1,...rows.map(r=>Math.max(r.s.salary,r.s.spent)));const W=320,H=170,gw=(W-10)/rows.length;
  return`<svg class="chart" viewBox="0 0 ${W} ${H}"><line x1="0" x2="${W}" y1="${H-22}" y2="${H-22}" stroke="#2a3052"/>${rows.map(({p,s},i)=>{const x=W-5-(i+1)*gw;const bw=Math.min(22,gw/3);const hs=s.salary/mx*(H-40),he=s.spent/mx*(H-40);
  return`<rect x="${x+gw/2-bw-1}" y="${H-22-hs}" width="${bw}" height="${hs}" rx="4" fill="#00a888" data-tip="مرتب ${fmtD(p.start)}: ${plain(s.salary)} ج"/><rect x="${x+gw/2+1}" y="${H-22-he}" width="${bw}" height="${he}" rx="4" fill="#e76624" data-tip="مصروف: ${plain(s.spent)} ج"/><text x="${x+gw/2}" y="${H-6}" text-anchor="middle" fill="#9aa0bd" font-size="10.5">${fmtD(p.start)}</text>`}).join('')}</svg>
  <div class="legend"><span><i style="background:#00a888"></i>المرتب</span><span><i style="background:#e76624"></i>المصروف</span></div>`;
}
let tipEl;document.addEventListener('pointerdown',e=>{const t=e.target.closest('[data-tip]');if(tipEl){tipEl.remove();tipEl=null}if(!t)return;tipEl=document.createElement('div');tipEl.className='tip';tipEl.textContent=t.dataset.tip;document.body.appendChild(tipEl);const w=tipEl.offsetWidth;tipEl.style.left=Math.min(innerWidth-w-8,Math.max(8,e.clientX-w/2))+'px';tipEl.style.top=(e.clientY-44)+'px'});

function viewTx(){const l=[...DB.tx].sort((a,b)=>b.d.localeCompare(a.d));const by={};l.forEach(t=>(by[t.d]=by[t.d]||[]).push(t));
  return`<div class="top"><div><h1>كل العمليات</h1><div class="sub">دوس على أي عملية تعدلها أو تمسحها</div></div><button class="iconbtn" data-go="home">→</button></div>
  ${Object.keys(by).map(d=>`<div class="sub" style="margin:14px 4px 6px;font-weight:700">${fmtD(d)}${d===today()?' — النهارده':''}</div><div class="card list">${by[d].map(txRow).join('')}</div>`).join('')||'<div class="empty">مفيش عمليات</div>'}`}

function viewSettings(){const s=DB.settings;
  return`<div class="top"><div><h1>الإعدادات</h1></div><button class="iconbtn" data-go="home">→</button></div>
  <div class="card"><label class="f"><span>اسمك</span><input id="sName" value="${esc(s.name)}"></label>
  <div class="row"><label class="f"><span>الرصيد اللي بدأت بيه</span><input id="sOpen" inputmode="decimal" value="${s.openingBalance}"></label><label class="f"><span>من تاريخ</span><input id="sOpenD" type="date" value="${s.openingDate}"></label></div>
  <div class="row"><label class="f"><span>المرتب الجاي متوقع يوم</span><input id="sPay" type="date" value="${s.expectedPayday||''}"></label><label class="f"><span>المرتب كل كام يوم تقريبًا</span><input id="sCyc" inputmode="numeric" value="${s.cycleDays}"></label></div>
  <label class="f"><span>طريقة الدفع الافتراضية</span><select id="sMeth">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${s.defaultMethod===k?'selected':''}>${v}</option>`).join('')}</select></label>
  <button class="btn" data-act="saveSet">احفظ</button></div>
  <h2>الأمان</h2><div class="card"><button class="btn sec" data-act="setPin">${s.pinHash?'غيّر':'اعمل'} الرقم السري (٦ أرقام)</button>
  <div style="height:10px"></div><button class="btn sec" data-act="faceid">${s.webauthnId?'✓ Face ID شغال — أعد تفعيله':'فعّل Face ID'}</button></div>
  <h2>التنبيهات</h2><div class="card"><div class="sub" style="margin-bottom:10px">التنبيهات جوه التطبيق شغالة دايمًا. عشان يجيلك تنبيه والتطبيق مقفول: ضيف المواعيد لتقويم الآيفون (بينبهك قبلها بيوم وفي يومها).</div>
  <button class="btn sec" data-act="ics">📅 ضيف المواعيد للتقويم</button><div style="height:10px"></div><button class="btn sec" data-act="notif">${s.notif?'✓ إشعارات التطبيق شغالة':'🔔 فعّل إشعارات التطبيق'}</button></div>
  <h2>☁️ المزامنة بين أجهزتك</h2>${syncCard()}
  <h2>نسخة احتياطية</h2><div class="card"><div class="sub" style="margin-bottom:10px">البيانات كلها على موبايلك بس. خد نسخة كل أسبوع واحفظها في Files أو iCloud.${s.lastBackup?' آخر نسخة: '+fmtD(s.lastBackup):''}</div>
  <button class="btn" data-act="export">⬇️ خد نسخة احتياطية</button><div style="height:10px"></div><button class="btn sec" data-act="code">📋 الصق كود البيانات</button><div style="height:10px"></div><label class="btn sec" style="display:block;text-align:center">⬆️ استرجع / استورد ملف<input type="file" id="impFile" accept=".json,application/json" hidden></label>
  <div style="height:10px"></div><button class="btn danger" data-act="wipe">امسح كل البيانات</button></div>`}

/* ---------- الأحداث ---------- */
function bindView(v){
  v.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{TAB=b.dataset.go;render()});
  v.querySelectorAll('[data-sseg]').forEach(b=>b.onclick=()=>{statsSeg=b.dataset.sseg;render()});
  v.querySelectorAll('[data-seg]').forEach(b=>b.onclick=()=>{debtSeg=b.dataset.seg;render()});
  v.querySelectorAll('[data-tx]').forEach(b=>b.onclick=()=>editTx(b.dataset.tx));
  v.querySelectorAll('[data-obl]').forEach(b=>b.onclick=()=>oblSheet(b.dataset.obl));
  v.querySelectorAll('[data-wf]').forEach(b=>b.onclick=()=>{wishFilter=b.dataset.wf;render()});
  v.querySelectorAll('[data-wish]').forEach(b=>b.onclick=()=>wishSheet(b.dataset.wish));
  v.querySelectorAll('[data-debt]').forEach(b=>b.onclick=()=>debtSheet(b.dataset.debt));
  v.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{const[t,id]=b.dataset.pay.split(':');t==='obl'?oblSheet(id):debtSheet(id)});
  v.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>ACT[b.dataset.act](b));
  const pa=v.querySelector('#planAmt');if(pa){const run=()=>{const x=+digits(pa.value)||0;DB.settings.planAmt=x;save();const o=v.querySelector('#planOut');if(!x){o.innerHTML='';return}const r=simulatePlan(x);o.innerHTML=`<div class="list">${r.map(z=>`<div class="it"><div class="mid"><div class="t">${esc(z.name)}</div></div><span class="tag paid">يخلص بعد ${z.n} مرتب</span></div>`).join('')}</div><div class="sub">ده تقدير بسيط من غير ما نحسب الفوايد اللي بتتراكم.</div>`};pa.oninput=run;run()}
  const f=v.querySelector('#impFile');if(f)f.onchange=()=>importFile(f.files[0]);
}
const ACT={
  payday(){openSheet(`<h2>المرتب متوقع امتى؟</h2><input type="date" id="pd" value="${expectedPayday()||today()}"><div style="height:12px"></div><button class="btn" id="ok">احفظ</button>`,b=>b.querySelector('#ok').onclick=()=>{DB.settings.expectedPayday=b.querySelector('#pd').value;save();closeSheet();render()})},
  addObl(){oblForm()},addDebt(){debtForm()},
  saveSet(){const s=DB.settings;s.name=$('#sName').value.trim();s.openingBalance=+digits($('#sOpen').value)||0;s.openingDate=$('#sOpenD').value||today();s.expectedPayday=$('#sPay').value||null;s.cycleDays=+digits($('#sCyc').value)||30;s.defaultMethod=$('#sMeth').value;save();toast('اتحفظ ✓')},
  setPin(){pinSetup(()=>{toast('الرقم السري اتغير ✓');render()})},
  async faceid(){try{await registerFaceId();toast('Face ID اتفعّل ✓');render()}catch(e){toast('معرفتش أفعّل Face ID: '+(e.message||e))}},
  async notif(){if(!('Notification' in window)){toast('لازم تفتح التطبيق من الشاشة الرئيسية الأول');return}const p=await Notification.requestPermission();DB.settings.notif=p==='granted';save();toast(p==='granted'?'الإشعارات اتفعلت ✓':'الإشعارات اترفضت');render()},
  code(){pasteCodeSheet()},
  prePaid(){preSheet()},
  addWish(){wishForm()},
  async vault(btn){const c=$('#vCode').value;if(digits(c).replace(/\D/g,'').length!==8)return toast('الرقم ٨ أرقام');btn.textContent='...';try{await vaultImport(c);toast(`✓ اتحمّل ${DB.obligations.length} التزام و ${DB.debts.length} دين`);render()}catch(e){btn.textContent='حمّل';toast('الرقم مش مظبوط، جرب تاني')}},
  ics(){downloadICS()},export(){exportData()},
  wipe(){openSheet(`<h2>متأكد؟</h2><p class="sub">ده هيمسح كل حاجة من الموبايل. خد نسخة احتياطية الأول.</p><input id="cf" placeholder="اكتب: امسح"><div style="height:12px"></div><button class="btn danger" id="ok">امسح</button>`,b=>b.querySelector('#ok').onclick=()=>{if(norm(b.querySelector('#cf').value)!=='امسح')return toast('اكتب كلمة امسح');localStorage.removeItem(KEY);location.reload()})},
  saveBud(){document.querySelectorAll('[data-bud]').forEach(i=>{const v=+digits(i.value)||0;if(v)DB.budgets[i.dataset.bud]=v;else delete DB.budgets[i.dataset.bud]});save();toast('الميزانية اتحفظت ✓');render()},
  useSug(){const s=suggestBudgets();document.querySelectorAll('[data-bud]').forEach(i=>{if(s[i.dataset.bud])i.value=s[i.dataset.bud]})}
};

/* ---------- التسجيل ---------- */
const QUICK=[['food','أكل'],['trans','أوبر'],['out','خروجة'],['food','قهوة'],['clothes','هدوم'],['home','البيت'],['health','دوا'],['other','تانية']];
let rec=null;
function openAdd(prefill=''){
  openSheet(`<h2 style="margin-top:0">سجّل <span class="sub">اكتب زي ما بتتكلم</span></h2>
  <div class="row" style="align-items:flex-end"><textarea id="free" placeholder="مثلًا:&#10;غدا ٢٥٠ و أوبر ١٢٠&#10;جبت هدوم لمراتي ١٥٠٠ فيزا&#10;دفعت فايدة الكريديت ٩٠٠&#10;قبضت المرتب ٢٥٠٠٠">${esc(prefill)}</textarea><button class="mic" id="mic" aria-label="سجّل بصوتك">🎙️</button></div>
  <div style="height:10px"></div><button class="btn" id="parse">افهم وسجّل</button><div id="prev" style="margin-top:12px"></div>
  <h2>زراير سريعة</h2><div class="qgrid">${QUICK.map(([k,l],i)=>`<button class="qb" data-q="${i}"><span class="e">${CATS[k].e}</span>${l}</button>`).join('')}</div>
  <div class="grid2"><button class="btn sec" id="qSal">💵 قبضت المرتب</button><button class="btn sec" id="qExt">✨ دخل إضافي</button></div>`,b=>{
    const ta=b.querySelector('#free');
    b.querySelector('#parse').onclick=()=>{const lines=splitEntries(ta.value);if(!lines.length)return toast('اكتب حاجة الأول');showPreview(b.querySelector('#prev'),lines.map(parseLine))};
    b.querySelectorAll('[data-q]').forEach(q=>q.onclick=()=>{const[k,l]=QUICK[q.dataset.q];showPreview(b.querySelector('#prev'),[{id:uid(),d:today(),amt:0,note:l,method:DB.settings.defaultMethod,kind:'expense',cat:k}],true)});
    b.querySelector('#qSal').onclick=()=>showPreview(b.querySelector('#prev'),[{id:uid(),d:today(),amt:0,note:'المرتب',method:'instapay',kind:'income',inc:'salary',cat:'income'}],true);
    b.querySelector('#qExt').onclick=()=>showPreview(b.querySelector('#prev'),[{id:uid(),d:today(),amt:0,note:'دخل إضافي',method:'instapay',kind:'income',inc:'extra',cat:'income'}],true);
    const mic=b.querySelector('#mic');const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    mic.onclick=()=>{if(!SR){toast('دوس على المايك اللي في الكيبورد واتكلم');ta.focus();return}
      if(rec){rec.stop();return}rec=new SR();rec.lang='ar-EG';rec.interimResults=true;rec.continuous=false;const base=ta.value?ta.value+'\n':'';
      rec.onresult=ev=>{let s='';for(const r of ev.results)s+=r[0].transcript;ta.value=base+s};rec.onend=()=>{mic.classList.remove('rec');rec=null};rec.onerror=ev=>{toast(ev.error==='not-allowed'?'محتاج إذن المايك':'الصوت مشتغلش، جرب مايك الكيبورد');};
      mic.classList.add('rec');try{rec.start()}catch(e){mic.classList.remove('rec');rec=null;toast('جرب مايك الكيبورد')}};
    if(!prefill)setTimeout(()=>ta.focus(),250);
  });
}
function entryEditor(e,i){
  const catOpts=Object.entries(CATS).map(([k,c])=>`<option value="${k}" ${e.cat===k?'selected':''}>${c.e} ${c.n}</option>`).join('');
  const kindSel=`<select data-f="kind">${[['expense','مصروف'],['income','دخل'],['debtpay','سداد دين']].map(([k,v])=>`<option value="${k}" ${e.kind===k?'selected':''}>${v}</option>`).join('')}</select>`;
  let extra='';
  if(e.kind==='income')extra=`<select data-f="inc">${[['salary','مرتب (داخل التحليل)'],['extra','دخل إضافي (برا التحليل)'],['loan','فلوس سلفة']].map(([k,v])=>`<option value="${k}" ${e.inc===k?'selected':''}>${v}</option>`).join('')}</select>`;
  else if(e.kind==='debtpay')extra=`<select data-f="debtId">${DB.debts.map(d=>`<option value="${d.id}" ${e.debtId===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select><select data-f="payKind"><option value="interest" ${e.payKind==='interest'?'selected':''}>فايدة</option><option value="principal" ${e.payKind==='principal'?'selected':''}>من أصل الدين</option></select>`;
  else extra=`<select data-f="cat">${catOpts}</select><select data-f="oblId"><option value="">مش التزام</option>${DB.obligations.map(o=>`<option value="${o.id}" ${e.oblId===o.id?'selected':''}>${esc(o.name)}</option>`).join('')}</select>`;
  const cardSel=e.method==='credit'&&e.kind==='expense'?`<select data-f="cardId">${DB.debts.filter(d=>d.type==='credit').map(d=>`<option value="${d.id}" ${(e.cardId||defaultCard())===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select>`:'';
  return`<div class="preview" data-i="${i}"><div class="row"><input data-f="amt" inputmode="decimal" value="${e.amt||''}" placeholder="المبلغ" style="font-weight:800;font-size:17px">${kindSel}</div>
  <div class="row">${extra}</div><div class="row"><select data-f="method">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${e.method===k?'selected':''}>${v}</option>`).join('')}</select><input type="date" data-f="d" value="${e.d}">${cardSel}</div>
  <div class="row"><input data-f="note" value="${esc(e.note)}" placeholder="ملاحظة"></div>${e.oblId||e.kind==='debtpay'?`<div class="row"><span class="sub" style="flex:none">محسوب على شهر</span><input type="month" data-f="forMonth" value="${e.forMonth||monthOf(e.d)}"></div>`:''}</div>`;
}
function showPreview(box,entries,focus){
  const draw=()=>{box.innerHTML=`<div class="sub" style="margin-bottom:8px">راجع قبل ما تحفظ — عدّل أي حاجة فهمتها غلط:</div>${entries.map(entryEditor).join('')}<button class="btn" id="saveAll">احفظ ${entries.length>1?entries.length+' عمليات':''}</button>`;
    box.querySelectorAll('.preview').forEach(p=>{const e=entries[p.dataset.i];p.querySelectorAll('[data-f]').forEach(inp=>inp.onchange=()=>{const f=inp.dataset.f;let v=inp.value;if(f==='amt')v=+digits(v)||0;e[f]=v;
      if(f==='oblId'&&v){const o=DB.obligations.find(x=>x.id===v);e.cat=o.cat;if(!e.amt)e.amt=o.amount;e.forMonth=forMonthDefault(e.d,o.dueDay)}
      if(f==='kind'){if(v==='income'){e.inc=e.inc||'extra';e.cat='income'}if(v==='debtpay'){e.debtId=e.debtId||DB.debts[0]?.id;e.payKind=e.payKind||'interest';e.cat='debt';e.forMonth=e.forMonth||monthOf(e.d)}if(v==='expense'&&['income','debt'].includes(e.cat))e.cat='other'}
      if(['kind','method','oblId'].includes(f)){collect();draw()}});});
    box.querySelector('#saveAll').onclick=()=>{collect();const bad=entries.find(e=>!(e.amt>0));if(bad)return toast('في عملية من غير مبلغ');
      for(const e of entries){if(e.kind!=='expense'){delete e.oblId;delete e.cardId}if(e.kind==='expense'&&e.method==='credit')e.cardId=e.cardId||defaultCard();if(e.kind==='income'){delete e.debtId;delete e.payKind}if(!e.oblId&&e.kind!=='debtpay')delete e.forMonth;const ix=DB.tx.findIndex(x=>x.id===e.id);if(ix>=0)DB.tx[ix]=e;else DB.tx.push(e);
        if(e.kind==='income'&&e.inc==='salary'){DB.settings.expectedPayday=null}}
      save();closeSheet();toast(entries.length>1?'اتسجلوا ✓':'اتسجل ✓');render();
      const sal=entries.find(e=>e.kind==='income'&&e.inc==='salary');const onSal=DB.debts.filter(d=>d.onSalary&&debtBalance(d)>0);
      if(sal&&onSal.length)setTimeout(()=>toast('افتكر: وعدت تسدد '+onSal.map(d=>d.name).join(' و')+' من المرتب ده'),2400);};
    if(focus){const a=box.querySelector('[data-f="amt"]');a&&a.focus()}};
  const collect=()=>box.querySelectorAll('.preview').forEach(p=>{const e=entries[p.dataset.i];p.querySelectorAll('[data-f]').forEach(inp=>{const f=inp.dataset.f;e[f]=f==='amt'?(+digits(inp.value)||0):inp.value;if(f==='oblId'&&!inp.value)delete e.oblId})});
  draw();
}
function editTx(id){const t=DB.tx.find(x=>x.id===id);if(!t)return;const e=JSON.parse(JSON.stringify(t));
  openSheet(`<h2 style="margin-top:0">تعديل العملية</h2><div id="prev"></div><button class="btn danger" id="del" style="margin-top:10px">امسح العملية</button>`,b=>{showPreview(b.querySelector('#prev'),[e]);b.querySelector('#del').onclick=()=>{DB.tx=DB.tx.filter(x=>x.id!==id);save();closeSheet();toast('اتمسحت');render()}})}

function preItems(){const ym=monthOf(today());const L=[];
  for(const o of DB.obligations){if(o.freq!=='monthly'||(o.endMonth&&ym>o.endMonth))continue;const st=oblStatus(o).st;const due=ym+'-'+pad2(Math.min(o.dueDay||1,daysInMonth(ym)));
    if(st==='pre'||(o.autoPay&&due<DB.settings.openingDate&&!DB.tx.some(t=>t.oblId===o.id&&(t.forMonth||monthOf(t.d))===ym)))L.push({k:'o',x:o,due,amt:o.amount,name:o.name})}
  for(const d of DB.debts){const s=debtStatus(d);if(s&&s.st==='pre')L.push({k:'d',x:d,due:ym+'-'+pad2(Math.min(d.interestDay,daysInMonth(ym))),amt:d.interestEst||'',name:'فايدة '+d.name})}
  return L}
function preSheet(){const L=preItems();const before=addDays(DB.settings.openingDate,-1);
  openSheet(`<h2 style="margin-top:0">التزامات ${fmtM(monthOf(today()))} اللي دفعتها قبل ما تبدأ</h2><div class="sub" style="margin-bottom:12px">هتتعلّم "اتسدد ✓" ومش هتتخصم من الفلوس اللي معاك دلوقتي. صحّح أي مبلغ كان مختلف، وشيل العلامة من اللي مدفعتهوش.</div>
  ${L.map((it,i)=>`<div class="row" style="margin-bottom:8px"><input type="checkbox" data-pi="${i}" checked style="flex:none;width:22px;height:22px"><span style="flex:2;font-weight:700">${esc(it.name)}</span><input data-pa="${i}" inputmode="decimal" value="${it.amt}" placeholder="المبلغ" style="flex:1"></div>`).join('')}
  <div style="height:8px"></div><button class="btn" id="ok">سجّلهم إنهم اتدفعوا ✓</button>`,b=>b.querySelector('#ok').onclick=()=>{let n=0;
    L.forEach((it,i)=>{if(!b.querySelector(`[data-pi="${i}"]`).checked)return;const amt=+digits(b.querySelector(`[data-pa="${i}"]`).value)||0;if(!amt)return;const d=it.due<DB.settings.openingDate?it.due:before;const ym=monthOf(today());
      if(it.k==='o')DB.tx.push({id:it.x.autoPay?'auto-'+it.x.id+'-'+ym:uid(),d,amt,kind:'expense',cat:it.x.cat,method:it.x.method,oblId:it.x.id,forMonth:ym,note:it.x.name+' (قبل بداية التطبيق)',pre:true});
      else{DB.tx.push({id:uid(),d,amt,kind:'debtpay',cat:'debt',debtId:it.x.id,payKind:'interest',method:it.x.method||'instapay',forMonth:ym,note:'فايدة '+it.x.name+' (قبل بداية التطبيق)',pre:true});it.x.interestEst=amt}n++});
    save();closeSheet();toast(`✓ اتسجل ${n} التزام إنهم اتدفعوا`);render()})}

/* ---------- الـ Wish List ---------- */
const PRIO={need:{n:'ضروري',c:'late',r:0},soon:{n:'محتاجه قريب',c:'due',r:1},want:{n:'نفسي فيه',c:'soon',r:2}};
const WFOR={me:'ليا',home:'للبيت',wife:'لمراتي',yahya:'ليحيى'};let wishFilter='all';
const wishSort=(a,b)=>PRIO[a.prio].r-PRIO[b.prio].r||(a.when||'9999').localeCompare(b.when||'9999');
function wishRow(w){return`<div class="it" data-wish="${w.id}"><div class="ic" style="background:#9887ef30">${w.status==='bought'?'✅':'🎁'}</div><div class="mid"><div class="t">${esc(w.name)}</div><div class="s">${WFOR[w.for]||''}${w.when?' · '+fmtM(w.when):''}${+w.saved?' · متحوّش '+money(w.saved):''}</div></div>${w.status==='bought'?`<span class="tag paid">اتشرى</span>`:`<span class="tag ${PRIO[w.prio].c}">${PRIO[w.prio].n}</span>`}</div>`}
function wishVerdict(w){
  const late=allReminders().filter(r=>r.s.st==='late');const bal=balance()-reserved();const daily=avgDaily()||0;const pay=expectedPayday();const left=pay?diffDays(pay,today()):null;
  const runway=daily>0?Math.floor(Math.max(bal,0)/daily):null;const intr=DB.debts.filter(d=>d.interestDay&&debtBalance(d)>0);const intrM=sum(intr,d=>+d.interestEst||0);
  const urgent=DB.debts.filter(d=>debtBalance(d)>0&&(d.deadline&&diffDays(d.deadline,today())<45||d.onSalary));
  if(late.length)return{k:'bad',e:'🛑',t:`استنى خالص. عندك ${late.length} التزام متأخر (${esc(late[0].who)}). مفيش شرا قبل ما دول يتقفلوا.`};
  if(left!=null&&runway!=null&&runway<left)return{k:'bad',e:'✋',t:`مش دلوقتي. فلوسك على المعدل ده تكفي ${runway} يوم والمرتب بعد ${left} يوم. أي شرا هيبقى على حساب الأكل والمواصلات.`};
  if(w.prio==='want'&&intr.length)return{k:'warn',e:'💳',t:`نفسك فيه، ماشي، بس انت بتدفع حوالي ${plain(intrM)} ج فوايد كل شهر. كل جنيه بيروح هنا هو جنيه مخفّضش بيه الكريديت. أجّله لحد ما تقفل كارت واحد على الأقل، أو حوّش له من الدخل الإضافي بس.`};
  if(urgent.length&&w.prio!=='need')return{k:'warn',e:'🤝',t:`عندك ${esc(urgent[0].name)} ميعاده قريب. خلّص الوعد ده الأول وبعدين فكر في ${esc(w.name)}.`};
  if(w.prio==='need')return{k:'info',e:'🧠',t:`لو ضروري فعلًا: هات أرخص حاجة كويسة مش أغلى حاجة، وقارن ٣ أماكن. ولو هتقسّط، يبقى تقسيط من غير فوايد بس (فاليو بدون فوايد مثلًا)، ومتعدّيش قسط يخلّي التزاماتك أكتر من نص المرتب.`};
  return{k:'good',e:'👍',t:`وضعك يستحمل لو الفلوس جاية من التحويش أو الدخل الإضافي، مش من فلوس الشهر. حوّش له الأول وبعدين اشتري.`}}
function viewWish(){const fl=w=>wishFilter==='all'||w.for===wishFilter;const open=(DB.wishes||[]).filter(w=>w.status!=='bought'&&fl(w)).sort(wishSort);const done=(DB.wishes||[]).filter(w=>w.status==='bought'&&fl(w));
  return`<div class="top"><div><h1>الـ Wish List 🎁</h1><div class="sub">${open.length} حاجة نفسك فيها${reserved()?' · متحوّش '+money(reserved()):''}</div></div><button class="iconbtn" data-act="addWish">＋</button></div>
  <div class="chips">${[['all','الكل'],...Object.entries(WFOR).map(([k,v])=>[k,v.replace(/^ل(ل)?/,'$1'==='ل'?'':'').trim()])].map(([k,v])=>`<button class="chip ${wishFilter===k?'on':''}" data-wf="${k}">${k==='all'?'الكل':{me:'🙋 أنا',home:'🏠 البيت',wife:'💐 مراتي',yahya:'🧸 يحيى'}[k]} <b class="num">${(DB.wishes||[]).filter(w=>w.status!=='bought'&&(k==='all'||w.for===k)).length}</b></button>`).join('')}</div>
  ${['need','soon','want'].map(p=>{const l=open.filter(w=>w.prio===p);return l.length?`<h2>${PRIO[p].n}</h2><div class="card list">${l.map(wishRow).join('')}</div>`:''}).join('')||'<div class="card empty">لسه مفيش حاجات. دوس ＋ وضيف أول حاجة نفسك فيها.</div>'}
  <button class="btn sec" data-act="addWish" style="margin-top:6px">＋ ضيف حاجة</button>
  ${done.length?`<h2>اتشرت ✅</h2><div class="card list">${done.map(wishRow).join('')}</div>`:''}`}
function wishSheet(id){const w=DB.wishes.find(x=>x.id===id);if(!w)return;const v=wishVerdict(w);
  openSheet(`<h2 style="margin-top:0">🎁 ${esc(w.name)} <span class="tag ${w.status==='bought'?'paid':PRIO[w.prio].c}">${w.status==='bought'?'اتشرى':PRIO[w.prio].n}</span></h2>
  <div class="sub" style="margin-bottom:10px">${WFOR[w.for]||''}${w.when?' · عايزه '+fmtM(w.when):' · مش مستعجل'}${w.note?' · '+esc(w.note):''}${w.link?` · <a href="${esc(w.link)}" target="_blank" rel="noopener" style="color:var(--blue)">اللينك</a>`:''}</div>
  ${w.status==='bought'?`<div class="advice good"><div class="e">✅</div><div>اتشرى بـ ${money(w.paid||0)} يوم ${fmtD(w.boughtOn)}</div></div>`:`
  <h3>رأي المستشار</h3><div class="advice ${v.k}"><div class="e">${v.e}</div><div>${v.t}</div></div>
  <h3 style="margin-top:14px">التحويش ليها</h3><div class="sub" style="margin-bottom:8px">متحوّش دلوقتي: <b>${money(w.saved||0)}</b> — الفلوس دي بتتحجز من "المتاحة" عشان متتصرفش بالغلط.</div>
  <div class="row"><input id="wAmt" inputmode="decimal" placeholder="المبلغ"><button class="btn small" id="wAdd" style="flex:none">＋ حوّش</button><button class="btn small sec" id="wSub" style="flex:none">－ رجّع</button></div>
  <h3 style="margin-top:16px">اشتريتها؟</h3><div class="row"><input id="wPaid" inputmode="decimal" placeholder="دفعت كام؟"><select id="wMeth">${Object.entries(METHODS).map(([k,m])=>`<option value="${k}">${m}</option>`).join('')}</select></div><div style="height:8px"></div><button class="btn" id="wBuy" style="background:var(--g3)">✓ اشتريتها</button>`}
  <div style="height:12px"></div><div class="grid2"><button class="btn sec" id="edit">✏️ تعديل</button><button class="btn danger" id="del">مسح</button></div>`,b=>{
    const amt=()=>+digits(b.querySelector('#wAmt').value)||0;
    if(w.status!=='bought'){
      b.querySelector('#wAdd').onclick=()=>{const a=amt();if(!a)return toast('اكتب المبلغ');w.saved=(+w.saved||0)+a;save();toast('اتحوّش ✓');wishSheet(id);render()};
      b.querySelector('#wSub').onclick=()=>{const a=amt();if(!a)return toast('اكتب المبلغ');w.saved=Math.max(0,(+w.saved||0)-a);save();toast('رجعت للمتاح');wishSheet(id);render()};
      b.querySelector('#wBuy').onclick=()=>{const p=+digits(b.querySelector('#wPaid').value)||0;if(!p)return toast('اكتب دفعت كام');const m=b.querySelector('#wMeth').value;
        const cat=w.for==='home'?'home':(w.cat||'other');DB.tx.push({id:uid(),d:today(),amt:p,kind:'expense',cat,method:m,cardId:m==='credit'?defaultCard():undefined,note:'🎁 '+w.name,wishId:w.id});
        Object.assign(w,{status:'bought',paid:p,boughtOn:today(),saved:0});save();closeSheet();toast('مبروك 🎉 اتسجلت كمصروف');render()}}
    b.querySelector('#edit').onclick=()=>wishForm(w);
    b.querySelector('#del').onclick=()=>{if(!confirmInline(b.querySelector('#del')))return;DB.wishes=DB.wishes.filter(x=>x.id!==id);save();closeSheet();render()}})}
function wishForm(w){const isNew=!w;w=w||{id:uid(),name:'',prio:'want',for:'home',when:'',note:'',link:'',saved:0,status:'open'};
  openSheet(`<h2 style="margin-top:0">${isNew?'حاجة جديدة نفسك فيها':'تعديل '+esc(w.name)}</h2>
  <label class="f"><span>عايز تشتري إيه؟</span><input id="wN" value="${esc(w.name)}" placeholder="مثلًا: غرفة أطفال"></label>
  <label class="f"><span>الأولوية</span></label><div class="seg" id="wP">${Object.entries(PRIO).map(([k,p])=>`<button data-p="${k}" class="${w.prio===k?'on':''}">${p.n}</button>`).join('')}</div>
  <div class="row"><label class="f"><span>لمين</span><select id="wF">${Object.entries(WFOR).map(([k,v])=>`<option value="${k}" ${w.for===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="f"><span>عايزه امتى (اختياري)</span><input id="wW" type="month" value="${w.when||''}"></label></div>
  <label class="f"><span>لينك (اختياري)</span><input id="wL" value="${esc(w.link||'')}" placeholder="https://..." style="direction:ltr"></label>
  <label class="f"><span>ملاحظة</span><input id="wNo" value="${esc(w.note||'')}"></label>
  <button class="btn" id="ok">احفظ</button>`,b=>{let prio=w.prio;b.querySelectorAll('[data-p]').forEach(x=>x.onclick=()=>{prio=x.dataset.p;b.querySelectorAll('[data-p]').forEach(y=>y.classList.toggle('on',y===x))});
    b.querySelector('#ok').onclick=()=>{const g=i=>b.querySelector(i).value.trim();if(!g('#wN'))return toast('اكتب اسم الحاجة');
      Object.assign(w,{name:g('#wN'),prio,for:b.querySelector('#wF').value,when:g('#wW'),link:g('#wL'),note:g('#wNo')});if(isNew){DB.wishes=DB.wishes||[];DB.wishes.push(w)}save();closeSheet();toast('اتحفظ ✓');if(isNew)wishSheet(w.id);render()}})}

/* ---------- الالتزامات: إضافة وتعديل ---------- */
function oblSheet(id){const o=DB.obligations.find(x=>x.id===id);if(!o)return;const s=oblStatus(o);const pays=DB.tx.filter(t=>t.oblId===id).sort((a,b)=>b.d.localeCompare(a.d)).slice(0,6);
  openSheet(`<h2 style="margin-top:0">${CATS[o.cat]?.e||''} ${esc(o.name)} <span class="tag ${s.cls}">${esc(s.label)}</span></h2>
  ${o.note?`<div class="sub" style="margin-bottom:10px">${esc(o.note)}</div>`:''}
  <div class="row"><input id="pAmt" inputmode="decimal" value="${o.amount}" style="font-weight:800;font-size:18px"><select id="pMeth">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${o.method===k?'selected':''}>${v}</option>`).join('')}</select></div><div style="height:10px"></div>
  <button class="btn" id="pay">✓ دفعته${o.variable?' (عدّل المبلغ لو اتغير)':''}</button>
  <h2>آخر مرات</h2><div class="card list">${pays.map(txRow).join('')||'<div class="empty">لسه مفيش</div>'}</div>
  <div class="grid2"><button class="btn sec" id="edit">✏️ تعديل</button><button class="btn danger" id="del">مسح</button></div>`,b=>{
    b.querySelector('#pay').onclick=()=>{const amt=+digits(b.querySelector('#pAmt').value)||0;if(!amt)return toast('اكتب المبلغ');const m=b.querySelector('#pMeth').value;
      DB.tx.push({id:uid(),d:today(),amt,kind:'expense',cat:o.cat,method:m,cardId:m==='credit'?(o.cardId||defaultCard()):undefined,oblId:o.id,forMonth:forMonthDefault(today(),o.dueDay),note:o.name});save();closeSheet();toast('اتسجل إنه اتدفع ✓');render()};
    b.querySelector('#edit').onclick=()=>oblForm(o);
    b.querySelector('#del').onclick=()=>{if(!confirmInline(b.querySelector('#del')))return;DB.obligations=DB.obligations.filter(x=>x.id!==id);save();closeSheet();render()}})}
function confirmInline(btn){if(btn.dataset.sure)return true;btn.dataset.sure=1;btn.textContent='دوس تاني للتأكيد';return false}
function oblForm(o){const isNew=!o;o=o||{id:uid(),name:'',amount:'',cat:'bills',freq:'monthly',dueDay:1,method:DB.settings.defaultMethod,variable:false,aliases:[]};
  openSheet(`<h2 style="margin-top:0">${isNew?'التزام جديد':'تعديل '+esc(o.name)}</h2>
  <label class="f"><span>الاسم</span><input id="oN" value="${esc(o.name)}" placeholder="مثلًا: فاتورة النت"></label>
  <div class="row"><label class="f"><span>المبلغ</span><input id="oA" inputmode="decimal" value="${o.amount}"></label><label class="f"><span>نوع المبلغ</span><select id="oV"><option value="0">ثابت</option><option value="1" ${o.variable?'selected':''}>متغير (تقريبي)</option></select></label></div>
  <div class="row"><label class="f"><span>التصنيف</span><select id="oC">${['rent','bills','mobile','subs','inst','other'].map(k=>`<option value="${k}" ${o.cat===k?'selected':''}>${CATS[k].e} ${CATS[k].n}</option>`).join('')}</select></label><label class="f"><span>بيتدفع</span><select id="oF">${Object.entries(FREQ).map(([k,v])=>`<option value="${k}" ${o.freq===k?'selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="row"><label class="f"><span>يوم الاستحقاق</span><input id="oD" inputmode="numeric" value="${o.dueDay||1}"></label><label class="f"><span>آخر يوم مسموح</span><input id="oG" inputmode="numeric" value="${o.graceDay||''}" placeholder="نفس اليوم"></label></div>
  <div class="row"><label class="f"><span>طريقة الدفع</span><select id="oM">${Object.entries(METHODS).map(([k,v])=>`<option value="${k}" ${o.method===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="f"><span>آخر قسط (لو ليه نهاية)</span><input id="oE" type="month" value="${o.endMonth||''}"></label></div>
  <label class="f"><span>كلمات بتقولها عليه (عشان أفهمك لما تكتب) — افصل بفاصلة</span><input id="oK" value="${esc((o.aliases||[]).join('، '))}" placeholder="نت، انترنت، باقة"></label>
  <label class="f"><span>ملاحظة</span><input id="oNo" value="${esc(o.note||'')}"></label>
  <div class="row"><label class="f"><span>تنبيه بتاريخ مهم (زي تجديد عقد)</span><input id="oAD" type="date" value="${o.alertDate||''}"></label><label class="f"><span>نص التنبيه</span><input id="oAN" value="${esc(o.alertNote||'')}"></label></div>
  <div class="switch"><span>بيتخصم أوتوماتيك (اشتراك)</span><input type="checkbox" id="oAu" ${o.autoPay?'checked':''}></div>
  <div class="switch"><span>محتاج أراجعه (ممكن ألغيه)</span><input type="checkbox" id="oR" ${o.review?'checked':''}></div>
  <button class="btn" id="ok">احفظ</button>`,b=>b.querySelector('#ok').onclick=()=>{const g=i=>b.querySelector(i).value;
    if(!g('#oN').trim())return toast('اكتب الاسم');
    Object.assign(o,{name:g('#oN').trim(),amount:+digits(g('#oA'))||0,variable:g('#oV')==='1',cat:g('#oC'),freq:g('#oF'),dueDay:+digits(g('#oD'))||1,graceDay:+digits(g('#oG'))||undefined,method:g('#oM'),endMonth:g('#oE')||undefined,aliases:g('#oK').split(/[،,]/).map(s=>s.trim()).filter(Boolean),note:g('#oNo').trim(),alertDate:g('#oAD')||undefined,alertNote:g('#oAN').trim()||undefined,autoPay:b.querySelector('#oAu').checked,review:b.querySelector('#oR').checked});
    if(isNew)DB.obligations.push(o);save();closeSheet();toast('اتحفظ ✓');render()})}

/* ---------- الديون: إضافة وتعديل ---------- */
function debtSheet(id){const d=DB.debts.find(x=>x.id===id);if(!d)return;const b=debtBalance(d);const s=debtStatus(d);const pays=DB.tx.filter(t=>t.debtId===id||t.cardId===id).sort((a,c)=>c.d.localeCompare(a.d)).slice(0,8);
  openSheet(`<h2 style="margin-top:0">${esc(d.name)} ${s?`<span class="tag ${s.cls}">${esc(s.label)}</span>`:''}</h2>
  <div class="kv"><span>الباقي</span><b>${money(b)}</b></div><div class="kv"><span>المبلغ الأصلي</span><span>${money(d.principal)}</span></div>${d.limit?`<div class="kv"><span>الحد</span><span>${money(d.limit)}</span></div>`:''}
  <div class="seg" style="margin-top:12px"><button data-k="interest" class="${d.interestDay?'on':''}">دفع فايدة</button><button data-k="principal" class="${d.interestDay?'':'on'}">سداد من الأصل</button></div>
  <div class="row"><input id="dAmt" inputmode="decimal" placeholder="المبلغ" value="${d.interestDay&&d.interestEst?d.interestEst:''}" style="font-weight:800;font-size:18px"><select id="dMeth">${Object.entries(METHODS).filter(([k])=>k!=='credit').map(([k,v])=>`<option value="${k}" ${(d.method||DB.settings.defaultMethod)===k?'selected':''}>${v}</option>`).join('')}</select></div><div style="height:10px"></div>
  <button class="btn" id="pay">سجّل الدفع</button>
  <h2>الحركات</h2><div class="card list">${pays.map(txRow).join('')||'<div class="empty">لسه مفيش</div>'}</div>
  <div class="grid2"><button class="btn sec" id="edit">✏️ تعديل</button><button class="btn danger" id="del">مسح</button></div>`,bd=>{
    let k=d.interestDay?'interest':'principal';bd.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{k=x.dataset.k;bd.querySelectorAll('[data-k]').forEach(y=>y.classList.toggle('on',y===x))});
    bd.querySelector('#pay').onclick=()=>{const amt=+digits(bd.querySelector('#dAmt').value)||0;if(!amt)return toast('اكتب المبلغ');DB.tx.push({id:uid(),d:today(),amt,kind:'debtpay',cat:'debt',debtId:d.id,payKind:k,method:bd.querySelector('#dMeth').value,forMonth:forMonthDefault(today(),d.interestDay||1),note:(k==='interest'?'فايدة ':'سداد ')+d.name});if(k==='interest')d.interestEst=amt;save();closeSheet();toast('اتسجل ✓');render()};
    bd.querySelector('#edit').onclick=()=>debtForm(d);
    bd.querySelector('#del').onclick=()=>{if(!confirmInline(bd.querySelector('#del')))return;DB.debts=DB.debts.filter(x=>x.id!==id);save();closeSheet();render()}})}
function debtForm(d){const isNew=!d;d=d||{id:uid(),name:'',type:'personal',owner:'me',principal:'',aliases:[],startDate:today()};
  openSheet(`<h2 style="margin-top:0">${isNew?'دين جديد':'تعديل '+esc(d.name)}</h2>
  <label class="f"><span>الاسم</span><input id="dN" value="${esc(d.name)}" placeholder="مثلًا: سلفة من أحمد"></label>
  <div class="row"><label class="f"><span>النوع</span><select id="dT">${Object.entries(DEBT_TYPES).map(([k,v])=>`<option value="${k}" ${d.type===k?'selected':''}>${v}</option>`).join('')}</select></label><label class="f"><span>بتاع مين</span><select id="dO">${Object.entries(OWNERS).map(([k,v])=>`<option value="${k}" ${d.owner===k?'selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="row"><label class="f"><span>${isNew?'المبلغ المتبقي النهارده':'المبلغ الأصلي'}</span><input id="dP" inputmode="decimal" value="${d.principal}"></label><label class="f"><span>الحد (للكارت/الجاري)</span><input id="dL" inputmode="decimal" value="${d.limit||''}"></label></div>
  <div class="row"><label class="f"><span>الفايدة بتتدفع يوم (فاضي = مفيش)</span><input id="dI" inputmode="numeric" value="${d.interestDay||''}"></label><label class="f"><span>الفايدة تقريبًا</span><input id="dIE" inputmode="decimal" value="${d.interestEst||''}"></label></div>
  <div class="row"><label class="f"><span>لازم يتسدد قبل</span><input id="dDl" type="date" value="${d.deadline||''}"></label><label class="f"><span>طريقة الدفع</span><select id="dM">${Object.entries(METHODS).filter(([k])=>k!=='credit').map(([k,v])=>`<option value="${k}" ${(d.method||'instapay')===k?'selected':''}>${v}</option>`).join('')}</select></label></div>
  <div class="switch"><span>يتسدد من أول مرتب</span><input type="checkbox" id="dS" ${d.onSalary?'checked':''}></div>
  ${isNew?'<div class="switch"><span>الفلوس دي دخلت معايا دلوقتي (تزود رصيدي)</span><input type="checkbox" id="dIn"></div>':''}
  <label class="f"><span>كلمات بتقولها عليه — افصل بفاصلة</span><input id="dK" value="${esc((d.aliases||[]).join('، '))}" placeholder="أحمد، سلفة أحمد"></label>
  <label class="f"><span>الأولوية / ملاحظة</span><input id="dNo" value="${esc(d.note||'')}"></label>
  <button class="btn" id="ok">احفظ</button>`,b=>b.querySelector('#ok').onclick=()=>{const g=i=>b.querySelector(i).value;if(!g('#dN').trim())return toast('اكتب الاسم');
    Object.assign(d,{name:g('#dN').trim(),type:g('#dT'),owner:g('#dO'),principal:+digits(g('#dP'))||0,limit:+digits(g('#dL'))||undefined,interestDay:+digits(g('#dI'))||undefined,interestEst:+digits(g('#dIE'))||undefined,deadline:g('#dDl')||undefined,method:g('#dM'),onSalary:b.querySelector('#dS').checked,aliases:g('#dK').split(/[،,]/).map(s=>s.trim()).filter(Boolean),note:g('#dNo').trim()});
    if(isNew){DB.debts.push(d);if(b.querySelector('#dIn')?.checked)DB.tx.push({id:uid(),d:today(),amt:d.principal,kind:'income',inc:'loan',cat:'income',method:'instapay',note:'سلفة: '+d.name})}
    save();closeSheet();toast('اتحفظ ✓');render()})}

/* ---------- تقويم الآيفون ---------- */
function downloadICS(){
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//masroofi//AR','CALSCALE:GREGORIAN','X-WR-CALNAME:حصّالة'];const st=today().replace(/-/g,'');const ym=monthOf(today());
  const ev=(id,title,date,rrule,desc)=>{L.push('BEGIN:VEVENT','UID:'+id+'@masroofi','DTSTAMP:'+st+'T090000Z','DTSTART;VALUE=DATE:'+date.replace(/-/g,''),'SUMMARY:'+title.replace(/[,;]/g,' '));if(rrule)L.push('RRULE:'+rrule);if(desc)L.push('DESCRIPTION:'+desc.replace(/[,;\n]/g,' '));
    L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+title.replace(/[,;]/g,' '),'TRIGGER:-PT15H','END:VALARM','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+title.replace(/[,;]/g,' '),'TRIGGER:PT9H','END:VALARM','END:VEVENT')};
  for(const o of DB.obligations){if(o.freq!=='monthly'||o.autoPay)continue;const start=(oblStatus(o).st==='paid'?addMonths(ym,1):ym)+'-'+pad2(Math.min(o.dueDay||1,28));let rr='FREQ=MONTHLY';if(o.endMonth)rr+=';UNTIL='+o.endMonth.replace('-','')+'28';ev('o'+o.id,'💸 '+o.name+' — '+plain(o.amount)+' ج',start,rr,o.note);
    if(o.alertDate)ev('a'+o.id,'⏰ '+(o.alertNote||o.name),o.alertDate,null)}
  for(const d of DB.debts){if(d.interestDay)ev('d'+d.id,'💳 فايدة '+d.name,(debtStatus(d)?.st==='paid'?addMonths(ym,1):ym)+'-'+pad2(Math.min(d.interestDay,28)),'FREQ=MONTHLY');if(d.deadline)ev('l'+d.id,'🤝 آخر ميعاد سداد '+d.name,d.deadline,null)}
  L.push('END:VCALENDAR');shareFile(new Blob([L.join('\r\n')],{type:'text/calendar'}),'masroofi-reminders.ics');
}
async function shareFile(blob,name){const file=new File([blob],name,{type:blob.type});
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});return true}catch(e){if(e.name==='AbortError')return false}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();return true}
async function exportData(){const ok=await shareFile(new Blob([JSON.stringify(DB,null,1)],{type:'application/json'}),'masroofi-backup-'+today()+'.json');if(ok){DB.settings.lastBackup=today();save();render()}}
function applyImport(d){
  if(d.v&&d.settings){const keep=DB.settings;DB=Object.assign(blank(),d,{settings:Object.assign(blank().settings,d.settings,{pinHash:keep.pinHash||d.settings.pinHash,salt:keep.pinHash?keep.salt:d.settings.salt,webauthnId:keep.webauthnId,setupDone:keep.setupDone||d.settings.setupDone})});return true}
  if(d.starter){DB.obligations=d.obligations||[];DB.debts=d.debts||[];if(d.budgets)DB.budgets=Object.assign({},d.budgets,DB.budgets);if(d.name&&!DB.settings.name)DB.settings.name=d.name;return true}
  return false}
async function decodeCode(code){code=String(code).trim().replace(/\s+/g,'');const m=code.match(/HSL1[:_-]([A-Za-z0-9\-_]+)/);if(!m)throw new Error('code');
  const bytes=unb64(m[1]);const ds=new DecompressionStream('deflate-raw');const txt=await new Response(new Blob([bytes]).stream().pipeThrough(ds)).text();return JSON.parse(txt)}
function pasteCodeSheet(after){openSheet(`<h2 style="margin-top:0">📋 الصق كود البيانات</h2><div class="sub" style="margin-bottom:10px">انسخ الكود اللي بيبدأ بـ HSL1 من الشات والصقه هنا.</div><textarea id="code" placeholder="HSL1:..." style="direction:ltr;font-size:12px"></textarea><div style="height:10px"></div><button class="btn sec" id="pst">الصق من الكليبورد</button><div style="height:10px"></div><button class="btn" id="ok">استورد</button>`,b=>{
  b.querySelector('#pst').onclick=async()=>{try{b.querySelector('#code').value=await navigator.clipboard.readText()}catch(e){toast('دوس جوه المربع واختار Paste')}};
  b.querySelector('#ok').onclick=async()=>{try{const d=await decodeCode(b.querySelector('#code').value);if(!applyImport(d))throw 0;save();closeSheet();toast(`✓ اتحمّل ${DB.obligations.length} التزام و ${DB.debts.length} دين`);after?after():render()}catch(e){toast('الكود ده مش مظبوط، اتأكد إنك نسخته كله')}}})}
async function vaultImport(code){code=digits(code).replace(/\D/g,'');const v=await (await fetch('data/vault.json',{cache:'no-store'})).json();const ub=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:ub(v.salt),iterations:v.it,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub(v.iv)},key,ub(v.ct));const d=JSON.parse(new TextDecoder().decode(pt));if(!applyImport(d))throw 0;save();return d}
function vaultCard(){return`<div class="hero g5"><div style="font-weight:800;font-size:18px">📥 حمّل الديون والالتزامات بتاعتك</div><div style="opacity:.9;margin:4px 0 12px">اكتب رقم التفعيل (٨ أرقام) اللي في الشات</div><div class="row" style="position:relative;z-index:1"><input id="vCode" inputmode="numeric" maxlength="8" placeholder="••••••••" style="background:#fff;color:#111;font-weight:800;font-size:20px;letter-spacing:4px;text-align:center;direction:ltr"><button class="btn" data-act="vault" style="flex:none;width:auto;background:#111">حمّل</button></div></div>`}
async function hashImport(){const h=decodeURIComponent(location.hash||'');if(!h.includes('HSL1'))return;try{const d=await decodeCode(h);if(applyImport(d)){save();history.replaceState(null,'',location.pathname);setTimeout(()=>toast(`✓ اتحمّل ${DB.obligations.length} التزام و ${DB.debts.length} دين`),600)}}catch(e){}}
function importFile(f){if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);
  if(!applyImport(d))throw 0;save();toast('اتستورد ✓');render()}catch(e){toast('الملف ده مش مفهوم')}};r.readAsText(f)}

/* ---------- القفل: رقم سري + Face ID ---------- */
async function hash(pin){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(DB.settings.salt+':'+pin));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function registerFaceId(){if(!window.PublicKeyCredential)throw new Error('الجهاز مش بيدعم');
  const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'حصّالة'},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'masroofi',displayName:DB.settings.name||'حصّالة'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},timeout:60000}});
  DB.settings.webauthnId=b64(c.rawId);save()}
async function faceUnlock(){const id=DB.settings.webauthnId;if(!id)return false;try{await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:unb64(id),transports:['internal']}],userVerification:'required',timeout:60000}});return true}catch(e){return false}}
function keypad(el,title,sub,onDone,extraBtn){let v='';
  el.innerHTML=`<div style="font-size:44px">🔐</div><h1 style="margin-top:10px">${title}</h1><div class="sub">${sub||''}</div><div class="dots">${'<i></i>'.repeat(6)}</div>
  <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-n="${n}">${n}</button>`).join('')}<button class="x" data-x="face">${extraBtn||''}</button><button data-n="0">0</button><button class="x" data-x="del">⌫</button></div>`;
  const dots=()=>el.querySelectorAll('.dots i').forEach((d,i)=>d.classList.toggle('f',i<v.length));
  el.querySelectorAll('[data-n]').forEach(b=>b.onclick=async()=>{if(v.length>=6)return;v+=b.dataset.n;dots();if(v.length===6){const ok=await onDone(v);if(!ok){el.querySelector('.dots').classList.add('shake');setTimeout(()=>{v='';dots();el.querySelector('.dots')?.classList.remove('shake')},400)}}});
  el.querySelector('[data-x="del"]').onclick=()=>{v=v.slice(0,-1);dots()};return el.querySelector('[data-x="face"]')}
function lockScreen(){const L=$('#lock');L.classList.remove('hidden');$('#app').classList.add('hidden');
  const fb=keypad(L,'حصّالة','دخّل الرقم السري',async p=>{if(await hash(p)===DB.settings.pinHash){unlock();return true}return false},DB.settings.webauthnId?'🙂':'');
  const tryFace=async()=>{if(await faceUnlock())unlock()};if(DB.settings.webauthnId){fb.onclick=tryFace;setTimeout(tryFace,350)}}
function unlock(){$('#lock').classList.add('hidden');$('#app').classList.remove('hidden');render();checkNotify();syncNow(true)}
function pinSetup(done){const L=$('#lock');L.classList.remove('hidden');let first=null;
  const step=()=>keypad(L,first?'أكّد الرقم السري':'اختار رقم سري','٦ أرقام',async p=>{if(!first){first=p;step();return true}if(p!==first){first=null;toast('مش زي بعض، جرب تاني');step();return true}
    DB.settings.pinHash=await hash(p);save();L.classList.add('hidden');done&&done();return true});step()}

/* ---------- أول مرة ---------- */
function onboarding(){const L=$('#lock');L.classList.remove('hidden');
  L.innerHTML=`<div style="max-width:420px;width:100%"><div style="font-size:52px;text-align:center">💸</div><h1 style="text-align:center">أهلًا بيك في حصّالة</h1><div class="sub" style="text-align:center;margin-bottom:18px">كل بياناتك بتفضل على موبايلك بس</div>
  <label class="f"><span>اسمك</span><input id="oNm" placeholder="محمد"></label>
  <label class="f"><span>معاك كام فلوس دلوقتي (كل الحسابات + الكاش)؟</span><input id="oBal" inputmode="decimal" placeholder="مثلًا 3000"></label>
  <label class="f"><span>المرتب الجاي متوقع امتى؟ (لو عارف)</span><input id="oPay" type="date"></label>
  <label class="hidden"><input type="file" id="oFile" accept=".json,application/json" hidden></label><div id="oFileOk" class="sub" style="text-align:center;margin-bottom:10px"></div>
  <button class="btn" id="go">يلا نبدأ ←</button>${sbOn()?'<div style="height:14px"></div><button class="btn" id="other" style="background:var(--g3)">📲 أنا مستخدم التطبيق على جهاز تاني</button>':''}</div>`;
  const ot=L.querySelector('#other');if(ot)ot.onclick=()=>{DB.settings.setupDone=true;localStorage.setItem(KEY,JSON.stringify(DB));pinSetup(()=>{unlock();TAB='settings';render();toast('ادخل بحساب المزامنة تحت')})};
  if(L.querySelector('#oCode'))L.querySelector('#oCode').onclick=()=>pasteCodeSheet(()=>{L.querySelector('#oFileOk').textContent=`✓ اتقرا: ${DB.obligations.length} التزام و ${DB.debts.length} دين`;if(DB.settings.name&&!L.querySelector('#oNm').value)L.querySelector('#oNm').value=DB.settings.name});
  L.querySelector('#oFile').onchange=e=>{const f=e.target.files[0];const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);DB.obligations=d.obligations||DB.obligations;DB.debts=d.debts||DB.debts;if(d.budgets)DB.budgets=d.budgets;if(d.name&&!L.querySelector('#oNm').value)L.querySelector('#oNm').value=d.name;L.querySelector('#oFileOk').textContent=`✓ اتقرا: ${DB.obligations.length} التزام و ${DB.debts.length} دين`}catch(x){toast('الملف مش مفهوم')}};r.readAsText(f)};
  L.querySelector('#go').onclick=()=>{const s=DB.settings;s.name=L.querySelector('#oNm').value.trim();s.openingBalance=+digits(L.querySelector('#oBal').value)||0;s.openingDate=today();s.expectedPayday=L.querySelector('#oPay').value||null;s.setupDone=true;save();
    pinSetup(()=>{L.classList.remove('hidden');L.innerHTML=`<div style="text-align:center;max-width:380px"><div style="font-size:52px">🙂</div><h1>تفعّل Face ID؟</h1><div class="sub" style="margin:8px 0 20px">عشان تفتح التطبيق بوشك بدل الرقم السري</div><button class="btn" id="fy">أيوه فعّله</button><div style="height:10px"></div><button class="btn sec" id="fn">بعدين</button></div>`;
      L.querySelector('#fy').onclick=async()=>{try{await registerFaceId();toast('Face ID اتفعّل ✓')}catch(e){toast('معرفتش، ممكن تفعله بعدين من الإعدادات')}unlock()};L.querySelector('#fn').onclick=unlock})}}

/* ---------- إشعارات ---------- */
async function checkNotify(){const s=DB.settings;if(!s.notif||!('Notification' in window)||Notification.permission!=='granted'||s.lastNotif===today())return;
  const r=allReminders().filter(x=>x.s.st!=='soon'||(x.s.days??9)<=1);if(!r.length)return;const body=r.slice(0,4).map(x=>x.who+': '+x.s.label).join('\n');
  try{const reg=await navigator.serviceWorker?.ready;if(reg)reg.showNotification('حصّالة — '+r.length+' حاجة محتاجة انتباهك',{body,icon:'icons/icon-192.png',tag:'daily'});else new Notification('حصّالة',{body})}catch(e){}s.lastNotif=today();save()}

/* ---------- المزامنة (Supabase) ---------- */
const SB_URL='https://skekxosdslehvdbswnqr.supabase.co';const SB_KEY='sb_publishable_fhIJGDm3NbDZ86iRYvXqLQ_z8cY1Q-k';
const AKEY='hassala.auth';
let AUTH=(()=>{try{return JSON.parse(localStorage.getItem(AKEY))}catch(e){return null}})();
let syncState={busy:false,last:+localStorage.getItem('hassala.lastSync')||0,err:null};let syncT=null;
const sbOn=()=>!!(SB_URL&&SB_KEY);
function setAuth(a){AUTH=a;if(a)localStorage.setItem(AKEY,JSON.stringify(a));else localStorage.removeItem(AKEY)}
function authFrom(j){return{access:j.access_token,refresh:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,uid:j.user&&j.user.id,email:j.user&&j.user.email}}
async function sbAuth(path,body){const r=await fetch(SB_URL+'/auth/v1/'+path,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.msg||j.error_description||j.message||('HTTP '+r.status));return j}
async function token(){if(!AUTH)throw new Error('auth');if(AUTH.exp-60000<Date.now()){try{setAuth(Object.assign(authFrom(await sbAuth('token?grant_type=refresh_token',{refresh_token:AUTH.refresh})),{}))}catch(e){if(/invalid|not found|revoked/i.test(e.message)){setAuth(null)}throw e}}return AUTH.access}
async function sbRest(method,q,body){const t=await token();const r=await fetch(SB_URL+'/rest/v1/'+q,{method,headers:{apikey:SB_KEY,Authorization:'Bearer '+t,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error('HTTP '+r.status+' '+(await r.text()).slice(0,120));return method==='GET'?r.json():null}
function remoteShape(d){const o=JSON.parse(JSON.stringify(d));o.settings=Object.assign(sharedSettings(o.settings),{u:d.settings.u||0});return o}
async function syncNow(quiet){if(!sbOn()||!AUTH||syncState.busy||!navigator.onLine)return;syncState.busy=true;syncState.err=null;
  try{const rows=await sbRest('GET','vault?select=data&user_id=eq.'+AUTH.uid);const R=rows[0]?rows[0].data:null;stamp();
    const M=mergeDB(DB,R);const mr=JSON.stringify(remoteShape(M));
    if(!R||mr!==JSON.stringify(R))await sbRest('POST','vault?on_conflict=user_id',{user_id:AUTH.uid,data:JSON.parse(mr),updated_at:new Date().toISOString()});
    const changed=JSON.stringify(M)!==JSON.stringify(DB);DB=M;SNAP=snapshot();localStorage.setItem(KEY,JSON.stringify(DB));
    syncState.last=Date.now();localStorage.setItem('hassala.lastSync',syncState.last);
    if(changed&&!$('#app').classList.contains('hidden')&&$('#sheet').classList.contains('hidden'))render();
    if(!quiet)toast('اتزامن ✓')}
  catch(e){syncState.err=/PGRST205|42P01|does not exist|HTTP 404/.test(e.message)?'جدول vault مش موجود في Supabase — اعمل خطوة SQL Editor ('+e.message.slice(0,60)+')':/42501|row-level|HTTP 401|HTTP 403|JWT/i.test(e.message)?'مشكلة صلاحيات: '+e.message:/Failed to fetch|NetworkError|Load failed/i.test(e.message)?'مفيش اتصال بـ Supabase ('+e.message+')':e.message;if(!quiet)toast('المزامنة وقعت: '+e.message)}finally{syncState.busy=false;const el=$('#syncDot');if(el)el.outerHTML=syncDot()}}
function scheduleSync(){if(!sbOn()||!AUTH)return;clearTimeout(syncT);syncT=setTimeout(()=>syncNow(true),1500)}
function syncDot(){if(!sbOn()||!AUTH)return'<span id="syncDot"></span>';const ok=!syncState.err;return`<span id="syncDot" class="tag ${ok?'paid':'late'}" style="margin-inline-start:6px">${ok?'☁️ متزامن':'☁️ مش متزامن'}</span>`}
function syncCard(){if(!sbOn())return`<div class="card"><div class="sub">المزامنة بين الموبايل واللاب لسه بتتجهز.</div></div>`;
  if(!AUTH)return`<div class="card"><div class="sub" style="margin-bottom:10px">اعمل حساب لحصّالة بإيميلك وباسورد جديد تختاره (أول مرة: دوس <b>حساب جديد</b>). وعلى أي جهاز تاني ادخل بنفس الإيميل والباسورد ودوس <b>دخول</b>.</div>
  <label class="f"><span>الإيميل</span><input id="aE" type="email" autocomplete="username" style="direction:ltr"></label><label class="f"><span>باسورد حصّالة (٨ حروف على الأقل)</span><input id="aP" type="password" autocomplete="current-password" style="direction:ltr"></label>
  <div class="grid2"><button class="btn" data-act="login">دخول</button><button class="btn sec" data-act="signup">حساب جديد</button></div></div>`;
  const t=syncState.last?new Date(syncState.last):null;
  return`<div class="card"><div class="kv"><span>الحساب</span><span style="direction:ltr">${esc(AUTH.email||'')}</span></div><div class="kv"><span>آخر مزامنة</span><span>${t?fmtD(iso(t))+' '+pad2(t.getHours())+':'+pad2(t.getMinutes()):'—'}</span></div>${syncState.err?`<div class="sub up">${esc(syncState.err)}</div>`:''}
  <div class="grid2" style="margin-top:10px"><button class="btn" data-act="syncNow">☁️ زامن دلوقتي</button><button class="btn sec" data-act="logout">خروج</button></div></div>`}
Object.assign(ACT,{
  async login(){const e=$('#aE').value.trim(),p=$('#aP').value;if(!e||!p)return toast('اكتب الإيميل والباسورد');try{setAuth(authFrom(await sbAuth('token?grant_type=password',{email:e,password:p})));stamp();DB.settings.u=0;DB.budgetsU=0;localStorage.setItem(KEY,JSON.stringify(DB));toast('دخلت ✓ بزامن...');await syncNow(true);toast('اتزامن ✓');render()}catch(x){toast(/confirm/i.test(x.message)?'افتح الإيميل ودوس على لينك التأكيد الأول':/invalid login/i.test(x.message)?'الإيميل أو الباسورد غلط — لو أول مرة دوس "حساب جديد"':'مشكلة: '+x.message)}},
  async signup(){const e=$('#aE').value.trim(),p=$('#aP').value;if(!e||p.length<8)return toast('الباسورد ٨ حروف على الأقل');try{const j=await sbAuth('signup',{email:e,password:p});if(j.access_token){setAuth(authFrom(j));await syncNow(true);toast('الحساب اتعمل واتزامن ✓');render()}else toast('ابعتلك إيميل تأكيد. دوس على اللينك وارجع دوس دخول')}catch(x){toast(/already|registered|exists/i.test(x.message)?'الإيميل ده عنده حساب بالفعل — دوس دخول':'معرفتش أعمل الحساب: '+x.message)}},
  async syncNow(){await syncNow();render()},
  logout(){setAuth(null);toast('خرجت. البيانات لسه على الجهاز ده');render()}
});
window.addEventListener('online',()=>syncNow(true));
setInterval(()=>{if(!document.hidden)syncNow(true)},60000);

/* ---------- تشغيل ---------- */
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
let hiddenAt=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else{if(DB.settings.pinHash&&hiddenAt&&Date.now()-hiddenAt>60000){hiddenAt=0;lockScreen()}else syncNow(true)}});
async function boot(){SNAP=snapshot();await hashImport();$('#app').classList.add('hidden');if(!DB.settings.setupDone)return onboarding();if(DB.settings.pinHash)return lockScreen();unlock()}
if(typeof module!=='undefined'){module.exports={mergeDB,stamp,snapshot,setSNAP:()=>{SNAP=snapshot()},parseLine,splitEntries,parseAmount,norm,setDB:d=>{DB=d},getDB:()=>DB,oblStatus,debtStatus,periods,periodStats,balance,advisor,allReminders,debtBalance,simulatePlan,debtPlan}}else boot();
