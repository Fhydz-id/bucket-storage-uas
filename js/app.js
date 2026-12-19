const $=s=>document.querySelector(s);
const OK=['pdf','docx','xlsx','jpg','jpeg'];
const MIME={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',jpg:'image/jpeg',jpeg:'image/jpeg'};
const PH='.emptyFolderPlaceholder'; // penanda folder kosong (cara yang sama dipakai dashboard Supabase)
const DEF={
 'bucket-akademik':['Data_Mahasiswa','Data_Nilai','Kartu_Rencana_Studi','Transkrip_Nilai'],
 'bucket-dosen':['Data_Dosen','RPS','Materi_Pengajaran'],
 'bucket-materi':['Materi_Kuliah','Modul_Praktikum','Slide_Presentasi','Tugas_Mahasiswa'],
 'bucket-administrasi':['Surat_Menyurat','Keuangan','Inventaris'],
 'bucket-arsip':['Arsip_2024','Arsip_2025','Arsip_2026']};

let sb,B=[],T={},cur='',path='',q='',timer,V={files:[]};

// ---- util ----
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sz=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
const ext=n=>n.split('.').pop().toLowerCase();
const ico=n=>({pdf:'📕',docx:'📘',xlsx:'📗',jpg:'🖼️',jpeg:'🖼️'}[ext(n)]||'📄');
const par=p=>p.split('/').slice(0,-1).join('/');
const key=f=>f.path?f.path+'/'+f.name:f.name;
// Supabase menolak sebagian karakter pada nama objek -> bersihkan
const safe=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'_').replace(/[^A-Za-z0-9._()-]/g,'');
const status=t=>$('#st').textContent=t||'';
const store=b=>sb.storage.from(b);

async function act(fn){
 try{await fn()}catch(e){
  console.error(e);status('');
  let m=(e&&e.message)||'Terjadi kesalahan';
  if(/row-level security|policy/i.test(m))m+='\n\nJalankan supabase/setup.sql di SQL Editor Supabase (lihat README).';
  alert(m);
 }
}

// ---- membaca isi bucket (rekursif) ----
async function walk(b,prefix=''){
 const {data,error}=await store(b).list(prefix,{limit:1000,sortBy:{column:'name',order:'asc'}});
 if(error)throw error;
 const out={folders:[],files:[]};
 await Promise.all(data.map(async it=>{
  const p=prefix?prefix+'/'+it.name:it.name;
  if(it.id===null){ // folder
   out.folders.push(p);
   const s=await walk(b,p);out.folders.push(...s.folders);out.files.push(...s.files);
  }else out.files.push({name:it.name,path:prefix,size:(it.metadata&&it.metadata.size)||0,date:it.updated_at||it.created_at,ph:it.name===PH});
 }));
 return out;
}
function stats(t){const f=t.files.filter(x=>!x.ph);t.count=f.length;t.size=f.reduce((a,x)=>a+x.size,0);return t}
async function refresh(b){T[b]=stats(await walk(b));render()}

async function seed(b){
 for(const f of DEF[b])await store(b).upload(f+'/'+PH,new Blob(['']),{contentType:'application/octet-stream',upsert:true});
 localStorage.setItem('seeded-'+b,'1');
}
async function loadAll(){
 status('Memuat data dari Supabase...');
 const {data,error}=await sb.storage.listBuckets();
 if(error)throw error;
 B=data.map(b=>b.name).sort();
 await Promise.all(B.map(async b=>{
  let t=stats(await walk(b));
  // isi folder bawaan sekali saja untuk bucket default yang masih kosong
  if(DEF[b]&&!t.files.length&&!t.folders.length&&!localStorage.getItem('seeded-'+b)){await seed(b);t=stats(await walk(b))}
  T[b]=t;
 }));
 if(!B.includes(cur)){cur=B[0]||'';path=''}
 status('');render();
}

// ---- tampilan ----
function render(){
 $('#bl').innerHTML=B.map(b=>`<div class="b ${b===cur?'on':''}" data-b="${esc(b)}">${esc(b)}<span>${T[b]?T[b].count:0}</span></div>`).join('');
 $('#tot').textContent=`Total terpakai: ${sz(B.reduce((a,b)=>a+(T[b]?T[b].size:0),0))} di ${B.length} bucket`;
 if(!cur){$('#bn').textContent='Belum ada bucket';$('#dz').textContent='Klik "Buat bucket" untuk memulai.';$('#bc').innerHTML='';$('#ls').innerHTML='';return}
 $('#bn').textContent=cur;
 $('#dz').innerHTML=`Seret file ke sini untuk mengunggah ke <b>${esc(cur)}/${esc(path?path+'/':'')}</b>`;
 const parts=path?path.split('/'):[],t=T[cur]||{folders:[],files:[]},k=q.toLowerCase();
 $('#bc').innerHTML=q?`Hasil pencarian "<b>${esc(q)}</b>" di ${esc(cur)}`:
  `<a data-p="">${esc(cur)}</a>`+parts.map((s,i)=>` / <a data-p="${esc(parts.slice(0,i+1).join('/'))}">${esc(s)}</a>`).join('');
 let fo,fi;
 if(q){fo=t.folders.filter(p=>p.split('/').pop().toLowerCase().includes(k));fi=t.files.filter(f=>!f.ph&&f.name.toLowerCase().includes(k))}
 else{fo=t.folders.filter(p=>par(p)===path);fi=t.files.filter(f=>!f.ph&&f.path===path)}
 fo=[...fo].sort();fi=[...fi].sort((a,b)=>a.name.localeCompare(b.name));
 V={files:fi};
 let h=fo.map(p=>`<div class="r"><span>📁</span><span class="n f" data-p="${esc(p)}">${esc(q?p:p.split('/').pop())}</span><small>Folder</small><button class="red" data-df="${esc(p)}">Hapus</button></div>`).join('');
 h+=fi.map((f,i)=>{
  const u=store(cur).getPublicUrl(key(f)).data.publicUrl;
  return `<div class="r"><span>${ico(f.name)}</span><span class="n"><a href="${esc(u)}" target="_blank" rel="noopener">${esc(f.name)}</a>${q?`<br><small>/${esc(f.path)}</small>`:''}</span><small>${sz(f.size)} · ${f.date?new Date(f.date).toLocaleDateString('id-ID'):''}</small><button data-dl="${i}">Unduh</button><button class="red" data-dx="${i}">Hapus</button></div>`}).join('');
 $('#ls').innerHTML=h||`<div class="empty">${q?'Tidak ada hasil yang cocok.':'Folder ini kosong. Unggah file atau buat folder baru.'}</div>`;
}

// ---- aksi ----
async function addFiles(list){
 const ok=[];
 for(const f of list){
  if(!OK.includes(ext(f.name)))alert(`"${f.name}" ditolak. Format yang diizinkan: PDF, DOCX, XLSX, JPG.`);else ok.push(f);
 }
 if(!ok.length)return;
 await act(async()=>{
  for(let i=0;i<ok.length;i++){
   const f=ok[i],name=safe(f.name);
   status(`Mengunggah ${i+1}/${ok.length}: ${name}`);
   const {error}=await store(cur).upload(path?path+'/'+name:name,f,{upsert:true,contentType:MIME[ext(f.name)]});
   if(error)throw error;
  }
  await refresh(cur);status(`${ok.length} file berhasil diunggah.`);
 });
}
$('#nb').onclick=()=>act(async()=>{
 const n=(prompt('Nama bucket (huruf kecil, angka, tanda -; 3-40 karakter):')||'').trim().toLowerCase();
 if(!n)return;
 if(!/^[a-z0-9-]{3,40}$/.test(n))return alert('Nama bucket tidak valid.');
 if(B.includes(n))return alert('Nama bucket sudah ada.');
 const {error}=await sb.storage.createBucket(n,{public:true});
 if(error)throw error;
 localStorage.setItem('seeded-'+n,'1');
 cur=n;path='';q='';$('#q').value='';await loadAll();
});
$('#db').onclick=()=>act(async()=>{
 if(!cur||!confirm(`Hapus bucket "${cur}" beserta semua isinya?`))return;
 let r=await sb.storage.emptyBucket(cur);if(r.error)throw r.error;
 r=await sb.storage.deleteBucket(cur);if(r.error)throw r.error;
 cur='';path='';await loadAll();
});
$('#nf').onclick=()=>act(async()=>{
 if(!cur)return;
 const n=safe((prompt('Nama folder baru:')||'').trim());
 if(!n)return;
 const p=path?path+'/'+n:n;
 if((T[cur]||{folders:[]}).folders.includes(p))return alert('Folder sudah ada.');
 const {error}=await store(cur).upload(p+'/'+PH,new Blob(['']),{contentType:'application/octet-stream',upsert:true});
 if(error)throw error;
 await refresh(cur);
});
$('#up').onclick=()=>$('#fi').click();
$('#fi').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
$('#q').oninput=e=>{q=e.target.value.trim();clearTimeout(timer);timer=setTimeout(render,150)};
const dz=$('#dz');
['dragenter','dragover'].forEach(x=>dz.addEventListener(x,e=>{e.preventDefault();dz.classList.add('over')}));
['dragleave','drop'].forEach(x=>dz.addEventListener(x,e=>{e.preventDefault();dz.classList.remove('over')}));
dz.addEventListener('drop',e=>{if(cur)addFiles([...e.dataTransfer.files])});
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>e.preventDefault());

document.addEventListener('click',e=>{
 const g=a=>e.target.closest(`[${a}]`);let el;
 if(el=g('data-b')){cur=el.dataset.b;path='';q='';$('#q').value='';render()}
 else if(el=g('data-p')){path=el.dataset.p;q='';$('#q').value='';render()}
 else if(el=g('data-dl')){const f=V.files[el.dataset.dl];location.href=store(cur).getPublicUrl(key(f),{download:f.name}).data.publicUrl}
 else if(el=g('data-dx')){const f=V.files[el.dataset.dx];
  if(confirm(`Hapus file "${f.name}"?`))act(async()=>{const {error}=await store(cur).remove([key(f)]);if(error)throw error;await refresh(cur)})}
 else if(el=g('data-df')){const p=el.dataset.df;
  if(confirm(`Hapus folder "${p}" beserta isinya?`))act(async()=>{
   const keys=T[cur].files.filter(f=>f.path===p||f.path.startsWith(p+'/')).map(key);
   if(keys.length){const {error}=await store(cur).remove(keys);if(error)throw error}
   await refresh(cur)})}
});

// ---- mulai ----
if(/ISI_PROJECT_REF|ISI_KEY/.test(CONFIG.SUPABASE_URL+CONFIG.SUPABASE_KEY)){
 $('#dz').innerHTML='<b>Konfigurasi belum diisi.</b> Buka <code>js/config.js</code> dan isi SUPABASE_URL serta SUPABASE_KEY.';
}else{
 sb=supabase.createClient(CONFIG.SUPABASE_URL,CONFIG.SUPABASE_KEY);
 act(loadAll);
}
