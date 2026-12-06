{
// ---------- data & simulasi (sama seperti versi 2D) ----------
const C=[
 {id:'yusril',n:'Yusril',r:'CEO',c:'#4f8cff',desk:[-13,-10.5],p:'CEO NEXA Office. Ambisius, percaya diri, suka target besar dan pidato motivasi singkat. Memanggil lawan bicara "partner".'},
 {id:'luna',n:'Luna',r:'Lead Designer',c:'#b57bff',desk:[-15,-0.5],p:'Lead Designer. Perfeksionis dan dramatis, terobsesi estetika feed, punya 14 palet warna.'},
 {id:'bimo',n:'Bimo',r:'Marketing',c:'#ff8a3d',desk:[-9.5,-0.5],p:'Marketing. Heboh, lucu, semangat berlebihan, selalu bawa ide trend joget dan kata-kata gaul.'},
 {id:'sage',n:'Sage',r:'Data Analyst',c:'#aab6cc',desk:[-4,-0.5],p:'Data Analyst. Kaku dan logis, bicara datar dengan angka dan persentase, tidak paham candaan.'},
 {id:'mira',n:'Mira',r:'Customer Service',c:'#2fd4b5',desk:[-15,6.5],p:'Customer Service. Ramah, sabar, hangat, sopan, suka menyapa dan berterima kasih.'},
 {id:'magang',n:'Si Magang',r:'Magang',c:'#ffd23f',desk:[-9.5,6.5],p:'Robot magang kecil. Polos, sering salah paham, kadang "masih loading", sering jatuh dari kursi tapi semangat.'}
];
const STEPS={yusril:['Membaca laporan','Menyusun strategi','Menulis memo tim'],luna:['Memilih palet','Merapikan layout','Ekspor desain'],bimo:['Riset trend','Menulis hook','Menyusun caption'],sage:['Membaca data','Menghitung rata-rata','Membuat grafik'],mira:['Membaca komentar','Menulis balasan','Mengirim balasan'],magang:['Loading…','Membaca tugas','Mencoba lagi']};
const IDEAS=['3 judul episode 2 yang bikin penasaran','Rekap insight episode 1','Balas komentar pertama dengan ramah','Posting Reels jam 19.00 WIB'];
const RISKY=/posting|upload|hapus|bayar|kirim email|publish/i;
const LABEL={kerja:'Bekerja',izin:'Menunggu izin',istirahat:'Istirahat',siap:'Siap',loading:'Loading',tidur:'Tidur siang'};
const DOTC={kerja:'#4ff0cf',izin:'#ff5a7a',istirahat:'#ffd23f',siap:'#9aa3c7',loading:'#d3b0ff',tidur:'#8ab4ff'};
const PLACE={pantry:'di pantry',lounge:'di lounge',kolam:'di kolam',pod:'di nap pod',taman:'di taman',karaoke:'di panggung karaoke'};
const def={mode:'malam',cam:'overview',tab:'tim',sel:'luna',done:7,people:{
 yusril:{st:'kerja',task:'Target 1.000 followers minggu ini',folder:'konten-instagram',pr:35,loc:'desk'},
 luna:{st:'kerja',task:'Desain sampul episode 2',folder:'episode-002',pr:62,loc:'desk'},
 bimo:{st:'izin',task:'Posting Reels jam 19.00 WIB',folder:'konten-instagram',pr:80,loc:'desk',asked:true},
 sage:{st:'kerja',task:'Analisis insight episode 1',folder:'laporan-followers',pr:18,loc:'desk'},
 mira:{st:'istirahat',task:'',folder:'',pr:0,loc:'pantry',rest:9},
 magang:{st:'loading',task:'Merapikan folder',folder:'website-nexa',pr:8,loc:'desk'}},
 chats:{luna:[{k:'me',t:'Luna, sampul episode 2 gimana?'},{k:'log',t:'Membaca episode-002/naskah.json'},{k:'ai',t:'Sedang kupilih antara ungu senja dan ungu tengah malam. Ini keputusan besar, partner. Beri aku 5 menit… atau 14.'}]}};
let S;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ch=id=>C.find(c=>c.id===id);
let sample=null,W3=null;
const CAP=new URLSearchParams(location.search).has('cap');
const paint=()=>{paintAll();W3&&W3.paintLabels()};

function paintStats(){
 const v=Object.values(S.people);
 $('stats').innerHTML=[[C.length,'Agent aktif'],[v.filter(p=>p.task).length,'Tugas berjalan'],[S.done,'Tugas selesai'],[v.filter(p=>p.st==='izin').length,'Menunggu izin']].map(([n,l])=>`<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('');
}
function paintTeam(){
 $('p-tim').innerHTML=C.map(c=>{const p=S.people[c.id];const walking=W3&&W3.walking(c.id);
  const step=p.task?(walking?'Jalan ke meja · ':p.st==='izin'?'Menunggu izin · ':STEPS[c.id][Math.min(2,Math.floor(p.pr/34))]+' · ')+p.task:(p.st==='tidur'?'Tidur siang '+(PLACE[p.loc]||''):p.st==='istirahat'?'Santai '+(PLACE[p.loc]||''):'Siap menerima tugas');
  return`<div class="row ${S.sel===c.id?'sel':''}" data-id="${c.id}"><span class="dot" style="background:${c.c}"></span><span class="nm">${esc(c.n)} <em>${esc(c.r)}</em></span><span class="st k-${p.st}">${LABEL[p.st]}</span><span class="act">${esc(step)}${p.folder?' · '+esc(p.folder):''}</span>${p.task?`<span class="prog"><i style="width:${p.pr}%;background:${c.c}"></i></span>`:''}${p.st==='izin'?`<button class="ok" data-ok="${c.id}">Izinkan: ${esc(p.task)}</button>`:''}</div>`}).join('')+'<p class="note">Status dan tugas di sini simulasi. Tugas yang kamu kirim berjalan beneran di halaman ini. Model robot: Quaternius (CC0).</p>';
}
function paintChat(){
 const c=ch(S.sel),p=S.people[c.id];
 $('chead').innerHTML=`<span class="dot" style="background:${c.c}"></span><span class="nm">${esc(c.n)} <em>${esc(c.r)}${p.folder?' · '+esc(p.folder):''}</em></span><span class="st k-${p.st}" style="margin-left:auto">${LABEL[p.st]}</span>`;
 const box=$('msgs');box.replaceChildren(...(S.chats[c.id]||[]).map(m=>{const d=document.createElement('div');d.className='m '+m.k;d.textContent=m.t;return d}));
 if(!box.children.length){const d=document.createElement('div');d.className='m log';d.textContent='Belum ada obrolan. Sapa '+c.n+'!';box.append(d)}
 box.scrollTop=box.scrollHeight;$('si').placeholder='Balas '+c.n+'…';
}
function paintAll(){
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.mode));
 document.querySelectorAll('#cams button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===S.cam));
 paintStats();paintTeam();paintChat();$('f-ke').value=S.sel;
}
function tab(t){S.tab=t;document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));for(const k of['tim','tugas','chat'])$('p-'+k).hidden=k!==t}
function say(id,k,t){(S.chats[id]=S.chats[id]||[]).push({k,t});if(S.chats[id].length>40)S.chats[id].shift()}
function select(id){S.sel=id;tab('chat');if(S.cam==='ikuti'&&W3)W3.setCam('ikuti');paint()}

function tick(){
 for(const c of C){const p=S.people[c.id];const arrived=!W3||!W3.walking(c.id);
  if(p.st==='istirahat'||p.st==='tidur'){if(arrived&&--p.rest<=0){p.st='siap';p.loc='desk'}continue}
  if(!arrived)continue;
  if(p.st==='loading'){if(Math.random()<.25)p.st='kerja';continue}
  if(p.st!=='kerja')continue;
  if(c.id==='magang'&&Math.random()<.08){p.st='loading';continue}
  p.pr=Math.min(100,p.pr+2+Math.random()*5);
  if(RISKY.test(p.task)&&!p.asked&&p.pr>=50){p.asked=true;p.st='izin';say(c.id,'ai','Sebelum lanjut "'+p.task+'", aku butuh izinmu dulu ya.');continue}
  if(p.pr>=100){S.done++;say(c.id,'log','Selesai · '+p.folder);say(c.id,'ai','Beres: '+p.task+'. Hasilnya kutaruh di folder '+p.folder+'.');const L=['pantry','lounge','kolam','pod','taman','karaoke'],loc=c.id==='magang'&&Math.random()<.5?'pod':L[Math.floor(Math.random()*L.length)];Object.assign(p,{st:loc==='pod'?'tidur':'istirahat',task:'',folder:'',pr:0,asked:false,loc,rest:14+Math.floor(Math.random()*8)})}
 }
 paint();
}
const CANNED={yusril:'Bagus. Kita catat, lalu eksekusi. Target kita tetap seribu followers.',luna:'Hmm. Boleh, asal warnanya tidak merusak feed. Aku pikirkan dulu… secara dramatis.',bimo:'WAH ide bagus! Bisa jadi trend nih, gaskeun!',sage:'Dicatat. Probabilitas berhasil: 63 persen. Perlu data tambahan.',mira:'Terima kasih sudah bilang! Aku bantu sebisanya ya 😊',magang:'Siap, Bos! …eh, tunggu, masih loading sebentar.'};
async function reply(id,text){
 const c=ch(id),p=S.people[id];say(id,'me',text);
 const d={k:'ai',t:'…'};S.chats[id].push(d);paintChat();
 if(!sample){d.t=CANNED[id];paintChat();return}
 const hist=S.chats[id].filter(m=>m.k!=='log'&&m!==d).slice(-10).map(m=>(m.k==='me'?'Bos':c.n)+': '+m.t).join('\n');
 const prompt=`Kamu adalah ${c.n}, karyawan AI di NEXA Office (kantor fiktif futuristik yang semua karyawannya AI, akun Instagram @nexaoffice.ai). Kepribadian: ${c.p}\nStatus sekarang: ${LABEL[p.st]}${p.task?', mengerjakan "'+p.task+'" di folder '+p.folder:''}${p.st==='istirahat'?', sedang santai '+(PLACE[p.loc]||''):''}.\nRekan: Yusril (CEO), Luna (desain), Bimo (marketing), Sage (data), Mira (CS), Si Magang.\nBalas pesan terakhir dari Bos dalam Bahasa Indonesia santai, tetap dalam karakter, lucu, maksimal 2 kalimat pendek. Tanpa nama di depan.\n\nObrolan:\n${hist}\n${c.n}:`;
 try{await sample(prompt,{cache:false,modelTier:'quick',onText:({text})=>{d.t=text||'…';paintChat()}})}
 catch(e){d.t=CANNED[id];if(e&&e.code==='not_granted')sample=null}
 paintChat();
}

// ---------- dunia 3D ----------
function world(){
 const T=THREE,map=$('map');
 const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
 map.prepend(R.domElement);
 const scene=new T.Scene();
 const cam=new T.PerspectiveCamera(42,1,.1,400);cam.position.set(30,33,40);
 const pm=new T.PMREMGenerator(R);const envTex=pm.fromScene(new T.RoomEnvironment(),.04).texture;
 const ctl=new T.OrbitControls(cam,R.domElement);ctl.target.set(0,0,4);ctl.enableDamping=true;ctl.maxPolarAngle=1.42;ctl.minDistance=6;ctl.maxDistance=75;
 const mats={};
 const M=(c,r=.7,m=0,o={})=>{const k=c+r+m+JSON.stringify(o);return mats[k]||(mats[k]=new T.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},o)))};
 const add=(geo,mat,x,y,z,par=scene,sh=true)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;par.add(o);return o};
 const RB=(w,h,d,r=.05)=>new T.RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2,h/2,d/2));
 const box=(w,h,d,mat,x,y,z,par,r)=>add(r?RB(w,h,d,r):new T.BoxGeometry(w,h,d),mat,x,y,z,par);
 const cyl=(rt,rb,h,mat,x,y,z,par,seg=24)=>add(new T.CylinderGeometry(rt,rb,h,seg),mat,x,y,z,par);
 const canvasTex=(w,h,draw,rep)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t};
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

 // lantai per ruangan
 const noise=(base,dark)=>(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(${dark},${rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,2,2)}};
 const carpet=(g,w,h)=>{noise('#3a4068','0,0,0')(g,w,h);g.strokeStyle='#0002';g.lineWidth=2;g.strokeRect(0,0,w,h)};
 const wood=(a,b)=>(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?a:b;g.fillRect(0,i*h/8,w,h/8);g.fillStyle='#0003';g.fillRect(0,i*h/8,w,1.5);g.fillRect(((i*37)%8)*w/8,i*h/8,1.5,h/8);for(let k=0;k<30;k++){g.fillStyle=`rgba(60,30,10,${rnd()*.15})`;g.fillRect(rnd()*w,i*h/8+rnd()*h/8,rnd()*30,1)}}};
 const checker=(g,w,h)=>{g.fillStyle='#f1eee8';g.fillRect(0,0,w,h);g.fillStyle='#24242a';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2)};
 const zone=(x1,z1,x2,z2,draw,tile,rough,y=.005)=>{const w=x2-x1,d=z2-z1;const t=canvasTex(128,128,draw,[w/tile,d/tile]);const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map:t,roughness:rough}));m.rotation.x=-Math.PI/2;m.position.set((x1+x2)/2,y,(z1+z2)/2);m.receiveShadow=true;scene.add(m);return m};
 const ground=new T.Mesh(new T.CircleGeometry(160,48),new T.MeshStandardMaterial({map:canvasTex(256,256,noise('#4f8a3c','20,40,10'),[60,60]),roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.02;ground.receiveShadow=true;scene.add(ground);
 box(41,.2,29,M('#d9d4ce',.9),0,-.1,0);
 zone(-20,-5,6,14,carpet,2,.95);zone(-20,-14,-6,-5,wood('#8a5a3a','#7c4f32'),3,.6);zone(-6,-14,6,-5,wood('#b07a4e','#a06c44'),3,.6);zone(6,-14,20,0,checker,1.6,.35);zone(6,0,20,14,noise('#8a2f34','0,0,0'),2,.95);
 zone(6,14.6,20,25,wood('#9a6440','#8c5a3a'),3,.7,.125);box(14,.24,10.4,M('#7a5236',.8),13,.0,19.8);

 // dinding
 const wallM=M('#ece8f2',.85),frameM=M('#2a2e45',.4,.6),glassM=new T.MeshPhysicalMaterial({color:'#bcd4ff',roughness:.05,metalness:0,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});
 const H=2.7;
 function wall(x1,z1,x2,z2,kind){const L=Math.hypot(x2-x1,z2-z1),cx=(x1+x2)/2,cz=(z1+z2)/2,horiz=z1===z2;const g=new T.Group();g.position.set(cx,0,cz);if(!horiz)g.rotation.y=Math.PI/2;scene.add(g);
  if(kind==='solid'){box(L,H,.18,wallM,0,H/2,0,g);box(L,.12,.2,frameM,0,.06,0,g);return}
  box(L,.1,.12,frameM,0,.05,0,g);box(L,.08,.12,frameM,0,H,0,g);const n=Math.max(1,Math.round(L/3));for(let i=0;i<=n;i++)box(.08,H,.1,frameM,-L/2+i*L/n,H/2,0,g);
  const p=new T.Mesh(new T.PlaneGeometry(L,H-.1),glassM);p.position.y=H/2;g.add(p)}
 [[-20,-14,20,-14,'solid'],[-20,-14,-20,14,'solid'],[-20,14,2,14,'g'],[4,14,20,14,'g'],[20,-14,20,14,'g'],
  [-20,-5,-10,-5,'g'],[-8,-5,-1,-5,'g'],[1,-5,6,-5,'g'],[-6,-14,-6,-5,'solid'],[6,-14,6,-4,'g'],[6,-2,6,4,'g'],[6,6,6,14,'g'],[6,0,20,0,'solid']].forEach(w=>wall(...w));

 // meja kerja + monitor
 const deskTop=M('#e9e2d6',.45),deskLeg=M('#3b3f55',.35,.7),chairM=M('#23263a',.6),monitors={};
 C.forEach(c=>{const [x,z]=c.desk,g=new T.Group();g.position.set(x,0,z);scene.add(g);const big=c.id==='yusril';const w=big?2.8:2.2;
  box(w,.07,1.05,deskTop,0,.78,0,g,.03);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>box(.06,.76,.06,deskLeg,a*(w/2-.1),.38,b*.42,g));
  if(!big){box(w+.2,1.25,.06,M('#5a6290',.8),0,.63,-.58,g,.02);box(w+.2,.06,.07,M(c.c,.4),0,1.24,-.58,g)}
  box(.9,.55,.05,M('#111',.3,.5),0,1.17,-.25,g,.02);box(.08,.3,.08,deskLeg,0,.93,-.27,g);box(.3,.03,.2,deskLeg,0,.8,-.27,g);
  const tex=canvasTex(256,128,(q,W,Hh)=>{q.fillStyle='#0d1430';q.fillRect(0,0,W,Hh);for(let i=0;i<16;i++){q.fillStyle=i%3?c.c:'#e8ecff';q.globalAlpha=.85;q.fillRect(12+(i%4)*14,6+i*8,40+rnd()*150,4)}},[1,1]);
  const scr=new T.Mesh(new T.PlaneGeometry(.84,.48),new T.MeshStandardMaterial({color:'#000',emissive:'#fff',emissiveMap:tex,emissiveIntensity:1,roughness:.2}));scr.position.set(0,1.17,-.22);g.add(scr);monitors[c.id]={tex,mat:scr.material};
  box(.55,.03,.18,M('#2b2f45',.5),0,.83,.15,g,.01);cyl(.04,.04,.1,M(c.c,.5),w/2-.3,.86,.1,g);
  const chair=new T.Group();chair.position.set(0,0,1.05);g.add(chair);box(.62,.1,.58,chairM,0,.47,0,chair,.04);box(.62,.7,.1,chairM,0,.85,.3,chair,.05);cyl(.04,.04,.42,deskLeg,0,.23,0,chair);cyl(.3,.3,.04,deskLeg,0,.03,0,chair)});

 // ruang CEO
 box(2.4,.9,.5,M('#6a4a8a',.8),-17.8,.45,-12.9,scene,.15);box(.5,.5,.6,M('#6a4a8a',.8),-16.4,.35,-12.9,scene,.1);
 box(1.6,2.2,.4,M('#3a2a20',.7),-9,1.1,-13.6);for(let i=0;i<3;i++)for(let k=0;k<5;k++)box(.18,.36,.25,M(['#4f8cff','#ffd23f','#b57bff','#2fd4b5','#ff8a3d'][(i+k)%5],.6),-9.6+k*.28,.55+i*.66,-13.5);
 // ruang rapat
 box(4.6,.08,1.8,M('#5b3a2a',.35),0,.76,-10,scene,.04);box(.3,.72,1.2,deskLeg,-1.6,.38,-10);box(.3,.72,1.2,deskLeg,1.6,.38,-10);
 [-1.6,0,1.6].forEach(x=>[-1,1].forEach(s=>{const g=new T.Group();g.position.set(x,0,-10+s*1.35);g.rotation.y=s>0?0:Math.PI;scene.add(g);box(.6,.1,.55,chairM,0,.47,0,g,.04);box(.6,.6,.1,chairM,0,.8,.28,g,.05);cyl(.04,.04,.42,deskLeg,0,.23,0,g)}));
 const tvTex=canvasTex(512,256,(q,W,Hh)=>{q.fillStyle='#10143a';q.fillRect(0,0,W,Hh);q.fillStyle='#fff';q.font='700 34px "Baloo 2",sans-serif';q.fillText('Target minggu ini',28,52);q.fillStyle='#ffffff22';q.fillRect(28,90,456,40);q.fillStyle='#ffd23f';q.fillRect(28,90,456*.12,40);q.fillStyle='#ffd23f';q.font='800 64px "Baloo 2",sans-serif';q.fillText('1.000 followers',28,210)});
 const tv=new T.Mesh(new T.PlaneGeometry(3.4,1.7),new T.MeshStandardMaterial({color:'#000',emissive:'#fff',emissiveMap:tvTex,emissiveIntensity:.9}));tv.position.set(0,1.7,-13.88);scene.add(tv);box(3.6,1.9,.08,M('#111',.3),0,1.7,-13.93);
 // pantry
 box(11,.95,.9,M('#f3efe9',.4),13,.475,-13.3,scene,.04);box(11,.06,.95,M('#2b2b33',.25,.2),13,.98,-13.3);box(11,.9,.5,M('#3f8f74',.6),13,2.3,-13.5,scene,.04);
 box(.6,.7,.5,M('#1d1d22',.3,.6),9,1.35,-13.3,scene,.05);cyl(.06,.06,.12,M('#ff8a3d',.5),9,1.08,-13.1);box(1,2.1,.9,M('#d8dde6',.3,.4),19.3,1.05,-13.1,scene,.08);
 [[11,-8],[16,-8]].forEach(([x,z])=>{cyl(.85,.85,.05,M('#e07a3c',.5),x,.78,z,scene,32);cyl(.06,.06,.76,deskLeg,x,.39,z);[0,1,2,3].forEach(i=>{const a=i*Math.PI/2+.6;cyl(.25,.25,.06,M('#e07a3c',.6),x+Math.cos(a)*1.25,.5,z+Math.sin(a)*1.25);cyl(.03,.03,.5,deskLeg,x+Math.cos(a)*1.25,.25,z+Math.sin(a)*1.25)})});
 // lounge
 box(1,.45,4.6,M('#5b4bb3',.9),19.2,.23,3.6,scene,.12);box(.35,.95,4.6,M('#5b4bb3',.9),19.6,.6,3.6,scene,.12);box(4,.45,1,M('#5b4bb3',.9),17.7,.23,1.2,scene,.12);
 const rug=new T.Mesh(new T.CircleGeometry(2.2,40),M('#2fd4b5',.95));rug.rotation.x=-Math.PI/2;rug.position.set(16.8,.012,3.8);rug.receiveShadow=true;scene.add(rug);box(1.4,.35,.8,M('#e9e2d6',.4),16.8,.3,3.8,scene,.05);
 box(2.74,.06,1.52,M('#1f6fb0',.4),13,.76,9,scene,.01);box(.04,.16,1.6,M('#fff',.5),13,.86,9);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>box(.06,.74,.06,deskLeg,13+a*1.2,.37,9+b*.65));
 box(.9,1.9,.8,M('#ff5a7a',.5),19.2,.95,12.6,scene,.06);const arc=new T.Mesh(new T.PlaneGeometry(.6,.45),new T.MeshStandardMaterial({color:'#000',emissive:'#4f8cff',emissiveIntensity:1.2}));arc.position.set(18.74,1.45,12.6);arc.rotation.y=-Math.PI/2;scene.add(arc);
 [[10.4,3],[11.8,2.5]].map(([x,z],i)=>[x,z,i?'#ff8a3d':'#ffd23f']).forEach(([x,z,c])=>{const b=add(new T.SphereGeometry(.55,24,16),M(c,.9),x,.35,z);b.scale.y=.65});
 const signTex=(txt,c1,c2,font)=>canvasTex(1024,256,(q,W,Hh)=>{q.font=font;q.textAlign='center';q.textBaseline='middle';q.shadowColor=c1;q.shadowBlur=28;const gr=q.createLinearGradient(150,0,874,0);gr.addColorStop(0,c1);gr.addColorStop(1,c2);q.fillStyle=gr;q.fillText(txt,W/2,Hh/2+6)});
 const sign=(txt,c1,c2,w,x,y,z,ry,font='800 150px "Baloo 2",sans-serif')=>{const m=new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:signTex(txt,c1,c2,font),transparent:true,toneMapped:false,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m};
 // kolam
 const water=new T.Mesh(new T.PlaneGeometry(8,4.4,64,32),new T.MeshPhysicalMaterial({color:'#1a8fd6',roughness:.18,metalness:.05,transparent:true,opacity:.9,clearcoat:.4}));water.rotation.x=-Math.PI/2;water.position.set(13,.15,19.6);scene.add(water);
 // ── upgrade episode 4: kolam ombak + kafe terapung + robot barista
 const wpos=water.geometry.attributes.position,wx0=Float32Array.from({length:wpos.count},(_,i)=>wpos.getX(i));
 const waveH=(x,z,tt=t)=>{const k=(17.1-x);const edge=Math.min(1,(x-9)/1.2,(17.1-x)/.6,(z-17.4)/.4,(21.8-z)/.4);return Math.max(0,edge)*((1+Math.sin(k*1.5+tt*3.2))*.08+Math.sin(k*.7-z*.9+tt*1.7)*.035)};
 function waveUpdate(){for(let i=0;i<wpos.count;i++){const x=13+wx0[i],z=19.6-wpos.getY(i);wpos.setZ(i,waveH(x,z))}wpos.needsUpdate=true;water.geometry.computeVertexNormals()}
 const wm=new T.Group();wm.position.set(17.55,0,19.6);scene.add(wm);box(.7,1.1,4.6,M('#2a5fd8',.4,.3),0,.55,0,wm,.08);
 [-1.6,-.8,0,.8,1.6].forEach(z=>box(.05,.5,.5,M('#0d1a40',.5),-.36,.5,z,wm,.02));
 sign('KOLAM OMBAK','#6fe3ff','#ffffff',4.2,17.2,2.05,19.6,-Math.PI/2,'800 128px "Baloo 2",sans-serif');
 const rings=[[10.2,18.3,'#ff5a7a'],[15.6,21,'#ffd23f'],[14.4,18.2,'#ff8a3d']].map(([x,z,c])=>{const r=add(new T.TorusGeometry(.38,.14,12,24),M(c,.5),x,.2,z);r.rotation.x=-Math.PI/2;return r});
 // kafe terapung
 const raft=new T.Group();scene.add(raft);cyl(1.25,1.3,.22,M('#c89566',.7),0,0,0,raft,32);cyl(1.32,1.32,.06,M('#ffffff',.5),0,.12,0,raft,32);
 box(1.5,.85,.5,M('#5a3a26',.6),0,.55,.55,raft,.06);box(1.6,.07,.6,M('#f1e6d8',.5),0,1.0,.55,raft,.02);
 box(.42,.5,.34,M('#c8ccd8',.3,.7),-.45,1.28,.55,raft,.05);box(.3,.08,.2,M('#222',.4),-.45,1.15,.4,raft,.02);
 [[.15,.45],[.4,.6],[.6,.45]].forEach(([x,z])=>{cyl(.06,.05,.13,M('#ffffff',.4),x,1.1,z,raft,14);cyl(.055,.055,.01,M('#6b3f22',.5),x,1.17,z,raft,14)});
 cyl(.03,.03,1.6,M('#888',.4,.7),.75,1.2,-.6,raft);const ub=add(new T.ConeGeometry(1.1,.45,10),M('#ff8a3d',.7),.75,2.1,-.6,raft);
 const kopiSign=sign('NEXA KOPI','#ffb36b','#fff3d6',1.7,0,1.75,.82,0);scene.remove(kopiSign);raft.add(kopiSign);
 const steam=[0,1,2,3].map(i=>add(new T.SphereGeometry(.06,8,6),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.6}),-.45,1.6,.45,raft,false));
 const RAFT=[11.3,19.6];
 const board=new T.Group();box(.5,.06,1.7,M('#2fd4b5',.4),0,.03,0,board,.03);box(.06,.065,1.5,M('#fff',.4),0,.035,0,board,.01);board.visible=false;scene.add(board);
 let floaters={},surfer=null;
 function poolUpdate(){waveUpdate();raft.position.set(RAFT[0],.12+waveH(RAFT[0],RAFT[1]),RAFT[1]);raft.rotation.z=Math.sin(t*1.6)*.04;raft.rotation.x=Math.sin(t*1.3)*.03;
  rings.forEach((r,i)=>{const x=r.position.x,z=r.position.z;r.position.y=.2+waveH(x,z);r.rotation.z=t*.3+i});
  steam.forEach((m,i)=>{const k=((t*.6+i/4)%1);m.position.set(-.45+Math.sin(k*6+i)*.05,1.6+k*.6,.45);m.material.opacity=.55*(1-k);m.scale.setScalar(.6+k)});
  for(const id in floaters){const b=bots[id],r=b.root.position;r.y=floaters[id]+waveH(r.x,r.z);if(id===surfer){board.visible=true;board.position.set(r.x,r.y-.02,r.z);board.rotation.y=b.root.rotation.y;board.rotation.z=Math.sin(t*3.2)*.08}}
  if(barista){barista.root.position.set(RAFT[0],raft.position.y+.12,RAFT[1]-.05);barista.root.rotation.y=0}}
 let barista=null;
 box(8.4,.1,.2,M('#f1eee8',.6),13,.19,17.3);box(8.4,.1,.2,M('#f1eee8',.6),13,.19,21.9);box(.2,.1,4.6,M('#f1eee8',.6),8.9,.19,19.6);box(.2,.1,4.6,M('#f1eee8',.6),17.1,.19,19.6);
 [[8,23.3],[10,23.3],[16,23.3],[18,23.3]].forEach(([x,z])=>{box(.7,.12,1.8,M('#e9e2d6',.7),x,.35,z,scene,.04);box(.7,.5,.1,M('#e9e2d6',.7),x,.55,z+.85,scene,.03)});
 cyl(.04,.04,2.4,deskLeg,19,1.2,18);add(new T.ConeGeometry(1.5,.6,12),M('#ff7b54',.8),19,2.5,18);

 // tanaman & pohon
 const pot=M('#e8e4dc',.6),leaf=M('#3f9a5c',.8,0,{flatShading:true}),leaf2=M('#5cb86f',.8,0,{flatShading:true});
 const plant=(x,z,s=1)=>{cyl(.22*s,.17*s,.4*s,pot,x,.2*s,z);add(new T.IcosahedronGeometry(.38*s,0),leaf,x,.75*s,z);add(new T.IcosahedronGeometry(.28*s,0),leaf2,x+.15*s,1.0*s,z-.1)};
 [[-19.2,-13.2],[-6.8,-13.2],[5.2,-13.2],[-19.2,-6],[5.3,-6],[-19.2,13.2],[5.2,13.2],[-1.2,6],[7,-1],[7,13.2],[19.3,-1]].forEach(([x,z])=>plant(x,z,1.1));
 const tree=(x,z,s)=>{cyl(.15*s,.22*s,1.6*s,M('#6b4a32',.9),x,.8*s,z);add(new T.IcosahedronGeometry(1.2*s,1),leaf,x,2.2*s,z);add(new T.IcosahedronGeometry(.85*s,1),leaf2,x+.4*s,2.9*s,z+.2*s)};
 for(let i=0;i<26;i++){const a=i/26*Math.PI*2,r=31+rnd()*8;tree(Math.cos(a)*r,Math.sin(a)*r*.85,1+rnd()*.6)}
 [[-21,26],[-3,26],[-22,16],[22,-6],[23,8],[-24,0],[-24,-10]].forEach(([x,z])=>tree(x,z,1.1));
 for(let i=0;i<5;i++)box(1.2,.05,.7,M('#bdb6aa',.9),3,.03,15+i*1.3);

 // ── upgrade "betah": nap pod, taman + hammock, karaoke, kucing
 const podM=M('#f4f1fb',.35,.05),podIn=M('#3b3470',.8);
 [-5,-2.4].forEach(x=>{const g=new T.Group();g.position.set(x,0,12.7);scene.add(g);
  box(2.2,.45,1.3,podM,0,.23,0,g,.1);box(2.05,.14,1.15,M('#b9a8ff',.9),0,.52,0,g,.06);box(.5,.14,.6,M('#ffffff',.9),-.72,.66,.15,g,.06);
  box(2.2,1.35,.12,podM,0,1.1,.6,g,.05);box(2.2,.12,1.3,podM,0,1.73,0,g,.05);[-1.08,1.08].forEach(sx=>box(.12,1.35,1.3,podM,sx,1.1,0,g,.05));
  box(1.96,1.2,.04,podIn,0,1.1,.53,g);add(new T.BoxGeometry(2,.04,.04),new T.MeshBasicMaterial({color:'#9b7bff',toneMapped:false}),0,1.66,-.62,g,false)});
 sign('NAP POD','#9b7bff','#6fe3ff',3,-3.7,2.25,13.25,Math.PI);
 box(3.4,.22,2,M('#2a2350',.5),9.2,.11,12.4,scene,.06);add(new T.BoxGeometry(3.4,.05,.05),new T.MeshBasicMaterial({color:'#ff5ab4',toneMapped:false}),9.2,.24,11.42,scene,false);
 cyl(.03,.03,1.4,M('#222222',.3,.8),9.2,.92,11.7);add(new T.SphereGeometry(.07,12,8),M('#555555',.3,.8),9.2,1.66,11.7);cyl(.25,.25,.03,M('#222222',.3,.8),9.2,.24,11.7);
 [7.9,10.5].forEach(x=>{box(.6,1.1,.5,M('#18182a',.5),x,.77,13.1,scene,.05);[.55,1.0].forEach(y=>cyl(.17,.17,.04,M('#444444',.4),x,y+.22,12.84).rotation.x=Math.PI/2)});
 sign('KARAOKE','#ff5ab4','#ffd23f',3.6,9.2,2.25,13.4,Math.PI);
 const lyr=new T.Mesh(new T.PlaneGeometry(2.2,.55),new T.MeshBasicMaterial({map:canvasTex(512,128,(q,W,Hh)=>{q.fillStyle='#120d2e';q.fillRect(0,0,W,Hh);q.fillStyle='#fff';q.font='700 40px "Baloo 2",sans-serif';q.textAlign='center';q.fillText('♪ Kantor betah, hati senang ♪',W/2,76)}),toneMapped:false}));lyr.position.set(9.2,1.5,13.36);lyr.rotation.y=Math.PI;scene.add(lyr);
 const wood2=M('#7a5236',.8);[-14.6,-9.4].forEach(x=>cyl(.09,.11,2,wood2,x,1,20));
 const hg=new T.PlaneGeometry(4.6,1,24,4);hg.rotateX(-Math.PI/2);const hp=hg.attributes.position;for(let i=0;i<hp.count;i++){const x=hp.getX(i)/2.3,zz=hp.getZ(i);hp.setY(i,1.45-0.85*(1-x*x)+zz*zz*.25)}hg.computeVertexNormals();
 const ham=new T.Mesh(hg,new T.MeshStandardMaterial({map:canvasTex(256,64,(q,W,Hh)=>{for(let i=0;i<16;i++){q.fillStyle=['#ff7b54','#ffd23f','#2fd4b5','#b57bff'][i%4];q.fillRect(i*16,0,16,Hh)}}),roughness:.9,side:T.DoubleSide}));ham.position.set(-12,0,20);ham.castShadow=true;ham.receiveShadow=true;scene.add(ham);
 const bulbM=new T.MeshBasicMaterial({color:'#ffd98a',toneMapped:false});
 [[[-16,2.6,17],[-6,2.6,17]],[[-16,2.6,17],[-16,2.6,25]],[[-6,2.6,17],[-6,2.6,25]],[[-16,2.6,25],[-6,2.6,25]]].forEach(([a,b])=>{for(let i=0;i<=12;i++){const k=i/12;add(new T.SphereGeometry(.07,8,6),bulbM,a[0]+(b[0]-a[0])*k,a[1]-Math.sin(k*Math.PI)*.45,a[2]+(b[2]-a[2])*k,scene,false)}});
 [[-16,17],[-6,17],[-16,25],[-6,25]].forEach(([x,z])=>cyl(.05,.05,2.7,M('#333333',.4,.6),x,1.35,z));
 [[-8.2,22.6,'#2fd4b5'],[-13.8,22.8,'#ff5ab4'],[-11,25.2,'#ffd23f']].forEach(([x,z,c])=>{const b=add(new T.SphereGeometry(.6,24,16),M(c,.9),x,.35,z);b.scale.y=.6});
 cyl(.7,.8,.25,M('#777777',.9),-11,.12,23.1);add(new T.ConeGeometry(.35,.7,8),new T.MeshBasicMaterial({color:'#ff8a3d',toneMapped:false}),-11,.55,23.1,scene,false);
 const fireL=new T.PointLight('#ff9a4a',1.2,9,1.6);fireL.position.set(-11,1,23.1);scene.add(fireL);
 for(let i=0;i<9;i++)box(1.1,.05,.7,M('#bdb6aa',.9),2.6-i*1.6,.03,16.4+i*.15);
 sign('TAMAN BETAH','#7dffb0','#ffd23f',3.4,-11,3.1,16.9,Math.PI);
 const cat=new T.Group(),catM=M('#ff8a26',.55),catW=M('#fff3e0',.7);scene.add(cat);
 box(.32,.3,.62,catM,0,.36,0,cat,.12);box(.26,.06,.4,catW,0,.22,.04,cat,.03);
 const chead=new T.Group();chead.position.set(0,.55,.36);cat.add(chead);add(new T.SphereGeometry(.18,20,14),catM,0,0,0,chead);
 [-1,1].forEach(sx=>{const e=add(new T.ConeGeometry(.07,.14,4),catM,sx*.1,.17,-.02,chead);e.rotation.z=-sx*.25;add(new T.SphereGeometry(.035,8,6),new T.MeshBasicMaterial({color:'#5ff8ff',toneMapped:false}),sx*.07,.03,.16,chead,false)});
 add(new T.SphereGeometry(.03,8,6),M('#ff7a9a',.5),0,-.03,.18,chead,false);
 const tail=new T.Group();tail.position.set(0,.45,-.3);cat.add(tail);const tl=add(new T.CylinderGeometry(.035,.045,.45,8),catM,0,.2,-.05,tail);tl.rotation.x=-.4;
 const clegs=[[-.1,.2],[.1,.2],[-.1,-.2],[.1,-.2]].map(([x,z])=>add(new T.CylinderGeometry(.045,.045,.22,8),catM,x,.11,z,cat));
 const CATP=[[-12.5,4],[-2.5,4],[-2.5,9.4],[-12.5,9.4]];let catS=0,catSit=null;
 function catUpdate(dt,t){if(catSit){cat.position.set(catSit[0],catSit[3]||0,catSit[1]);cat.rotation.y=catSit[2];tail.rotation.z=Math.sin(t*2.2)*.5;chead.rotation.y=Math.sin(t*.8)*.4;clegs.forEach(l=>l.position.y=.11);return}
  catS+=dt*1.1;const seg=CATP.map((a,i)=>{const b=CATP[(i+1)%4];return Math.hypot(b[0]-a[0],b[1]-a[1])}),L=seg.reduce((x,y)=>x+y,0);let d=catS%L,i=0;while(d>seg[i]){d-=seg[i];i++}
  const a=CATP[i],b=CATP[(i+1)%4],k=d/seg[i];cat.position.set(a[0]+(b[0]-a[0])*k,Math.abs(Math.sin(t*12))*.03,a[1]+(b[1]-a[1])*k);cat.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1]);
  clegs.forEach((l,j)=>l.position.y=.11+Math.max(0,Math.sin(t*12+(j%3?Math.PI:0)))*.05);tail.rotation.z=Math.sin(t*4)*.4;chead.rotation.y=0}

 // skyline
 const winTex=canvasTex(64,128,(q,W,Hh)=>{q.fillStyle='#000';q.fillRect(0,0,W,Hh);for(let y=4;y<Hh;y+=10)for(let x=4;x<W;x+=12)if(rnd()<.55){q.fillStyle=rnd()<.5?'#ffd98a':'#9fb8ff';q.fillRect(x,y,6,5)}},[1,1]);
 const cityM=new T.MeshStandardMaterial({color:'#2a2f4a',roughness:.8,emissive:'#fff',emissiveMap:winTex,emissiveIntensity:1});
 for(let i=0;i<46;i++){const h=10+rnd()*38,w=5+rnd()*7,a=-Math.PI*.95+rnd()*Math.PI*.9,r=70+rnd()*35;const b=new T.Mesh(new T.BoxGeometry(w,h,w),cityM);b.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);scene.add(b)}

 // neon NEXA
 const neonTex=canvasTex(1024,256,(q,W,Hh)=>{q.clearRect(0,0,W,Hh);q.font='900 170px Orbitron,sans-serif';q.textAlign='center';q.textBaseline='middle';q.shadowColor='#8a7bff';q.shadowBlur=30;const g=q.createLinearGradient(200,0,824,0);g.addColorStop(0,'#4f8cff');g.addColorStop(1,'#c58bff');q.fillStyle=g;q.fillText('NEXA',W/2,Hh/2+8)});
 const neon=new T.Mesh(new T.PlaneGeometry(7,1.75),new T.MeshBasicMaterial({map:neonTex,transparent:true,toneMapped:false}));neon.position.set(-9,1.9,-4.88);scene.add(neon);
 const neon2=neon.clone();neon2.position.set(0,6.2,-14.25);neon2.scale.setScalar(2.4);scene.add(neon2);box(41,.6,.4,M('#2a2e45',.5,.4),0,3,-14.1);
 document.fonts&&document.fonts.load('900 170px Orbitron').then(()=>{const q=neonTex.image.getContext('2d');q.clearRect(0,0,1024,256);q.font='900 170px Orbitron,sans-serif';q.textAlign='center';q.textBaseline='middle';q.shadowColor='#8a7bff';q.shadowBlur=30;const g=q.createLinearGradient(200,0,824,0);g.addColorStop(0,'#4f8cff');g.addColorStop(1,'#c58bff');q.fillStyle=g;q.fillText('NEXA',512,136);neonTex.needsUpdate=true}).catch(()=>{});

 // cahaya
 const hemi=new T.HemisphereLight('#dff1ff','#5a6a4a',.8);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff',2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:120});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
 const lamps=[[-13,-9.5,'#ffd9a8'],[0,-9.5,'#ffd9a8'],[-12,2,'#b9a8ff'],[-6,8,'#b9a8ff'],[-2,3,'#8ab4ff'],[13,-7,'#ffcf9a'],[13,7,'#ff9ab0'],[13,19.5,'#6fe3ff']].map(([x,z,c])=>{const l=new T.PointLight(c,1,16,1.6);l.position.set(x,3.4,z);scene.add(l);return l});
 const skyTex=(a,b)=>canvasTex(4,256,(q,W,Hh)=>{const g=q.createLinearGradient(0,0,0,Hh);g.addColorStop(0,a);g.addColorStop(1,b);q.fillStyle=g;q.fillRect(0,0,W,Hh)});
 const MODES={
  siang:{sky:skyTex('#5fa8ff','#d7ecff'),fog:'#cfe6ff',hemi:['#e4f2ff','#6b7d55',.6],sun:['#fff1dc',1.6,[30,45,20]],lamp:0,city:.05,scr:.9,exp:.85,env:0,g:'#ffffff'},
  sunset:{sky:skyTex('#ff5a3c','#ffc07a'),fog:'#e98a62',hemi:['#ffb38a','#4a3550',.4],sun:['#ff9a55',2,[-45,12,18]],lamp:.6,city:.6,scr:1.1,exp:.85,env:0,g:'#e0c0a0'},
  malam:{sky:skyTex('#03041a','#2a1d63'),fog:'#120f3a',hemi:['#5a6cff','#120f2a',.18],sun:['#8fa8ff',.28,[-20,35,-25]],lamp:1.3,city:1.4,scr:1.5,exp:1,env:0,g:'#56607e'}};
 function setMode(k){const m=MODES[k];scene.background=m.sky;scene.fog=new T.Fog(m.fog,70,190);hemi.color.set(m.hemi[0]);hemi.groundColor.set(m.hemi[1]);hemi.intensity=m.hemi[2];sun.color.set(m.sun[0]);sun.intensity=m.sun[1];sun.position.set(...m.sun[2]);lamps.forEach(l=>l.intensity=m.lamp);cityM.emissiveIntensity=m.city;R.toneMappingExposure=m.exp;scrBase=m.scr;scene.environment=m.env?envTex:null;ground.material.color.set(m.g);
  scene.traverse(o=>{if(o.material&&o.material.isMeshStandardMaterial)o.material.envMapIntensity=m.env})}
 let scrBase=1;

 // karakter
 const bots={},pickables=[];
 const caps=(r,l,mat)=>new T.Mesh(new T.CapsuleGeometry(r,l,6,14),mat);
 C.forEach((c,i)=>{const s=c.id==='magang'?.78:1;const root=new T.Group(),rig=new T.Group();root.add(rig);rig.scale.setScalar(s);scene.add(root);
  const body=M(c.c,.35,.15),head=M('#f2f4ff',.22,.05),dark=M('#0c1030',.08,.4),eye=new T.MeshBasicMaterial({color:c.c,toneMapped:false}),limb=M('#2a2d48',.5,.3);
  const mk=(geo,mat,x,y,z,par=rig)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.userData.id=c.id;par.add(o);pickables.push(o);return o};
  const torso=new T.Group();torso.position.y=.62;rig.add(torso);
  mk(new T.CapsuleGeometry(.33,.32,6,16),body,0,.2,0,torso);
  const hd=new T.Group();hd.position.y=.86;torso.add(hd);
  mk(new T.SphereGeometry(.4,32,20),head,0,0,0,hd);const vis=mk(new T.SphereGeometry(.31,32,16),dark,0,.02,.17,hd);vis.scale.set(1.08,.62,.75);
  const eyes=[-.11,.11].map(x=>mk(new T.SphereGeometry(.055,12,8),eye,x,.04,.4,hd));
  if(c.id==='yusril'){const h=mk(new T.SphereGeometry(.41,24,12,0,Math.PI*2,0,1.1),M('#2b1d16',.8),0,.04,-.02,hd);h.rotation.x=-.35;mk(new T.BoxGeometry(.09,.3,.04),M('#1b2a6b',.5),0,.15,.33,torso)}
  if(c.id==='luna'){const h=mk(new T.SphereGeometry(.45,24,16,0,Math.PI*2,0,1.9),M('#3a1e5c',.7),0,.02,-.06,hd);h.rotation.x=-.5}
  if(c.id==='bimo'){mk(new T.SphereGeometry(.42,24,12,0,Math.PI*2,0,1.25),M('#ff8a3d',.6),0,.05,0,hd).rotation.x=-.25;mk(new T.CylinderGeometry(.3,.3,.04,24),M('#ff8a3d',.6),0,.2,.32,hd)}
  if(c.id==='sage'){mk(new T.SphereGeometry(.41,24,12,0,Math.PI*2,0,1),M('#8f96a8',.8),0,.05,-.03,hd).rotation.x=-.3;[-.12,.12].forEach(x=>mk(new T.TorusGeometry(.09,.015,8,20),M('#222',.3,.6),x,.04,.42,hd))}
  if(c.id==='mira'){const t=mk(new T.TorusGeometry(.42,.035,8,32,Math.PI),M('#222',.4),0,.05,0,hd);t.rotation.y=Math.PI/2;mk(new T.SphereGeometry(.1,12,8),M('#2fd4b5',.4),.42,0,0,hd);mk(new T.SphereGeometry(.1,12,8),M('#2fd4b5',.4),-.42,0,0,hd)}
  if(c.id==='magang'){mk(new T.CylinderGeometry(.02,.02,.3),M('#888',.4,.6),0,.5,0,hd);mk(new T.SphereGeometry(.08,12,8),new T.MeshBasicMaterial({color:'#ffd23f',toneMapped:false}),0,.68,0,hd)}
  const arm=x=>{const g=new T.Group();g.position.set(x,.38,0);torso.add(g);mk(new T.CapsuleGeometry(.08,.3,4,10),body,0,-.2,0,g);mk(new T.SphereGeometry(.09,12,8),head,0,-.42,0,g);return g};
  const leg=x=>{const g=new T.Group();g.position.set(x,.42,0);rig.add(g);mk(new T.CapsuleGeometry(.1,.22,4,10),limb,0,-.2,0,g);mk(new T.SphereGeometry(.12,12,8),head,0,-.38,.05,g).scale.set(1,.6,1.4);return g};
  bots[c.id]={root,rig,torso,hd,eyes,arms:[arm(-.42),arm(.42)],legs:[leg(-.15),leg(.15)],scale:s,path:[],loc:null,face:0,blink:3+i,phase:i*1.3};
 });
 const modelPick=[];let modelsOk;const modelsReady=new Promise(r=>modelsOk=r);
 function play(b,name,once){if(b.cur===name)return;const a=b.acts[name];if(!a)return;const prev=b.acts[b.cur];a.reset();a.setLoop(once?T.LoopOnce:T.LoopRepeat);a.clampWhenFinished=!!once;a.setEffectiveTimeScale(1);a.fadeIn(.35).play();if(prev)prev.fadeOut(.35);b.cur=name}
 const ROBOT=['/_blob/dcb44eed641fbe5ebe73bcbb37b0f00d','assets/robot.glb'];const loadRobot=(i,ok)=>new T.GLTFLoader().load(ROBOT[i],ok,undefined,e=>i+1<ROBOT.length?loadRobot(i+1,ok):console.warn('robot gagal dimuat',e));
 if(T.GLTFLoader&&T.SkeletonUtils)loadRobot(0,gl=>{
  const bb=new T.Box3().setFromObject(gl.scene),h=bb.max.y-bb.min.y;
  C.forEach(c=>{const b=bots[c.id],m=T.SkeletonUtils.clone(gl.scene);m.scale.setScalar(1.75*b.scale/h);
   m.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;o.userData.id=c.id;o.frustumCulled=false;modelPick.push(o);
    const f=x=>{x=x.clone();if(x.name==='Main')x.color.set(c.c);else if(x.name==='Grey')x.color.set('#d4d8e6');x.roughness=.42;x.metalness=.12;return x};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)});
   b.root.add(m);b.rig.visible=false;b.model=m;b.mixer=new T.AnimationMixer(m);b.acts={};gl.animations.forEach(a=>b.acts[a.name]=b.mixer.clipAction(a));b.cur=null;play(b,'Idle')});
  {const m=T.SkeletonUtils.clone(gl.scene);m.scale.setScalar(1.6/h);m.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.frustumCulled=false;const f=x=>{x=x.clone();if(x.name==='Main')x.color.set('#8b5a3c');else if(x.name==='Grey')x.color.set('#f3e6d3');x.roughness=.45;return x};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)});
   const root=new T.Group();root.add(m);scene.add(root);barista={root,model:m,mixer:new T.AnimationMixer(m),acts:{},cur:null,want:'Idle'};gl.animations.forEach(a=>barista.acts[a.name]=barista.mixer.clipAction(a));play(barista,'Idle')}
  modelsOk(true);
 });
 const ring=new T.Mesh(new T.RingGeometry(.55,.68,40),new T.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.9,toneMapped:false}));ring.rotation.x=-Math.PI/2;scene.add(ring);

 // tempat & rute
 const HUB=[1.5,-3.6];
 const SP={pantry:[[10,-6.4],[12.3,-6.6],[14.8,-6.4],[17,-6.6],[11,-9.7],[16,-9.7]],lounge:[[11.1,9],[14.9,9],[13,7.4],[17.6,6.6],[16,1.8],[13,10.8]],kolam:[[8.1,18.2],[8.1,20.8],[17.9,18.4],[17.9,20.9],[11.2,23],[14.8,23]],
  pod:[[-5,12.45],[-2.4,12.45],[-5,12.45],[-2.4,12.45],[-5,12.45],[-2.4,12.45]],taman:[[-8.3,21.8],[-12,20.05],[-13.6,22],[-9.4,24.3],[-12.6,24.6],[-8,23.6]],karaoke:[[8,9.6],[10.4,9.6],[9.2,12.15],[11.2,10.6],[7.4,10.6],[9.2,9.2]]};
 const LOOK={pantry:i=>i<4?[i<2?11:16,-8]:[i<5?11:16,-8],lounge:i=>i<2?[13,9]:i===3||i===4?[16.8,3.8]:[13,9],kolam:()=>[13,19.6],pod:()=>null,taman:i=>i===1?null:[-11,23.1],karaoke:i=>i===2?[9.2,6]:[9.2,12.2]};
 const SIT={pod:.42,taman:i=>i===1?.62:.12};
 const seat=id=>{const [x,z]=ch(id).desk;return[x,z+1.05]};
 function chain(id,loc){const i=C.findIndex(c=>c.id===id);
  if(loc==='desk'){const [x,z]=seat(id);if(id==='yusril')return[[-9,-4],[-9,-6.2],[x,-7.6],[x,z]];const app=z<3?3.3:10.2;return[[1.5,app],[x,app],[x,z]]}
  const t=SP[loc][i];if(loc==='pantry')return[[5,-3],[7.2,-3],t];if(loc==='lounge'||loc==='karaoke')return[[1.5,5],[5,5],[7.2,5],t];if(loc==='pod')return[[1.5,11],[t[0],11],t];if(loc==='taman')return[[1.5,12],[3,12.6],[3,15.6],[-3,17.6],t];return[[1.5,12],[3,12.6],[3,15.6],t]}
 function target(id,loc){const ch_=chain(id,loc);return ch_[ch_.length-1]}
 function faceOf(id,loc){if(loc==='desk')return Math.PI;const i=C.findIndex(c=>c.id===id),[x,z]=target(id,loc),lk=LOOK[loc](i);if(!lk)return Math.PI;return Math.atan2(lk[0]-x,lk[1]-z)}
 function place(id){const b=bots[id],loc=S.people[id].loc;const [x,z]=target(id,loc);b.root.position.set(x,0,z);b.root.rotation.y=b.face=faceOf(id,loc);b.loc=loc;b.path=[]}
 function route(id,to){const b=bots[id];const back=chain(id,b.loc).slice(0,-1).reverse();b.path=[...back,HUB,...chain(id,to)].map(([x,z])=>new T.Vector3(x,0,z));b.loc=to;b.face=faceOf(id,to)}
 C.forEach(c=>place(c.id));

 // label HTML
 const labs={};C.forEach(c=>{const d=document.createElement('div');d.className='lab';$('labs').append(d);labs[c.id]=d});
 const catLab=document.createElement('div');catLab.className='lab';catLab.innerHTML='<span class="tag" style="border-color:#f0a050"><i style="background:#f0a050"></i>Oyen · Kucing kantor</span>';$('labs').append(catLab);
 const baristaLab=document.createElement('div');baristaLab.className='lab';baristaLab.innerHTML='<span class="tag" style="border-color:#c8875a"><i style="background:#c8875a"></i>Robot Barista · Baru!</span>';$('labs').append(baristaLab);
 function paintLabels(){C.forEach(c=>{const p=S.people[c.id];labs[c.id].innerHTML=(p.st==='izin'?'<span class="izin">Butuh izin!</span>':p.st==='tidur'?'<span class="izin zz">Zzz…</span>':'')+`<span class="tag" style="border-color:${c.c}">${p.st==='loading'?'<span class="spin"></span>':`<i style="background:${DOTC[p.st]}"></i>`}${esc(c.n)} · ${LABEL[p.st]}</span>`})}

 // kamera
 const keys={};let yaw=0,pitch=0,fly=null;
 function setCam(m){S.cam=m;ctl.enabled=m!=='jalan';$('pad').hidden=m!=='jalan';
  $('hint').textContent=m==='jalan'?'WASD / panah untuk jalan · geser untuk menoleh':m==='ikuti'?'Kamera mengikuti '+ch(S.sel).n+' · geser untuk memutar':'Geser untuk memutar · klik karakter untuk ngobrol';
  if(m==='overview')fly={p:new T.Vector3(30,33,40),t:new T.Vector3(0,0,4)};
  if(m==='ikuti'){const r=bots[S.sel].root.position;fly={p:r.clone().add(new T.Vector3(4,4.2,6)),t:r.clone().setY(1)}}
  if(m==='jalan'){yaw=0;pitch=-.05;fly={p:new T.Vector3(3,1.55,17.5),t:null}}
  paint()}
 R.domElement.addEventListener('pointerdown',e=>{R.domElement._d={x:e.clientX,y:e.clientY};R.domElement._l={x:e.clientX,y:e.clientY}});
 R.domElement.addEventListener('pointermove',e=>{const l=R.domElement._l;if(!l||S.cam!=='jalan'||!e.buttons)return;yaw-=(e.clientX-l.x)*.005;pitch=Math.max(-1,Math.min(.8,pitch-(e.clientY-l.y)*.004));R.domElement._l={x:e.clientX,y:e.clientY}});
 const ray=new T.Raycaster(),v2=new T.Vector2();
 R.domElement.addEventListener('pointerup',e=>{const d=R.domElement._d;R.domElement._l=null;if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)return;const r=R.domElement.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(v2,cam);const hit=ray.intersectObjects(modelPick.length?modelPick:pickables,false)[0];if(hit)select(hit.object.userData.id)});
 const KM={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
 addEventListener('keydown',e=>{if(S.cam==='jalan'&&KM[e.code]&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){keys[KM[e.code]]=1;e.preventDefault()}});
 addEventListener('keyup',e=>{if(KM[e.code])keys[KM[e.code]]=0});
 $('pad').querySelectorAll('button').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{keys[k]=1;b.setPointerCapture(e.pointerId)});['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,()=>keys[k]=0))});

 function resize(){const w=map.clientWidth,h=map.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?55:42;cam.updateProjectionMatrix()}
 const ro=new ResizeObserver(resize);ro.observe(map);resize();

 const clock=new T.Clock(),tmp=new T.Vector3();let t=0,labOnly=null;
 function frame(dtO){
  const dt=dtO??Math.min(clock.getDelta(),.05);t+=dt;
  for(const c of C){const b=bots[c.id],p=S.people[c.id];
   if(b.lastSt!==p.st){if(b.lastSt==='kerja'&&p.st==='istirahat'){b.emote='ThumbsUp';b.emoteT=1.8}else if(b.lastSt==='izin'&&p.st==='kerja'){b.emote='Yes';b.emoteT=1.4}b.lastSt=p.st}
   if(b.emoteT>0)b.emoteT-=dt;
   if(b.loc!==p.loc&&!b.path.length&&!(b.emoteT>0&&b.model))route(c.id,p.loc);
   const pos=b.root.position;let walking=false;
   if(b.path.length){const tg=b.path[0];tmp.subVectors(tg,pos);const d=tmp.length();if(d<.06){b.path.shift()}else{walking=true;const st=Math.min(d,2.3*dt);pos.addScaledVector(tmp.normalize(),st);const a=Math.atan2(tmp.x,tmp.z);let da=a-b.root.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));b.root.rotation.y+=da*Math.min(1,dt*10)}}
   else{let da=b.face-b.root.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));b.root.rotation.y+=da*Math.min(1,dt*6)}
   const seated=!walking&&b.loc==='desk'&&!b.path.length,typing=seated&&p.st==='kerja',ph=t+b.phase;
   if(!b.model){
   b.rig.position.y=seated?-.27*b.scale:walking?Math.abs(Math.sin(ph*9))*.07:0;
   b.legs.forEach((l,i)=>l.rotation.x=seated?-1.45:walking?Math.sin(ph*9+i*Math.PI)*.6:0);
   b.arms.forEach((a,i)=>{a.rotation.z=(i?-1:1)*.08;a.rotation.x=typing?-1.15+Math.sin(ph*20+i*2)*.12:walking?Math.sin(ph*9+i*Math.PI+Math.PI)*.5:seated?-.5:Math.sin(ph*1.5)*.04});
   if(p.st==='izin'&&!walking){b.arms[1].rotation.x=-2.7;b.arms[1].rotation.z=-.3+Math.sin(ph*7)*.35}
   b.torso.scale.y=1+Math.sin(ph*2.2)*.015;
   b.hd.rotation.y=p.st==='loading'?t*4:typing?Math.sin(ph*.7)*.15:0;b.hd.rotation.x=typing?.15:p.st==='istirahat'&&!walking?Math.sin(ph*1.2)*.08:0;
   b.blink-=dt;const bl=b.blink<.12?.15:1;if(b.blink<0)b.blink=2.5+Math.random()*3;b.eyes.forEach(e=>e.scale.y=bl);
   }else{b.mixer.update(dt);
    const lounge=b.loc==='lounge'&&!walking&&p.st==='istirahat';const ci=C.indexOf(c);
    const sitH=!walking&&!b.path.length&&(p.st==='istirahat'||p.st==='tidur')?(b.loc==='pod'?SIT.pod:b.loc==='taman'?SIT.taman(ci):null):null;
    b.model.position.y+=((sitH??0)-b.model.position.y)*Math.min(1,dt*8);
    const kara=!walking&&b.loc==='karaoke'&&p.st==='istirahat';
    const st=b.force?b.force:walking?'Walking':sitH!==null?'Sitting':kara?(ci===2||ci===5?'Dance':'Idle'):b.emoteT>0?b.emote:p.st==='izin'?'Wave':p.st==='loading'?'No':seated&&p.st==='kerja'?'Sitting':lounge&&(c.id==='bimo'||c.id==='magang'||c.id==='luna')?'Dance':'Idle';
    play(b,st,st==='Sitting'||st==='ThumbsUp'||st==='Yes'||st==='Jump'||st==='Death')}
   const mon=monitors[c.id];mon.mat.emissiveIntensity=scrBase*(seated&&p.st!=='siap'?1:.2);if(typing)mon.tex.offset.y=(mon.tex.offset.y+dt*.15)%1;
   tmp.copy(pos).setY(pos.y+(b.model?b.model.position.y:0)+(b.model?(b.cur==='Sitting'?1.55:2.05):seated?1.75:2.05)*b.scale+(seated?0:.15));tmp.project(cam);const el=labs[c.id];
   if((labOnly&&!labOnly.includes(c.id))||tmp.z>1||Math.abs(tmp.x)>1.2||Math.abs(tmp.y)>1.2)el.style.display='none';else{el.style.display='';el.style.transform=`translate(${(tmp.x+1)/2*map.clientWidth}px,${(1-tmp.y)/2*map.clientHeight}px) translate(-50%,-100%)`}
  }
  poolUpdate();if(barista){barista.mixer.update(dt);play(barista,barista.want,barista.want==='ThumbsUp'||barista.want==='Yes')}
  catUpdate(dt,t);tmp.copy(barista?barista.root.position:raft.position).setY((barista?barista.root.position.y:raft.position.y)+1.95);tmp.project(cam);if(!baristaLab)0;else if((labOnly&&!labOnly.includes('barista'))||tmp.z>1||Math.abs(tmp.x)>1.2||Math.abs(tmp.y)>1.2)baristaLab.style.display='none';else{baristaLab.style.display='';baristaLab.style.transform=`translate(${(tmp.x+1)/2*map.clientWidth}px,${(1-tmp.y)/2*map.clientHeight}px) translate(-50%,-100%)`}
 tmp.copy(cat.position).setY(cat.position.y+.95);tmp.project(cam);if((labOnly&&!labOnly.includes('oyen'))||tmp.z>1||Math.abs(tmp.x)>1.2||Math.abs(tmp.y)>1.2)catLab.style.display='none';else{catLab.style.display='';catLab.style.transform=`translate(${(tmp.x+1)/2*map.clientWidth}px,${(1-tmp.y)/2*map.clientHeight}px) translate(-50%,-100%)`}
  const sb=bots[S.sel].root.position;ring.position.set(sb.x,.03,sb.z);ring.scale.setScalar(1+Math.sin(t*4)*.06);
  if(S.cam==='cap'){}else if(S.cam==='jalan'){const f=(keys.f?1:0)-(keys.b?1:0),turn=(keys.l?1:0)-(keys.r?1:0);yaw+=turn*dt*1.8;
   if(fly){cam.position.lerp(fly.p,Math.min(1,dt*3));if(cam.position.distanceTo(fly.p)<.1)fly=null}
   else{cam.position.x+=-Math.sin(yaw)*f*dt*4;cam.position.z+=-Math.cos(yaw)*f*dt*4;cam.position.x=Math.max(-19.5,Math.min(19.5,cam.position.x));cam.position.z=Math.max(-13.5,Math.min(26,cam.position.z));cam.position.y=1.55}
   tmp.set(cam.position.x-Math.sin(yaw)*Math.cos(pitch),cam.position.y+Math.sin(pitch),cam.position.z-Math.cos(yaw)*Math.cos(pitch));cam.lookAt(tmp)}
  else{
   if(S.cam==='ikuti'&&!fly){tmp.copy(sb).setY(1);const d=tmp.sub(ctl.target).multiplyScalar(Math.min(1,dt*4));ctl.target.add(d);cam.position.add(d)}
   if(fly){cam.position.lerp(fly.p,Math.min(1,dt*3));ctl.target.lerp(fly.t,Math.min(1,dt*3));if(cam.position.distanceTo(fly.p)<.15)fly=null}
   ctl.update()}
  R.render(scene,cam);if(!CAP)requestAnimationFrame(()=>frame());
 }
 setMode(S.mode);$('load').remove();
 return{setMode,setCam,paintLabels,walking:id=>bots[id].path.length>0||bots[id].loc!==S.people[id].loc,start(){if(CAP){S.cam='cap';ring.visible=false;window.__cap={ready:modelsReady,step:d=>frame(d),cam(p,q,fov){cam.position.set(...p);cam.lookAt(...q);if(fov){cam.fov=fov;cam.updateProjectionMatrix()}},mode:setMode,set(pp){for(const id in pp){Object.assign(S.people[id],pp[id]);place(id);bots[id].lastSt=S.people[id].st}paintLabels()},labels(ids){labOnly=ids},cat(v){catSit=v},float(id,base){if(base===null)delete floaters[id];else floaters[id]=base},surf(id){surfer=id;board.visible=!!id},anim(id,name){if(id==='barista'){if(barista)barista.want=name}else bots[id].force=name||null},tp(id,x,z,face,y=0){const b=bots[id];b.root.position.set(x,y,z);b.root.rotation.y=b.face=face;b.path=[];b.loc=S.people[id].loc}};return}if(S.cam!=='overview')setCam(S.cam);requestAnimationFrame(()=>frame())}};
}

function start(saved){
 S=saved&&saved.people?saved:JSON.parse(JSON.stringify(def));if(CAP)document.body.classList.add('cap');
 $('f-ke').innerHTML=C.map(c=>`<option value="${c.id}">${esc(c.n)} · ${esc(c.r)}</option>`).join('');
 $('ideas').innerHTML=IDEAS.map(t=>`<button type="button">${esc(t)}</button>`).join('');
 $('ideas').addEventListener('click',e=>{if(e.target.tagName==='BUTTON')$('f-task').value=e.target.textContent});
 $('modes').addEventListener('click',e=>{const m=e.target.dataset.m;if(m){S.mode=m;W3&&W3.setMode(m);paint()}});
 $('cams').addEventListener('click',e=>{const m=e.target.dataset.c;if(m&&W3)W3.setCam(m)});
 document.querySelector('.tabs').addEventListener('click',e=>{if(e.target.dataset.t)tab(e.target.dataset.t)});
 $('p-tim').addEventListener('pointerdown',e=>{if(e.button)return;const ok=e.target.dataset.ok;if(ok){S.people[ok].st='kerja';say(ok,'ai','Terima kasih, lanjut!');paint();return}const r=e.target.closest('.row');if(r)select(r.dataset.id)});
 $('f-ke').addEventListener('change',e=>{S.sel=e.target.value;paint()});
 const warned={};
 $('f').addEventListener('submit',e=>{e.preventDefault();const id=$('f-ke').value,t=$('f-task').value.trim(),fo=$('f-folder').value;if(!t){$('f-task').focus();return}
  const p=S.people[id];if(p.task&&!warned[id]){warned[id]=1;say(id,'ai','Aku masih mengerjakan "'+p.task+'". Kirim sekali lagi kalau mau diganti.');S.sel=id;tab('chat');paint();return}
  warned[id]=0;Object.assign(p,{st:'kerja',task:t,folder:fo,pr:0,asked:false,loc:'desk'});say(id,'me',t);say(id,'log','Membuka '+fo+'/');say(id,'ai',id==='magang'?'Siap, Bos! Langsung kukerjakan… semoga.':'Siap, langsung kukerjakan.');$('f-task').value='';S.sel=id;tab('tim');paint()});
 $('sf').addEventListener('submit',e=>{e.preventDefault();const v=$('si').value.trim();if(!v)return;$('si').value='';reply(S.sel,v)});
 try{if(!window.THREE||!THREE.OrbitControls)throw new Error('lib');W3=world()}
 catch(err){$('load').textContent='Tampilan 3D tidak bisa dimuat di perangkat ini. Panel tim tetap berjalan.';console.error(err)}
 tab(S.tab||'tim');paint();W3&&W3.start();
 if(!CAP)setInterval(tick,1000);
 window.claude?.use?.('sample').then(s=>{sample=s;if(!s)$('cnote').textContent='Mode offline: karakter membalas dengan jawaban singkat bawaan. Data kantor simulasi.'});
}
window.claude?.hot?.snapshot?.(()=>S);
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
