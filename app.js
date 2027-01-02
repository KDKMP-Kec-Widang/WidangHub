const $=s=>document.querySelector(s),rp=n=>'Rp'+Math.round(n).toLocaleString('id-ID');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let token=localStorage.wt||'',S,tab='Kasir',cab='',cart=[],busy=false,pending={},nota,cam,ke='',metode='Tunai',uang='',hit={},ctt='',tgl=hari(),M=null,F={pid:'',dari:'',sampai:'',batas:100};
let segar=0;
const msg=t=>{$('#msg').textContent=t;clearTimeout(msg.t);msg.t=setTimeout(()=>$('#msg').textContent='',4000)};
async function call(action,data,tetap){
 // ID yang sama dipakai ulang bila permintaan yang sama dicoba lagi
 const key=action+JSON.stringify(data||{}),id=tetap||(pending[key]||=uid());
 // perubahan lain menunggu penjualan yang belum terkirim, agar stok tidak kacau
 if(!['login','jual','sync','cari','mutasi','ekspor','cek','subsidi'].includes(action)&&tunda().length){await kirimAntrean();if(tunda().length)throw Error('Masih ada penjualan belum terkirim. Sambungkan internet atau periksa di Laporan.')}
 const sync=['sync','cari','mutasi','ekspor','cek','subsidi'].includes(action)?undefined:{tgl};
 const req={action,data,token,sync,client_tx_id:id,...(action==='login'?data:{})};
 let out;
 if(API){const r=await fetch(API,{method:'POST',body:JSON.stringify(req)});out=await r.json()}
 else{const db=localStorage.wdb?JSON.parse(localStorage.wdb):seed();
  try{out={ok:true,data:handle(db,req)};localStorage.wdb=JSON.stringify(db)}catch(e){out={ok:false,error:e.message}}}
 delete pending[key];
 if(!out.ok){if(out.error.startsWith('SESI'))logout();throw Object.assign(Error(out.error),{server:!out.coba})}
 if(out.data&&out.data.gagal)throw Error(out.data.gagal);
 if(out.sync){pakai(out.sync,id);segar=Date.now()}
 return out.data;
}
async function act(fn){
 if(busy)return;busy=true;$('#load').classList.toggle('on',true);document.body.style.cursor='wait';
 try{await fn()}catch(e){msg(e.message==='Failed to fetch'?'Koneksi gagal. Tekan lagi, transaksi tidak akan ganda.':e.message)}
 busy=false;document.body.style.cursor='';$('#load').classList.toggle('on',false);
}
async function load(){if(Date.now()-segar>1500)pakai(await call('sync',{tgl}));
 segar=0;cab=S.me.cabang||cab||S.cabang[0]?.id;draw()}
function logout(paksa){if(!paksa&&S&&tunda().length&&!confirm('Ada penjualan belum terkirim. Tetap keluar? Data akan dikirim setelah akun ini masuk lagi.'))return;token='';S=null;SB=null;tutupPop();pilih.clear();hal=1;rakF='';for(const k in LK)delete LK[k];PF=baru();M=null;H=null;KK=null;kq='';nik='';cart=[];localStorage.removeItem('wt');localStorage.removeItem('wS');draw()}
const nm=id=>esc(S.cabang.find(c=>c.id===id)?.nama);
const prod=id=>S.produk.find(p=>p.id===id);
const stok=pid=>S.stok.find(s=>s.id===cab+'|'+pid&&!s.off);
const opt=(a,v)=>a.map(([k,l])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`).join('');
function add(pid,pemilik=''){const p=prod(pid),u=p.satuan[0].n;
 const s=S.stok.find(s=>s.id===cab+'|'+pid+(pemilik?'|'+pemilik:'')),dipakai=cart.filter(x=>x.pid===pid&&(x.pemilik||'')===pemilik).reduce((t,x)=>t+x.qty*p.satuan.find(v=>v.n===x.sat).isi,0);
 if(!s||dipakai+p.satuan[0].isi>s.qty)return msg(!s||s.qty<=0?'Stok '+p.nama+' habis':'Stok '+p.nama+' hanya '+s.qty);
 const c=cart.find(x=>x.pid===pid&&x.sat===u&&x.pemilik===pemilik);c?c.qty++:cart.push({pid,sat:u,qty:1,pemilik});draw()}
const titipan=()=>S.stok.map(s=>{const [di,pid,pem]=s.id.split('|');return{di,pid,pem,qty:s.qty}}).filter(t=>t.pem&&t.qty>0);
function scan(code){if(tab==='Kasir'&&/^\d{16}$/.test(code)){nik=code;draw();if(berjatah())cekNik();return}
 const p=S.produk.find(p=>p.barcode===code);
 const sendiri=p&&stok(p.id),t=p&&tab==='Kasir'&&titipan().find(t=>t.di===cab&&t.pid===p.id);
 sendiri&&(sendiri.qty>0||!t)?add(p.id):t?add(p.id,t.pem):msg('Barcode '+code+' belum ada di cabang ini')}
function camera(){
 if(cam)return;$('#cam').innerHTML='';cam=new Html5Qrcode('cam');
 cam.start({facingMode:'environment'},{fps:10,qrbox:{width:250,height:130}},code=>{const c=cam;cam=null;c.stop().then(()=>{c.clear();scan(code)})})
  .catch(()=>{cam=null;msg('Kamera tidak bisa dibuka. Izinkan kamera, pakai HTTPS.')});
}
const total=()=>cart.reduce((a,i)=>a+i.qty*prod(i.pid).satuan.find(u=>u.n===i.sat).harga,0);
function lines(){return cart.map((i,k)=>`<div class="row item"><span>${esc(prod(i.pid).nama)}${i.pemilik?'<br><small>Titipan '+nm(i.pemilik)+'</small>':''}</span>
<input type="number" min="0" step="any" value="${i.qty}" aria-label="Jumlah" onchange="cart[${k}].qty=+this.value;draw()">
<select aria-label="Satuan" onchange="cart[${k}].sat=this.value;draw()">${opt(prod(i.pid).satuan.map(u=>[u.n,u.n]),i.sat)}</select>
<button aria-label="Hapus" onclick="cart.splice(${k},1);draw()">✕</button></div>`).join('')||'<p>Pilih atau pindai barang.</p>'}
const katalog=()=>`<input placeholder="Cari nama, atau pindai barcode lalu Enter" id="cari" oninput="filter(this.value)" onkeydown="if(event.key==='Enter'&&this.value){scan(this.value.trim());$('#cari').focus()}">
<button onclick="camera()">Pindai dengan kamera</button><div id="cam"></div><div class="grid">${S.produk.filter(p=>stok(p.id)).map(p=>`<button data-n="${esc((p.nama+' '+p.barcode).toLowerCase())}" onclick="add('${p.id}')" ${stok(p.id).qty<=0?'class="habis" disabled':''}>${gambar(p)}<b>${esc(p.nama)}</b><strong>${rp(p.satuan[0].harga)}/${esc(p.satuan[0].n)}</strong><small>Stok ${stok(p.id).qty} ${esc(p.satuan[0].n)}</small></button>`).join('')}${tab==='Kasir'?titipan().filter(t=>t.di===cab).map(t=>{const p=prod(t.pid);return`<button data-n="${esc((p.nama+' '+p.barcode).toLowerCase())}" onclick="add('${p.id}','${t.pem}')">${gambar(p)}<b>${esc(p.nama)}</b><strong>${rp(p.satuan[0].harga)}/${esc(p.satuan[0].n)}</strong><small>Titipan ${nm(t.pem)}: ${t.qty}</small></button>`}).join(''):''}</div>`;
function filter(q){document.querySelectorAll('[data-n]').forEach(b=>b.hidden=!b.dataset.n.includes(q.toLowerCase()))}
function jual(){if(!berjatah())return jualCepat();act(async()=>{nota=await call('jual',{cabang:cab,items:cart,nik,metode:$('#metode').value,bayar:+$('#bayar').value});cart=[];uang='';nik='';await load();struk(nota)})}
// Struk gaya kasir minimarket
const BLN=['JAN','FEB','MAR','APR','MEI','JUN','JUL','AGU','SEP','OKT','NOV','DES'];
const wib=w=>new Date(Date.parse(w)+25200000).toISOString();
const angka=n=>Math.round(n).toLocaleString('id-ID');
function invoice(j){const t=wib(j.waktu);return`CO-${t.slice(8,10)}${t.slice(5,7)}${t.slice(2,4)}-${j.cabang}-${t.slice(11,19).replace(/:/g,'')}`}
function isiStruk(j){const c=S.cabang.find(x=>x.id===j.cabang)||{nama:''},t=wib(j.waktu);
 return{kepala:['kdkmp_'+slugDesa(c.nama).replace(/-/g,'_')+'_widang',c.alamat||'Desa '+c.nama+', Kec. Widang, Kab. Tuban, Jawa Timur','Jam Operasional : '+(c.jam||'08.00 - 17.00')],
  info:[['WAKTU',`${t.slice(8,10)} ${BLN[+t.slice(5,7)-1]} ${t.slice(0,4)} ${t.slice(11,16)} (WIB)`],['INVOICE',invoice(j)],['KASIR',String(j.user).toUpperCase()]],
  barang:j.items.map(i=>({nama:i.nama.toUpperCase(),q:i.qty+(i.isi>1?' '+i.sat:'')+' x',h:'@'+angka(i.harga),t:angka(i.qty*i.harga)})),
  total:[['JUMLAH BARANG',j.items.reduce((a,i)=>a+i.qty,0)],['GRAND TOTAL',angka(j.total)],['VOUCER DISKON','(0)'],['TOTAL PEMBAYARAN',angka(j.total)]],
  bayar:[[j.metode==='Tunai'?'UANG TUNAI':j.metode.toUpperCase(),angka(j.bayar)],['KEMBALIAN',angka(j.bayar-j.total)]]}}
function teks(j){const d=isiStruk(j),g='-'.repeat(32),pas=([a,b])=>a+' '.repeat(Math.max(1,32-a.length-String(b).length))+b;
 return[...d.kepala,g,...d.info.map(([a,b])=>a.padEnd(8)+': '+b),g,...d.barang.flatMap(x=>[x.nama,pas(['  '+x.q+'  '+x.h,': '+x.t])]),g,...d.total.map(pas),g,...d.bayar.map(pas),g,'Terima Kasih, Selamat Belanja Kembali'].join('\n')}
const lebar=()=>localStorage.wl==='80'?80:58;
function struk(j){nota=j;const d=isiStruk(j),mm=lebar(),baris=a=>a.map(([k,v])=>`<div class="sb"><span>${k}</span><span>${esc(v)}</span></div>`).join('');
 $('#struk').innerHTML=`<style>@page{size:${mm}mm auto;margin:0}@media print{.nt{width:${mm-6}mm!important;font-size:${mm===58?8.5:10.5}pt!important;margin:0 auto!important;padding:2mm 0!important;box-shadow:none!important}}</style>
<div class="nt"><img src="${document.querySelector('header img').src}" alt="Logo"><div class="tg">${d.kepala.map(esc).join('<br>')}</div><hr>${d.info.map(([k,v])=>`<div class="in"><span>${k}</span><span>: ${esc(v)}</span></div>`).join('')}<hr>
${d.barang.map(x=>`<div>${esc(x.nama)}</div><div class="br3"><span>${esc(x.q)}</span><span>${x.h}</span><span>: ${x.t}</span></div>`).join('')}<hr><b>${baris(d.total)}</b><hr>${baris(d.bayar)}<hr><div class="tg">Terima Kasih, Selamat Belanja Kembali</div></div>
<p class="aksi"><button class="p" onclick="print()">Cetak</button> <button onclick="bagi()">Bagikan</button> <button onclick="$('#struk').innerHTML=''">Tutup</button> <button onclick="localStorage.wl=lebar()===58?80:58;struk(nota)">Kertas ${mm} mm</button></p>`}
function bagi(){const t=teks(nota);navigator.share?navigator.share({text:t}).catch(()=>{}):open('https://wa.me/?text='+encodeURIComponent(t))}
const val=id=>$('#'+id).value.trim();
function send(action,data,ok){act(async()=>{await call(action,data);await load();msg(ok)})}
function terima(id,n){send('terima',{id,qty:[...Array(n)].map((_,k)=>$('#q'+id+k).value),catatan:val('c'+id)},'Barang diterima')}
const kunci=(p,l,u)=>[cab,p,l,u].join('|');
function ajukan(){
 const items=S.produk.filter(p=>stok(p.id)).map(p=>{
  let isi=false;const n=l=>p.satuan.reduce((t,u,k)=>{const v=hit[kunci(p.id,l,k)];if(v)isi=true;return t+(+v||0)*u.isi},0);
  const x={pid:p.id,display:n('d'),gudang:n('g')};return isi?x:null}).filter(Boolean);
 act(async()=>{if(!items.length)throw Error('Belum ada barang yang dihitung');for(let i=0;i<items.length;i+=200)await call('opname',{cabang:cab,items:items.slice(i,i+200),catatan:ctt.trim()});hit={};ctt='';await load();msg('Opname disimpan, stok diperbarui')});
}
const kotak=(p,l,label)=>`<div class="row"><span>${label}</span>${p.satuan.map((u,k)=>`<input type="number" min="0" step="any" placeholder="${esc(u.n)}" aria-label="${label} ${esc(u.n)}" value="${esc(hit[kunci(p.id,l,k)]||'')}" oninput="hit[kunci('${p.id}','${l}',${k})]=this.value">`).join('')}</div>`;
const riwayat=()=>S.opname.filter(o=>o.cabang===cab).reverse().map(o=>`<div style="border-bottom:3px solid var(--g);padding:8px 0"><b>${o.id}</b><br>${new Date(o.waktu).toLocaleString('id-ID')}, oleh ${esc(o.user)}
${o.items.map(i=>`<div class="row"><span>${esc(i.nama)} (${esc(i.sat)})<br><small>Display ${i.display}, gudang ${i.gudang}, sistem ${i.sistem}</small></span><b>${i.selisih>0?'+':''}${i.selisih}</b></div>`).join('')}
${o.catatan?'<p>Catatan: '+esc(o.catatan)+'</p>':''}</div>`).join('')||'<p>Belum ada opname.</p>';
const tglWib=w=>new Date(Date.parse(w)+25200000).toISOString().slice(0,10);
function rekap(){
 return`<h2>Semua cabang</h2><input type="date" aria-label="Tanggal" value="${tgl}" onchange="tgl=this.value||hari();act(load)">`+S.cabang.map(c=>{
  const n=S.jual.filter(j=>j.cabang===c.id&&j.tgl===tgl),ok=n.filter(j=>!j.batal),so=S.opname.filter(o=>o.cabang===c.id&&tglWib(o.waktu)===tgl),tr=S.transfer.filter(t=>(t.dari===c.id||t.ke===c.id)&&tglWib(t.waktu)===tgl);
  return`<div class="row"><span><b>${esc(c.nama)}</b><br><small>${ok.length} nota, ${n.length-ok.length} batal, ${tr.length} titip, ${so.length} opname (${so.flatMap(o=>o.items).filter(i=>i.selisih).length} selisih)</small></span><b>${rp(ok.reduce((t,j)=>t+j.total,0))}</b><button onclick="cab='${c.id}';draw()">Rincian</button></div>`}).join('');
}
function harga(id){const p=prod(id);$('#hi').value=id;$('#hn').value=p.nama;$('#hs').value=p.satuan.map(u=>[u.n,u.isi,u.harga].join(':')).join(',');scrollTo(0,0)}
function tarik(di,pid,k){send('tarik',{di,pid,qty:val('tk'+k)},'Titipan ditarik')}
function daftarTitip(){return'<h2>Sisa titipan</h2>'+(titipan().filter(t=>t.di===cab||t.pem===cab).map((t,k)=>`<div class="row"><span>${esc(prod(t.pid).nama)}: ${t.qty}<br><small>Milik ${nm(t.pem)}, di ${nm(t.di)}</small></span>${t.pem===cab&&S.me.role!=='admin'?`<input id="tk${k}" type="number" step="any" value="${t.qty}" aria-label="Jumlah ditarik"><button onclick="tarik('${t.di}','${t.pid}',${k})">Tarik</button>`:''}</div>`).join('')||'<p>Tidak ada titipan.</p>')}
function daftarSetor(){return'<h2>Setoran titip jual</h2>'+(S.setor.filter(x=>x.di===cab||x.milik===cab).map(x=>`<div class="row"><span>${x.tgl}<br><small>${nm(x.di)} setor ke ${nm(x.milik)}</small></span><b>${rp(x.total)}</b></div>`).join('')||'<p>Belum ada penjualan titipan.</p>')}
function mutasi(batas=100){F.batas=batas;act(async()=>{M={cab,...await call('mutasi',{cabang:cab,...F})};draw()})}
let nik='',KK=null,H=null,kq='';
const berjatah=()=>cart.some(i=>S.aturan.some(x=>x.id===i.pid));
const cekNik=()=>act(async()=>{msg((await call('cek',{cabang:cab,nik,items:cart})).pesan)});
const kosong=()=>({cabang:cab,kk:'',alamat:'',rt:'',rw:'',rows:[{nik:'',nama:''}]});
function kkFinish(text){const p=parseKK(text);KK={cabang:cab,kk:p.kk,alamat:p.alamat,rt:p.rt,rw:p.rw,rows:p.members.map(m=>({nik:m.nik,nama:m.nama}))};if(!KK.rows.length)KK.rows=[{nik:'',nama:''}];kkSt('Selesai. Periksa dan koreksi sebelum menyimpan.','ok');kkRender()}
const isian=(label,v,set,num)=>`<label>${label}<input ${num?'inputmode="numeric"':''} value="${esc(v)}" oninput="${set}=this.value;const h=this.parentNode.nextElementSibling;if(h&&h.textContent.startsWith('NIK'))h.textContent='NIK 16 digit ('+this.value.length+'/16)'"></label>`;
function kkRender(){const e=$('#kres');if(!e||!KK)return;
 e.innerHTML=`<h3>Data keluarga, desa ${nm(KK.cabang)}</h3>${isian('No KK',KK.kk,'KK.kk',1)}${isian('Alamat',KK.alamat,'KK.alamat')}${isian('RT',KK.rt,'KK.rt',1)}${isian('RW',KK.rw,'KK.rw',1)}`+
 KK.rows.map((r,k)=>`<div class="row"><span>${isian('Nama',r.nama,`KK.rows[${k}].nama`)}${isian('NIK',r.nik,`KK.rows[${k}].nik`,1)}<small>NIK 16 digit (${String(r.nik).length}/16)</small></span><button aria-label="Hapus" onclick="KK.rows.splice(${k},1);kkRender()">✕</button></div>`).join('')+
 `<button onclick="KK.rows.push({nik:'',nama:''});kkRender()">+ Anggota Keluarga</button> <button class="p" onclick="simpanKK()">Simpan</button>`}
function simpanKK(){const k=KK;act(async()=>{await call('simpanPel',{cabang:k.cabang,rows:k.rows.map(r=>({nik:r.nik.trim(),nama:r.nama,kk:k.kk.trim(),alamat:k.alamat,rt:k.rt,rw:k.rw}))});KK=null;$('#kres').innerHTML='';msg('Data pelanggan disimpan');cari()})}
let hal=1,per=10,urut=0,pilih=new Set(),jeda;
async function cari(){const n=++urut,c=cab;try{const r=await call('cari',{q:kq,hal,per});if(n!==urut||c!==cab)return;H={cab:c,...r};daftarPel()}catch(e){msg(e.message)}}
const ketik=v=>{kq=v;hal=1;clearTimeout(jeda);jeda=setTimeout(cari,500)};
const samar=v=>S.me.role==='admin'?esc(v):`<u onclick="this.textContent='${esc(v)}'">${esc(v.slice(0,4))}••••••••${esc(v.slice(-4))}</u>`;
function daftarPel(){const e=$('#daftar');if(!e||!H)return;const maks=per?Math.max(1,Math.ceil(H.total/per)):1;
 const nomor=[...new Set([1,hal-1,hal,hal+1,maks])].filter(x=>x>0&&x<=maks).sort((x,y)=>x-y);
 e.innerHTML=`<small>Geser data ke kiri untuk Ubah / Hapus</small><br><small>${H.total} data · halaman ${hal} dari ${maks} · ${pilih.size} dipilih</small>
<div class="form"><button onclick="pilihSemua()">Pilih semua hasil</button><button onclick="pilih.clear();daftarPel()">Kosongkan</button></div>${pilih.size?`<button class="p w" onclick="kartu([...pilih].map(i=>PEL[i]))">Cetak kartu (${pilih.size})</button>`:''}`+
 H.baris.map(c=>{PEL[c.id]=c;return`<div class="geser"><div><input type="checkbox" aria-label="Pilih" ${pilih.has(c.id)?'checked':''} onchange="this.checked?pilih.add('${c.id}'):pilih.delete('${c.id}');daftarPel()"><span><b>${esc(c.nama)}</b><br>NIK ${samar(c.id)}<br>KK ${samar(c.kk)}<br><small>${esc(c.alamat)} RT ${esc(c.rt)} RW ${esc(c.rw)}${S.me.role==='admin'?', desa '+nm(c.cabang):''}</small></span></div><button onclick="ubah('${c.id}')">Ubah</button><button class="p" onclick="hapus('${c.id}')">Hapus</button></div>`}).join('')+
 `<div class="hal">${nomor.map(x=>`<button class="${x===hal?'p':''}" onclick="hal=${x};cari()">${x}</button>`).join('')}<button onclick="per=per?0:10;hal=1;cari()">${per?'Lihat semua':'Per halaman'}</button></div>`}
const PEL={};
function pilihSemua(){act(async()=>{const r=await call('cari',{q:kq,per:0});r.baris.forEach(c=>{PEL[c.id]=c;pilih.add(c.id)});daftarPel()})}
function tempel(){const t=$('#lens').value.trim();if(!t)return msg('Tempel teksnya dulu');kkFinish(t)}
function ubah(n){const c=PEL[n];KK={cabang:c.cabang,kk:c.kk,alamat:c.alamat,rt:c.rt,rw:c.rw,rows:[{nik:c.id,nama:c.nama}]};kkRender();$('#kres').scrollIntoView()}
function hapus(n){confirm('Hapus pelanggan ini?')&&act(async()=>{await call('hapusPel',{nik:n});H=null;pilih.clear();await load();msg('Dihapus')})}
function kartu(list){$('#struk').innerHTML=`<p><button class="p" onclick="print()">Cetak kartu</button> <button onclick="$('#struk').innerHTML=''">Tutup</button></p><div class="kartu">${list.map(c=>`<div class="cd b"><div class="sd"><div class="lg"><img src="${document.querySelector('header img').src}" alt=""></div><b>Gerai KDKMP ${nm(c.cabang)}</b>Kec. Widang, Kab. Tuban</div><div class="mn"><div><small>KARTU MEMBER</small><h4>${esc(c.nama)}</h4><p>${esc(c.alamat)} RT ${esc(c.rt)} RW ${esc(c.rw)}</p></div><div class="bcw">${barcode(c.id)}</div></div></div>`).join('')}</div>`}
function unduh(jenis){act(async()=>{const r=await call('ekspor',{jenis});const sel=v=>/^\d{12,}$/.test(v)?`="${v}"`:`"${String(v??'').replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')}"`;
 const l=document.createElement('a');l.href=URL.createObjectURL(new Blob(['\ufeff'+r.map(b=>b.map(sel).join(';')).join('\r\n')],{type:'text/csv'}));l.download=jenis+'_'+hari()+'.csv';l.click()})}
function bacaCsv(t){t=t.replace(/^\ufeff/,'').replace(/="(\d+)"/g,'$1');const d=[';',',','\t'].sort((x,y)=>t.split('\n')[0].split(y).length-t.split('\n')[0].split(x).length)[0];
 const out=[];let b=[],v='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){v+='"';i++}else q=false}else v+=c}else if(c==='"')q=true;else if(c===d){b.push(v.trim());v=''}else if(c==='\n'){b.push(v.trim());out.push(b);b=[];v=''}else v+=c}
 if(v||b.length){b.push(v.trim());out.push(b)}return out.filter(x=>x.some(Boolean))}
function impor(input,jenis){const f=input.files[0];input.value='';if(!f)return;act(async()=>{const [h,...d]=bacaCsv(await f.text()),k=n=>h.findIndex(x=>x.toLowerCase()===n.toLowerCase());
 const map=jenis==='pelanggan'?{nik:'NIK',kk:'No KK',nama:'Nama',alamat:'Alamat',rt:'RT',rw:'RW'}:{tgl:'Tanggal',prod:'Produk',nik:'NIK',qty:'Jumlah'};
 if(Object.values(map).some(n=>k(n)<0))throw Error('Kolom wajib: '+Object.values(map).join(', '));
 const rows=d.map(b=>Object.fromEntries(Object.entries(map).map(([x,n])=>[x,b[k(n)]||''])));let baru=0,lewat=0;
 for(let i=0;i<rows.length;i+=500){const r=await call(jenis==='pelanggan'?'simpanPel':'imporJatah',{cabang:cab,impor:true,rows:rows.slice(i,i+500)});baru+=r.baru;lewat+=r.lewat}
 msg(`Impor selesai: ${baru} masuk, ${lewat} dilewati`)})}
const baru=()=>({id:'',kode:'',barcode:'',nama:'',jenis:'retail',dasar:'pcs',harga:'',stok:'',syarat:'',foto:'',rak:'',sisi:'',lokGudang:'',min:'',exp:'',lain:[]});
let PF=baru();
const fotoUrl=v=>{const m=String(v).match(/\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})/);return m?'https://drive.google.com/thumbnail?sz=w400&id='+(m[1]||m[2]):String(v).startsWith('https://')?v:''};
const gambar=p=>p.foto?`<img class="av" src="${esc(p.foto)}" alt="" loading="lazy">`:`<span class="av">${esc(p.nama[0])}</span>`;
function edit(id){const p=prod(id),d=p.satuan.find(u=>u.isi===1)||p.satuan[0];PF={...baru(),...p,dasar:d.n,harga:d.harga,stok:stok(id)?.qty??'',rak:stok(id)?.rak||'',sisi:stok(id)?.sisi||'',lokGudang:stok(id)?.lokGudang||'',min:stok(id)?.min??'',exp:stok(id)?.exp||'',lain:p.satuan.filter(u=>u!==d).map(u=>({...u}))};draw();scrollTo(0,0)}
function simpanProduk(){const bersih=v=>String(v).replace(/[:,]/g,'').trim();
 const satuan=[[PF.dasar,1,PF.harga],...PF.lain.map(u=>[u.n,u.isi,u.harga])].map(u=>[bersih(u[0]),u[1],u[2]].join(':')).join(',');
 if(PF.harga==='')return msg('Harga wajib diisi');
 act(async()=>{await call('produk',{...PF,lain:undefined,foto:fotoUrl(PF.foto),satuan,cabang:cab});PF=baru();for(const k in LK)delete LK[k];await load();msg('Produk disimpan')})}
function hapusProduk(pid){confirm('Hapus produk dari cabang ini? Stoknya menjadi 0.')&&send('hapusStok',{cabang:cab,pid},'Produk dihapus')}
const kolom=(k,label,tipe='text',kunci=false,w='')=>`<label class="${w}">${label}<input type="${tipe}" value="${esc(PF[k])}" ${kunci?'disabled':''} oninput="PF.${k}=this.value"></label>`;
function salin(id){const p=prod(id);send('produk',{cabang:cab,id,nama:p.nama,kode:p.kode,barcode:p.barcode,jenis:p.jenis,syarat:p.syarat,foto:p.foto,satuan:p.satuan.map(u=>[u.n,u.isi,u.harga].join(':')).join(','),stok:''},p.nama+' ditambahkan. Isi stok dan rak lewat Edit.')}
function produkLain(){const a=S.produk.filter(p=>!stok(p.id));
 return`<div class="card"><h3>Ambil dari desa lain (${a.length})</h3><p>Cari di sini dulu sebelum membuat produk baru, supaya data semua desa seragam.</p><input placeholder="Cari nama, kode, atau barcode" oninput="filter(this.value)">${a.map(p=>{const d=p.satuan.find(u=>u.isi===1)||p.satuan[0];return`<div class="row" data-n="${esc((p.nama+' '+p.kode+' '+p.barcode).toLowerCase())}"><span><b>${esc(p.nama)}</b><br><small>${esc(p.kode)} · ${rp(d.harga)}/${esc(d.n)}</small></span><button class="p" onclick="salin('${p.id}')">Salin</button></div>`}).join('')||'<p>Semua produk yang ada sudah masuk daftar desa Anda.</p>'}</div>`}
function produkView(){const adm=S.me.role==='admin',k=!adm&&!!PF.id,list=adm?S.produk:S.produk.filter(p=>stok(p.id));
 return(adm||PF.id?'':produkLain())+`<div class="card"><h3>${PF.id?'Ubah produk':'Tambah produk'}</h3><div class="form">${kolom('kode','Kode (kosong = otomatis)','text',!!PF.id)}${kolom('barcode','Barcode','text',k)}${kolom('nama','Nama produk','text',k,'penuh')}
<label>Jenis<select ${k?'disabled':''} onchange="PF.jenis=this.value">${opt([['subsidi','Subsidi'],['retail','Retail']],PF.jenis)}</select></label>${kolom('dasar','Satuan dasar','text',!!PF.id)}${kolom('harga','Harga per satuan dasar','number',k)}${adm?'':kolom('stok','Stok (satuan dasar)','number')}
${adm?'':kolom('rak','Rak nomor')+kolom('sisi','Posisi (kiri, kanan, atas, bawah)')+kolom('lokGudang','Lokasi di gudang','text',false,'penuh')+kolom('min','Batas stok menipis (kosong = 5)','number')+kolom('exp','Tanggal kedaluwarsa','date')}
${kolom('syarat','Syarat/Kuota (keterangan)','text',k,'penuh')}${kolom('foto','Link foto Google Drive','text',k,'penuh')}</div>
${PF.lain.map((u,i)=>`<div class="form tiga">${[['n','Satuan lain','text'],['isi','Isi (satuan dasar)','number'],['harga','Harga','number']].map(([f,l,t])=>`<label>${l}<input type="${t}" value="${esc(u[f])}" ${k?'disabled':''} oninput="PF.lain[${i}].${f}=this.value"></label>`).join('')}${k?'':`<button onclick="PF.lain.splice(${i},1);draw()">Buang satuan</button>`}</div>`).join('')}
${!k&&PF.lain.length>=2?'':k?'<p>Data dan harga hanya diubah admin. Anda bisa mengubah stok.</p>':`<button class="w" onclick="PF.lain.push({n:'',isi:'',harga:''});draw()">+ Satuan lain (dus, sak, dll.)</button>`}
<button class="p w" onclick="simpanProduk()">Simpan Produk</button>${PF.id?`<button class="w" onclick="PF=baru();draw()">Batal</button>`:''}</div>
<div class="card tbl"><h3>Daftar produk (${list.length})</h3><table><tr><th>Kode</th><th>Produk</th><th>Jenis</th><th>Harga</th>${adm?'':'<th>Stok</th><th>Rak</th>'}<th>Aksi</th></tr>${list.map(p=>{const d=p.satuan.find(u=>u.isi===1)||p.satuan[0];return`<tr><td>${esc(p.kode)}</td><td>${esc(p.nama)}</td><td><span class="tag">${esc(p.jenis||'retail')}</span></td><td>${rp(d.harga)}</td>${adm?'':`<td>${stok(p.id).qty} ${esc(d.n)}</td><td>${esc(stok(p.id).rak)}</td>`}<td>${adm?'':`<button class="p" onclick="topup('${p.id}')">+ Stok</button> `}<button onclick="edit('${p.id}')">Edit</button>${adm?'':` <button onclick="hapusProduk('${p.id}')">Hapus</button>`}</td></tr>`}).join('')}</table></div>`}
function statistik(ok){const per={};ok.forEach(j=>j.items.forEach(i=>per[i.nama]=(per[i.nama]||0)+i.qty*i.harga));
 const total=ok.reduce((a,j)=>a+j.total,0),maks=Math.max(1,...Object.values(per));
 return`<div class="stat">${[[rp(total),'Penjualan'],[ok.length,'Nota'],[Object.keys(per).length,'Jenis barang'],[rp(ok.length?total/ok.length:0),'Rata-rata nota']].map(([v,l])=>`<div class="card"><b>${v}</b>${l}</div>`).join('')}</div>`+
 (ok.length?`<div class="card"><h3>Per produk</h3>${Object.entries(per).sort((a,b)=>b[1]-a[1]).map(([n,v])=>`<div class="bar"><span>${esc(n)}</span><b>${rp(v)}</b><i style="width:${v/maks*100}%"></i></div>`).join('')}</div>`:'')}
const LK={};
function lokasi(pid,s){const k=cab+'|'+pid,v=LK[k]||={rak:s.rak||'',sisi:s.sisi||'',lokGudang:s.lokGudang||''};
 return`<div class="form">${[['rak','Rak nomor'],['sisi','Posisi (kiri, kanan, atas, bawah)'],['lokGudang','Lokasi di gudang']].map(([f,l])=>`<label class="${f==='lokGudang'?'penuh':''}">${l}<input value="${esc(v[f])}" oninput="LK['${k}'].${f}=this.value"></label>`).join('')}</div><button onclick="simpanLokasi('${pid}')">Simpan lokasi</button>`}
function simpanLokasi(pid){send('lokasi',{cabang:cab,pid,...LK[cab+'|'+pid]},'Lokasi disimpan')}
let rakF='',urutan='nama';
const rakDari=p=>String(stok(p.id).rak||'').trim();
const namaRak=r=>/^\d+$/.test(r)?'Rak '+r:r;
function daftarRak(){const r=[...new Set(S.produk.filter(p=>stok(p.id)).map(rakDari).filter(Boolean))].sort((x,y)=>x.localeCompare(y,'id',{numeric:true}));
 return opt([['','Semua rak'],...r.map(x=>[x,namaRak(x)]),['-','Belum ada rak']],rakF)}
const produkOpname=()=>S.produk.filter(p=>stok(p.id)&&(!rakF||(rakF==='-'?!rakDari(p):rakDari(p)===rakF))).sort((x,y)=>rakDari(x).localeCompare(rakDari(y),'id',{numeric:true})||x.nama.localeCompare(y.nama));
const urutkan=a=>{const f={nama:(x,y)=>x.nama.localeCompare(y.nama),za:(x,y)=>y.nama.localeCompare(x.nama),sedikit:(x,y)=>stok(x.id).qty-stok(y.id).qty,banyak:(x,y)=>stok(y.id).qty-stok(x.id).qty,lama:(x,y)=>String(stok(x.id).dihitung||'').localeCompare(String(stok(y.id).dihitung||''))}[urutan];return f?[...a].sort(f):a};
function gantiPin(){if(val('pb')!==val('pu'))return msg('Ulangan PIN baru tidak sama');send('gantiPin',{lama:val('pl'),baru:val('pb')},'PIN diganti')}
function resetPin(i){const u=S.akun[i],pin=prompt('PIN baru untuk '+u.id+' (minimal 6 angka)');if(pin)send('akun',{user:u.id,cabang:u.cabang,pin:pin.trim()},'PIN '+u.id+' direset')}
let IN={};
function kartuKatalog(){const c=S.cabang.find(x=>x.id===cab);if(!c)return'';
 if(IN.id!==c.id)IN={id:c.id,wa:c.wa||'',alamat:c.alamat||'',jam:c.jam||'',pengumuman:c.pengumuman||''};
 const link=new URL('katalog.html?desa='+slugDesa(c.nama),location.href).href;
 return`<div class="card"><h3>Katalog desa ${esc(c.nama)}</h3><input readonly value="${esc(link)}" onclick="this.select()"><button class="w" onclick="bagikan('${esc(link)}')">Bagikan link</button>${[['wa','Nomor WhatsApp'],['alamat','Alamat'],['jam','Jam buka'],['pengumuman','Pengumuman']].map(([f,l])=>`<label>${l}<input value="${esc(IN[f])}" oninput="IN.${f}=this.value"></label>`).join('')}<button class="p w" onclick="send('info',{...IN,cabang:cab},'Info katalog disimpan')">Simpan info katalog</button></div>`}
function bagikan(u){const t='🛒 Yuk belanja di Koperasi Desa Merah Putih '+(S.cabang.find(c=>c.id===cab)||{}).nama+'! Cek harga dan stok terbaru di sini:';
 navigator.share?navigator.share({text:t+'\n'+u}).catch(()=>{}):open('https://wa.me/?text='+encodeURIComponent(t+'\n'+u))}
const antre=()=>JSON.parse(localStorage.wq||'[]'),simpanAntre=q=>{localStorage.wq=JSON.stringify(q)};
const tunda=()=>S?antre().filter(x=>x.user===S.me.id):[];
const simpanS=()=>{try{if(S&&S.me.role!=='admin')localStorage.wS=JSON.stringify(S)}catch(e){}};
function terapkan(x){const j=x.nota;if(S.jual.some(n=>n.id===j.id))return;
 j.items.forEach(i=>{const k=j.cabang+'|'+i.pid+(i.pemilik?'|'+i.pemilik:''),s=S.stok.find(s=>s.id===k);if(s)s.qty=Math.round((s.qty-i.qty*i.isi)*1000)/1000});
 S.jual.push({...j,tunda:true})}
function pakai(baru,kecuali){S=baru;antre().filter(x=>x.user===S.me.id&&!x.gagal&&x.id!==kecuali).forEach(terapkan);simpanS()}
function jualCepat(){
 if(busy||!cart.length)return msg('Keranjang masih kosong');
 const butuh={},items=[];
 for(const c of cart){const p=prod(c.pid),u=p.satuan.find(u=>u.n===c.sat),q=+c.qty;if(!(q>0))return msg('Jumlah belum benar: '+p.nama);
  const k=cab+'|'+p.id+(c.pemilik?'|'+c.pemilik:''),s=S.stok.find(s=>s.id===k);butuh[k]=(butuh[k]||0)+q*u.isi;
  if(!s||butuh[k]>s.qty)return msg('Stok '+p.nama+' tidak cukup');
  items.push({pid:p.id,nama:p.nama,sat:u.n,isi:u.isi,qty:q,harga:u.harga,pemilik:c.pemilik||''})}
 const total=Math.round(items.reduce((t,i)=>t+i.qty*i.harga,0)),bayar=metode==='Tunai'?+uang:total;
 if(bayar<total)return msg('Uang dibayar kurang');
 const waktu=new Date().toISOString(),idn='N'+uid().toUpperCase();
 const x={id:uid(),user:S.me.id,data:{id:idn,waktu,cabang:cab,items:cart,metode,bayar},nota:{id:idn,waktu,tgl:hari(),cabang:cab,user:S.me.id,items,total,metode,bayar,batal:false}};
 simpanAntre([...antre(),x]);terapkan(x);simpanS();cart=[];uang='';nik='';draw();struk(x.nota);kirimAntrean();
}
let kirim;
function kirimAntrean(){return kirim||=(async()=>{
 for(const x of tunda().filter(x=>!x.gagal)){
  try{await call('jual',x.data,x.id);simpanAntre(antre().filter(y=>y.id!==x.id));const n=S&&S.jual.find(n=>n.id===x.nota.id);if(n)delete n.tunda}
  catch(e){if(!e.server||!token)break;simpanAntre(antre().map(y=>y.id===x.id?{...y,gagal:e.message}:y));msg('Nota ditolak server: '+e.message)}
 }
})().finally(()=>{kirim=null;tanda()})}
function tanda(){const b=$('#tunda');if(b){const n=tunda().length;b.hidden=!n;b.textContent=n+' belum terkirim'}}
function ulang(id){simpanAntre(antre().map(y=>y.id===id?{...y,gagal:''}:y));kirimAntrean().then(()=>act(load))}
function buang(id){if(confirm('Hapus nota yang belum terkirim ini? Penjualan tidak akan tercatat.')){simpanAntre(antre().filter(y=>y.id!==id));act(async()=>{await load();draw()})}}
const daftarTunda=()=>tunda().map(x=>`<div class="row"><span>${x.nota.id}: ${rp(x.nota.total)}<br><small>${x.gagal?'Ditolak: '+esc(x.gagal):'Menunggu dikirim'}</small></span>${x.gagal?`<button onclick="ulang('${x.id}')">Kirim ulang</button><button onclick="buang('${x.id}')">Hapus</button>`:''}</div>`).join('');
function teksSelisih(p){let ada=false,t=0;for(const l of ['d','g'])p.satuan.forEach((u,k)=>{const v=hit[kunci(p.id,l,k)];if(v){ada=true;t+=v*u.isi}});
 if(!ada)return'-';const x=Math.round((t-stok(p.id).qty)*1000)/1000;return x?`<strong>${x>0?'+':''}${x}</strong>`:'✓'}
function selisih(pid){$('#s_'+pid).innerHTML=teksSelisih(prod(pid))}
let SB=null,sbBulan=hari().slice(0,7),sbSemua='';
function subsidi(){act(async()=>{const kunci=cab+sbSemua;SB={kunci,...await call('subsidi',{cabang:sbSemua?'':cab,bulan:sbBulan})};draw()})}
const isiSubsidi=()=>SB.produk.map((p,pi)=>{const m=Math.max(1,...p.harian),md=Math.max(1,...p.dusun.map(x=>x.qty));
 return`<div class="card"><b>${esc(p.nama)}</b><div class="stat">${[[p.qty+' '+esc(p.satuan),'Tersalur','semua'],[p.transaksi,'Transaksi','semua'],[p.kk,'KK menerima','kk'],[p.penerima,'Orang','orang'],[p.belum,'KK belum beli','belum'],[p.stok,'Sisa stok','stok'],[rp(p.nilai),'Nilai nota','nilai'],[p.kkTerdaftar?Math.round(p.kk/p.kkTerdaftar*100)+'%':'-','Cakupan KK','cakupan']].map(([v,l,k])=>`<button class="card" onclick="rincian(${pi},'${k}')"><b>${v}</b>${l} ›</button>`).join('')}</div>
<b>Penyaluran per tanggal</b><div class="grafik">${p.harian.map((v,i)=>`<span title="Tgl ${i+1}: ${v}" onclick="rincian(${pi},'tgl',${i+1})"><small>${v||''}</small><i style="height:${v/m*80}px"></i><small>${(i+1)%5&&i?'':i+1}</small></span>`).join('')}</div>
<b>Penerima per dusun</b>${p.dusun.map((x,di)=>`<div class="bar" onclick="rincian(${pi},'dusun',${di})"><span>${esc(x.nama)}<br><small>${x.kk} dari ${x.terdaftar} KK terdaftar</small></span><b>${x.qty} ${esc(p.satuan)}</b><i style="width:${x.qty/md*100}%"></i></div>`).join('')||'<p>Belum ada data.</p>'}</div>`}).join('')||'<p>Belum ada produk berjatah.</p>';
function tutupPop(){$('#pop').innerHTML=''}
function popup(judul,baris){$('#pop').innerHTML=`<div class="latar" onclick="if(event.target===this)tutupPop()"><div class="kotakpop" role="dialog"><div class="kepala"><b>${esc(judul)} (${baris.length})</b><button onclick="tutupPop()" aria-label="Tutup">✕</button></div><input placeholder="Cari" oninput="filter(this.value)"><div class="isi">${baris.map(([cari,isi],n)=>`<div class="row" data-n="${esc(cari.toLowerCase())}"><small>${n+1}.</small><span>${isi}</span></div>`).join('')||'<p>Tidak ada data.</p>'}</div></div></div>`}
function rincian(pi,k,arg){const p=SB.produk[pi];
 if(!p.listBelum)return msg('Perbarui Core.gs dan deploy versi baru untuk melihat rincian');
 const alamat=b=>`${esc(b.dusun)} RT ${esc(b.rt)} RW ${esc(b.rw)}`;
 const trx=b=>[b.nama+' '+b.nik+' '+b.dusun,`<b>${esc(b.nama)}</b><br>NIK ${samar(b.nik)}<br><small>${b.tgl}, ${b.qty} ${esc(p.satuan)}, ${alamat(b)}${k==='nilai'?', '+rp(b.nilai):''}</small>`];
 const kelompok=f=>{const g={};p.baris.forEach(b=>(g[b[f]]||=[]).push(b));return Object.values(g)};
 if(k==='kk'||k==='cakupan')popup('KK menerima',kelompok('kk').map(a=>[a.map(b=>b.nama).join(' ')+' '+a[0].kk+' '+a[0].dusun,`<b>KK ${samar(a[0].kk)}</b><br>${[...new Set(a.map(b=>esc(b.nama)))].join(', ')}<br><small>${a.reduce((t,b)=>t+b.qty,0)} ${esc(p.satuan)}, ${alamat(a[0])}</small>`]));
 else if(k==='orang')popup('Orang penerima',kelompok('nik').map(a=>[a[0].nama+' '+a[0].nik+' '+a[0].dusun,`<b>${esc(a[0].nama)}</b><br>NIK ${samar(a[0].nik)}<br><small>${a.length} kali: ${a.map(b=>b.tgl.slice(8)).join(', ')}. ${alamat(a[0])}</small>`]));
 else if(k==='belum')popup('KK belum beli',p.listBelum.map(b=>[b.anggota.join(' ')+' '+b.kk+' '+b.dusun,`<b>KK ${samar(b.kk)}</b><br>${b.anggota.map(esc).join(', ')}<br><small>${alamat(b)}</small>`]));
 else if(k==='stok')popup('Sisa stok '+p.nama,p.stokDesa.map(x=>[x.desa,`<b>${esc(x.desa)}</b><br>${x.qty} ${esc(p.satuan)}`]));
 else if(k==='tgl')popup('Tanggal '+arg,p.baris.filter(b=>+b.tgl.slice(8)===arg).map(trx));
 else if(k==='dusun')popup(p.dusun[arg].nama,p.baris.filter(b=>b.dusun===p.dusun[arg].nama).map(trx));
 else popup(k==='nilai'?'Nilai nota (impor = Rp0)':'Transaksi '+p.nama,p.baris.map(trx));
}
const samarkan=n=>n.slice(0,4)+'••••••••'+n.slice(-4);
function cetakSubsidi(){$('#struk').innerHTML=`<p><button class="p" onclick="print()">Cetak</button> <button onclick="$('#struk').innerHTML=''">Tutup</button></p><h2>Laporan Penyaluran Subsidi</h2><p>${esc(SB.desa)}, bulan ${SB.bulan}</p>`+SB.produk.map(p=>`<h3>${esc(p.nama)}: ${p.qty} ${esc(p.satuan)}, ${p.kk} KK</h3><table class="cetak"><tr><th>Dusun</th><th>KK</th><th>Jumlah</th></tr>${p.dusun.map(x=>`<tr><td>${esc(x.nama)}</td><td>${x.kk}</td><td>${x.qty}</td></tr>`).join('')}</table><table class="cetak"><tr><th>No</th><th>Tanggal</th><th>Nama</th><th>NIK</th><th>Dusun, RT/RW</th><th>Jml</th></tr>${p.baris.map((b,i)=>`<tr><td>${i+1}</td><td>${b.tgl}</td><td>${esc(b.nama)}</td><td>${samarkan(b.nik)}</td><td>${esc(b.dusun)} ${esc(b.rt)}/${esc(b.rw)}</td><td>${b.qty}</td></tr>`).join('')}</table>`).join('')+'<p style="margin-top:40px">Manager KDKMP,<br><br><br>(.............................)</p>'}
function unduhSubsidi(){const t=v=>/^\d{12,}$/.test(v)?`="${v}"`:`"${String(v??'').replace(/^([=+\-@])/,"'$1").replace(/"/g,'""')}"`;
 const r=[['Produk','Tanggal','Nama','NIK','Dusun','RT','RW','Jumlah','Desa'],...SB.produk.flatMap(p=>p.baris.map(b=>[p.nama,b.tgl,b.nama,b.nik,b.dusun,b.rt,b.rw,b.qty,b.desa]))];
 const l=document.createElement('a');l.href=URL.createObjectURL(new Blob(['\ufeff'+r.map(b=>b.map(t).join(';')).join('\r\n')],{type:'text/csv'}));l.download='subsidi_'+SB.bulan+'.csv';l.click()}
function bagianSubsidi(){const adm=S.me.role==='admin',ada=SB&&SB.kunci===cab+sbSemua;
 return`<h2>Laporan subsidi</h2><label>Bulan<input type="month" value="${sbBulan}" onchange="sbBulan=this.value"></label>${adm?`<label>Cakupan<select onchange="sbSemua=this.value">${opt([['','Desa yang dipilih'],['1','Semua desa']],sbSemua)}</select></label>`:''}<button class="p w" onclick="subsidi()">Tampilkan</button>`+(ada?`<p>${esc(SB.desa)}, ${SB.bulan}</p>${isiSubsidi()}<button class="w" onclick="cetakSubsidi()">Cetak / simpan PDF</button><button class="w" onclick="unduhSubsidi()">Unduh daftar penerima (CSV)</button>`:'')}
// Pilihan uang tunai: uang pas, lalu pembulatan ke pecahan rupiah yang lazim
function pecahan(t){if(!(t>0))return[];
 const s=new Set([5000,10000,20000,50000,100000].map(p=>Math.ceil(t/p)*p).filter(v=>v>t));
 if(s.size<3)[10000,20000,50000,100000].forEach(p=>s.add((Math.floor(t/p)+1)*p));
 return[t,...[...s].sort((a,b)=>a-b).slice(0,3)]}
const teksKembali=()=>{const k=+uang-Math.round(total());return uang&&metode==='Tunai'?(k<0?'Kurang '+rp(-k):'Kembalian '+rp(k)):''};
function isiUang(v){uang=String(v);$('#bayar').value=v;$('#kembali').textContent=teksKembali()}
const saran=()=>metode!=='Tunai'?'':`<div class="saran">${pecahan(Math.round(total())).map((v,i)=>`<button onclick="isiUang(${v})">${i?'':'<small>Uang pas</small>'}${angka(v)}</button>`).join('')}</div>`;
function topup(id){const p=prod(id),d=p.satuan.find(u=>u.isi===1)||p.satuan[0];
 $('#pop').innerHTML=`<div class="latar" onclick="if(event.target===this)tutupPop()"><div class="kotakpop" role="dialog"><div class="kepala"><b>Tambah stok</b><button onclick="tutupPop()" aria-label="Tutup">✕</button></div><p>${esc(p.nama)}<br>Stok sekarang: ${stok(id).qty} ${esc(d.n)}</p><label>Jumlah masuk<input id="tj" type="number" min="0" step="any" inputmode="decimal"></label><label>Satuan<select id="ts">${opt(p.satuan.map(u=>[u.isi,u.n+(u.isi>1?' (isi '+u.isi+')':'')]),d.isi)}</select></label><label>Kedaluwarsa barang masuk (boleh kosong)<input id="te" type="date"></label><button class="p w" onclick="simpanTopup('${id}')">Tambah ke stok</button></div></div>`}
function simpanTopup(pid){const exp=val('te'),jumlah=Math.round(+val('tj')*+val('ts')*1000)/1000;if(!(jumlah>0))return msg('Isi jumlah yang masuk');
 act(async()=>{await call('topup',{cabang:cab,pid,jumlah,exp});tutupPop();await load();msg('Stok ditambah')})}
// Notifikasi: dihitung dari data di HP, tanpa permintaan tambahan
const dasar=p=>(p.satuan.find(u=>u.isi===1)||p.satuan[0]).n;
function notif(){const h={habis:[],tipis:[],exp:[],masuk:[],titip:[]};if(!S||!cab)return h;
 S.produk.forEach(p=>{const s=stok(p.id);if(!s)return;const min=s.min??5;
  if(s.qty<=0)h.habis.push({p,s});else if(s.qty<=min)h.tipis.push({p,s});
  if(s.exp&&s.qty>0){const sisa=Math.round((Date.parse(s.exp)-Date.parse(hari()))/864e5);if(sisa<=30)h.exp.push({p,s,sisa})}});
 h.exp.sort((a,b)=>a.sisa-b.sisa);h.masuk=S.transfer.filter(t=>t.ke===cab&&t.status==='IN_TRANSIT');h.titip=titipan().filter(t=>t.di===cab);return h}
function lonceng(){const b=$('#bel');if(!b)return;const h=notif(),n=h.habis.length+h.tipis.length+h.exp.length+h.masuk.length;
 b.hidden=!S;$('#jml').hidden=!n;$('#jml').textContent=n>99?'99+':n}
function bukaNotif(){const h=notif(),adm=S.me.role==='admin';
 const baris=(isi,tombol='')=>`<div class="row"><span>${isi}</span>${tombol}</div>`,tambah=p=>adm?'':`<button onclick="topup('${p.id}')">+ Stok</button>`;
 const bag=(judul,a)=>a.length?`<h3>${judul} (${a.length})</h3>${a.join('')}`:'';
 const isi=bag('Titipan menunggu diterima',h.masuk.map(t=>baris(`<b>Dari ${nm(t.dari)}</b><br><small>${t.items.map(i=>esc(i.nama)+' '+i.qty+' '+esc(i.sat)).join(', ')}</small>`,adm?'':`<button class="p" onclick="tutupPop();tab='Titip';BUKA['Titip|Riwayat titip']=true;draw()">Buka</button>`)))+
  bag('Kedaluwarsa',h.exp.map(x=>baris(`<b>${esc(x.p.nama)}</b><br><small>${x.s.exp}: ${x.sisa<0?'SUDAH LEWAT':x.sisa===0?'hari ini':x.sisa+' hari lagi'}</small>`)))+
  bag('Stok habis',h.habis.map(x=>baris(`<b>${esc(x.p.nama)}</b>`,tambah(x.p))))+
  bag('Stok menipis',h.tipis.map(x=>baris(`<b>${esc(x.p.nama)}</b><br><small>Sisa ${x.s.qty} ${esc(dasar(x.p))}</small>`,tambah(x.p))))+
  bag('Barang titipan di gerai Anda',h.titip.map(t=>baris(`<b>${esc(prod(t.pid)?.nama)}</b><br><small>Milik ${nm(t.pem)}, sisa ${t.qty}</small>`)));
 $('#pop').innerHTML=`<div class="latar" onclick="if(event.target===this)tutupPop()"><div class="kotakpop" role="dialog"><div class="kepala"><b>Notifikasi, ${nm(cab)}</b><button onclick="tutupPop()" aria-label="Tutup">✕</button></div><div class="isi">${isi||'<p>Semua aman.</p>'}</div></div></div>`}
// periksa titipan baru tiap 3 menit saat aplikasi sedang dibuka
if(typeof setInterval==='function')setInterval(()=>{if(token&&S&&!busy&&!document.hidden&&navigator.onLine!==false)call('sync',{tgl}).then(d=>{pakai(d);lonceng()}).catch(()=>{})},180000);
const views={
 Akun:()=>`<div class="card"><h3>Ganti PIN, akun ${esc(S.me.id)}</h3>${[['pl','PIN lama'],['pb','PIN baru (minimal 6 angka)'],['pu','Ulangi PIN baru']].map(([i,l])=>`<label>${l}<input id="${i}" type="password" inputmode="numeric"></label>`).join('')}<button class="p w" onclick="gantiPin()">Simpan PIN baru</button></div>`+kartuKatalog(),
 Pelanggan:()=>{const adm=S.me.role==='admin';setTimeout(()=>{kkRender();H&&H.cab===cab?daftarPel():(hal=1,pilih.clear(),cari())});
return`${adm?'<p>Data baru masuk ke desa yang dipilih di atas.</p>':''}<div class="seg"><button id="mf" class="p" onclick="$('#kf').click()">📷 Upload KK</button><button onclick="KK=kosong();kkRender()">✍️ Isi Data Sendiri</button></div>
<input type="file" id="kf" accept="image/*,android/allowCamera" hidden onchange="kkStart(this.files[0]);this.value=''">
<div id="kst"></div><div id="kpg" hidden><i></i></div><img id="kim" alt="" style="max-width:100%;max-height:220px;display:none"><div id="kw"></div><div id="kraw"></div><div id="kres"></div>
<details class="card"><summary>Hasil kurang tepat? Tempel teks dari Google Lens</summary><textarea id="lens" rows="5" style="width:100%"></textarea><button class="w" onclick="tempel()">Baca teks</button></details>
<details class="card"><summary>Impor dari Excel / unduh CSV</summary><button class="w" onclick="unduh('pelanggan')">Unduh pelanggan</button><button class="w" onclick="unduh('jatah')">Unduh riwayat jatah</button>
<button class="w" onclick="$('#ip').click()">Impor pelanggan (CSV)</button><input type="file" id="ip" accept=".csv" hidden onchange="impor(this,'pelanggan')">${adm?`<button class="w" onclick="$('#ij').click()">Impor riwayat jatah</button><input type="file" id="ij" accept=".csv" hidden onchange="impor(this,'jatah')">`:''}</details>
<input placeholder="Cari nama / NIK / KK" value="${esc(kq)}" oninput="ketik(this.value)"><details class="card"><summary>Daftar pelanggan</summary><div id="daftar">Memuat data…</div></details>`},
 Jatah:()=>`<h2>Aturan jatah subsidi</h2><div class="card"><label>Produk</label><select id="jn">${opt(S.produk.map(p=>[p.nama,p.nama]))}</select><label>Dasar</label><select id="jd"><option value="KK">Per KK</option><option value="NIK">Per NIK</option></select><label>Periode (hari), 0 = nonaktif</label><input id="jp" type="number"><label>Maksimal per periode</label><input id="jm" type="number">
<button class="p w" onclick="send('aturan',{nama:val('jn'),dasar:val('jd'),per:val('jp'),maks:val('jm')},'Aturan disimpan')">Simpan aturan</button></div>${S.aturan.map(x=>`<div class="row"><span>${esc(prod(x.id).nama)}: maks ${x.maks} per ${x.dasar} tiap ${x.per} hari</span></div>`).join('')}`,
 Mutasi:()=>`<h2>Mutasi produk ${nm(cab)}</h2><select aria-label="Produk" onchange="F.pid=this.value">${opt([['','Semua produk'],...S.produk.map(p=>[p.id,p.nama])],F.pid)}</select>
<label>Dari tanggal<input type="date" value="${F.dari}" onchange="F.dari=this.value"></label><label>Sampai tanggal<input type="date" value="${F.sampai}" onchange="F.sampai=this.value"></label><p>Kosongkan tanggal untuk melihat dari awal sampai sekarang.</p><button class="p" onclick="mutasi()">Tampilkan</button>`+(M&&M.cab===cab?
 (M.ringkas?`<p><b>Stok sendiri:</b> awal ${M.ringkas.awal}, masuk ${M.ringkas.masuk}, keluar ${M.ringkas.keluar}, akhir ${M.ringkas.akhir}</p>`:'')+`<p>Menampilkan ${M.baris.length} dari ${M.total} catatan, terbaru di atas.</p>`+
 M.baris.map(x=>{const p=prod(x.pid);return`<div class="row"><span><b>${esc(p?.nama)}</b>: ${x.delta>0?'+':''}${x.delta} ${esc(p?.satuan.find(u=>u.isi===1)?.n)}, sisa ${x.sisa}<br><small>${esc(x.ket)}${x.pem===cab?', di gerai '+nm(x.cabang):''}<br>Oleh ${esc(x.user)}, ${new Date(x.waktu).toLocaleString('id-ID')}</small></span></div>`}).join('')+
 (M.total>M.baris.length?`<button onclick="mutasi(F.batas+200)">Muat lebih banyak</button>`:''):''),
 Opname:()=>{const a=urutkan(produkOpname());return`<h2>Stok opname</h2><p>Isi jumlah fisik. Baris yang dikosongkan tidak dihitung.</p><label>Filter rak<select onchange="rakF=this.value;draw()">${daftarRak()}</select></label><label>Urutkan<select onchange="urutan=this.value;draw()">${opt([['nama','Nama A ke Z'],['za','Nama Z ke A'],['rak','Nomor rak'],['sedikit','Stok paling sedikit'],['banyak','Stok paling banyak'],['lama','Paling lama belum dihitung']],urutan)}</select></label><input placeholder="Cari nama atau barcode" oninput="filter(this.value)">
<div class="tbl"><table class="op"><tr><th>Produk</th><th>Sistem</th><th>Display</th><th>Gudang</th><th>Selisih</th></tr>${a.map(p=>{const s=stok(p.id),d=p.satuan.find(u=>u.isi===1)||p.satuan[0];
 const isi=l=>p.satuan.map((u,k)=>`<input type="number" min="0" step="any" inputmode="decimal" placeholder="${esc(u.n)}" aria-label="${esc(p.nama)} ${l==='d'?'display':'gudang'} ${esc(u.n)}" value="${esc(hit[kunci(p.id,l,k)]||'')}" oninput="hit[kunci('${p.id}','${l}',${k})]=this.value;selisih('${p.id}')">`).join('');
 return`<tr data-n="${esc((p.nama+' '+p.barcode).toLowerCase())}"><td><b>${esc(p.nama)}</b><br><small>${rakDari(p)?esc(namaRak(rakDari(p))+' '+(s.sisi||'')):'Belum ada rak'}</small></td><td>${s.qty}<br><small>${esc(d.n)}</small></td><td>${isi('d')}</td><td>${isi('g')}</td><td id="s_${p.id}">${teksSelisih(p)}</td></tr>`}).join('')}</table></div>
<input placeholder="Catatan (wajib jika ada selisih)" value="${esc(ctt)}" oninput="ctt=this.value"><button class="p w" onclick="ajukan()">Simpan opname</button><h2>Riwayat opname</h2>`+riwayat()},
 Kasir:()=>`<div class="pos"><section>${katalog()}</section><section>${lines()}<div class="total">${rp(total())}</div>${berjatah()?`<input inputmode="numeric" aria-label="NIK member" placeholder="Scan kartu member / NIK" value="${esc(nik)}" oninput="nik=this.value.trim()"><button onclick="camera()">Scan kartu</button> <button onclick="cekNik()">Cek jatah</button>`:''}
<select id="metode" onchange="metode=this.value;draw()">${opt([['Tunai','Tunai'],['QRIS','QRIS statis'],['Transfer','Transfer bank']],metode)}</select>${saran()}<div id="kembali" class="kembali">${teksKembali()}</div><input id="bayar" value="${esc(uang)}" oninput="uang=this.value;$('#kembali').textContent=teksKembali()" type="number" placeholder="Uang diterima (tunai)"><button class="p" style="width:100%" onclick="jual()">Bayar</button></section></div>`,
 Produk:()=>produkView(),
 Titip:()=>`<div class="pos"><section><h2>Titip barang</h2>${katalog()}</section><section>${lines()}<select id="ke" onchange="ke=this.value">${opt(S.cabang.filter(c=>c.id!==cab).map(c=>[c.id,c.nama]),ke)}</select>
<button class="p" onclick="act(async()=>{await call('draft',{dari:cab,ke:val('ke'),items:cart});cart=[];await load();msg('Draft disimpan')})">Simpan draft</button></section></div><h2>Riwayat titip</h2>`+
 S.transfer.filter(t=>t.dari===cab||(t.ke===cab&&t.status!=='DRAFT')).reverse().map(t=>{const masuk=t.ke===cab&&t.status==='IN_TRANSIT';return`<div style="border-bottom:3px solid var(--g);padding:8px 0"><b>${t.id}: ${t.status}</b><br>${nm(t.dari)} ke ${nm(t.ke)}
${t.items.map((i,k)=>`<div class="row"><span>${esc(i.nama)}: ${i.qty} ${esc(i.sat)}${i.selisih?' (selisih '+i.selisih+')':''}</span>${masuk?`<input id="q${t.id+k}" type="number" step="any" value="${i.qty}" aria-label="Jumlah diterima">`:''}</div>`).join('')}
${t.catatan?'<p>Catatan: '+esc(t.catatan)+'</p>':''}${t.status==='DRAFT'?`<button class="p" onclick="send('kirim',{id:'${t.id}'},'Barang dikirim')">Kirim</button>`:''}
${masuk?`<input id="c${t.id}" placeholder="Catatan penerimaan"><button class="p" onclick="terima('${t.id}',${t.items.length})">Terima titipan</button>`:''}</div>`}).join('')+daftarTitip(),
 Laporan:()=>{const adm=S.me.role==='admin',hariIni=S.jual.filter(j=>j.cabang===cab&&j.tgl===(adm?tgl:hari())),ok=hariIni.filter(j=>!j.batal);
  return(adm?rekap():daftarTunda())+`<h2>${adm?'Rincian '+nm(cab)+', '+tgl:'Penjualan hari ini'}</h2>${statistik(ok)}<p>${ok.length} nota. ${['Tunai','QRIS','Transfer'].map(m=>m+' '+rp(ok.filter(j=>j.metode===m).reduce((a,j)=>a+j.total,0))).join(', ')}</p>`+
  hariIni.reverse().map(j=>`<div class="row"><span>${invoice(j)}<br>${rp(j.total)} ${j.batal?'(BATAL)':''}</span><button onclick='struk(S.jual.find(x=>x.id==="${j.id}"))'>Struk</button>${!adm&&!j.batal&&!j.tunda?`<button onclick="confirm('Batalkan nota ini?')&&send('batal',{id:'${j.id}'},'Nota dibatalkan')">Batal</button>`:''}</div>`).join('')+(adm?'<h2>Opname</h2>'+riwayat()+daftarTitip()+'<h2>Riwayat titip</h2>'+S.transfer.filter(t=>t.dari===cab||t.ke===cab).reverse().map(t=>`<div class="row"><span>${t.id}: ${t.status}<br><small>${nm(t.dari)} ke ${nm(t.ke)}, ${t.items.map(i=>esc(i.nama)+' '+i.qty+' '+esc(i.sat)).join(', ')}</small></span></div>`).join(''):'')+
  daftarSetor()+bagianSubsidi()},
 Cabang:()=>`<h2>Tambah desa</h2><input id="bn" placeholder="Nama desa"><input id="bu" placeholder="Username kasir" autocapitalize="off"><input id="bp" placeholder="PIN, minimal 6 digit" inputmode="numeric">
<button class="p" onclick="send('cabang',{nama:val('bn'),user:val('bu'),pin:val('bp')},'Cabang ditambahkan')">Tambah desa</button><h2>Buat akun atau ganti PIN</h2><select id="ac" aria-label="Cabang">${opt(S.cabang.map(c=>[c.id,c.nama]))}</select><input id="au" placeholder="Username" autocapitalize="off"><input id="ap" placeholder="PIN, minimal 6 digit" inputmode="numeric">
<button class="p" onclick="send('akun',{cabang:val('ac'),user:val('au'),pin:val('ap')},'Akun disimpan')">Simpan akun</button>${S.akun.map((u,i)=>`<div class="row"><span>${esc(u.id)}<br><small>${u.cabang?nm(u.cabang):'Admin'}</small></span><button onclick="resetPin(${i})">Reset PIN</button></div>`).join('')}`
};
const IKON={Akun:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',Kasir:'M3 4h2l2 12h11l2-8H6M9 20h.01M17 20h.01',Pelanggan:'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 7M18 15c3 .5 4 3 4 6',Produk:'M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8',Titip:'M4 8h14l-3-3M20 16H6l3 3',Opname:'M9 4h6v3H9zM9 5H5v16h14V5h-4M8 14l3 3 5-6',Mutasi:'M12 8v4l3 2M4 12a8 8 0 102-5M4 3v5h5',Laporan:'M4 20h16M7 20v-7M12 20V5M17 20v-10',Jatah:'M4 6h16v4a2 2 0 000 4v4H4v-4a2 2 0 000-4zM10 9v6',Harga:'M3 3h8l10 10-8 8L3 11zM7.5 7.5h.01',Cabang:'M4 10v11h16V10M3 10l2-7h14l2 7zM10 21v-6h4v6'};
const ikon=v=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[v]}"/></svg>`;
function menu(on){$('#dr').classList.toggle('on',on)}
// Semua bagian berjudul bisa dibuka/tutup; pilihan diingat selama aplikasi terbuka
const BUKA={};
function lipat(){
 const app=$('#app');if(!document.createElement||!app.querySelectorAll)return;
 const buat=(judul,kartu,isi)=>{const d=document.createElement('details'),s=document.createElement('summary');d.className='card';s.textContent=judul;d.appendChild(s);kartu.before(d);isi.forEach(n=>d.appendChild(n));return d};
 app.querySelectorAll('.card').forEach(c=>{const h=c.firstElementChild;if(c.tagName!=='DIV'||!h||h.tagName!=='H3')return;
  const d=buat(h.textContent,c,[...c.childNodes].filter(n=>n!==h));if(c.dataset.n!==undefined)d.dataset.n=c.dataset.n;c.remove()});
 [...app.children].filter(e=>e.tagName==='H2').forEach(h=>{const isi=[];for(let n=h.nextSibling;n&&n.nodeName!=='H2';n=n.nextSibling)isi.push(n);buat(h.textContent,h,isi);h.remove()});
 const semua=app.querySelectorAll('details');
 semua.forEach(d=>{const t=d.querySelector('summary').textContent,k=tab+'|'+t.replace(/[0-9]/g,'');
  d.open=k in BUKA?BUKA[k]:semua.length===1||/^(Stok opname|Ubah produk|Penjualan|Rincian|Semua cabang|Daftar pelanggan)/.test(t);
  d.addEventListener('toggle',()=>{BUKA[k]=d.open})});
}
function draw(){
 const adm=S&&S.me.role==='admin',daftar=adm?['Laporan','Mutasi','Pelanggan','Jatah','Produk','Cabang','Akun']:['Kasir','Pelanggan','Produk','Titip','Opname','Mutasi','Laporan','Akun'];
  $('#mb').hidden=!S;lonceng();
 const desa=S&&S.cabang.find(c=>c.id===cab);$('#kat').hidden=!desa;if(desa)$('#kat').href='katalog.html?desa='+slugDesa(desa.nama);
 if(!S){$('#top').innerHTML='';$('#nav').innerHTML='';menu(false);
  $('#app').innerHTML=`<div class="masuk card"><img src="${document.querySelector('header img').src}" alt=""><h3>Masuk</h3><input id="u" placeholder="Username" autocapitalize="off" enterkeyhint="next" onkeydown="if(event.key==='Enter'){event.preventDefault();$('#p').focus()}"><input id="p" type="password" inputmode="numeric" placeholder="PIN" enterkeyhint="go" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur();masuk()}"><button class="p w" onclick="masuk()">Masuk</button>${API?'':'<p>Mode demo. Admin: admin / 123456. SPV: kasir1 / 111111.</p>'}</div>`;return}
 if(!daftar.includes(tab))tab=daftar[0];
 if(cam){cam.stop().catch(()=>{});cam=null}
 $('#top').innerHTML=`${adm?`<select aria-label="Cabang" onchange="cab=this.value;cart=[];draw()">${opt(S.cabang.map(c=>[c.id,c.nama]),cab)}</select>`:'<b>Desa '+nm(cab)+'</b>'}<button onclick="act(load)">Muat ulang</button><button onclick="tab='Akun';cart=[];draw()">Ganti PIN</button><button onclick="logout()">Keluar</button><button id="tunda" onclick="tab='Laporan';draw()" hidden></button>`;
 $('#nav').innerHTML=daftar.map(v=>`<button class="${v===tab?'p':''}" onclick="tab='${v}';cart=[];PF=baru();menu(false);draw();scrollTo(0,0)">${ikon(v)}${v}</button>`).join('');
 $('#app').innerHTML=`<h1>${tab}</h1>`+views[tab]();
 tanda();lipat();
 if(tab!==draw.lalu){draw.lalu=tab;$('#app').animate?.([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],250)}
}
function masuk(){act(async()=>{token=(await call('login',{user:val('u'),pin:val('p')})).token;localStorage.wt=token;aktif();tab='Kasir';cab='';tgl=hari();await load();if(S.me.role==='admin'){tab='Laporan';draw()}})}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
// keluar otomatis setelah 5 menit tanpa aktivitas (diperiksa di HP, tidak membebani server)
const BATAS=5*60*1000,aktif=()=>{localStorage.wa=Date.now()},diam=()=>Date.now()-(+localStorage.wa||0)>BATAS;
function periksaDiam(){if(token&&diam()){logout(true);msg('Keluar otomatis karena 5 menit tidak ada aktivitas')}}
if(token&&diam()){token='';localStorage.removeItem('wt');localStorage.removeItem('wS')}
if(typeof addEventListener==='function'){
 for(const ev of ['pointerdown','keydown','input','scroll'])addEventListener(ev,()=>{if(token){periksaDiam();if(token)aktif()}},true);
 addEventListener('visibilitychange',periksaDiam);
}
if(typeof setInterval==='function')setInterval(periksaDiam,15000);
// buka dari data tersimpan di HP, perbarui di belakang
if(token&&localStorage.wS){S=JSON.parse(localStorage.wS);cab=S.me.cabang}
draw();
if(token){if(S)kirimAntrean().then(()=>call('sync',{tgl})).then(d=>{pakai(d);if(!cart.length&&['Kasir','Laporan'].includes(tab))draw()}).catch(()=>{});else act(load)}
if(typeof setInterval==='function')setInterval(()=>{if(token&&S&&tunda().length)kirimAntrean()},20000);
if(typeof addEventListener==='function')addEventListener('online',()=>{if(token&&S)kirimAntrean()});
