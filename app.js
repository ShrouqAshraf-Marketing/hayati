/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=v=>Number(v)||0;
const money=v=>new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2}).format(N(v))+' '+(S.cur==='EGP'?'ج.م':S.cur);
const pad=n=>String(n).padStart(2,'0');
const DOW=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const DEF={cur:'EGP',tz:'Africa/Cairo',city:'السويس',lat:29.9668,lng:32.5498,method:'egypt',asr:1,theme:'light',hidden:[],alerts:{الفجر:true,الظهر:true,العصر:true,المغرب:true,العشاء:true},before:10,salEvery:120,wake:'10:00',sleep:'02:00',morning:'10:15',evening:'17:00',wirdTime:'16:00',wirdPages:2,favs:[],live:true,reviewTime:'01:15',workStart:'17:00',workEnd:'01:00',workDays:[0,1,2,3,4],habits:['prayers','wird','rest'],custom:[]};
let S={...DEF};
function nowParts(d=new Date()){let p;try{p=new Intl.DateTimeFormat('en-GB',{timeZone:S.tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(d)}catch(e){S.tz='Africa/Cairo';return nowParts(d)}
const o={};p.forEach(x=>o[x.type]=x.value);return{date:`${o.year}-${o.month}-${o.day}`,min:+o.hour*60+ +o.minute,sec:+o.second}}
const today=()=>nowParts().date;
const D=s=>new Date(s+'T12:00:00Z');
const iso=d=>d.toISOString().slice(0,10);
const addDays=(s,n)=>{const d=D(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const addMonths=(s,n,day)=>{const d=D(s),want=day||d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(want,last));return iso(d)};
const diff=(a,b)=>Math.round((D(a)-D(b))/864e5);
const fmtDate=(s,o={weekday:'short',day:'numeric',month:'short'})=>s?new Intl.DateTimeFormat('ar-EG',{...o,timeZone:'UTC'}).format(D(s)):'';
const fmtTime=m=>{m=((Math.round(m)%1440)+1440)%1440;const h=Math.floor(m/60);return `${h%12||12}:${pad(m%60)} ${h<12?'ص':'م'}`};
const hm=s=>{const[a,b]=String(s||'0:0').split(':');return +a*60+ +b};
const rel=s=>{const n=diff(s,today());return n===0?'النهارده':n===1?'بكرة':n===-1?'امبارح':n>0?`بعد ${n} يوم`:`متأخر ${-n} يوم`};

/* ---------- prayer times (standard solar formulas) ---------- */
const METHODS={egypt:['الهيئة المصرية العامة للمساحة',19.5,17.5],mwl:['رابطة العالم الإسلامي',18,17],makkah:['أم القرى',18.5,0,90],karachi:['جامعة العلوم الإسلامية بكراتشي',18,18],isna:['أمريكا الشمالية ISNA',15,15]};
const PR=['الفجر','الشروق','الظهر','العصر','المغرب','العشاء'];
const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI,fix=(x,m)=>((x%m)+m)%m;
function tzOffset(date){const d=D(date),p=nowParts(d);return(p.min-720+(p.date>date?1440:p.date<date?-1440:0))/60}
function prayerTimes(date,c=S){
 const jd=D(date).getTime()/864e5+2440587.5-0.5-c.lng/360;
 const sun=t=>{const n=jd+t-2451545,g=rad(fix(357.529+.98560028*n,360)),q=fix(280.459+.98564736*n,360),L=rad(fix(q+1.915*Math.sin(g)+.02*Math.sin(2*g),360)),e=rad(23.439-.00000036*n);
  const RA=fix(deg(Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)))/15,24);return{dec:Math.asin(Math.sin(e)*Math.sin(L)),eq:q/15-RA}};
 const noon=t=>fix(12-sun(t).eq,24);
 const ang=(a,t,before)=>{const d=sun(t).dec,l=rad(c.lat),x=(-Math.sin(rad(a))-Math.sin(d)*Math.sin(l))/(Math.cos(d)*Math.cos(l));const h=deg(Math.acos(Math.max(-1,Math.min(1,x))))/15;return noon(t)+(before?-h:h)};
 const m=METHODS[c.method]||METHODS.egypt,asrA=-deg(Math.atan(1/(c.asr+Math.tan(Math.abs(rad(c.lat)-sun(13/24).dec)))));
 const mag=ang(.833,18/24);
 const h=[ang(m[1],5/24,true),ang(.833,6/24,true),noon(.5),ang(asrA,13/24),mag,m[3]?mag+m[3]/60:ang(m[2],18/24)];
 const off=tzOffset(date)-c.lng/15;
 return h.map(x=>Math.round(fix(x+off,24)*60));
}
function nextPrayer(){const n=nowParts(),t=prayerTimes(n.date);for(const i of[0,2,3,4,5])if(t[i]>n.min)return{name:PR[i],at:t[i],left:t[i]-n.min};const f=prayerTimes(addDays(n.date,1))[0];return{name:PR[0],at:f,left:1440-n.min+f}}
const dur=m=>m>=60?`${Math.floor(m/60)} س و ${m%60} د`:`${m} دقيقة`;

/* Texts limited to Quran and well-known narrations; each carries its source. [text, count, source] */
const KURSI=['اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ'];
const SAYYID='اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ';
const SURAHS='سورة الإخلاص وسورة الفلق وسورة الناس';
const BISM='بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ';
const common=[[SAYYID,1,'البخاري 6306 — سيد الاستغفار، ومن قاله موقنًا به فمات من يومه أو ليلته دخل الجنة'],[SURAHS,3,'أبو داود 5082 والترمذي 3575 — «تكفيك من كل شيء»'],[BISM,3,'أبو داود 5088 والترمذي 3388 — من قالها ثلاثًا لم يضره شيء'],['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',100,'مسلم 2692']];
const ADHKAR={
'الصباح':[[KURSI[0],1,'سورة البقرة 255'],['أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',1,'مسلم 2723 (مطلع الذكر)'],['اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',1,'الترمذي 3391 وأبو داود 5068'],...common],
'المساء':[[KURSI[0],1,'سورة البقرة 255'],['أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',1,'مسلم 2723 (مطلع الذكر)'],['اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ',1,'الترمذي 3391 وأبو داود 5068'],['أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',3,'أصله في مسلم 2709، والتكرار ثلاثًا عند الترمذي'],...common],
'النوم':[['بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',1,'البخاري 6324'],[KURSI[0],1,'البخاري 2311 — لا يزال عليك من الله حافظ'],[SURAHS,3,'البخاري 5017'],['سُبْحَانَ اللَّهِ',33,'البخاري 5361 ومسلم 2727'],['الْحَمْدُ لِلَّهِ',33,'البخاري 5361 ومسلم 2727'],['اللَّهُ أَكْبَرُ',34,'البخاري 5361 ومسلم 2727']],
'بعد الصلاة':[['أَسْتَغْفِرُ اللَّهَ',3,'مسلم 591'],['اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ ذَا الْجَلَالِ وَالْإِكْرَامِ',1,'مسلم 591'],['سُبْحَانَ اللَّهِ',33,'مسلم 597'],['الْحَمْدُ لِلَّهِ',33,'مسلم 597'],['اللَّهُ أَكْبَرُ',33,'مسلم 597'],['لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',1,'مسلم 597 — تمام المئة'],['اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',1,'أبو داود 1522']],
'الاستيقاظ':[['الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',1,'البخاري 6312']]};
const DUAS=[
['قرآن','رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ','البقرة 201'],
['قرآن','رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً ۚ إِنَّكَ أَنْتَ الْوَهَّابُ','آل عمران 8'],
['الرزق والتوفيق','رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ','القصص 24'],
['الرزق والتوفيق','اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى','مسلم 2721'],
['الرزق والتوفيق','اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ','الترمذي 3563 (حسنه الترمذي)'],
['تيسير الأمور','رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي','طه 25-26'],
['تيسير الأمور','اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا','صحيح ابن حبان 974'],
['الطمأنينة','اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ','البخاري 6369'],
['الطمأنينة','يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ','الترمذي 2140'],
['الطمأنينة','لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ','الأنبياء 87'],
['الاستغفار','رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ','الأعراف 23'],
['الاستغفار','أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ','البخاري 6307'],
['الاستغفار',SAYYID,'البخاري 6306']];
const SALAWAT=[['اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ','الصلاة الإبراهيمية — البخاري 3370'],['اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ','صيغة مختصرة عامة، امتثالًا للأحزاب 56'],['صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ','صيغة مختصرة']];
const CITIES={'القاهرة':[30.0444,31.2357],'الجيزة':[30.0131,31.2089],'الإسكندرية':[31.2001,29.9187],'بورسعيد':[31.2653,32.3019],'السويس':[29.9668,32.5498],'الإسماعيلية':[30.5965,32.2715],'المنصورة':[31.0409,31.3785],'طنطا':[30.7865,31.0004],'الزقازيق':[30.5877,31.502],'دمنهور':[31.0341,30.4682],'دمياط':[31.4165,31.8133],'شبين الكوم':[30.5586,31.0103],'بنها':[30.4591,31.1858],'كفر الشيخ':[31.1107,30.9388],'الفيوم':[29.3084,30.8428],'بني سويف':[29.0661,31.0994],'المنيا':[28.1099,30.7503],'أسيوط':[27.181,31.1837],'سوهاج':[26.5591,31.6957],'قنا':[26.1551,32.716],'الأقصر':[25.6872,32.6396],'أسوان':[24.0889,32.8998],'الغردقة':[27.2579,33.8116],'مطروح':[31.3543,27.2373],'العريش':[31.1321,33.8033]};

/* ---------- storage: IndexedDB on this device, no record limit ---------- */
let recs={},mode='loading',syncNote='',idb=null;
const dl=true;
const newId=()=>(1e13-Date.now()).toString(36).padStart(9,'0')+Math.random().toString(36).slice(2,7);
const openDB=()=>new Promise((ok,no)=>{const r=indexedDB.open('hayati',1);r.onupgradeneeded=()=>r.result.createObjectStore('recs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
let pendingWrites=0;
function write(id,val){
 if(val)recs[id]=val;else delete recs[id];
 if(id==='settings')applySettings();
 const fail=()=>{pendingWrites=0;syncNote='آخر تعديل ما اتحفظش (ممكن مساحة الموبايل مليانة). خدي نسخة احتياطية دلوقتي.';render()};
 try{const tx=idb.transaction('recs','readwrite');pendingWrites++;val?tx.objectStore('recs').put(val,id):tx.objectStore('recs').delete(id);tx.oncomplete=()=>pendingWrites--;tx.onabort=fail}catch(e){fail()}
}
const put=(o,id=newId())=>{const{id:_,...v}=o;write(id,v);return id};
const del=id=>write(id,null);
const all=t=>Object.entries(recs).filter(([,v])=>v.t===t).map(([id,v])=>({id,...v}));
const get=id=>recs[id]&&{id,...recs[id]};
const dayRec=(d=today())=>({t:'day',date:d,prayers:{},adhkar:{},salawat:0,tasbih:0,pages:0,...(recs['day-'+d]||{})});
const saveDay=r=>write('day-'+r.date,r);
const saveS=patch=>write('settings',{...S,...patch,t:'settings'});
function applySettings(){S={...DEF,...(recs.settings||{})};const r=document.documentElement;if(S.theme==='auto')delete r.dataset.theme;else r.dataset.theme=S.theme}
async function boot(){
 document.documentElement.lang='ar';document.documentElement.dir='rtl';
 try{idb=await openDB();
  await new Promise((ok,no)=>{const tx=idb.transaction('recs'),c=tx.objectStore('recs').openCursor();c.onsuccess=()=>{const x=c.result;if(x){recs[x.key]=x.value;x.continue()}};tx.oncomplete=ok;tx.onerror=()=>no(tx.error)});
 }catch(e){document.querySelector('main').innerHTML='<div class="card">المتصفح مانع الحفظ على الجهاز. افتحي التطبيق في Chrome من غير وضع التصفح الخفي.</div>';return}
 mode='local';applySettings();render();
 navigator.storage?.persist?.().catch(()=>{});
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}

/* ---------- record forms ---------- */
const CATS=['طعام','مواصلات','تسوق','فواتير','دراسة','صحة','ترفيه','التزامات','أخرى'];
const f=(k,label,type='text',extra)=>({k,label,type,extra});
const TYPES={
 tx:['معاملة',[f('kind','النوع','select',['مصروف','دخل']),f('amount','المبلغ','number'),f('cat','التصنيف','select',CATS),f('date','التاريخ','date'),f('note','الوصف / مصدر الدخل أو المشروع')]],
 budget:['ميزانية تصنيف',[f('cat','التصنيف','select',CATS),f('amount','الميزانية الشهرية','number')]],
 goal:['هدف ادخار',[f('name','الهدف'),f('target','المبلغ المطلوب','number'),f('saved','المدّخر حاليًا','number'),f('due','قبل تاريخ','date')]],
 debt:['دين أو قسط',[f('person','الشخص / الجهة'),f('dir','النوع','select',['عليا','ليا']),f('amount','المبلغ الكلي','number'),f('paid','المسدَّد','number'),f('inst','قيمة القسط','number'),f('due','السداد القادم','date')]],
 task:['مهمة',[f('title','المهمة'),f('prio','الأولوية','select',['عالية','متوسطة','عادية']),f('area','المجال','select',['شخصي','شغل','دراسة']),f('start','تبدأ','date'),f('due','تنتهي','date'),f('time','الساعة','time'),f('minutes','المدة بالدقايق','number'),f('repeat','التكرار','select',['بدون','يومي','أسبوعي','شهري']),f('project','المشروع'),f('link','رابط مرفق','url'),f('notes','ملاحظات','textarea')]],
 job:['طلب توظيف',[f('company','الشركة'),f('title','المسمى الوظيفي'),f('salary','الراتب المتوقع','number'),f('date','تاريخ التقديم','date'),f('status','الحالة','select',['تم التقديم','مقابلة','انتظار','قبول','رفض']),f('interview','تاريخ المقابلة','date'),f('time','ساعة المقابلة','time'),f('notes','ملاحظات الانترفيو','textarea')]],
 project:['مشروع / عميل',[f('name','المشروع أو الوظيفة'),f('client','العميل / الشركة'),f('income','الدخل المحصّل','number'),f('status','الحالة','select',['شغال','متوقف','خلص']),f('notes','ملاحظات','textarea')]],
 hours:['ساعات عمل',[f('date','اليوم','date'),f('hours','عدد الساعات','number'),f('project','الشغل / المشروع')]],
 skill:['مهارة / كورس / هدف',[f('name','الاسم'),f('kind','النوع','select',['مهارة','كورس','هدف مهني']),f('progress','نسبة الإنجاز %','number'),f('notes','ملاحظات','textarea')]],
 subject:['مادة',[f('name','اسم المادة'),f('term','الفصل الدراسي')]],
 lecture:['محاضرة',[f('subject','المادة','subject'),f('dow','اليوم','select',DOW),f('time','الساعة','time'),f('place','المكان')]],
 exam:['امتحان / تكليف',[f('subject','المادة','subject'),f('kind','النوع','select',['امتحان','اختبار','تكليف']),f('title','العنوان'),f('date','التاريخ','date'),f('time','الساعة','time'),f('grade','الدرجة','number'),f('max','من','number')]],
 chapter:['جزء من المنهج',[f('subject','المادة','subject'),f('title','الجزء / الفصل'),f('date','يوم المذاكرة','date')]],
 bill:['فاتورة أو التزام',[f('name','الاسم'),f('kind','النوع','select',['كهرباء','مياه','إنترنت','هاتف','اشتراك','إيجار','قسط','أخرى']),f('amount','المبلغ','number'),f('due','تاريخ الاستحقاق','date'),f('repeat','التكرار','select',['شهري','مرة واحدة']),f('remind','نبهني قبلها بكام يوم','number')]],
 event:['موعد أو مناسبة',[f('title','العنوان'),f('kind','النوع','select',['موعد','إجازة','يوم راحة','عيد ميلاد','مناسبة','رحلة','ملاحظة اليوم']),f('date','التاريخ','date'),f('end','لحد (اختياري)','date'),f('time','الساعة','time'),f('notes','ملاحظات','textarea')]],
};
const REQUIRED={tx:['amount','date'],budget:['amount'],goal:['name','target'],debt:['person','amount'],task:['title'],job:['company'],project:['name'],hours:['date','hours'],skill:['name'],subject:['name'],lecture:['subject','time'],exam:['subject','date'],chapter:['subject','title'],bill:['name','amount','due'],event:['title','date']};
function openForm(type,id,preset={}){
 const[label,fields]=TYPES[type],cur=id?get(id):{...preset};
 if(!id)fields.forEach(x=>{if(x.type==='date'&&['tx','hours','event','job'].includes(type)&&x.k==='date'&&!cur.date)cur.date=today()});
 if(fields.some(x=>x.type==='subject')&&!all('subject').length)return toast('ضيفي مادة الأول');
 const input=x=>{const v=cur[x.k]??'',a=`id="f-${x.k}" name="${x.k}"`;
  if(x.type==='select'||x.type==='subject'){const o=x.type==='subject'?all('subject').map(s=>s.name):x.extra;return`<select ${a}>${o.map(n=>`<option ${n===v?'selected':''}>${esc(n)}</option>`).join('')}</select>`}
  if(x.type==='textarea')return`<textarea ${a} rows="3">${esc(v)}</textarea>`;
  return`<input ${a} type="${x.type}" ${x.type==='number'?'step="any" min="0" inputmode="decimal"':''} value="${esc(v)}">`};
 const dlg=$('#dlg');
 dlg.innerHTML=`<form novalidate><h2>${id?'تعديل':'إضافة'} ${label}</h2><div class="form">${fields.map(x=>`<label class="${['textarea','url'].includes(x.type)||x===fields[0]?'wide':''}">${x.label}${input(x)}</label>`).join('')}</div><p id="err" class="tag bad" hidden></p><div class="line"><button class="pri">حفظ</button><button type="button" class="ghost" data-a="close">إلغاء</button>${id?`<button type="button" class="ghost" data-a="del" data-id="${id}" style="margin-inline-start:auto">حذف</button>`:''}</div></form>`;
 $('form',dlg).onsubmit=e=>{e.preventDefault();const o={...(id?recs[id]:preset),t:type};fields.forEach(x=>{const v=$('#f-'+x.k,dlg).value.trim();o[x.k]=x.type==='number'?(v===''?'':N(v)):v});
  const miss=(REQUIRED[type]||[]).filter(k=>o[k]===''||o[k]==null);if(miss.length){const er=$('#err',dlg);er.hidden=false;er.textContent='اكملي: '+miss.map(k=>fields.find(x=>x.k===k).label).join('، ');return}
  if(type==='task'&&!id)o.order=Date.now();
  if(type==='budget'){const old=all('budget').find(b=>b.cat===o.cat&&b.id!==id);if(old)del(old.id)}
  if(type==='skill'||type==='goal')o.hist={...o.hist,[today()]:N(type==='skill'?o.progress:o.saved)};
  put(o,id||undefined);dlg.close();render();toast('اتحفظ')};
 dlg.showModal();
}

/* ---------- domain actions ---------- */
function toggleTask(id){const t=get(id),done=!t.done;const o={...t,done,doneAt:done?today():''};
 if(done&&t.repeat&&t.repeat!=='بدون'&&!t.spawned){const base=t.due||today(),nx=s=>t.repeat==='يومي'?addDays(s,1):t.repeat==='أسبوعي'?addDays(s,7):addMonths(s,1);o.spawned=true;put({...t,done:false,spawned:false,doneAt:'',due:nx(base),start:t.start?nx(t.start):''})}
 put(o,id)}
function payBill(id){const b=get(id);put({t:'tx',kind:'مصروف',amount:N(b.amount),cat:b.kind==='قسط'||b.kind==='إيجار'?'التزامات':'فواتير',date:today(),note:'سداد '+b.name});
 if(b.repeat==='شهري'){const day=b.day||D(b.due).getUTCDate();put({...b,day,due:addMonths(b.due,1,day),lastPaid:today()},id)}else put({...b,paid:true,lastPaid:today()},id);
 toast('اتسجلت مدفوعة وانضافت للمصاريف')}
const billsOpen=()=>all('bill').filter(b=>!b.paid).sort((a,b)=>a.due.localeCompare(b.due));
const openTasks=()=>all('task').filter(t=>!t.done);
function score(t){const n=t.due?diff(t.due,today()):30;return({'عالية':30,'متوسطة':18,'عادية':8}[t.prio]||8)+(n<0?40:n===0?30:n===1?20:n<7?10:0)}
const smart=()=>openTasks().filter(t=>!t.start||t.start<=today()).sort((a,b)=>score(b)-score(a)||(a.time||'99').localeCompare(b.time||'99'));
function eventsOn(d){const out=[],dow=DOW[D(d).getUTCDay()];
 all('event').forEach(e=>{const hit=e.kind==='عيد ميلاد'?e.date.slice(5)===d.slice(5):e.date===d||(e.end&&e.date<=d&&d<=e.end);if(hit)out.push({id:e.id,type:'event',title:e.title,sub:e.kind,time:e.time})});
 all('task').forEach(t=>{if(t.due===d&&!t.done)out.push({id:t.id,type:'task',title:t.title,sub:'مهمة',time:t.time})});
 all('job').forEach(j=>{if(j.interview===d)out.push({id:j.id,type:'job',title:'مقابلة '+j.company,sub:'شغل',time:j.time})});
 all('exam').forEach(x=>{if(x.date===d)out.push({id:x.id,type:'exam',title:`${x.kind} ${x.subject}`,sub:'دراسة',time:x.time})});
 all('lecture').forEach(l=>{if(l.dow===dow)out.push({id:l.id,type:'lecture',title:'محاضرة '+l.subject,sub:l.place||'دراسة',time:l.time})});
 all('bill').forEach(b=>{if(b.due===d&&!b.paid)out.push({id:b.id,type:'bill',title:b.name,sub:'استحقاق '+money(b.amount)})});
 return out.sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'))}
const sum=a=>a.reduce((s,x)=>s+N(x.amount),0);
const monthTx=(m=today().slice(0,7))=>all('tx').filter(x=>x.date.startsWith(m));
function balance(){const a=all('tx');return sum(a.filter(x=>x.kind==='دخل'))-sum(a.filter(x=>x.kind!=='دخل'))}

/* ---------- view building blocks ---------- */
const card=(title,body,add,more='')=>`<section class="card"><div class="head"><h2>${title}</h2><div class="line">${more}${add?`<button data-a="add" data-type="${add}">+ إضافة</button>`:''}</div></div>${body}</section>`;
const list=(a,fn,empty)=>a.length?a.map(fn).join(''):`<div class="empty">${empty}</div>`;
const edit=(type,id)=>`<button class="ic" data-a="edit" data-type="${type}" data-id="${id}" aria-label="تعديل">✎</button>`;
const row=(type,x,title,sub,end='',lead='',cls='')=>`<div class="row ${cls}" ${type==='task'?`draggable="true" data-drag="${x.id}"`:''}>${lead}<div class="t"><b>${esc(title)}</b><small>${esc(sub)}</small></div>${end}${edit(type,x.id)}</div>`;
const bar=(p,c='')=>`<div class="bar ${c}"><i style="width:${Math.max(0,Math.min(100,p||0))}%"></i></div>`;
const join=(...a)=>a.filter(Boolean).join(' · ');
const taskRow=(t,order)=>row('task',t,t.title,join(t.prio,t.due&&rel(t.due),t.time&&fmtTime(hm(t.time)),t.project,t.minutes&&t.minutes+' د',t.repeat!=='بدون'&&t.repeat,t.notes),
 (t.link&&/^https:\/\//.test(t.link)?`<a href="${esc(t.link)}" target="_blank" rel="noopener">مرفق</a>`:'')+(order?`<button class="ic" data-a="move" data-id="${t.id}" data-d="-1" aria-label="لفوق">↑</button><button class="ic" data-a="move" data-id="${t.id}" data-d="1" aria-label="لتحت">↓</button>`:''),
 `<button class="check" data-a="done" data-id="${t.id}" aria-label="تم">✓</button>`,t.done?'done':'');
const billRow=b=>{const n=diff(b.due,today());return row('bill',b,b.name,join(b.kind,money(b.amount),fmtDate(b.due),b.repeat),b.paid?'<span class="tag ok">مدفوعة</span>':`<span class="tag ${n<0?'bad':n<=N(b.remind||3)?'warn':''}">${rel(b.due)}</span><button data-a="pay" data-id="${b.id}">دفعت</button>`)};
const evRow=e=>row(e.type,e,e.title,join(e.time&&fmtTime(hm(e.time)),e.sub));

function arc(){
 const n=nowParts(),t=prayerTimes(n.date),nx=nextPrayer(),a=t[0],b=t[5];
 const at=m=>{const p=Math.max(0,Math.min(1,(m-a)/(b-a))),x=320-290*p+0,y=118-Math.sin(Math.PI*p)*88;return[x,y]};
 const path=Array.from({length:41},(_,i)=>at(a+(b-a)*i/40).map(v=>v.toFixed(1)).join(',')).join(' ');
 const sun=at(n.min);
 return`<svg class="arc" viewBox="0 15 350 115" role="img" aria-label="مواقيت الصلاة النهارده"><polyline points="${path}" fill="none" stroke="var(--gold)" stroke-width="1.5" stroke-dasharray="3 4"/>
 ${[0,2,3,4,5].map(i=>{const[x,y]=at(t[i]),c=nx.name===PR[i];return`<circle cx="${x}" cy="${y}" r="${c?6:4}" fill="${c?'var(--sage)':'var(--card)'}" stroke="var(--sage)" stroke-width="2"/>`}).join('')}
 ${n.min>a&&n.min<b?`<circle cx="${sun[0]}" cy="${sun[1]}" r="8" fill="var(--gold)"/>`:''}</svg><div class="times">${[0,2,3,4,5].map(i=>`<div class="${nx.name===PR[i]?'nx':''}">${PR[i]}<b>${fmtTime(t[i])}</b></div>`).join('')}</div>`}

const V={};
V.today=()=>{const d=today(),n=nowParts(),nx=nextPrayer(),r=dayRec();
 const tasks=smart().filter(t=>t.due&&t.due<=d),doneToday=all('task').filter(t=>t.doneAt===d);
 const prayed=Object.values(r.prayers).filter(Boolean).length;
 const total=tasks.length+doneToday.length,pct=total?Math.round(doneToday.length/total*100):0;
 const spent=sum(all('tx').filter(x=>x.date===d&&x.kind!=='دخل'));
 const top=smart()[0];
 const soon=[];for(let i=0;i<8&&soon.length<5;i++){const x=addDays(d,i);eventsOn(x).filter(e=>e.type!=='task'&&e.type!=='bill').forEach(e=>soon.length<5&&soon.push({...e,sub:join(i?rel(x):'النهارده',e.sub)}))}
 const bills=billsOpen().filter(b=>diff(b.due,d)<=7);
 return`<div class="hero"><div class="mut">${fmtDate(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div><h1>${n.min<720&&n.min>=240?'صباح الخير':'مساء الخير'}</h1>
 <div id="next">${nx.name} بعد <b>${dur(nx.left)}</b> · ${esc(S.city)}</div>${arc()}</div>
 <div class="card"><div class="head"><h2>أهم حاجة النهارده</h2><span class="tag">${prayed}/5 صلوات</span></div>${top?taskRow(top):'<div class="empty">مفيش مهام. ضيفي أول مهمة وهتظهر أهم واحدة هنا.</div>'}
 <div class="mut" style="margin-top:8px">إنجاز مهام اليوم ${pct}% (${doneToday.length} من ${total})</div>${bar(pct)}</div>
 <div class="grid">
 ${todayExtras()}
 ${card('مهام النهارده',list(tasks,t=>taskRow(t),'مفيش مهام مستحقة النهارده.'),'task')}
 ${card('فلوسك',`<div class="big">${money(balance())}</div><div class="mut">الرصيد من كل اللي سجلتيه</div><div class="row"><div class="t">مصاريف النهارده</div><b class="num">${money(spent)}</b></div>${budgetRows(true)}`,'tx')}
 ${card('مواعيد قادمة',list(soon,evRow,'مفيش مواعيد في الأسبوع الجاي.'),'event')}
 ${card('فواتير قرّبت',list(bills,billRow,'مفيش فواتير خلال ٧ أيام.'),'bill')}
 </div>`};

function budgetRows(alertsOnly){const spent={};monthTx().filter(x=>x.kind!=='دخل').forEach(x=>spent[x.cat]=(spent[x.cat]||0)+N(x.amount));
 let b=all('budget').map(x=>({...x,s:spent[x.cat]||0,p:x.amount?(spent[x.cat]||0)/x.amount*100:0}));
 if(alertsOnly)b=b.filter(x=>x.p>=80);
 return b.map(x=>`<div class="row"><div class="t"><b>${esc(x.cat)}</b> <span class="tag ${x.p>100?'bad':x.p>=80?'warn':''}">${x.p>100?'تجاوزتي':x.p>=80?'قربتي من الحد':'تمام'}</span><small>${money(x.s)} من ${money(x.amount)} · الباقي ${money(x.amount-x.s)}</small>${bar(x.p,x.p>100?'bad':x.p>=80?'warn':'')}</div>${alertsOnly?'':edit('budget',x.id)}</div>`).join('')||(alertsOnly?'':'<div class="empty">حددي ميزانية لأي تصنيف وهننبهك عند ٨٠٪.</div>')}

let period='month',month='';
V.finance=()=>{const d=today();month=month||d.slice(0,7);
 const days=period==='week'?Array.from({length:7},(_,i)=>addDays(d,i-6)):Array.from({length:new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate()},(_,i)=>month+'-'+pad(i+1));
 const tx=all('tx').filter(x=>days.includes(x.date)).sort((a,b)=>b.date.localeCompare(a.date));
 const out=tx.filter(x=>x.kind!=='دخل'),inc=sum(tx)-sum(out),per=days.map(x=>sum(out.filter(t=>t.date===x))),max=Math.max(...per,1);
 const cats=CATS.map(c=>[c,sum(out.filter(x=>x.cat===c))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 return`<h1>المالية</h1><div class="line"><button data-a="period" data-v="week" aria-pressed="${period==='week'}">آخر ٧ أيام</button><button data-a="period" data-v="month" aria-pressed="${period==='month'}">شهر</button>${period==='month'?`<input type="month" id="month" value="${month}" style="width:auto">`:''}<button class="pri" data-a="add" data-type="tx">+ معاملة</button></div>
 <div class="grid">
 ${card('الملخص',`<div class="row"><div class="t">الدخل</div><b>${money(inc)}</b></div><div class="row"><div class="t">المصاريف</div><b>${money(sum(out))}</b></div><div class="row"><div class="t">الصافي</div><b>${money(inc-sum(out))}</b></div><div class="mut">المصاريف يوم بيوم (أعلى يوم ${money(Math.max(...per))})</div><div class="cols">${per.map((v,i)=>`<div style="height:${v/max*100}%" title="${days[i]}: ${v}"></div>`).join('')}</div>`)}
 ${card('فلوسك راحت فين',list(cats,([c,v])=>`<div class="row"><div class="t">${c} <small>${money(v)} · ${Math.round(v/sum(out)*100)}%</small>${bar(v/cats[0][1]*100)}</div></div>`,'سجلي مصاريف علشان يظهر التقسيم.'))}
 ${card('ميزانيات الشهر الحالي',budgetRows(false),'budget')}
 ${card('أهداف الادخار',list(all('goal'),g=>`<div class="row"><div class="t"><b>${esc(g.name)}</b><small>${money(g.saved)} من ${money(g.target)} ${g.due?'· '+fmtDate(g.due):''}</small>${bar(g.saved/g.target*100)}</div>${edit('goal',g.id)}</div>`,'مفيش أهداف لسه.'),'goal')}
 ${card('الديون والأقساط',list(all('debt'),x=>row('debt',x,x.person,join(x.dir,'الباقي '+money(x.amount-N(x.paid)),x.inst&&'القسط '+money(x.inst),x.due&&rel(x.due))),'لا ديون مسجلة.'),'debt')}
 ${card('المعاملات',list(tx,x=>row('tx',x,x.note||x.cat,join(x.cat,fmtDate(x.date)),`<b class="num" style="color:var(${x.kind==='دخل'?'--sage':'--fg'})">${x.kind==='دخل'?'+':'−'} ${money(x.amount)}</b>`),'مفيش معاملات في الفترة دي.'),'tx')}
 </div>`};

let tf='today',avail=120;
V.tasks=()=>{const d=today(),a=all('task').sort((x,y)=>N(x.order)-N(y.order));
 const F={today:['النهارده',t=>t.due&&t.due<=d&&!t.done||t.doneAt===d],week:['الأسبوع',t=>t.due&&t.due<=addDays(d,6)&&(!t.done||t.due>=d)],month:['الشهر',t=>t.due&&t.due.slice(0,7)===d.slice(0,7)],open:['غير مكتملة',t=>!t.done],late:['متأخرة',t=>!t.done&&t.due&&t.due<d],all:['الكل',()=>true]};
 const shown=a.filter(F[tf][1]),done=shown.filter(t=>t.done).length;
 let left=avail;const plan=smart().filter(t=>{const m=N(t.minutes)||30;if(m<=left){left-=m;return true}});
 const pr={};a.forEach(t=>{if(t.project){pr[t.project]=pr[t.project]||[0,0];pr[t.project][1]++;if(t.done)pr[t.project][0]++}});
 return`<h1>المهام</h1><div class="chips">${Object.entries(F).map(([k,v])=>`<button data-a="tf" data-v="${k}" aria-pressed="${tf===k}">${v[0]}</button>`).join('')}</div>
 ${card(`${F[tf][0]} · إنجاز ${shown.length?Math.round(done/shown.length*100):0}%`,list(shown,t=>taskRow(t,true),'مفيش مهام هنا.'),'task')}
 <div class="grid">${card('ترتيب مقترح',`<label>الوقت المتاح بالدقايق<input type="number" id="avail" value="${avail}" min="15" step="15"></label><div class="mut">حسب الأولوية والتأخير والميعاد. المهمة من غير مدة محسوبة ٣٠ دقيقة.</div>${list(plan,(t,i)=>`<div class="row"><b>${i+1}</b><div class="t">${esc(t.title)}<small>${t.minutes||30} دقيقة · ${t.prio}</small></div></div>`,'مفيش مهام تناسب الوقت ده.')}`)}
 ${card('المشاريع',list(Object.entries(pr),([n,[x,y]])=>`<div class="row"><div class="t">${esc(n)}<small>${x} من ${y}</small>${bar(x/y*100)}</div></div>`,'اكتبي اسم مشروع في أي مهمة وهيتجمع هنا.'))}</div>`};

V.work=()=>{const hs=all('hours').sort((a,b)=>b.date.localeCompare(a.date)),mh=hs.filter(h=>h.date.startsWith(today().slice(0,7))).reduce((s,h)=>s+N(h.hours),0);
 return`<h1>الشغل والمسار المهني</h1><div class="grid">
 ${card('طلبات التوظيف',list(all('job'),j=>row('job',j,j.company,join(j.title,j.status,j.salary&&money(j.salary),j.date&&'قدمتي '+fmtDate(j.date),j.interview&&'مقابلة '+fmtDate(j.interview),j.notes)),'سجلي أول وظيفة تقدمي عليها.'),'job')}
 ${card('المشاريع والعملاء',list(all('project'),p=>row('project',p,p.name,join(p.client,p.status,'الدخل '+money(p.income))),'مفيش مشاريع.'),'project')}
 ${card(`ساعات العمل · ${mh} ساعة الشهر ده`,list(hs.slice(0,15),h=>row('hours',h,h.hours+' ساعة',join(fmtDate(h.date),h.project)),'سجلي ساعات يومك.'),'hours')}
 ${card('مهام الشغل',list(openTasks().filter(t=>t.area==='شغل'),t=>taskRow(t),'مفيش مهام شغل مفتوحة.'),'',`<button data-a="add" data-type="task" data-area="شغل">+ إضافة</button>`)}
 ${card('مهاراتي وكورساتي',list(all('skill'),s=>`<div class="row"><div class="t"><b>${esc(s.name)}</b><small>${join(s.kind,N(s.progress)+'%')}</small>${bar(s.progress)}</div>${edit('skill',s.id)}</div>`,'ضيفي كورس أو مهارة.'),'skill')}
 ${card('الإجازات وأيام الراحة',list(all('event').filter(e=>['إجازة','يوم راحة'].includes(e.kind)),e=>row('event',e,e.title,join(e.kind,fmtDate(e.date),e.end&&'لحد '+fmtDate(e.end))),'مفيش إجازات مسجلة.'),'',`<button data-a="add" data-type="event" data-kind="إجازة">+ إضافة</button>`)}
 </div>`};

V.study=()=>{const subs=all('subject'),ex=all('exam').sort((a,b)=>a.date.localeCompare(b.date));
 return`<h1>الدراسة</h1><div class="grid">
 ${card('المواد',list(subs,s=>{const ch=all('chapter').filter(c=>c.subject===s.name),p=ch.length?Math.round(ch.filter(c=>c.done).length/ch.length*100):0;return`<div class="row"><div class="t"><b>${esc(s.name)}</b><small>${esc(join(s.term,'إنجاز '+p+'%'))}</small>${bar(p)}</div>${edit('subject',s.id)}</div>`},'ابدئي بإضافة مادة، وبعدها المحاضرات والامتحانات.'),'subject')}
 ${card('جدول المحاضرات',list(all('lecture').sort((a,b)=>DOW.indexOf(a.dow)-DOW.indexOf(b.dow)||a.time.localeCompare(b.time)),l=>row('lecture',l,l.subject,join(l.dow,fmtTime(hm(l.time)),l.place)),'مفيش محاضرات.'),'lecture')}
 ${card('الامتحانات والتكليفات',list(ex,x=>row('exam',x,`${x.kind}: ${x.subject}`,join(x.title,fmtDate(x.date),x.grade!==''&&x.grade!=null?`الدرجة ${x.grade}/${x.max||'؟'}`:rel(x.date))),'مفيش امتحانات.'),'exam')}
 ${card('المنهج وجدول المذاكرة',list(all('chapter').sort((a,b)=>(a.date||'9').localeCompare(b.date||'9')),c=>row('chapter',c,c.title,join(c.subject,c.date&&fmtDate(c.date)),'',`<button class="check" data-a="flag" data-id="${c.id}" aria-label="خلصت">✓</button>`,c.done?'done':''),'قسّمي المنهج لأجزاء.'),'chapter')}
 </div>`};

V.bills=()=>{const open=billsOpen();return`<h1>الفواتير والالتزامات</h1>${card(`المطلوب خلال ٣٠ يوم: ${money(sum(open.filter(b=>diff(b.due,today())<=30)))}`,list(open,billRow,'ضيفي الكهربا والنت والإيجار وأي قسط.'),'bill')}${all('bill').some(b=>b.paid)?card('مدفوعة',all('bill').filter(b=>b.paid).map(billRow).join('')):''}`};

let calView='month',sel='';
V.calendar=()=>{sel=sel||today();const first=sel.slice(0,8)+'01',start=D(first).getUTCDay();
 const cell=d=>`<button data-a="sel" data-v="${d}" class="${d===today()?'today':''}" aria-pressed="${d===sel}">${+d.slice(8)}${eventsOn(d).length?'<span class="dot"></span>':''}</button>`;
 const head=DOW.map(x=>`<b>${x.replace('ال','')}</b>`).join('');
 const ws=addDays(sel,-D(sel).getUTCDay());
 const body=calView==='month'?`<div class="cal">${head}${'<span></span>'.repeat(start)}${Array.from({length:new Date(Date.UTC(+sel.slice(0,4),+sel.slice(5,7),0)).getUTCDate()},(_,i)=>cell(sel.slice(0,8)+pad(i+1))).join('')}</div>`
 :calView==='week'?Array.from({length:7},(_,i)=>{const d=addDays(ws,i);return`<h3 style="margin-top:10px"><button class="ghost" data-a="sel" data-v="${d}">${fmtDate(d)}</button></h3>${list(eventsOn(d),evRow,'فاضي')}`}).join(''):'';
 const step=calView==='month'?0:calView==='week'?7:1;
 return`<h1>التقويم والمناسبات</h1><div class="line">${[['month','شهر'],['week','أسبوع'],['day','يوم']].map(([k,l])=>`<button data-a="cv" data-v="${k}" aria-pressed="${calView===k}">${l}</button>`).join('')}<button class="ghost" data-a="sel" data-v="${step?addDays(sel,-step):addMonths(sel,-1)}">السابق</button><button class="ghost" data-a="sel" data-v="${today()}">النهارده</button><button class="ghost" data-a="sel" data-v="${step?addDays(sel,step):addMonths(sel,1)}">التالي</button></div>
 ${card(fmtDate(sel,{month:'long',year:'numeric'}),body||'<div class="mut">عرض اليوم تحت.</div>')}
 ${card(fmtDate(sel,{weekday:'long',day:'numeric',month:'long'}),list(eventsOn(sel),evRow,'اليوم ده فاضي. ضيفي موعد أو ملاحظة.'),'',`<button data-a="add" data-type="event" data-date="${sel}">+ إضافة</button>`)}`};

let deen='صلاة',adh='الصباح',dua='قرآن',salIdx=0,counts={};
V.deen=()=>{const d=today(),r=dayRec(),t=prayerTimes(d),nx=nextPrayer();
 const tabs=`<h1>ديني</h1><div class="chips">${['صلاة','الصلاة على النبي ﷺ','الأذكار','الأدعية','وردي'].map(x=>`<button data-a="deen" data-v="${x}" aria-pressed="${deen===x}">${x}</button>`).join('')}</div>`;
 if(deen==='صلاة'){const week=Array.from({length:7},(_,i)=>addDays(d,i-6));
  return tabs+card(`${nx.name} بعد ${dur(nx.left)}`,PR.map((p,i)=>`<div class="row">${i===1?'<span style="width:26px"></span>':`<button class="check ${r.prayers[p]?'on':''}" data-a="prayed" data-v="${p}" aria-label="صليت ${p}" aria-pressed="${!!r.prayers[p]}">✓</button>`}<div class="t"><b>${p}</b></div><span class="num">${fmtTime(t[i])}</span>${i===1?'<span style="width:52px"></span>':`<button class="ghost" data-a="alert" data-v="${p}" aria-pressed="${!!S.alerts[p]}">${S.alerts[p]?'تنبيه':'صامت'}</button>`}</div>`).join(''))
  +card('انتظامك آخر ٧ أيام (اختياري)',week.map(x=>{const n=Object.values(dayRec(x).prayers).filter(Boolean).length;return`<div class="row"><div class="t">${fmtDate(x)} <small>${n}/5</small>${bar(n*20)}</div></div>`}).join(''))
  +`<div class="note">المواقيت محسوبة لـ <b>${esc(S.city)}</b> بطريقة ${METHODS[S.method][0]}. ممكن تختلف دقيقة أو اتنين عن أذان مسجدك. غيّري المدينة من <a href="#settings">الإعدادات</a>.</div>`}
 if(deen==='الصلاة على النبي ﷺ')return tabs+`<div class="card" style="text-align:center"><p class="zikr">${SALAWAT[salIdx][0]}</p><div class="mut">${SALAWAT[salIdx][1]}</div><button class="count" data-a="sal">${r.salawat}</button><div class="mut">اضغطي بعد كل مرة · عدد النهارده</div><div class="chips" style="justify-content:center;margin-top:8px">${SALAWAT.map((_,i)=>`<button data-a="salidx" data-v="${i}" aria-pressed="${salIdx===i}">صيغة ${i+1}</button>`).join('')}</div></div>`+card('آخر ٧ أيام',Array.from({length:7},(_,i)=>addDays(d,-i)).map(x=>`<div class="row"><div class="t">${fmtDate(x)}</div><b>${dayRec(x).salawat}</b></div>`).join(''))+`<div class="note">فترة التذكير بتتحدد من <a href="#alerts">التذكيرات</a>.</div>`;
 if(deen==='الأذكار'){const done=r.adhkar[adh]||[];return tabs+`<div class="chips">${Object.keys(ADHKAR).map(x=>`<button class="ghost" data-a="adh" data-v="${x}" aria-pressed="${adh===x}">${x}</button>`).join('')}</div><div class="mut">قرأتي ${done.length} من ${ADHKAR[adh].length}</div>`
  +ADHKAR[adh].map(([z,c,src],i)=>{const k=adh+i,left=done.includes(i)?0:c-(counts[k]||0);return`<div class="card"><p class="zikr">${z}</p><div class="mut">${src}</div><div class="line" style="margin-top:8px"><button class="${left?'pri':''}" data-a="zikr" data-v="${i}">${left?`قرأت · باقي ${left}`:'✓ تم (اضغطي للإلغاء)'}</button></div></div>`}).join('')
  +card('عداد التسبيح',`<button class="count" data-a="tasbih">${r.tasbih}</button><div class="line" style="justify-content:center"><button class="ghost" data-a="tzero">تصفير</button></div>`)}
 if(deen==='الأدعية'){const cats=['قرآن','الرزق والتوفيق','تيسير الأمور','الطمأنينة','الاستغفار','المفضلة'];const a=DUAS.map((x,i)=>[...x,i]).filter(x=>dua==='المفضلة'?S.favs.includes(x[3]):x[0]===dua);
  return tabs+`<div class="chips">${cats.map(x=>`<button class="ghost" data-a="dua" data-v="${x}" aria-pressed="${dua===x}">${x}</button>`).join('')}</div>`+(a.length?a.map(([,z,src,i])=>`<div class="card"><p class="zikr">${z}</p><div class="head"><span class="mut">${src}</span><button class="ghost" data-a="fav" data-v="${i}" aria-pressed="${S.favs.includes(i)}">${S.favs.includes(i)?'★ محفوظ':'☆ احفظي'}</button></div></div>`).join(''):'<div class="card empty">لسه ما حفظتيش أدعية.</div>')}
 let streak=0;for(let i=r.pages>=S.wirdPages?0:1;i<366&&dayRec(addDays(d,-i)).pages>=S.wirdPages;i++)streak++;
 return tabs+card('وردي من القرآن',`<div class="big">${r.pages} / ${S.wirdPages} صفحة</div>${bar(r.pages/S.wirdPages*100)}<div class="line" style="margin-top:10px"><button class="pri" data-a="page" data-v="1">+ صفحة</button><button data-a="page" data-v="-1">− صفحة</button><span class="tag ok">استمرارية ${streak} يوم</span></div><label style="margin-top:10px">وردك اليومي (صفحات)<input type="number" id="wird" min="1" value="${S.wirdPages}"></label>`)};

/* ---------- reminders, calendar export, assistant, settings ---------- */
const need=()=>'';
const ICS={prayers:'الصلوات (٣٠ يوم)',adhkar:'أذكار الصباح والمساء',salawat:'الصلاة على النبي ﷺ',wird:'الورد اليومي',sleep:'النوم والاستيقاظ',review:'مراجعة نهاية اليوم',tasks:'المهام',bills:'الفواتير',work:'المقابلات والمواعيد',study:'المحاضرات والامتحانات'};
function salTimes(){let a=hm(S.wake),b=hm(S.sleep);if(b<=a)b+=1440;const out=[];for(let m=a+N(S.salEvery);S.salEvery>=15&&m<b;m+=N(S.salEvery))out.push(m%1440);return out}
function buildICS(pick){
 const d0=today(),out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hayati//AR','CALSCALE:GREGORIAN'];
 const txt=s=>String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1');
 const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const utc=(date,min)=>new Date(Date.UTC(+date.slice(0,4),+date.slice(5,7)-1,+date.slice(8),0,min-tzOffset(date)*60)).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const ev=(uid,date,min,title,{rrule,before=0}={})=>{const local=date.replace(/-/g,'')+'T'+pad(Math.floor(min/60))+pad(min%60)+'00';
  out.push('BEGIN:VEVENT',`UID:${uid}@hayati`,`DTSTAMP:${stamp}`,rrule?`DTSTART:${local}`:`DTSTART:${utc(date,min)}`,'DURATION:PT10M',`SUMMARY:${txt(title)}`);
  if(rrule)out.push('RRULE:'+rrule);out.push('BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${txt(title)}`,`TRIGGER:-PT${before}M`,'END:VALARM','END:VEVENT')};
 const daily=(uid,time,title)=>ev(uid,d0,time,title,{rrule:'FREQ=DAILY'});
 if(pick.prayers)for(let i=0;i<30;i++){const d=addDays(d0,i),t=prayerTimes(d);[0,2,3,4,5].forEach(k=>{if(!S.alerts[PR[k]])return;ev(`p${d}-${k}`,d,t[k],'حان وقت صلاة '+PR[k]);if(N(S.before))ev(`pb${d}-${k}`,d,t[k]-N(S.before),`${PR[k]} بعد ${S.before} دقيقة`)})}
 if(pick.adhkar){daily('am',hm(S.morning),'أذكار الصباح');daily('pm',hm(S.evening),'أذكار المساء')}
 if(pick.salawat)salTimes().forEach((m,i)=>daily('sal'+i,m,'صلّي على النبي ﷺ'));
 if(pick.wird)daily('wird',hm(S.wirdTime),'وردك من القرآن');
 if(pick.sleep){daily('wake',hm(S.wake),'صباح الخير — أذكار الاستيقاظ وأهداف يومك');daily('sleep',hm(S.sleep),'ميعاد النوم — أذكار النوم')}
 if(pick.review)daily('review',hm(S.reviewTime),'وقت هادي تراجعي فيه يومك');
 if(pick.tasks)openTasks().forEach(t=>t.due&&t.due>=d0&&ev(t.id,t.due,t.time?hm(t.time):720,'مهمة: '+t.title,{before:t.time?30:0}));
 if(pick.bills)billsOpen().forEach(b=>ev(b.id+b.due,b.due,720,`فاتورة ${b.name} — ${b.amount} ${S.cur}`,{before:N(b.remind===''||b.remind==null?3:b.remind)*1440}));
 if(pick.work){all('job').forEach(j=>j.interview>=d0&&ev(j.id,j.interview,j.time?hm(j.time):600,'مقابلة '+j.company,{before:1440}));
  all('event').forEach(e=>{if(e.kind==='عيد ميلاد')ev(e.id,e.date,720,'عيد ميلاد: '+e.title,{rrule:'FREQ=YEARLY'});else if(e.date>=d0)ev(e.id,e.date,e.time?hm(e.time):600,e.title,{before:60})})}
 if(pick.study){all('exam').forEach(x=>x.date>=d0&&ev(x.id,x.date,x.time?hm(x.time):600,`${x.kind} ${x.subject}`,{before:1440}));
  all('lecture').forEach(l=>{let d=d0;while(DOW[D(d).getUTCDay()]!==l.dow)d=addDays(d,1);ev(l.id,d,hm(l.time),'محاضرة '+l.subject,{rrule:'FREQ=WEEKLY',before:30})})}
 out.push('END:VCALENDAR');return out.join('\r\n');
}
const field=(k,label,type='time',extra='')=>`<label>${label}<input id="s-${k}" data-s="${k}" type="${type}" value="${esc(S[k])}" ${extra}></label>`;
V.alerts=()=>`<h1>مركز التذكيرات</h1>
 <div class="note">التطبيق <b>ما يقدرش يبعت إشعارات وهو مقفول</b> من غير سيرفر. علشان التذكير يوصلك وهو مقفول: نزّلي ملف التقويم من تحت وضيفيه لتقويم موبايلك. لو ضفتي حاجة جديدة، نزّليه تاني.</div>
 ${permCard()}
 ${card('مواعيد التذكيرات',`<div class="form">${field('before','قبل الصلاة بكام دقيقة','number','min="0"')}${field('salEvery','الصلاة على النبي ﷺ كل (دقيقة، ١٥ أو أكتر)','number','min="15"')}${field('wake','الاستيقاظ')}${field('sleep','النوم')}${field('morning','أذكار الصباح')}${field('evening','أذكار المساء')}${field('wirdTime','الورد')}${field('reviewTime','مراجعة اليوم')}</div><div class="mut">تنبيه كل صلاة لوحدها من قسم <a href="#deen">ديني</a>. أيام تنبيه كل فاتورة من الفاتورة نفسها.</div><label class="line" style="margin-top:10px;flex-direction:row"><input type="checkbox" id="s-live" data-s="live" ${S.live?'checked':''}> فعّلي تذكيرات التطبيق وهو شغال</label>`)}
 ${card('إشعارات الخلفية عن طريق تقويم الموبايل',`${need()}<div class="grid" style="gap:4px">${Object.entries(ICS).map(([k,l])=>`<label class="line" style="flex-direction:row"><input type="checkbox" id="i-${k}" ${['prayers','bills','tasks','work','study','review'].includes(k)?'checked':''}> ${l}</label>`).join('')}</div><button class="pri" data-a="ics" ${dl?'':'disabled'} style="margin-top:10px">نزّلي ملف التقويم</button><div class="mut">على الآيفون: افتحي الملف واختاري «إضافة الكل». على أندرويد: استوردي الملف من calendar.google.com، وجوجل ممكن يتجاهل منبه الملف، فاظبطي إشعار افتراضي للتقويم. يُفضّل تعملي تقويم منفصل اسمه «حياتي» علشان تمسحيه وتستوردي من جديد من غير تكرار.</div>`)}`;

function describe(a){const T=TYPES[a.type]?.[0]||TYPES[recs[a.id]?.t]?.[0]||'',x=a.data||recs[a.id]||{};const L=TYPES[a.type||recs[a.id]?.t]?.[1]||[];
 return({add:'إضافة ',update:'تعديل ',delete:'حذف '}[a.op])+T+': '+(a.op==='delete'?(x.title||x.name||x.note||x.amount||''):L.filter(f=>x[f.k]!==undefined&&x[f.k]!=='').map(f=>`${f.label} ${x[f.k]}`).join('، '))}
function clean(a){if(!a||!['add','update','delete'].includes(a.op))return null;const type=a.op==='add'?a.type:recs[a.id]?.t;if(!TYPES[type])return null;if(a.op==='delete')return{op:a.op,id:a.id,type};
 const data={};for(const x of TYPES[type][1]){let v=a.data?.[x.k];if(v===undefined||v===null)continue;v=String(v);if(x.type==='number'){if(isNaN(+v)||+v<0)continue;v=+v}else if(x.type==='date'&&v&&!/^\d{4}-\d\d-\d\d$/.test(v))continue;else if(x.type==='time'&&v&&!/^\d\d:\d\d$/.test(v))continue;else if(x.type==='select'&&!x.extra.includes(v))continue;data[x.k]=v}
 if(a.op==='add'){for(const x of TYPES[type][1])if(data[x.k]===undefined)data[x.k]=x.type==='select'?x.extra[x.k==='prio'?1:0]:x.k==='date'&&type!=='chapter'?today():'';if((REQUIRED[type]||[]).some(k=>data[k]===''))return null}
 return{op:a.op,type,id:a.id,data}}
const SECTIONS=[['today','يومي','M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1 1M17 17l1 1M6 18l1-1M17 7l1-1M12 8a4 4 0 100 8 4 4 0 000-8'],['finance','المالية','M3 7h16a2 2 0 012 2v9H3zM3 7l12-3v3M16 13h2'],['tasks','المهام','M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2'],['deen','ديني','M16 4a8 8 0 104 12A7 7 0 0116 4'],['work','الشغل','M3 8h18v11H3zM9 8V5h6v3M3 13h18'],['study','الدراسة','M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5'],['bills','الفواتير','M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'],['calendar','التقويم','M4 6h16v15H4zM4 10h16M8 3v4M16 3v4'],['alerts','التذكيرات','M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4'],['review','مراجعتي','M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM9 12l2 2 4-4'],['assistant','المساعد','M4 5h16v11H9l-5 4zM8 10h8'],['settings','الإعدادات','M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4'],['more','المزيد','M5 12h.01M12 12h.01M19 12h.01']];
const FIXED=['today','settings','more'];
const visible=()=>SECTIONS.filter(s=>!S.hidden.includes(s[0]));
const icon=p=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
V.more=()=>`<h1>كل الأقسام</h1><div class="card">${visible().filter(s=>s[0]!=='more').map(s=>`<a class="row" style="color:inherit;text-decoration:none" href="#${s[0]}">${icon(s[2])}<span class="t">${s[1]}</span></a>`).join('')}</div>`;
V.settings=()=>`<h1>الإعدادات والخصوصية</h1><div class="grid">
 ${card('المظهر والعملة',`<div class="form"><label>المظهر<select data-s="theme" id="s-theme">${[['auto','حسب الجهاز'],['light','فاتح'],['dark','داكن']].map(([v,l])=>`<option value="${v}" ${S.theme===v?'selected':''}>${l}</option>`).join('')}</select></label>${field('cur','العملة','text')}${field('tz','المنطقة الزمنية','text','dir="ltr"')}</div>`)}
 ${card('الموقع ومواقيت الصلاة',`<div class="form"><label class="wide">المدينة<select id="city">${Object.keys(CITIES).map(c=>`<option ${S.city===c?'selected':''}>${c}</option>`).join('')}${CITIES[S.city]?'':`<option selected>${esc(S.city)}</option>`}</select></label>${field('lat','خط العرض','number','step="any"')}${field('lng','خط الطول','number','step="any"')}<label>طريقة الحساب<select data-s="method" id="s-method">${Object.entries(METHODS).map(([k,m])=>`<option value="${k}" ${S.method===k?'selected':''}>${m[0]}</option>`).join('')}</select></label><label>العصر<select data-s="asr" id="s-asr"><option value="1" ${S.asr==1?'selected':''}>الجمهور</option><option value="2" ${S.asr==2?'selected':''}>الحنفي</option></select></label></div><div class="mut">تحديد الموقع التلقائي مش متاح هنا. لو برة القائمة اكتبي الإحداثيات والمنطقة الزمنية.</div>`)}
 ${card('الأقسام الظاهرة',SECTIONS.filter(s=>!FIXED.includes(s[0])).map(s=>`<label class="line" style="flex-direction:row"><input type="checkbox" id="h-${s[0]}" data-hide="${s[0]}" ${S.hidden.includes(s[0])?'':'checked'}> ${s[1]}</label>`).join(''))}
 ${card('النسخ الاحتياطي والتقارير',`${need()}<div class="line"><button data-a="backup" ${dl?'':'disabled'}>نسخة احتياطية</button><button data-a="csv" ${dl?'':'disabled'}>المعاملات Excel (CSV)</button><button data-a="pdf" ${dl?'':'disabled'}>تقرير الشهر PDF</button></div><label style="margin-top:10px">استعادة من نسخة احتياطية (ملف json)<input type="file" id="restore" accept=".json,application/json"></label>`)}
 ${card('الخصوصية','<p class="mut">بياناتك محفوظة على الجهاز ده بس، ومش بتتبعت لأي سيرفر. مسح بيانات المتصفح أو الموبايل بيمسحها، فخدي نسخة احتياطية كل فترة واحفظيها برّه الموبايل.</p><button class="ghost" data-a="wipe">مسح كل بياناتي</button>')}
 </div>`;

function save(filename,data){const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);toast('اتنزّل: '+filename+' — اتأكدي إنه في التنزيلات')}
function csv(){const cell=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return`"${s.replace(/"/g,'""')}"`};
 return'\ufeff'+[['التاريخ','النوع','المبلغ','التصنيف','الوصف'],...all('tx').sort((a,b)=>a.date.localeCompare(b.date)).map(x=>[x.date,x.kind,x.amount,x.cat,x.note])].map(r=>r.map(cell).join(',')).join('\r\n')}
function pdf(){
 const m=today().slice(0,7),tx=monthTx(m).sort((a,b)=>a.date.localeCompare(b.date)),out=tx.filter(x=>x.kind!=='دخل'),inc=sum(tx)-sum(out);
 const lines=[['تقرير حياتي — '+fmtDate(m+'-01',{month:'long',year:'numeric'}),34],['الدخل: '+money(inc),24],['المصاريف: '+money(sum(out)),24],['الصافي: '+money(inc-sum(out)),24],['',20],['المصاريف حسب التصنيف',28],...CATS.map(c=>[c,sum(out.filter(x=>x.cat===c))]).filter(x=>x[1]).map(([c,v])=>[`${c}: ${money(v)}`,22]),['',20],['المعاملات',28],...tx.map(x=>[`${x.date}  |  ${x.kind}  |  ${money(x.amount)}  |  ${x.note||x.cat}`,20])];
 const W=1240,H=1754,pages=[];let c,g,y=H;
 for(const[t,s]of lines){if(y+s*1.8>H-80){c=document.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#24302a';g.direction='rtl';g.textAlign='right';pages.push(c);y=80}y+=s*1.8;g.font=`${s}px Tahoma, Arial, sans-serif`;g.fillText(t,W-90,y,W-180)}
 const enc=new TextEncoder(),parts=[],off=[];let len=0;const push=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};
 const obj=(n,head,bin)=>{off[n]=len;push(`${n} 0 obj\n${head}\n`);if(bin){push('stream\n');push(bin);push('\nendstream\n')}push('endobj\n')};
 push('%PDF-1.4\n');const n=pages.length;
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${n}/Kids[${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]>>`);
 pages.forEach((cv,i)=>{const p=3+i*3,jpg=Uint8Array.from(atob(cv.toDataURL('image/jpeg',.9).split(',')[1]),ch=>ch.charCodeAt(0)),draw='q 595 0 0 842 0 0 cm /I Do Q';
  obj(p,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${p+2} 0 R>>>>/Contents ${p+1} 0 R>>`);obj(p+1,`<</Length ${draw.length}>>`,draw);obj(p+2,`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`,jpg)});
 const x=len,total=3+n*3;push(`xref\n0 ${total}\n0000000000 65535 f \n`);for(let i=1;i<total;i++)push(String(off[i]).padStart(10,'0')+' 00000 n \n');push(`trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
 return new Blob(parts,{type:'application/pdf'})}

/* ---------- render and events ---------- */
let toastT;function toast(m){const t=$('#toast');t.innerHTML=`<span role="status">${esc(m)}</span>`;clearTimeout(toastT);toastT=setTimeout(()=>t.innerHTML='',4000)}
const route=()=>{const h=location.hash.slice(1)||'today';return V[h]?h:'today'};
function render(){
 if(mode==='loading'){$('main').innerHTML=`<div class="card">${syncNote||'بنجيب بياناتك…'}</div>`;return}
 const h=route(),bottom=['today','finance','tasks','deen','more'];
 $('nav').innerHTML=`<div class="brand">حياتي<small>HAYATI</small></div>`+visible().map(([k,l,p])=>`<a href="#${k}" class="${k==='more'?'more':bottom.includes(k)?'':'extra'}" ${k===h?'aria-current="page"':''}>${icon(p)}${l}</a>`).join('');
 const q=$('#q')?.value;
 $('main').innerHTML=(syncNote?`<div class="note">${syncNote}</div>`:'')+(h==='today'?backupNote():'')+V[h]();
 if(q&&!busy&&$('#q'))$('#q').value=q;
}
function softRender(){const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&$('main').contains(a))return;render()}
let armed=null;
function twice(btn){if(armed===btn){armed=null;return true}armed=btn;const old=btn.textContent;btn.textContent='اضغطي تاني للتأكيد';setTimeout(()=>{if(armed===btn)armed=null;btn.textContent=old},3500);return false}
const A={
 add:b=>openForm(b.dataset.type,null,{...(b.dataset.area&&{area:b.dataset.area}),...(b.dataset.kind&&{kind:b.dataset.kind}),...(b.dataset.date&&{date:b.dataset.date})}),
 edit:b=>openForm(b.dataset.type,b.dataset.id),
 close:()=>$('#dlg').close(),
 del:b=>{if(twice(b)){del(b.dataset.id);$('#dlg').close();toast('اتمسح')}},
 done:b=>toggleTask(b.dataset.id),
 flag:b=>{const x=get(b.dataset.id);put({...x,done:!x.done,doneAt:x.done?'':today()},x.id)},
 pay:b=>{if(twice(b))payBill(b.dataset.id)},
 move:b=>{const ids=[...$('main').querySelectorAll('[data-a="move"][data-d="1"]')].map(x=>x.dataset.id),i=ids.indexOf(b.dataset.id),j=i+ +b.dataset.d;if(ids[j])swap(ids[i],ids[j])},
 period:b=>period=b.dataset.v,tf:b=>tf=b.dataset.v,cv:b=>calView=b.dataset.v,sel:b=>sel=b.dataset.v,deen:b=>deen=b.dataset.v,adh:b=>adh=b.dataset.v,dua:b=>dua=b.dataset.v,salidx:b=>salIdx=+b.dataset.v,
 prayed:b=>{const r=dayRec();r.prayers={...r.prayers,[b.dataset.v]:!r.prayers[b.dataset.v]};saveDay(r)},
 alert:b=>saveS({alerts:{...S.alerts,[b.dataset.v]:!S.alerts[b.dataset.v]}}),
 sal:()=>{const r=dayRec();r.salawat++;saveDay(r)},
 tasbih:()=>{const r=dayRec();r.tasbih++;saveDay(r)},tzero:b=>{if(twice(b)){const r=dayRec();r.tasbih=0;saveDay(r)}else return false},
 zikr:b=>{const i=+b.dataset.v,k=adh+i,r=dayRec(),done=r.adhkar[adh]||[];if(done.includes(i)){r.adhkar={...r.adhkar,[adh]:done.filter(x=>x!==i)};counts[k]=0;saveDay(r)}else{counts[k]=(counts[k]||0)+1;if(counts[k]>=ADHKAR[adh][i][1]){counts[k]=0;r.adhkar={...r.adhkar,[adh]:[...done,i]};saveDay(r)}}},
 fav:b=>{const i=+b.dataset.v;saveS({favs:S.favs.includes(i)?S.favs.filter(x=>x!==i):[...S.favs,i]})},
 page:b=>{const r=dayRec();r.pages=Math.max(0,r.pages+ +b.dataset.v);saveDay(r)},
 ics:()=>{const pick={};Object.keys(ICS).forEach(k=>pick[k]=$('#i-'+k).checked);save('hayati-reminders.ics',buildICS(pick));return false},
 ask:b=>{ask(b.dataset.v);return false},yes:()=>apply(),no:()=>{pending=null},
 backup:()=>{saveS({lastBackup:today()});save('hayati-backup-'+today()+'.json',JSON.stringify({app:'hayati',v:1,records:recs}))},
 csv:()=>{save('hayati-transactions.csv',csv())},
 pdf:()=>{save('hayati-report.pdf',pdf())},
 wipe:b=>{if(twice(b)){Object.keys(recs).forEach(del);toast('اتمسحت كل البيانات');return true}return false}
};
const KEEP=['add','edit','close','del','pay','wipe','tzero'];
function swap(a,b){const x=get(a),y=get(b);const xo=N(x.order),yo=N(y.order);put({...x,order:yo===xo?yo+1:yo},a);put({...y,order:xo},b);render()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled||mode==='loading')return;const a=b.dataset.a;const r=A[a]?.(b);
 if(['del','pay','wipe','tzero'].includes(a)){if(armed!==b)render()}else if(!KEEP.includes(a)&&r!==false)render()});
document.addEventListener('submit',e=>{if(e.target.id==='chat'){e.preventDefault();const q=$('#q').value.trim();$('#q').value='';ask(q)}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset.s){const k=t.dataset.s;let v=t.type==='checkbox'?t.checked:t.value;if(t.type==='number'||k==='asr')v=N(v);if(k==='tz'){try{new Intl.DateTimeFormat('en',{timeZone:v})}catch(_){return toast('منطقة زمنية غير صحيحة، مثال: Africa/Cairo')}}
  saveS(k==='lat'||k==='lng'?{[k]:v,city:'موقع مخصص'}:{[k]:v});render()}
 else if(t.id==='city'&&CITIES[t.value]){saveS({city:t.value,lat:CITIES[t.value][0],lng:CITIES[t.value][1]});render()}
 else if(t.dataset.hide){const k=t.dataset.hide;saveS({hidden:t.checked?S.hidden.filter(x=>x!==k):[...S.hidden,k]});render()}
 else if(t.id==='month'){month=t.value||'';render()}
 else if(t.id==='avail'){avail=N(t.value);render()}
 else if(t.id==='wird'){saveS({wirdPages:Math.max(1,N(t.value))});render()}
 else if(t.id==='restore'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());if(j.app!=='hayati')throw 0;const items=Object.entries(j.records).filter(([id,v])=>/^[\w-]{1,100}$/.test(id)&&v&&(TYPES[v.t]||['day','settings','review','plan','journal'].includes(v.t)));
   items.forEach(([id,v])=>write(id,v));toast(`اترجع ${items.length} سجل`);render()}catch(_){toast('الملف ده مش نسخة احتياطية من حياتي')}}});
let drag=null;
document.addEventListener('dragstart',e=>{drag=e.target.closest?.('[data-drag]')?.dataset.drag});
document.addEventListener('dragover',e=>{if(drag&&e.target.closest('[data-drag]'))e.preventDefault()});
document.addEventListener('drop',e=>{const to=e.target.closest('[data-drag]')?.dataset.drag;if(drag&&to&&to!==drag&&route()==='tasks'){e.preventDefault();swap(drag,to)}drag=null});
window.addEventListener('hashchange',()=>{render();scrollTo(0,0)});

/* reminders while running; catches up on minutes skipped by background throttling (up to 10) */
let lastStamp=Math.floor(Date.now()/60000);
function due(n){const t=prayerTimes(n.date),m=[];
 [0,2,3,4,5].forEach(i=>{if(!S.alerts[PR[i]])return;if(t[i]===n.min)m.push('حان وقت صلاة '+PR[i]);else if(N(S.before)&&t[i]-N(S.before)===n.min)m.push(`${PR[i]} بعد ${S.before} دقيقة`)});
 if(salTimes().includes(n.min))m.push('صلّي على النبي ﷺ');
 [['morning','أذكار الصباح'],['evening','أذكار المساء'],['wirdTime','وردك من القرآن'],['sleep','ميعاد النوم'],['reviewTime','وقت هادي تراجعي فيه يومك']].forEach(([k,l])=>{if(hm(S[k])===n.min)m.push(l)});
 eventsOn(n.date).forEach(e=>{if(e.time&&hm(e.time)===n.min)m.push(e.title)});return m}
setInterval(()=>{if(mode==='loading')return;const now=Math.floor(Date.now()/60000);if(now===lastStamp)return;const from=Math.max(lastStamp+1,now-10);lastStamp=now;
 if(route()==='today'||(route()==='deen'&&deen==='صلاة'))softRender();
 if(!S.live)return;const m=[];for(let x=from;x<=now;x++)m.push(...due(nowParts(new Date(x*60000))));
 if(m.length)notify([...new Set(m)].join(' · '))},5000);

/* ---------- daily reflection, tomorrow plan, weekly & monthly reports, journal ---------- */
const CHEER=['خطوة صغيرة كل يوم تصنع فرقًا كبيرًا.','مش لازم كل يوم يكون مثالي، المهم الاستمرار.','احتفلي بإنجازاتك حتى لو كانت بسيطة.','الراحة جزء من الخطة، مش خروج عنها.','اللي اتأجل النهارده ليه فرصة تانية بهدوء.','إنك تراجعي يومك ده في حد ذاته اهتمام بنفسك.','ابدئي بأصغر حاجة، والباقي هييجي.','يومك فيه أكتر من قايمة المهام.','كلّمي نفسك بنفس الرفق اللي بتكلمي بيه حد بتحبيه.','التقدم الهادي تقدم برضه.','حاجة واحدة مهمة كفاية تفرّح بيها.','وقتك مع الناس اللي بتحبيهم محسوب من إنجازك.','مسموح تعدّلي الخطة، هي اللي في خدمتك.','كوباية مية ونَفَس عميق، وكمّلي على مهلك.','كل بداية جديدة بتتحسب، حتى لو العاشرة.','إنتي بتتعلمي، والتعلّم بياخد وقته.','خدي بالك من نومك، بكرة هيشكرك.','مش لازم تشيلي كل حاجة مرة واحدة.','لحظة امتنان صغيرة بتغيّر طعم اليوم.','اللي عملتيه النهارده كان له قيمة.','رتّبي على قد طاقتك، مش على قد الضغط.','سيبي مساحة فاضية في يومك للمفاجآت الحلوة.','المحاولة نفسها شجاعة.','هدّي السرعة لو محتاجة، الطريق لسه قدامك.','دعوة صادقة وخطوة بسيطة بداية حلوة.','فرحتك بالصغير بتديكي طاقة للكبير.','يوم هادي مش يوم ضايع.','اطلبي مساعدة لما تحتاجي، ده ذكاء.','خلّصي اللي تقدري عليه، وسيبي الباقي لبكرة.','إنتي أكتر من إنتاجيتك.','نقطة بداية واحدة أحسن من خطة مثالية مستنية.'];
const cheer=(shift=0)=>CHEER[(Math.floor(D(today()).getTime()/864e5)+shift)%CHEER.length];
const HABITS={prayers:['الصلوات الخمس',d=>Object.values(dayRec(d).prayers).filter(Boolean).length>=5],am:['أذكار الصباح',d=>(dayRec(d).adhkar['الصباح']||[]).length>=ADHKAR['الصباح'].length],pm:['أذكار المساء',d=>(dayRec(d).adhkar['المساء']||[]).length>=ADHKAR['المساء'].length],wird:['ورد القرآن',d=>dayRec(d).pages>=S.wirdPages],salawat:['الصلاة على النبي ﷺ',d=>dayRec(d).salawat>0],rest:['راحة كفاية',d=>recs['rev-'+d]?.rest==='أيوه']};
const myHabits=()=>[...(S.habits||['prayers','wird','rest']).filter(k=>HABITS[k]).map(k=>[HABITS[k][0],HABITS[k][1]]),...(S.custom||[]).map(n=>[n,d=>!!dayRec(d).habits?.[n]])];
/* after midnight and before 5am the review still belongs to the day that just ended */
const reviewDate=()=>nowParts().min<300?addDays(today(),-1):today();
const planDate=()=>addDays(reviewDate(),1);
const range=(a,b)=>{const out=[];for(let d=a;d<=b;d=addDays(d,1))out.push(d);return out};
const doneOn=d=>all('task').filter(t=>t.doneAt===d);
const pendingOn=d=>openTasks().filter(t=>t.due&&t.due<=d);
const spentOn=d=>sum(all('tx').filter(x=>x.date===d&&x.kind!=='دخل'));
const overBudget=m=>all('budget').filter(b=>sum(monthTx(m).filter(x=>x.kind!=='دخل'&&x.cat===b.cat))>N(b.amount)).map(b=>b.cat);

let rtab='day',rv=null,plan=null,weekOff=0,jd={},jcat='',jq='';
function draft(){const d=reviewDate();if(!rv||rv.date!==d)rv={win:'',learned:'',reasons:{},work:'',rest:'',saved:false,...(recs['rev-'+d]||{}),t:'review',date:d,saved:!!recs['rev-'+d]};return rv}
const choice=(k,label,v)=>`<div style="margin-top:12px"><div>${label}</div><div class="chips">${['أيوه','إلى حد ما','لأ'].map(o=>`<button class="ghost" data-a="rc" data-k="${k}" data-v="${o}" aria-pressed="${v===o}">${o}</button>`).join('')}</div></div>`;
const stat=(label,val)=>`<div class="row"><div class="t">${label}</div><b>${val}</b></div>`;

function dayReview(){const r=draft(),d=r.date,done=doneOn(d),pend=pendingOn(d),day=dayRec(d),over=overBudget(d.slice(0,7));
 const prayed=Object.values(day.prayers).filter(Boolean).length;
 const hours=all('hours').filter(h=>h.date===d).reduce((s,h)=>s+N(h.hours),0);
 const form=card('مراجعة '+fmtDate(d,{weekday:'long',day:'numeric',month:'long'}),`<div class="mut">كل الأسئلة اختيارية. جاوبي اللي تحبيه بس.</div>
 <h3 style="margin-top:12px">خلصتي (${done.length})</h3>${list(done,t=>`<div class="row">✓ <div class="t">${esc(t.title)}</div></div>`,'مفيش مهام متعلّمة. لو خلصتي حاجة علّميها من المهام.')}
 <h3 style="margin-top:12px">لسه (${pend.length})</h3>${list(pend,t=>`<div class="row"><div class="t">${esc(t.title)}<input id="why-${t.id}" data-why="${t.id}" placeholder="ليه اتأجلت؟ (اختياري)" value="${esc(r.reasons[t.id]||'')}"></div></div>`,'مفيش حاجة معلّقة.')}
 ${stat('مصاريف اليوم',money(spentOn(d)))}${stat('ميزانية الشهر',!all('budget').length?'مفيش ميزانية متحددة':over.length?'عدّيتي في: '+esc(over.join('، ')):'في الحدود')}
 ${stat('الصلوات المسجلة',prayed+' من 5')}${stat('الأذكار المقروءة',Object.values(day.adhkar).reduce((s,a)=>s+a.length,0))}${stat('الورد',day.pages+' من '+S.wirdPages+' صفحة')}${hours?stat('ساعات العمل',hours):''}
 ${(S.custom||[]).length?`<div style="margin-top:12px"><div>عاداتك</div><div class="chips">${S.custom.map(n=>`<button class="ghost" data-a="habit" data-v="${esc(n)}" aria-pressed="${!!day.habits?.[n]}">${esc(n)}</button>`).join('')}</div></div>`:''}
 ${choice('work','التزمتي بمواعيد الشغل والدراسة؟',r.work)}${choice('rest','أخدتي وقت كفاية للراحة؟',r.rest)}
 <label style="margin-top:12px">أهم حاجة نجحتي فيها<textarea id="rv-win" data-rv="win" rows="2">${esc(r.win)}</textarea></label>
 <label style="margin-top:8px">اتعلمتي إيه جديد؟<textarea id="rv-learned" data-rv="learned" rows="2">${esc(r.learned)}</textarea></label>
 <button class="pri" data-a="rsave" style="margin-top:10px">${r.saved?'حدّثي المراجعة':'خلصت، وريني ملخصي'}</button>`);
 if(!r.saved)return form;
 const total=done.length+pend.length,tm=planDate(),next=eventsOn(tm).filter(e=>e.type!=='task'),tips=[];
 if(r.rest==='لأ'||r.rest==='إلى حد ما')tips.push('سيبي لنفسك استراحة ثابتة بكرة، حتى لو نص ساعة.');
 if(pend.length>3)tips.push('اختاري ٣ مهام بس لبكرة، والباقي وزّعيه على الأسبوع.');
 if(Object.values(r.reasons).some(x=>x))tips.push('بصّي على أسباب التأجيل: لو الوقت، صغّري المهمة. لو حاجة ناقصة، خليها أول خطوة.');
 if(over.length)tips.push('راجعي مصاريف '+over.join('، ')+' قبل أي شرا جديد.');
 if(next.length>3)tips.push('بكرة مليان مواعيد، خلي المهام خفيفة.');
 if(!tips.length)tips.push('يومك ماشي بشكل متوازن. كمّلي على نفس الهدوء.');
 const li=a=>a.map(x=>`<div class="row"><div class="t">${esc(x)}</div></div>`).join('');
 return card('ملخص يومك',`<p><b>${esc(cheer(1))}</b></p>
 <div class="grid" style="gap:10px"><div>${stat('الشغل والمهام',total?`${done.length} من ${total} (${Math.round(done.length/total*100)}%)`:'يوم من غير مهام')}${stat('الراحة',esc(r.rest||'ما جاوبتيش'))}</div><div>${stat('العبادة',`${prayed}/5 · ورد ${day.pages}`)}${stat('المصاريف',money(spentOn(d)))}</div></div>
 ${r.win?`<h3>أهم إنجاز</h3><p>${esc(r.win)}</p>`:''}${pend.length?`<h3>مؤجلة</h3>${li(pend.map(t=>t.title))}`:''}${next.length?`<h3>بكرة عندك</h3>${li(next.map(e=>e.title))}`:''}<h3>لبكرة أهدى</h3>${li(tips)}
 <button class="pri" data-a="rtab" data-v="plan" style="margin-top:10px">خططي لبكرة</button>`)+form}

function buildPlan(date){const wake=hm(S.wake);let end=hm(S.sleep);if(end<=wake)end+=1440;
 const items=[],busy=[],add=(m,len,title,fixed=true)=>{items.push({time:`${pad(Math.floor(m%1440/60))}:${pad(m%60)}`,len,title,m});if(fixed)busy.push([m,m+len])};
 const dow=D(date).getUTCDay(),dayOff=eventsOn(date).some(e=>['إجازة','يوم راحة'].includes(e.sub));
 add(wake,30,'صحيان وأذكار',true);add(end-30,30,'تهدئة ونوم',true);
 const pt=prayerTimes(date);[0,2,3,4,5].forEach(i=>{if(pt[i]>=wake&&pt[i]<end)add(pt[i],15,'صلاة '+PR[i])});
 if(S.workDays.includes(dow)&&!dayOff){const a=hm(S.workStart);let b=hm(S.workEnd);if(b<=a)b+=1440;add(a,b-a,'الشغل')}
 eventsOn(date).forEach(e=>{if(e.time&&e.type!=='task'){let m=hm(e.time);if(m<wake)m+=1440;add(m,e.type==='lecture'?90:60,e.title)}});
 const free=len=>{for(let m=wake+30;m+len<=end-30;m+=15)if(!busy.some(([a,b])=>m<b&&m+len>a))return m;return null};
 const left=[],place=(title,len)=>{const m=free(len);if(m===null)left.push(title);else add(m,len,title)};
 place('أكل وراحة',45);
 openTasks().filter(t=>(!t.start||t.start<=date)&&(!t.due||t.due<=addDays(date,2))).sort((a,b)=>score(b)-score(a)).slice(0,5).forEach(t=>place(t.title,Math.max(15,N(t.minutes)||30)));
 all('chapter').filter(c=>!c.done&&c.date&&c.date<=date).slice(0,2).forEach(c=>place(`مذاكرة ${c.subject}: ${c.title}`,45));
 billsOpen().filter(b=>b.due<=date).forEach(b=>place(`دفع ${b.name} (${money(b.amount)})`,15));
 place('وقت لنفسك',30);
 return{date,items:items.sort((a,b)=>a.m-b.m).map(({time,len,title})=>({time,len,title})),left}}
function planTab(){const d=planDate(),saved=recs['plan-'+d];if(!plan||plan.date!==d)plan=saved?{date:d,items:saved.items.map(x=>({...x})),left:[]}:buildPlan(d);
 return card('خطة '+fmtDate(d,{weekday:'long',day:'numeric',month:'long'}),`<div class="mut">${saved?'محفوظة. تقدري تعدليها وتحفظي تاني.':'دي مسودة، مش هتتحفظ غير لما توافقي.'}</div>
 ${plan.items.map((x,i)=>`<div class="row"><input type="time" id="pt-${i}" data-plan="${i}" data-k="time" value="${esc(x.time)}" style="width:112px"><div class="t"><input id="pl-${i}" data-plan="${i}" data-k="title" value="${esc(x.title)}" aria-label="النشاط"><small>${N(x.len)} دقيقة</small></div><button class="ic" data-a="prm" data-v="${i}" aria-label="شيل">✕</button></div>`).join('')}
 ${plan.left.length?`<div class="note">مالقيتش وقت فاضي لـ: ${esc(plan.left.join('، '))}. ممكن تتأجل عادي.</div>`:''}
 <div class="line" style="margin-top:10px"><button class="pri" data-a="psave">أوافق واحفظ</button><button data-a="padd">+ سطر</button><button class="ghost" data-a="pnew">اقترح من جديد</button></div>`)
 +card('مواعيدك الثابتة',`<div class="form">${field('wake','الصحيان')}${field('sleep','النوم')}${field('workStart','بداية الشغل')}${field('workEnd','نهاية الشغل')}</div><div>أيام الشغل</div><div class="chips">${DOW.map((n,i)=>`<button class="ghost" data-a="wday" data-v="${i}" aria-pressed="${S.workDays.includes(i)}">${n}</button>`).join('')}</div><div class="mut">بعد أي تعديل اضغطي «اقترح من جديد».</div>`)}

function metrics(days){const has=new Set(days),tx=all('tx').filter(x=>has.has(x.date)),out=sum(tx.filter(x=>x.kind!=='دخل'));
 const done=all('task').filter(t=>has.has(t.doneAt)).length,late=openTasks().filter(t=>t.due&&has.has(t.due)&&t.due<today()).length;
 return{inc:sum(tx)-out,out,done,late,rate:done+late?Math.round(done/(done+late)*100):0,hours:all('hours').filter(h=>has.has(h.date)).reduce((s,h)=>s+N(h.hours),0),chapters:all('chapter').filter(c=>has.has(c.doneAt)).length,
 reviews:days.map(d=>recs['rev-'+d]).filter(Boolean)}}
/* progress at a date, from the history saved on each edit; null when nothing was recorded by then */
const at=(x,d)=>{const k=Object.keys(x.hist||{}).filter(k=>k<=d).sort().pop();return k?x.hist[k]:null};
function growth(a,b){const rows=[...all('skill').map(s=>[s.name,s,'%']),...all('goal').map(g=>[g.name,g,' '+S.cur])].map(([n,x,u])=>{const now=at(x,b);if(now===null)return'';const was=at(x,addDays(a,-1));return stat(esc(n),was===null?`${now}${u} (جديد)`:`${was} ← ${now}${u}`)}).join('');return rows||'<div class="empty">مفيش تحديثات على المهارات أو أهداف الادخار في الفترة دي.</div>'}
const wins=m=>{const w=m.reviews.filter(r=>r.win).map(r=>[r.date,r.win]),c=[...m.reviews.flatMap(r=>Object.values(r.reasons||{}).filter(Boolean).map(x=>[r.date,x]))];
 const part=(a,e)=>list(a,([d,t])=>`<div class="row"><div class="t">${esc(t)}<small>${fmtDate(d)}</small></div></div>`,e);return`<h3>النجاحات</h3>${part(w,'اكتبي إنجازك في مراجعة اليوم وهيظهر هنا.')}<h3>التحديات</h3>${part(c,'مفيش أسباب تأجيل مكتوبة.')}`};

function weekTab(){const t=today(),start=addDays(t,-((D(t).getUTCDay()+1)%7)+7*weekOff),days=range(start,addDays(start,6)),m=metrics(days),past=days.filter(d=>d<=t),per=days.map(d=>doneOn(d).length),max=Math.max(...per,1),best=Math.max(...per);
 const budget=all('budget').reduce((s,b)=>s+N(b.amount),0),mm=past.length?past[past.length-1].slice(0,7):start.slice(0,7),spentM=sum(monthTx(mm).filter(x=>x.kind!=='دخل'&&all('budget').some(b=>b.cat===x.cat)));
 return`<div class="line"><button class="ghost" data-a="wk" data-v="-1">الأسبوع السابق</button><b>${fmtDate(start,{day:'numeric',month:'short'})} – ${fmtDate(days[6],{day:'numeric',month:'short'})}</b>${weekOff<0?'<button class="ghost" data-a="wk" data-v="1">التالي</button>':''}</div><div class="grid">
 ${card('المهام',stat('اتنجزت',m.done)+stat('متأخرة',m.late)+`<div class="cols">${per.map(v=>`<div style="height:${v/max*100}%"></div>`).reverse().join('')}</div>`+stat('أفضل يوم',best?days.filter((_,i)=>per[i]===best).map(d=>DOW[D(d).getUTCDay()]).join('، '):'لسه بدري'))}
 ${card('الفلوس',stat('الدخل',money(m.inc))+stat('المصاريف',money(m.out))+(budget?stat('المصروف من ميزانية الشهر',`${money(spentM)} من ${money(budget)}`)+bar(spentM/budget*100,spentM>budget?'bad':'')+stat('تصنيفات عدّت الحد',esc(overBudget(mm).join('، ')||'ولا واحد')):'<div class="empty">حددي ميزانيات علشان نقيس الالتزام.</div>'))}
 ${card('الأهداف المهنية والدراسية',growth(start,days[6])+stat('أجزاء المنهج اللي خلصت',m.chapters)+stat('ساعات الشغل',m.hours))}
 ${card('عاداتك',list(myHabits(),([n,fn])=>{const c=past.filter(fn).length;return`<div class="row"><div class="t">${esc(n)}<small>${c} من ${past.length} يوم</small>${bar(past.length?c/past.length*100:0)}</div></div>`},'اختاري عادات من تحت.'))}
 ${card('النجاحات والتحديات',wins(m))}
 ${card('العادات اللي بتتابعيها',`<div class="chips">${Object.entries(HABITS).map(([k,[n]])=>`<button class="ghost" data-a="hpick" data-v="${k}" aria-pressed="${(S.habits||[]).includes(k)}">${n}</button>`).join('')}${(S.custom||[]).map(n=>`<button data-a="hdel" data-v="${esc(n)}">${esc(n)} ✕</button>`).join('')}</div><form id="habitf" class="line" style="flex-wrap:nowrap;margin-top:8px"><input id="newhabit" placeholder="عادة جديدة، مثلًا: رياضة" maxlength="40"><button>ضيفي</button></form>`)}
 </div>`}

let rmonth='';
function monthTab(){const t=today();rmonth=rmonth||t.slice(0,7);const first=rmonth+'-01',prevFirst=addMonths(first,-1),lastOf=f=>addDays(addMonths(f,1),-1);
 const partial=rmonth===t.slice(0,7),end=partial?t:lastOf(first),prevEnd=partial?addMonths(t,-1):lastOf(prevFirst);
 const a=metrics(range(first,end)),b=metrics(range(prevFirst,prevEnd));
 const cmp=(label,x,y,f=v=>v)=>{const mx=Math.max(x,y,1);return`<div class="row"><div class="t"><b>${label}</b><small>الشهر ده: ${f(x)}</small>${bar(x/mx*100)}<small>اللي قبله: ${f(y)}</small><div class="bar"><i style="width:${y/mx*100}%;background:var(--gold)"></i></div></div></div>`};
 const goals=[...all('goal').map(g=>[g.name,N(g.saved)>=N(g.target),Math.round(g.saved/g.target*100)]),...all('skill').map(s=>[s.name,N(s.progress)>=100,N(s.progress)])];
 const events=all('event').filter(e=>e.date.slice(0,7)===rmonth).sort((x,y)=>x.date.localeCompare(y.date));
 const gl=(flag,empty)=>list(goals.filter(g=>g[1]===flag),([n,,p])=>`<div class="row"><div class="t">${esc(n)}<small>${p||0}%</small>${bar(p)}</div></div>`,empty);
 return`<div class="line"><input type="month" id="rmonth" value="${rmonth}" max="${t.slice(0,7)}" style="width:auto"></div>
 <div class="hero"><h2>${fmtDate(first,{month:'long',year:'numeric'})}</h2><div class="big">${a.done} مهمة اتنجزت</div><div class="mut">${partial?'المقارنة لحد النهارده بنفس الأيام من الشهر اللي فات.':'مقارنة بالشهر اللي قبله كامل.'}</div></div><div class="grid">
 ${card('التطور المالي',cmp('الدخل',a.inc,b.inc,money)+cmp('المصاريف',a.out,b.out,money)+stat('صافي الشهر',money(a.inc-a.out)))}
 ${card('الإنجاز',cmp('مهام منجزة',a.done,b.done)+cmp('نسبة الإنجاز',a.rate,b.rate,v=>v+'%')+cmp('ساعات الشغل',a.hours,b.hours)+cmp('أجزاء مذاكرة',a.chapters,b.chapters))}
 ${card('تطور المهارات والادخار',growth(first,end))}
 ${card('أهداف اتحققت',gl(true,'لسه مفيش، وكل خطوة بتقرّبك.'))}
 ${card('أهداف بتكمّليها',gl(false,'مفيش أهداف مفتوحة.'))}
 ${card('أهم أحداث الشهر',list(events,e=>stat(esc(e.title),fmtDate(e.date)),'مفيش أحداث مسجلة.')+wins(a))}
 </div>`}

const JCATS=['أفكاري ومشاعري','حاجات حلوة حصلت','أهدافي وأحلامي','أدعية بحبها','حاجات عايزة أحسنها'];
const imgOk=s=>typeof s==='string'&&s.startsWith('data:image/jpeg;base64,');
function journalTab(){const all_=all('journal').sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)),shown=all_.filter(j=>!jcat||j.cat===jcat);
 return card(jd.id?'تعديل مذكرة':'اكتبي',`<div class="form"><label>التصنيف<select id="j-cat" data-j="cat">${JCATS.map(c=>`<option ${jd.cat===c?'selected':''}>${c}</option>`).join('')}</select></label><label>التاريخ<input type="date" id="j-date" data-j="date" value="${esc(jd.date||today())}"></label><label class="wide">اكتبي براحتك<textarea id="j-text" data-j="text" rows="4">${esc(jd.text||'')}</textarea></label><label class="wide">صورة (اختياري)<input type="file" id="jimg" accept="image/*"></label></div>
 ${imgOk(jd.img)?`<img src="${esc(jd.img)}" alt="الصورة المرفقة" style="max-height:140px;border-radius:12px"><div><button class="ghost" data-a="jnoimg">شيلي الصورة</button></div>`:''}
 <div class="line"><button class="pri" data-a="jsave">حفظ</button>${jd.id?'<button class="ghost" data-a="jcancel">إلغاء</button>':''}</div>`)
 +`<input type="search" id="jsearch" placeholder="دوّري في مذكراتك" value="${esc(jq)}"><div class="chips"><button class="ghost" data-a="jcat" data-v="" aria-pressed="${!jcat}">الكل</button>${JCATS.map(c=>`<button class="ghost" data-a="jcat" data-v="${c}" aria-pressed="${jcat===c}">${c}</button>`).join('')}</div>
 ${shown.length?shown.map(j=>`<div class="card entry" data-text="${esc(j.text+' '+j.cat)}" ${jq&&!(j.text+' '+j.cat).includes(jq)?'hidden':''}><div class="head"><span class="mut">${fmtDate(j.date,{day:'numeric',month:'long',year:'numeric'})} · ${esc(j.cat)}</span><div><button class="ic" data-a="jedit" data-v="${j.id}" aria-label="تعديل">✎</button><button class="ghost" data-a="jdel" data-v="${j.id}">حذف</button></div></div><div style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(j.text)}</div>${imgOk(j.img)?`<img src="${esc(j.img)}" alt="صورة المذكرة" style="border-radius:12px;margin-top:8px">`:''}</div>`).join(''):'<div class="card empty">دفترك فاضي. اكتبي أول سطر.</div>'}`}
async function shrink(file){const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();
 for(let side=900;side>=300;side-=150){const k=Math.min(1,side/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,im.width*k);c.height=Math.max(1,im.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);const out=c.toDataURL('image/jpeg',.7);if(out.length<150000)return out}
 throw 0}finally{URL.revokeObjectURL(url)}}

V.review=()=>`<h1>مراجعتي</h1><div class="chips">${[['day','يومي'],['plan','خطة بكرة'],['week','الأسبوع'],['month','الشهر'],['journal','مذكراتي']].map(([k,l])=>`<button data-a="rtab" data-v="${k}" aria-pressed="${rtab===k}">${l}</button>`).join('')}</div>${{day:dayReview,plan:planTab,week:weekTab,month:monthTab,journal:journalTab}[rtab]()}`;

function todayExtras(){const p=recs['plan-'+today()],r=recs['rev-'+reviewDate()];
 return card('كلمة ليكي',`<div>${esc(cheer())}</div><div class="line" style="margin-top:8px"><a class="btn" style="text-decoration:none" href="#review">${r?'شوفي ملخص يومك':'راجعي يومك'}</a></div>`)+(p?card('خطتك النهارده',p.items.map(x=>`<div class="row"><b class="num">${fmtTime(hm(x.time))}</b><div class="t">${esc(x.title)}</div></div>`).join('')):'')}

Object.assign(A,{
 rtab:b=>{rtab=b.dataset.v;location.hash='review'},
 rc:b=>{const r=draft(),k=b.dataset.k;r[k]=r[k]===b.dataset.v?'':b.dataset.v},
 habit:b=>{const d=dayRec(draft().date);d.habits={...d.habits,[b.dataset.v]:!d.habits?.[b.dataset.v]};saveDay(d)},
 rsave:()=>{const{saved,...r}=draft();put(r,'rev-'+r.date);rv.saved=true;toast('اتحفظت مراجعتك');scrollTo(0,0)},
 prm:b=>{plan.items.splice(+b.dataset.v,1)},
 padd:()=>{plan.items.push({time:'12:00',len:30,title:''})},
 pnew:()=>{plan=buildPlan(planDate())},
 psave:()=>{const wake=hm(S.wake),key=x=>(hm(x.time)-wake+1440)%1440;plan.items=plan.items.filter(x=>x.title.trim()&&x.time).sort((a,b)=>key(a)-key(b));put({t:'plan',date:plan.date,items:plan.items.map(x=>({...x}))},'plan-'+plan.date);toast('اتحفظت خطة بكرة')},
 wday:b=>{const i=+b.dataset.v;saveS({workDays:S.workDays.includes(i)?S.workDays.filter(x=>x!==i):[...S.workDays,i]})},
 wk:b=>{weekOff=Math.min(0,weekOff+ +b.dataset.v)},
 hpick:b=>{const k=b.dataset.v,h=S.habits||[];saveS({habits:h.includes(k)?h.filter(x=>x!==k):[...h,k]})},
 hdel:b=>{saveS({custom:(S.custom||[]).filter(x=>x!==b.dataset.v)})},
 jsave:()=>{const text=(jd.text||'').trim();if(!text&&!jd.img){toast('اكتبي حاجة أو ضيفي صورة');return false}put({t:'journal',cat:jd.cat||JCATS[0],date:jd.date||today(),text,img:jd.img||''},jd.id);jd={};toast('اتحفظت')},
 jedit:b=>{jd={...get(b.dataset.v)};scrollTo(0,0)},jcancel:()=>{jd={}},jnoimg:()=>{jd.img=''},jcat:b=>{jcat=b.dataset.v},
 jdel:b=>{if(twice(b)){del(b.dataset.v);if(jd.id===b.dataset.v)jd={};render()}return false}
});
document.addEventListener('input',e=>{const t=e.target;
 if(t.dataset.rv)draft()[t.dataset.rv]=t.value;
 else if(t.dataset.why)draft().reasons={...draft().reasons,[t.dataset.why]:t.value};
 else if(t.dataset.plan)plan.items[+t.dataset.plan][t.dataset.k]=t.value;
 else if(t.dataset.j)jd[t.dataset.j]=t.value;
 else if(t.id==='jsearch'){jq=t.value.trim();document.querySelectorAll('.entry').forEach(x=>x.hidden=!x.dataset.text.includes(jq))}});
document.addEventListener('change',async e=>{if(e.target.id==='rmonth'){rmonth=e.target.value;render()}
 else if(e.target.id==='jimg'&&e.target.files[0]){try{jd.img=await shrink(e.target.files[0]);render()}catch(_){toast('الصورة دي ما اتقرتش، جربي صورة تانية')}}});
document.addEventListener('submit',e=>{if(e.target.id!=='habitf')return;e.preventDefault();const n=$('#newhabit').value.trim();if(n&&!(S.custom||[]).includes(n)){saveS({custom:[...(S.custom||[]),n]});render()}});

/* ---------- local assistant: Arabic rules, runs on the device, no network ---------- */
let chat=[],pending=null;
const norm=s=>String(s).replace(/[ً-ٟـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/٬/g,'').toLowerCase();
const CATWORDS={'طعام':'اكل طعام غدا غداء عشا عشاء فطار فطور قهوه مطعم سوبر خضار فاكهه','مواصلات':'مواصلات اوبر تاكسي مترو اتوبيس ميكروباص بنزين توكتوك','تسوق':'تسوق لبس هدوم جزمه شنطه ميكب','فواتير':'فاتوره فواتير كهربا كهرباء نت انترنت ميه مياه غاز موبايل رصيد','دراسة':'دراسه كورس كتاب كليه مذاكره ملازم','صحة':'صحه دكتور دوا ادويه صيدليه تحليل','ترفيه':'ترفيه سينما خروجه فسحه لعبه','التزامات':'ايجار قسط جمعيه التزام'};
const bare=w=>w.replace(/^(و|ب|ل)?(ال)?/,'');
const catOf=words=>Object.keys(CATWORDS).find(c=>{const k=CATWORDS[c].split(' ');return words.some(w=>k.includes(w)||k.includes(bare(w)))})||'أخرى';
const DAYN=['الاحد','الاتنين','التلات','الاربع','الخميس','الجمعه','السبت'];
function dateIn(n){const t=today();
 if(/بعد بكره|بعد غد/.test(n))return addDays(t,2);if(/بكره|غدا(?![ءء])/.test(n))return addDays(t,1);if(/امبارح|امس/.test(n))return addDays(t,-1);
 const names=[/(الاحد|الحد)/,/(الاتنين|الاثنين)/,/(التلات|الثلاثاء)/,/(الاربع)/,/(الخميس)/,/(الجمعه)/,/(السبت)/];
 const i=names.findIndex(r=>r.test(n));if(i>=0){const d=(i-D(t).getUTCDay()+7)%7||7;return addDays(t,d)}
 return null}
function timeIn(n){const m=n.match(/الساعه\s*(\d{1,2})(?::(\d\d))?\s*(الصبح|صباحا|ص(?=\s|$)|بالليل|مساء|العصر|الضهر|م(?=\s|$))?/);if(!m)return'';let h=+m[1];const p=m[3]||'';
 if(h>23)return'';if(/الصبح|صباحا|^ص/.test(p)){if(h===12)h=0}else if(h<12&&(p||h<8))h+=12;return pad(h)+':'+(m[2]||'00')}
const amountIn=n=>{const m=n.replace(/الساعه\s*\d{1,2}(:\d\d)?/,'').match(/\d+(\.\d+)?/);return m?+m[0]:null};
const DROP=/^(ضيف|ضيفي|اضف|اضيفي|سجل|سجلي|سجلهم|سجليهم|مهمه|فكرني|فكريني|عندي|يوم|بعد|بكره|غدا|امبارح|النهارده|الساعه|الاحد|الحد|الاتنين|الاثنين|التلات|الثلاثاء|الاربع|الاربعاء|الخميس|الجمعه|السبت|الصبح|صباحا|بالليل|مساء|العصر|الضهر|ص|م|اني|ان|عايزه|عاوزه)$/;
const titleFrom=raw=>raw.split(/\s+/).filter((w,i,a)=>{const n=norm(w).replace(/[،,.؟?!]/g,'');return n&&!DROP.test(n)&&!(/^\d{1,2}(:\d\d)?$/.test(n)&&norm(a[i-1]||'')==='الساعه')}).join(' ').replace(/^[:\-–\s]+/,'').trim();
const lines=a=>a.map(x=>'• '+x).join('\n');
function spendReport(days,label){const out=all('tx').filter(x=>days.includes(x.date)&&x.kind!=='دخل');if(!out.length)return`مفيش مصاريف متسجلة ${label}.`;
 const cats=CATS.map(c=>[c,sum(out.filter(x=>x.cat===c))]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
 return`صرفتي ${money(sum(out))} ${label}.\n${lines(cats.map(([c,v])=>`${c}: ${money(v)} (${Math.round(v/sum(out)*100)}%)`))}\nأعلى تصنيف: ${cats[0][0]}.`}
function money30(){const from=addDays(today(),-29),tx=all('tx').filter(x=>x.date>=from&&x.date<=today());return{inc:sum(tx.filter(x=>x.kind==='دخل')),out:sum(tx.filter(x=>x.kind!=='دخل'))}}
const monthRange=()=>range(today().slice(0,8)+'01',today());
const planText=d=>{const p=buildPlan(d);return`اقتراح ليوم ${fmtDate(d)}:\n${lines(p.items.map(x=>fmtTime(hm(x.time))+' — '+x.title))}${p.left.length?'\nمالقيتش وقت لـ: '+p.left.join('، '):''}\nللتعديل والحفظ: مراجعتي ← خطة بكرة.`};
function answer(raw){const n=norm(raw).trim(),has=r=>r.test(n),ask=has(/كام|قد ايه|ايه|فين|هل|امتي|\?|؟/),amt=amountIn(n),date=dateIn(n),words=n.split(/[\s،,.؟?]+/);
 const act=(reply,...actions)=>({reply,actions});
 if(has(/(اقدر|ينفع|ممكن).*(اشتري|اجيب)/)){if(amt===null)return act('قوليلي السعر، مثلًا: أقدر أشتري حاجة بـ 500؟');const bills=sum(billsOpen().filter(b=>diff(b.due,today())<=30)),b=balance(),left=b-bills-amt;
  return act(`حقائق من تسجيلك: الرصيد ${money(b)}، وفواتير الـ٣٠ يوم الجاية ${money(bills)}.\nاقتراح: ${left>=0?`ينفع، وهيفضل ${money(left)}. خدي في بالك مصاريفك اليومية.`:`الأفضل تأجليها، هتنقصك ${money(-left)}.`}\nالحساب على المتسجل بس.`)}
 if(has(/(اقدر )?اوفر كام|كام (اقدر )?اوفر/)){const m=money30();if(!m.inc)return act('مفيش دخل متسجل في آخر ٣٠ يوم، فمش هخمن. سجلي دخلك الأول.');return act(`آخر ٣٠ يوم: دخل ${money(m.inc)} ومصاريف ${money(m.out)}.\n${m.inc>m.out?`اقتراح: ${money(m.inc-m.out)} هو أقصى توفير بنفس نمطك.`:'المصاريف أعلى من الدخل، فابدئي بأكبر تصنيف.'}`)}
 if(has(/صرفت كام|كام صرفت|مصاريف.*كام|كام.*مصاريف|حلل|فين.*(فلوسي|بصرف)|بصرف.*فين/)){if(has(/النهارده/))return act(spendReport([today()],'النهارده'));if(has(/امبارح/))return act(spendReport([addDays(today(),-1)],'امبارح'));if(has(/اسبوع/))return act(spendReport(range(addDays(today(),-6),today()),'في آخر ٧ أيام'));return act(spendReport(monthRange(),'الشهر ده'))}
 if(has(/رصيد|معايا كام|فلوسي كام/)&&ask)return act(`الرصيد حسب تسجيلك: ${money(balance())}.`);
 if(ask&&has(/فواتير|فاتوره|اقساط/)){const b=billsOpen().slice(0,8);return act(b.length?'الفواتير الأقرب:\n'+lines(b.map(x=>`${x.name}: ${money(x.amount)} — ${rel(x.due)}`)):'مفيش فواتير مفتوحة.')}
 if(has(/مذاكره|اذاكر/)&&has(/جدول|خطه/)){const ch=all('chapter').filter(c=>!c.done);if(!ch.length)return act('ضيفي أجزاء المنهج من قسم الدراسة الأول.');return act(`اقتراح: ${ch.length} جزء على ٧ أيام. وافقي علشان يتسجل.`,...ch.map((c,i)=>({op:'update',id:c.id,data:{date:addDays(today(),1+Math.floor(i*7/ch.length))}})))}
 if(has(/متاخر/)){const t=openTasks().filter(t=>t.due&&t.due<today());return act(t.length?'المهام المتأخرة:\n'+lines(t.map(x=>x.title+' — '+rel(x.due))):'مفيش مهام متأخرة.')}
 if(has(/رتب|نظم|زحمه|مزدحم/))return act(planText(date||today()));
 if(has(/اهداف/)&&amt===null){const g=[...all('goal').filter(g=>N(g.saved)<N(g.target)).map(g=>`${g.name}: ${money(g.saved)} من ${money(g.target)}`),...all('skill').filter(s=>N(s.progress)<100).map(s=>`${s.name}: ${N(s.progress)}%`)];return act(g.length?'لسه شغالة على:\n'+lines(g):'مفيش أهداف مفتوحة متسجلة.')}
 if(has(/وقت فاضي|فاضيه|اعمل ايه/)){const t=smart()[0];return act(`اقتراح: ${t?`ابدئي بـ «${t.title}».`:'مفيش مهام مفتوحة، خدي راحة أو اقري وردك.'}`)}
 if(ask&&has(/صلاه|الاذان/)){const p=nextPrayer();return act(`${p.name} الساعة ${fmtTime(p.at)}، بعد ${dur(p.left)}.`)}
 if(ask&&has(/مهام|مواعيد|عندي/)){const d=date||today(),e=eventsOn(d);return act(e.length?`عندك يوم ${fmtDate(d)}:\n`+lines(e.map(x=>(x.time?fmtTime(hm(x.time))+' ':'')+x.title)):`مفيش حاجة متسجلة يوم ${fmtDate(d)}.`)}
 const journal=raw.match(/^\s*(?:اكتب[يى]?|سجل[يى]?)\s+(?:في\s+)?(?:مذكرات[يى]|ملاحظة|ملاحظه|فكرة|فكره)\s*[:：]?\s*(.+)$/s);
 if(journal)return act('هكتبها في مذكراتك:',{op:'journal',text:journal[1].trim()});
 if(amt!==null&&has(/اوفر|ادخر|احوش/))return act('هعمل هدف ادخار:',{op:'add',type:'goal',data:{name:'ادخار '+fmtDate(today(),{month:'long'}),target:amt,saved:0,due:addDays(addMonths(today().slice(0,8)+'01',1),-1)}});
 const income=has(/قبضت|استلمت|جالي|دخلي|مرتبي/),spent=has(/صرفت|دفعت|اشتريت|جبت|مصروف/);
 if(income||spent){if(amt===null)return act('كام المبلغ؟ اكتبي مثلًا: صرفت 150 مواصلات.');
  const note=titleFrom(raw).split(' ').filter(w=>!/^(صرفت|دفعت|اشتريت|جبت|مصروف|قبضت|استلمت|جالي|جنيه|ج|على|علي|في)$/.test(norm(w))&&!/^[\d٠-٩.٫]+$/.test(w)).join(' ');
  return act('هسجل:',{op:'add',type:'tx',data:{kind:income?'دخل':'مصروف',amount:amt,cat:income?'أخرى':catOf(words),date:date||today(),note}})}
 if(has(/مقابله|انترفيو|ميعاد|موعد|اجتماع/)){const title=titleFrom(raw);if(!date)return act('يوم إيه؟ اكتبي مثلًا: عندي مقابلة يوم الخميس الساعة 5.');return act('هضيف موعد:',{op:'add',type:'event',data:{title:title||'موعد',kind:'موعد',date,time:timeIn(n)}})}
 if(has(/مهمه|فكرني|فكريني|لازم/)){const title=titleFrom(raw).replace(/^لازم\s+/,'');if(!title)return act('اكتبي اسم المهمة، مثلًا: ضيفي مهمة أكلم العميل بكرة.');return act('هضيف مهمة:',{op:'add',type:'task',data:{title,due:date||today(),time:timeIn(n),prio:has(/ضروري|مهمه جدا|عاجل/)?'عالية':'متوسطة'}})}
 return act('ما فهمتش الطلب. أنا مساعد بقواعد ثابتة، فجربي صيغة من دول:\n'+lines(['صرفت 150 مواصلات','قبضت 5000','ضيفي مهمة أكلم العميل بكرة','عندي مقابلة الخميس الساعة 5','صرفت كام الأسبوع ده؟','إيه الفواتير القريبة؟','رتبي يومي','أقدر أشتري حاجة بـ 500؟','اعملي جدول مذاكرة','اكتبي في مذكراتي: يوم حلو']))}
function ask(q){if(!q)return;const r=answer(q);chat.push({role:'user',content:q},{role:'assistant',content:r.reply});
 const a=r.actions.map(x=>x.op==='journal'?x:clean(x)).filter(Boolean);pending=a.length?a:null;render()}
V.assistant=()=>`<h1>المساعد</h1><div class="mut">مساعد محلي بيشتغل على موبايلك من غير نت ومن غير أي خدمة خارجية. بيفهم صيغ محددة، ومش هيعدّل حاجة غير لما توافقي. تقدري تخفيه من الإعدادات.</div>
 <div class="card" style="display:flex;flex-direction:column;gap:8px">${chat.map(m=>`<div class="msg ${m.role==='user'?'me':''}">${esc(m.content)}</div>`).join('')}
 <div class="chips">${['صرفت كام الأسبوع ده؟','إيه الفواتير القريبة؟','إيه المهام المتأخرة؟','رتبي يومي'].map(x=>`<button class="ghost" data-a="ask" data-v="${x}">${x}</button>`).join('')}</div>
 ${pending?`<div class="note"><b>أنفذ دول؟</b>${pending.map(a=>`<div>${esc(a.op==='journal'?'مذكرة: '+a.text:describe(a))}</div>`).join('')}<div class="line" style="margin-top:8px"><button class="pri" data-a="yes">أيوه، نفّذ</button><button data-a="no">لأ</button></div></div>`:''}
 <form id="chat" class="line" style="flex-wrap:nowrap"><input id="q" placeholder="اكتبي طلبك بالعربي" autocomplete="off"><button class="pri">إرسال</button></form></div>`;
function apply(){for(const a of pending){if(a.op==='journal')put({t:'journal',cat:JCATS[0],date:today(),text:a.text,img:''});else if(a.op==='update')put({...recs[a.id],...a.data},a.id);else put({...a.data,t:a.type,order:Date.now()})}pending=null;chat.push({role:'assistant',content:'اتنفذ ✓'});render()}

/* ---------- notifications while the app is running ---------- */
async function notify(text){toast(text);if(!('Notification'in window)||Notification.permission!=='granted')return;try{const r=await navigator.serviceWorker.ready;await r.showNotification('حياتي',{body:text,icon:'icon.svg',badge:'icon.svg',lang:'ar',dir:'rtl'})}catch(e){}}
A.perm=()=>{Notification.requestPermission().then(p=>{if(p==='granted')notify('الإشعارات اتفعلت');render()});return false};
A.testn=()=>{notify('ده إشعار تجربة من حياتي');return false};
function permCard(){const p='Notification'in window?Notification.permission:'none';
 return card('إشعارات والتطبيق شغال',`<div class="mut">بتظهر طول ما التطبيق مفتوح. لو في الخلفية، أندرويد ممكن يأخرها أو يوقفها. ولو اتقفل خالص مش بتيجي.</div><div class="line" style="margin-top:8px">${p==='granted'?'<span class="tag ok">مسموحة</span><button data-a="testn">جربي إشعار</button>':p==='default'?'<button class="pri" data-a="perm">اسمحي بالإشعارات</button>':p==='denied'?'<span class="tag warn">مرفوضة: فعليها من إعدادات الموقع في المتصفح</span>':'<span class="tag">المتصفح ده مش بيدعم الإشعارات</span>'}</div>`)}
function backupNote(){const last=S.lastBackup;if(Object.keys(recs).length<5||(last&&diff(today(),last)<7))return'';return`<div class="note">بياناتك على الموبايل ده بس. ${last?'آخر نسخة احتياطية '+rel(last):'لسه ما أخدتيش نسخة احتياطية'}. <a href="#settings">خدي نسخة</a></div>`}

render();boot();
