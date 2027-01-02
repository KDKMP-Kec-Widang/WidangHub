// Logika bisnis bersama: dipakai browser (mode demo) dan Apps Script (salin sebagai Core.gs)
var TABLES=['cabang','users','produk','stok','jual','transfer','log','idem','opname','pelanggan','aturan','jatah'];
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
function hari(){return new Date(Date.now()+25200000).toISOString().slice(0,10)} // WIB
function cek(c,m){if(!c)throw new Error(m)}
function seed(){
 var db={};TABLES.forEach(function(t){db[t]=[]});
 db.users.push({id:'admin',pin:'123456',role:'admin',cabang:'',token:''});
 ['Tegalrejo','Contoh B','Contoh C'].forEach(function(n,i){
  var id='C'+(i+1);db.cabang.push({id:id,nama:n});
  db.users.push({id:'kasir'+(i+1),pin:'111111',role:'kasir',cabang:id,token:''});
 });
 [['8990001','Beras Medium','kg:1:13000,sak:25:320000'],['8990002','Minyak Goreng 1L','pcs:1:18000,dus:12:210000'],['8990003','Gula Pasir','ons:1:1800,kg:10:17500'],['8990004','Mi Instan','pcs:1:3500,dus:40:132000']].forEach(function(p,i){
  db.produk.push({id:'P'+(i+1),barcode:p[0],nama:p[1],satuan:satuan(p[2])});
  db.cabang.forEach(function(c){db.stok.push({id:c.id+'|P'+(i+1),qty:200})});
 });
 db.produk.push({id:'LPG',barcode:'',nama:'LPG 3 Kg',satuan:satuan('tabung:1:18000')});
 db.cabang.forEach(function(c){db.stok.push({id:c.id+'|LPG',qty:50})});
 db.aturan.push({id:'LPG',dasar:'KK',per:7,maks:1});
 return db;
}
// "pcs:1:3500,dus:40:132000" => nama:isi:harga
function satuan(s){
 var a=String(s).split(',').map(function(x){var p=x.split(':');return{n:(p[0]||'').trim(),isi:+p[1],harga:+p[2]}});
 a.forEach(function(u){cek(u.n&&u.isi>0&&u.harga>=0,'Format satuan salah. Contoh: pcs:1:3500,dus:40:132000')});
 return a;
}
function find(a,id){return a.filter(function(x){return x.id===id})[0]}
function geser(db,cab,pid,delta,ket,user,pem){
 if(pem)ket+=' (titipan '+find(db.cabang,pem).nama+')';
 var id=cab+'|'+pid+(pem?'|'+pem:''),s=find(db.stok,id);
 if(!s){s={id:id,qty:0};db.stok.push(s)}
 var q=Math.round((s.qty+delta)*1000)/1000;
 cek(q>=0,'Stok '+find(db.produk,pid).nama+' tidak cukup (sisa '+s.qty+')');
 s.qty=q;if(delta>0)s.off=false;db.log.push({waktu:new Date().toISOString(),cabang:cab,pid:pid,delta:delta,sisa:q,ket:ket,user:user,pem:pem||''});
}
function barang(db,items){
 cek(items&&items.length,'Barang masih kosong');
 return items.map(function(i){
  var p=find(db.produk,i.pid);cek(p,'Produk tidak ditemukan');
  var u=p.satuan.filter(function(x){return x.n===i.sat})[0],q=+i.qty;
  cek(u&&q>0,'Jumlah atau satuan salah: '+p.nama);
  return{pid:p.id,nama:p.nama,sat:u.n,isi:u.isi,qty:q,harga:u.harga,pemilik:i.pemilik||''};
 });
}
function hr(t){return Date.parse(t)/864e5}
function tgl_(t){return new Date(t*864e5).toISOString().slice(0,10)}
function pel(db,nik){var p=find(db.pelanggan,nik);return p&&!p.hapus?p:null}
// Jatah dihitung lintas desa; pesan hanya membuka nama desa, bukan data warga
function cekJatah(db,cab,nik,items){
 var butuh={};items.forEach(function(i){if(db.aturan.some(function(a){return a.id===i.pid&&a.per>0}))butuh[i.pid]=(butuh[i.pid]||0)+i.qty*i.isi});
 var ids=Object.keys(butuh);if(!ids.length)return[];
 var c=pel(db,nik);cek(c,'DITOLAK: scan kartu member atau isi NIK yang terdaftar');
 return ids.map(function(pid){
  var a=find(db.aturan,pid),p=find(db.produk,pid),pakai=0,akhir=null,q=butuh[pid];
  db.jatah.forEach(function(x){
   if(x.batal||x.pid!==pid||!(x.nik===nik||(a.dasar==='KK'&&x.kk===c.kk))||Math.abs(hr(x.tgl)-hr(hari()))>=a.per)return;
   pakai+=x.qty;if(!akhir||x.tgl>akhir.tgl)akhir=x;
  });
  if(akhir&&pakai+q>a.maks)cek(false,'DITOLAK: '+(a.dasar==='KK'?'KK':'NIK')+' ini sudah memakai jatah '+p.nama+' pada '+akhir.tgl+' di desa '+find(db.cabang,akhir.cabang).nama+'. Boleh beli lagi mulai '+tgl_(hr(akhir.tgl)+a.per));
  cek(c.cabang===cab,'DITOLAK: NIK terdaftar di desa '+(find(db.cabang,c.cabang)||{}).nama+', belanja subsidi di gerai desa sendiri');
  cek(pakai+q<=a.maks,'DITOLAK: melebihi jatah '+p.nama+' (maks '+a.maks+')');
  return{pid:pid,qty:q,kk:c.kk,nama:c.nama};
 });
}
function slugDesa(n){return String(n).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
// Data publik: hanya info gerai dan produk. Tidak memuat warga, penjualan, atau akun.
function katalogPublik(db,slug){
 var daftar=db.cabang.map(function(c){return{nama:c.nama,slug:slugDesa(c.nama)}});
 var c=db.cabang.filter(function(x){return slugDesa(x.nama)===slug})[0];
 if(!c)return{daftar:daftar};
 var jml={};db.stok.forEach(function(s){var p=s.id.split('|');if(p[0]===c.id&&!s.off)jml[p[1]]=(jml[p[1]]||0)+s.qty});
 return{desa:c.nama,info:{wa:c.wa||'',alamat:c.alamat||'',jam:c.jam||'',pengumuman:c.pengumuman||''},
  produk:db.produk.filter(function(p){return p.id in jml}).map(function(p){return{nama:p.nama,jenis:p.jenis||'retail',syarat:p.syarat||'',foto:p.foto||'',satuan:p.satuan,stok:Math.round(jml[p.id]*1000)/1000}})};
}
// Kode produk = kunci utama. Kosong = dibuat otomatis (SUB001, RTL001, ...)
function bersihKode(k){return String(k||'').toUpperCase().replace(/[^A-Z0-9_-]/g,'')}
function kodeBaru(db,jenis){var a=jenis==='subsidi'?'SUB':'RTL',n=1,k;do{k=a+('00'+n++).slice(-3)}while(find(db.produk,k));return k}
function handle(db,r){
 TABLES.forEach(function(t){if(!(t in db))db[t]=[]}); // 'in' tidak memicu pembacaan tab
 if(r.action==='login'){
  var l=find(db.users,String(r.user).trim().toLowerCase());
  if(l&&l.kunci>Date.now())return{gagal:'Terlalu banyak percobaan. Coba lagi 15 menit lagi.'};
  if(!l||String(l.pin)!==String(r.pin)){if(l){l.salah=(l.salah||0)+1;if(l.salah>=5){l.salah=0;l.kunci=Date.now()+900000}}return{gagal:'Username atau PIN salah'}}
  l.salah=0;var t=uid()+uid();l.tokens=(l.tokens||[]).slice(-1).concat(t);return{token:t};
 }
 var me=db.users.filter(function(u){return r.token&&(u.tokens||[]).indexOf(r.token)>=0})[0];
 cek(me,'SESI: silakan masuk lagi');
 var admin=me.role==='admin',d=r.data||{};
 function akses(c){cek(find(db.cabang,c)&&me.cabang===c,'Hanya SPV cabang ini yang bisa melakukannya')}
 if(r.action==='sync'){
  var ok=function(c){return admin||c===me.cabang},setor={};
  db.jual.forEach(function(j){if(!j.batal)j.items.forEach(function(i){
   if(!i.pemilik||!(ok(j.cabang)||ok(i.pemilik)))return;
   var k=j.tgl+'|'+j.cabang+'|'+i.pemilik;setor[k]=(setor[k]||0)+i.qty*i.harga;
  })});
  return{aturan:db.aturan.filter(function(a){return a.per>0}),me:{id:me.id,role:me.role,cabang:me.cabang},cabang:db.cabang,produk:db.produk,
   stok:db.stok.filter(function(s){var p=s.id.split('|');return ok(p[0])||(p[2]&&ok(p[2]))}),
   setor:Object.keys(setor).sort().reverse().slice(0,admin?500:60).map(function(k){var p=k.split('|');return{tgl:p[0],di:p[1],milik:p[2],total:Math.round(setor[k])}}),
   jual:db.jual.filter(function(j){return ok(j.cabang)&&(j.tgl===hari()||j.tgl===d.tgl)}),
   transfer:db.transfer.filter(function(t){return ok(t.dari)||(t.status!=='DRAFT'&&ok(t.ke))}).slice(admin?-300:-50),
   opname:db.opname.filter(function(o){return ok(o.cabang)}).slice(admin?-200:-20),
   akun:admin?db.users.map(function(u){return{id:u.id,cabang:u.cabang}}):[]};
 }
 if(r.action==='mutasi'){
  var c=d.cabang;cek(admin||c===me.cabang,'Tidak punya akses ke cabang ini');
  var semua=db.log.filter(function(x){
   var t=new Date(Date.parse(x.waktu)+25200000).toISOString().slice(0,10);
   return(x.cabang===c||x.pem===c)&&(!d.pid||x.pid===d.pid)&&(!d.dari||t>=d.dari)&&(!d.sampai||t<=d.sampai);
  });
  var milik=semua.filter(function(x){return x.cabang===c&&!x.pem}),ringkas=null;
  if(d.pid&&milik.length){
   var jml=function(f){return Math.round(milik.reduce(function(a,x){return a+(f(x.delta)?Math.abs(x.delta):0)},0)*1000)/1000};
   ringkas={awal:Math.round((milik[0].sisa-milik[0].delta)*1000)/1000,masuk:jml(function(v){return v>0}),keluar:jml(function(v){return v<0}),akhir:milik[milik.length-1].sisa};
  }
  return{total:semua.length,ringkas:ringkas,baris:semua.reverse().slice(0,d.batas||100)};
 }
 var punya=function(x){return !x.hapus&&(admin||x.cabang===me.cabang)};
 if(r.action==='cek'){
  akses(d.cabang);var h=cekJatah(db,d.cabang,d.nik,barang(db,d.items));
  return{pesan:h.length?'OK: boleh membeli. '+h[0].nama:'Tidak ada barang berjatah'};
 }
 if(r.action==='cari'){
  var q=String(d.q||'').toLowerCase(),a=db.pelanggan.filter(function(x){return punya(x)&&(!q||(x.nama+' '+x.id+' '+x.kk).toLowerCase().indexOf(q)>=0)});
  var semua=a.slice().reverse(),per=d.per===undefined?50:+d.per,mulai=per?((+d.hal||1)-1)*per:0;
  return{total:a.length,baris:semua.slice(mulai,mulai+(per||2000))};
 }
 if(r.action==='subsidi'){
  var cb=admin?String(d.cabang||''):me.cabang,bln=/^\d{4}-\d\d$/.test(d.bulan)?d.bulan:hari().slice(0,7),hariBln=new Date(+bln.slice(0,4),+bln.slice(5),0).getDate();
  var pm={},nota={};db.pelanggan.forEach(function(x){pm[x.id]=x});db.jual.forEach(function(j){nota[j.id]=j});
  var desa=function(id){return(find(db.cabang,id)||{}).nama||''};
  var dusun=function(x){var t=String((x||{}).alamat||'').toUpperCase().replace(/\bDUSUN\b|\bDSN\b\.?/g,'DSN').replace(/\s+/g,' ').trim()||'(tanpa alamat)';return cb||!x?t:t+', '+desa(x.cabang)};
  var warga=db.pelanggan.filter(function(x){return!x.hapus&&(!cb||x.cabang===cb)});
  var data=db.jatah.filter(function(x){return!x.batal&&x.tgl.slice(0,7)===bln&&(!cb||x.cabang===cb)});
  var ids=db.aturan.filter(function(a){return a.per>0}).map(function(a){return a.id});
  data.forEach(function(x){if(ids.indexOf(x.pid)<0)ids.push(x.pid)});
  return{bulan:bln,desa:cb?desa(cb):'Semua desa',produk:ids.map(function(pid){
   var p=find(db.produk,pid)||{nama:pid,satuan:[{n:''}]},per={},kk={},nik={},harian=[],nilai=0,qty=0;for(var i=0;i<hariBln;i++)harian.push(0);
   var dsn=function(k){return per[k]||(per[k]={nama:k,qty:0,kk:{},terdaftar:{}})};
   warga.forEach(function(x){dsn(dusun(x)).terdaftar[x.kk]=1});
   var baris=data.filter(function(x){return x.pid===pid}).map(function(x){
    var c=pm[x.nik]&&!pm[x.nik].hapus?pm[x.nik]:null,k=dusun(c),g=dsn(k);
    qty+=x.qty;kk[x.kk]=1;nik[x.nik]=1;harian[+x.tgl.slice(8)-1]+=x.qty;g.qty+=x.qty;g.kk[x.kk]=1;
    var n=nota[x.nota],rpx=0;if(n)n.items.forEach(function(i){if(i.pid===pid)rpx+=i.qty*i.harga});nilai+=rpx;
    return{tgl:x.tgl,nik:x.nik,nama:c?c.nama:'(data dihapus)',dusun:k,rt:c?c.rt:'',rw:c?c.rw:'',qty:x.qty,desa:desa(x.cabang),kk:x.kk,nilai:rpx};
   }).sort(function(a,b){return a.tgl<b.tgl?-1:1});
   var semuaKK={};warga.forEach(function(x){semuaKK[x.kk]=1});
   var stok=0;db.stok.forEach(function(s){var a=s.id.split('|');if(a[1]===pid&&(!cb||a[0]===cb))stok+=s.qty});
   var sisa={};warga.forEach(function(x){if(!kk[x.kk]){var b=sisa[x.kk]||(sisa[x.kk]={kk:x.kk,anggota:[],dusun:dusun(x),rt:x.rt,rw:x.rw});b.anggota.push(x.nama)}});
   return{listBelum:Object.keys(sisa).map(function(k){return sisa[k]}),stokDesa:db.cabang.filter(function(g){return!cb||g.id===cb}).map(function(g){var s=find(db.stok,g.id+'|'+pid);return{desa:g.nama,qty:s?s.qty:0}}),
    nama:p.nama,satuan:p.satuan[0].n,qty:qty,transaksi:baris.length,penerima:Object.keys(nik).length,kk:Object.keys(kk).length,
    kkTerdaftar:Object.keys(semuaKK).length,belum:Object.keys(semuaKK).filter(function(k){return!kk[k]}).length,nilai:Math.round(nilai),stok:stok,harian:harian,baris:baris,
    dusun:Object.keys(per).map(function(k){var g=per[k];return{nama:k,qty:g.qty,kk:Object.keys(g.kk).length,terdaftar:Object.keys(g.terdaftar).length}}).sort(function(a,b){return b.qty-a.qty})};
  })};
 }
 if(r.action==='ekspor'){
  var ps=db.pelanggan.filter(punya);
  if(d.jenis==='pelanggan')return[['NIK','No KK','Nama','Alamat','RT','RW','Desa']].concat(ps.map(function(x){return[x.id,x.kk,x.nama,x.alamat,x.rt,x.rw,find(db.cabang,x.cabang).nama]}));
  return[['Tanggal','Produk','NIK','Jumlah','Desa pembelian']].concat(db.jatah.filter(function(x){return !x.batal&&ps.some(function(p){return p.id===x.nik})}).map(function(x){return[x.tgl,find(db.produk,x.pid).nama,x.nik,x.qty,find(db.cabang,x.cabang).nama]}));
 }
 cek(r.client_tx_id,'client_tx_id wajib');
 var lama=find(db.idem,r.client_tx_id);if(lama)return lama.res;
 var res={},now=new Date().toISOString();
 if(r.action==='cabang'){
  cek(admin,'Khusus admin');
  var user=String(d.user).trim().toLowerCase();
  cek(d.nama&&user&&String(d.pin).length>=6,'Isi nama, username, dan PIN minimal 6 digit');
  cek(!find(db.users,user),'Username sudah dipakai');
  cek(!db.cabang.some(function(x){return x.nama.toLowerCase()===String(d.nama).trim().toLowerCase()}),'Desa sudah ada');
  var cid='C'+(db.cabang.length+1);db.cabang.push({id:cid,nama:d.nama});
  db.users.push({id:user,pin:String(d.pin),role:'kasir',cabang:cid,token:''});
  }else if(r.action==='akun'){
  cek(admin,'Khusus admin');
  var nu=String(d.user).trim().toLowerCase(),ada=find(db.users,nu);
  cek(nu&&String(d.pin).length>=6,'Isi username dan PIN minimal 6 digit');
  if(ada){cek(ada.id===me.id||ada.cabang===d.cabang,'Username sudah dipakai');ada.pin=String(d.pin);ada.tokens=[];ada.salah=0;ada.kunci=0}
  else{cek(find(db.cabang,d.cabang),'Pilih cabang');db.users.push({id:nu,pin:String(d.pin),role:'kasir',cabang:d.cabang,tokens:[]})}
 }else if(r.action==='produk'){
  if(!admin)akses(d.cabang);
  var nama=String(d.nama||'').trim(),code=String(d.barcode||'').trim(),sat=satuan(d.satuan);cek(nama,'Nama produk wajib');
  var info={kode:d.kode||'',barcode:code,nama:nama,jenis:d.jenis||'retail',syarat:d.syarat||'',foto:d.foto||''};
  cek(sat.length<=3,'Maksimal 3 satuan per produk');
  var kd=bersihKode(d.kode),p=d.id?find(db.produk,d.id):(kd&&find(db.produk,kd))||db.produk.filter(function(x){return code?x.barcode===code:x.nama.toLowerCase()===nama.toLowerCase()})[0];
  cek(!p||d.id||!kd||p.id!==kd||p.nama.toLowerCase()===nama.toLowerCase(),'Kode '+kd+' sudah dipakai '+(p&&p.nama));
  if(!p){cek(!d.id,'Produk tidak ditemukan');var nid=kd||kodeBaru(db,info.jenis);p={id:nid,satuan:sat};for(var k in info)p[k]=info[k];p.kode=nid;db.produk.push(p)}
  else if(admin){
   var dasar=function(a){return a.filter(function(u){return u.isi===1}).map(function(u){return u.n})[0]};
   cek(dasar(p.satuan)===dasar(sat),'Satuan dasar tidak boleh diganti');for(var k2 in info)if(k2!=='kode')p[k2]=info[k2];p.satuan=sat;
  }
  if(!admin){
   var s=find(db.stok,d.cabang+'|'+p.id);
   if(!s){s={id:d.cabang+'|'+p.id,qty:0};db.stok.push(s)}
   s.off=false;
   if(d.min!==undefined){if(d.min===''){delete s.min}else{cek(+d.min>=0,'Batas minimum tidak boleh minus');s.min=+d.min}}
   ['rak','sisi','lokGudang','exp'].forEach(function(f){if(d[f]!==undefined)s[f]=String(d[f]).trim()});
   if(d.stok!==''){cek(+d.stok>=0,'Stok tidak boleh minus');geser(db,d.cabang,p.id,+d.stok-s.qty,'Atur stok',me.id)}
  }
 }else if(r.action==='gantiPin'){
  cek(String(d.lama)===String(me.pin),'PIN lama salah');
  cek(/^\d{6,}$/.test(d.baru),'PIN baru minimal 6 angka');
  me.pin=String(d.baru);me.tokens=[r.token];
 }else if(r.action==='info'){
  var ic=find(db.cabang,d.cabang);cek(ic&&(admin||me.cabang===ic.id),'Tidak punya akses ke desa ini');
  ['wa','alamat','jam','pengumuman'].forEach(function(f){ic[f]=String(d[f]||'').trim().slice(0,300)});
 }else if(r.action==='topup'){
  akses(d.cabang);var ts=find(db.stok,d.cabang+'|'+d.pid),tq=+d.jumlah;cek(ts&&!ts.off,'Produk tidak ditemukan');cek(tq>0,'Jumlah tambahan harus lebih dari 0');
  if(d.exp)ts.exp=(ts.qty>0&&ts.exp&&ts.exp<d.exp)?ts.exp:String(d.exp); // simpan tanggal terdekat
  geser(db,d.cabang,d.pid,tq,'Top up stok',me.id);
 }else if(r.action==='lokasi'){
  akses(d.cabang);var ls=find(db.stok,d.cabang+'|'+d.pid);cek(ls,'Produk tidak ditemukan');
  ls.rak=String(d.rak||'');ls.sisi=String(d.sisi||'');ls.lokGudang=String(d.lokGudang||'');
 }else if(r.action==='hapusStok'){
  akses(d.cabang);var hs=find(db.stok,d.cabang+'|'+d.pid);cek(hs,'Produk tidak ditemukan');
  if(hs.qty)geser(db,d.cabang,d.pid,-hs.qty,'Hapus dari daftar',me.id);hs.off=true;
 }else if(r.action==='jual'){
  akses(d.cabang);
  var jid=/^N[A-Z0-9]{8,30}$/.test(d.id)?d.id:'N'+uid().toUpperCase(),sudah=find(db.jual,jid);
  if(sudah){cek(sudah.cabang===d.cabang,'Nomor nota bentrok');return sudah}
  var wk=Date.parse(d.waktu);if(wk>Date.now()-7*864e5&&wk<Date.now()+6e5)now=new Date(wk).toISOString();
  var items=barang(db,d.items),total=Math.round(items.reduce(function(a,i){return a+i.qty*i.harga},0));
  var bayar=d.metode==='Tunai'?+d.bayar:total;cek(bayar>=total,'Uang dibayar kurang');
  var j={id:jid,waktu:now,tgl:new Date(Date.parse(now)+25200000).toISOString().slice(0,10),cabang:d.cabang,user:me.id,items:items,total:total,metode:d.metode,bayar:bayar,batal:false};
  cekJatah(db,d.cabang,d.nik,items).forEach(function(h){db.jatah.push({id:uid(),tgl:hari(),pid:h.pid,nik:d.nik,kk:h.kk,qty:h.qty,cabang:d.cabang,nota:j.id,batal:false})});
  items.forEach(function(i){geser(db,d.cabang,i.pid,-i.qty*i.isi,'Jual '+j.id,me.id,i.pemilik)});
  db.jual.push(j);res=j;
 }else if(r.action==='batal'){
  var n=find(db.jual,d.id);cek(n&&!n.batal,'Nota tidak bisa dibatalkan');akses(n.cabang);
  n.batal=true;db.jatah.forEach(function(x){if(x.nota===n.id)x.batal=true});n.items.forEach(function(i){geser(db,n.cabang,i.pid,i.qty*i.isi,'Batal '+n.id,me.id,i.pemilik)});
 }else if(r.action==='draft'){
  akses(d.dari);cek(find(db.cabang,d.ke)&&d.ke!==d.dari,'Pilih cabang tujuan lain');
  db.transfer.push({id:'TR'+uid().toUpperCase(),waktu:now,dari:d.dari,ke:d.ke,status:'DRAFT',items:barang(db,d.items.map(function(i){return{pid:i.pid,sat:i.sat,qty:i.qty}})),catatan:''});
 }else if(r.action==='kirim'){
  var t=find(db.transfer,d.id);cek(t&&t.status==='DRAFT','Status sudah berubah, muat ulang');akses(t.dari);
  t.items.forEach(function(i){geser(db,t.dari,i.pid,-i.qty*i.isi,'Kirim '+t.id,me.id)});
  t.status='IN_TRANSIT';t.dikirim=now;
 }else if(r.action==='terima'){
  var m=find(db.transfer,d.id);cek(m&&m.status==='IN_TRANSIT','Status sudah berubah, muat ulang');akses(m.ke);
  m.items.forEach(function(i,k){
   var q=+d.qty[k];cek(q>=0&&q<=i.qty,'Jumlah diterima harus 0 sampai jumlah kirim');
   i.terima=q;i.selisih=Math.round((i.qty-q)*1000)/1000;
   if(q)geser(db,m.ke,i.pid,q*i.isi,'Titipan masuk '+m.id,me.id,m.dari);
  });
  cek(d.catatan||m.items.every(function(i){return !i.selisih}),'Isi catatan karena ada selisih');
  m.status='RECEIVED';m.diterima=now;m.catatan=d.catatan||'';
 }else if(r.action==='simpanPel'){
  var cab=admin?d.cabang:me.cabang;cek(find(db.cabang,cab),'Pilih desa dulu');
  var baru=0,ubah=0,lewat=0;cek(d.rows&&d.rows.length&&d.rows.length<=2000,'Isi 1 sampai 2000 data');
  d.rows.forEach(function(x){
   var nik=String(x.nik),old=find(db.pelanggan,nik),err='';
   if(!/^\d{16}$/.test(nik)||!/^\d{16}$/.test(x.kk)||!String(x.nama||'').trim())err='NIK dan No KK harus 16 digit, nama wajib diisi';
   else if(old&&!old.hapus&&old.cabang!==cab)err='NIK '+nik+' sudah terdaftar di desa '+find(db.cabang,old.cabang).nama;
   else if(old&&!old.hapus&&d.impor)err='dobel';
   if(err){cek(d.impor,err);lewat++;return}
   var v={id:nik,kk:String(x.kk),nama:String(x.nama).trim(),alamat:x.alamat||'',rt:x.rt||'',rw:x.rw||'',cabang:cab};
   if(old){db.pelanggan[db.pelanggan.indexOf(old)]=v;ubah++}else{db.pelanggan.push(v);baru++}
  });
  res={baru:baru,ubah:ubah,lewat:lewat};
 }else if(r.action==='hapusPel'){
  var hp=pel(db,d.nik);cek(hp&&punya(hp),'Data tidak ditemukan');
  db.pelanggan[db.pelanggan.indexOf(hp)]={id:hp.id,hapus:true};
 }else if(r.action==='aturan'){
  cek(admin,'Khusus admin');var nm=String(d.nama||'').trim();cek(nm,'Nama produk wajib');
  var pr=db.produk.filter(function(x){return x.nama.toLowerCase()===nm.toLowerCase()})[0];
  if(!pr){var nk=kodeBaru(db,'subsidi');pr={id:nk,kode:nk,barcode:'',nama:nm,jenis:'subsidi',satuan:satuan(d.satuan)};db.produk.push(pr)}
  var at=find(db.aturan,pr.id);if(!at){at={id:pr.id};db.aturan.push(at)}
  cek(+d.per>=0&&+d.maks>=1,'Periode dan maksimal tidak valid');at.dasar=d.dasar;at.per=+d.per;at.maks=+d.maks;
 }else if(r.action==='imporJatah'){
  cek(admin,'Khusus admin');var masuk=0,skip=0;
  d.rows.forEach(function(x){
   var p=db.produk.filter(function(y){return y.nama.toLowerCase()===String(x.prod).toLowerCase()&&find(db.aturan,y.id)})[0],cu=pel(db,x.nik);
   var tg=String(x.tgl).replace(/^(\d\d)\/(\d\d)\/(\d{4})$/,'$3-$2-$1'),id=[tg,p&&p.id,x.nik,x.qty].join('_');
   if(!p||!cu||!/^\d{4}-\d\d-\d\d$/.test(tg)||!(+x.qty>0)||find(db.jatah,id)){skip++;return}
   db.jatah.push({id:id,tgl:tg,pid:p.id,nik:x.nik,kk:cu.kk,qty:+x.qty,cabang:cu.cabang,nota:'impor',batal:false});masuk++;
  });
  res={baru:masuk,ubah:0,lewat:skip};
 }else if(r.action==='tarik'){
  var q=+d.qty;akses(me.cabang);cek(d.di!==me.cabang&&find(db.cabang,d.di)&&find(db.produk,d.pid)&&q>0,'Jumlah tarik tidak valid');
  geser(db,d.di,d.pid,-q,'Ditarik pemilik',me.id,me.cabang);geser(db,me.cabang,d.pid,q,'Tarik titipan',me.id);
 }else if(r.action==='opname'){
  akses(d.cabang);cek(d.items&&d.items.length,'Belum ada barang yang dihitung');
  cek(d.items.length<=200,'Maksimal 200 barang per pengajuan');
  var hit=d.items.map(function(i){
   var p=find(db.produk,i.pid),s=find(db.stok,d.cabang+'|'+i.pid),a=+i.display,g=+i.gudang;
   cek(p&&s&&a>=0&&g>=0,'Hitungan tidak valid');
    return{pid:p.id,nama:p.nama,sat:(p.satuan.filter(function(u){return u.isi===1})[0]||{n:'satuan dasar'}).n,display:a,gudang:g,sistem:s.qty,selisih:Math.round((a+g-s.qty)*1000)/1000};
  });
  cek(d.catatan||hit.every(function(i){return !i.selisih}),'Ada selisih, isi catatan penyebabnya');
  var oid='SO'+uid().toUpperCase();
  hit.forEach(function(i){
   if(i.selisih)geser(db,d.cabang,i.pid,i.selisih,'Opname '+oid,me.id);
   var s=find(db.stok,d.cabang+'|'+i.pid);s.display=i.display;s.gudang=i.gudang;s.dihitung=now;
  });
  db.opname.push({id:oid,waktu:now,cabang:d.cabang,user:me.id,items:hit,catatan:d.catatan||''});
 }else cek(false,'Aksi tidak dikenal');
 db.idem.push({id:r.client_tx_id,res:res});return res;
}
