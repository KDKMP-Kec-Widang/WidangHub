// Diambil dari aplikasi Rationing: pembaca foto KK dan barcode kartu member
var KKI='',GS={on:false};
(function(){
var $=function(i){return document.getElementById(i)};
var P128="212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232".split(' ');
function barcode(nik){
 var v=[105],i;for(i=0;i<16;i+=2)v.push(+nik.substr(i,2));
 var sum=105;for(i=1;i<v.length;i++)sum+=i*v[i];v.push(sum%103);
 var pat=v.map(function(x){return P128[x]}).join('')+'2331112',x=10,r='',dark=true;
 for(i=0;i<pat.length;i++){var w=+pat[i];if(dark)r+='<rect x="'+x+'" width="'+w+'" height="1"/>';x+=w;dark=!dark}
 return '<svg viewBox="0 0 '+(x+10)+' 1" preserveAspectRatio="none" fill="#000" shape-rendering="crispEdges" role="img" aria-label="Barcode NIK">'+r+'</svg>';
}
var KKH={NAMA:1,LENGKAP:1,NIK:1,JENIS:1,KELAMIN:1,TEMPAT:1,LAHIR:1,TANGGAL:1,AGAMA:1,PENDIDIKAN:1,PEKERJAAN:1,GOLONGAN:1,DARAH:1,STATUS:1,PERKAWINAN:1,HUBUNGAN:1,KELUARGA:1,KEWARGANEGARAAN:1,DOKUMEN:1,IMIGRASI:1,ORANG:1,TUA:1,AYAH:1,IBU:1,KEPALA:1,KARTU:1,DESA:1,KELURAHAN:1,KECAMATAN:1,KABUPATEN:1,KOTA:1,PROVINSI:1,KODE:1,POS:1,ALAMAT:1,NO:1,JENIS:1,PEKERJAAN:1};
function kkCands(line){
 var out=[],re=/[0-9OoQDIil|SsBZz]{14,30}/g,m;
 line=line.replace(/\b(\d{4})[ \-.](\d{4})[ \-.](\d{4})[ \-.](\d{4})\b/g,'$1$2$3$4');
 while((m=re.exec(line))){var tok=m[0],dg=(tok.match(/\d/g)||[]).length;if(dg<12)continue;
  var v=tok.replace(/[OoQD]/g,'0').replace(/[Iil|]/g,'1').replace(/[Ss]/g,'5').replace(/B/g,'8').replace(/[Zz]/g,'2'),cut=false;
  if(v.length>16&&/^[Iil|]/.test(tok))v=v.slice(1);
  else if(v.length===17&&v[0]==='1'&&+v.slice(1,3)>=11)v=v.slice(1);
  if(v.length>16){v=v.slice(0,16);cut=true}
  out.push({v:v,i:m.index,e:m.index+tok.length,cut:cut})}
 return out}
function kkName(s){s=String(s||'').replace(/[|_\[\]{}()<>~`^*=+\\\/:;,"]/g,' ').replace(/[0-9]/g,' ').replace(/[^A-Za-z' .\-]/g,' ');
 s=s.replace(/\s+/g,' ').trim().toUpperCase();var w=s.split(' ').filter(Boolean);if(!w.length)return '';
 var hd=w.filter(function(x){return KKH[x.replace(/[^A-Z]/g,'')]}).length;if(hd>=Math.ceil(w.length/2))return '';
 if(s.replace(/[^A-Z]/g,'').length<3)return '';return s}
var KKNO=/\b(LAKI|PEREMPUAN|ISLAM|KRISTEN|KATOLIK|HINDU|BUDHA|SLTA|SLTP|SEDERAJAT|SD|KARYAWAN|SWASTA|PELAJAR|MAHASISWA|MENGURUS|RUMAH|TANGGA|WNI|ISTERI|ISTRI|ANAK|KEPALA|KELUARGA|NAMA|LENGKAP|JENIS|KELAMIN|TEMPAT|TANGGAL|LAHIR|AGAMA|PENDIDIKAN|PEKERJAAN|NIK|PROVINSI|KABUPATEN|KECAMATAN|DESA|KELURAHAN|ALAMAT)\b/;
function kkRules(text,p){
 var L=String(text||'').split('\n').map(function(l){return l.trim()}).filter(Boolean),n=p.members.length;
 p.members.forEach(function(m){if(KKNO.test(m.nama))m.nama=''});
 // Nama: blok baris berurutan sebanyak jumlah NIK, setelah judul "Nama Lengkap"
 if(n&&p.members.some(function(m){return !m.nama})){
  var st=L.findIndex(function(l){return /nama\s*lengkap/i.test(l)}),blk=[];
  for(var i=st+1;st>=0&&i<L.length&&blk.length<n;i++){
   var t=L[i].replace(/^\d{1,2}[.\s|]+/,''),nm=/\d|:/.test(t)?'':kkName(t);
   if(nm&&!KKNO.test(nm))blk.push(nm);else if(blk.length&&!/^[\d\s().|-]*$/.test(t))blk=[]}
  if(blk.length===n)p.members.forEach(function(m,i){m.nama=blk[i]})}
 var d=String(text).match(/\bD[S5]N\b[^\n]*/i);
 if(d)p.alamat=d[0].replace(/^D5N/i,'DSN').replace(/\s{4,}.*$/,'').replace(/\s*\b(k[ec]{1,2}ama\w*|kec\b|kabupa\w*|provin\w*|kode\s*pos|RT\b).*$/i,'').trim().toUpperCase();
 if(!p.alamat){var a=L.map(function(l){return l.replace(/^(alamat)?\s*:?\s*/i,'')}).find(function(l){return /^(JL|JLN|JALAN|DSN|DUSUN|KP|KAMPUNG|PERUM|GG|LINGK)\b/i.test(l)});
  if(a)p.alamat=a.replace(/\s*\b(kecamatan|kabupaten|provinsi|kode\s*pos|RT\b).*$/i,'').trim().toUpperCase()}
 if(!p.rt){var r=String(text).match(/(?:^|[^\d\/-])(\d{3})\s*\/\s*(\d{3})(?![\d\/-])/);if(r){p.rt=r[1];p.rw=r[2]}}
 return p}
function parseKK(text){return kkRules(text,parseKK0(text))}
function parseKK0(text){
 var lines=String(text||'').replace(/\r/g,'').split('\n').map(function(l){return l.trim()}).filter(function(l){return l!==''});
 var hi=-1,i;for(i=0;i<lines.length;i++){if(/nama\s*lengkap/i.test(lines[i])||(/\bNIK\b/.test(lines[i])&&/jenis|kelamin|lahir/i.test(lines[i]))){hi=i;break}}
 var top=hi>=0?lines.slice(0,hi):lines.slice(0,Math.min(lines.length,12)),res={kk:'',alamat:'',rt:'',rw:'',members:[],notes:[]};
 var kkLine=-1;
 for(i=0;i<top.length;i++){var c=kkCands(top[i]);if(c.length&&(/\bno\b/i.test(top[i])||kkLine<0)){if(kkLine<0||/\bno\b/i.test(top[i])){res.kk=c[0].v;kkLine=i;if(/\bno\b/i.test(top[i]))break}}}
 var pad=function(x){return x?('000'+x).slice(-3):''};
 top.forEach(function(l){
  if(!res.alamat&&/^\W*alamat\b/i.test(l)){var v=l.replace(/^\W*alamat\s*\W{0,3}\s*/i,'').replace(/\s{4,}.*$/,'').replace(/\s*\b(k[ec]{1,2}ama\w*|kec\b|kabupa\w*|provin\w*|kode\s*pos|RT\b).*$/i,'').replace(/[:;»|_]+$/,'').trim().toUpperCase();res.alamat=v}
  if(!res.rt){var D='([0-9OoDIl|]{1,3})',m=l.match(new RegExp('R[TI1]\\s*[\\/\\\\.Il|1]?\\s*RW[^0-9OoD]{0,40}'+D+'\\s*[\\/\\\\|,. -]{1,4}\\s*'+D,'i'));
   if(m){var f=function(x){return pad(x.replace(/[OoD]/g,'0').replace(/[Il|]/g,'1'))};res.rt=f(m[1]);res.rw=f(m[2])}}});
 var body=hi>=0?lines.slice(hi+1):lines,seen={};
 var prev=[];
 body.forEach(function(l,idx){var c=kkCands(l);
  c.forEach(function(x){if(x.v===res.kk||seen[x.v])return;seen[x.v]=1;
   var nm=kkName(l.slice(0,x.i).replace(/^\s*\d{1,2}[\s.\-|)]+/,''));
   if(!nm){for(var k=idx-1;k>=Math.max(0,idx-2)&&!nm;k--){if(!kkCands(body[k]).length)nm=kkName(body[k].replace(/^\s*\d{1,2}[\s.\-|)]+/,''))}}
   res.members.push({nik:x.v,nama:nm,cut:x.cut})})});

 var solo=body.filter(function(l){return kkCands(l).length&&/^[\s\d|.\-]*$/.test(l.replace(/[OoQDIil|SsBZz]/g,function(c){return '0'}))}).length;
 if(res.members.length>=2&&solo>=2&&solo>=res.members.length/2)res.members.forEach(function(m){m.nama=''});
 var miss=res.members.filter(function(m){return !m.nama});
 if(miss.length&&hi>=0){var VAL={'LAKI-LAKI':1,'LAKI LAKI':1,'PEREMPUAN':1,'ISLAM':1,'KRISTEN':1,'KATOLIK':1,'HINDU':1,'BUDHA':1,'BUDDHA':1,'KONGHUCU':1,'KAWIN':1,'BELUM KAWIN':1,'CERAI HIDUP':1,'CERAI MATI':1,'KEPALA KELUARGA':1,'ISTRI':1,'ANAK':1,'MENANTU':1,'CUCU':1,'WNI':1,'WNA':1,'PELAJAR/MAHASISWA':1,'WIRASWASTA':1,'PETANI/PEKEBUN':1};
  var firstN=-1;for(i=hi+1;i<lines.length;i++){if(kkCands(lines[i]).length){firstN=i;break}}
  var pool=lines.slice(hi+1,firstN>=0?firstN:lines.length),cand=[];
  pool.forEach(function(l){var nm=kkName(l.replace(/^\s*\d{1,2}[\s.\-|)]+/,''));if(nm&&!VAL[nm]&&!/^\d+$/.test(l))cand.push(nm)});
  var k=0;res.members.forEach(function(m){if(!m.nama&&k<cand.length)m.nama=cand[k++]})}
 if(!res.kk)res.notes.push('No KK tidak terbaca');
 if(!res.members.length)res.notes.push('Tidak ada NIK anggota yang terbaca');
 var bad=res.members.filter(function(m){return m.nik.length!==16||m.cut}).length;if(bad)res.notes.push(bad+' NIK perlu diperiksa');
 var nn=res.members.filter(function(m){return !m.nama}).length;if(nn)res.notes.push(nn+' nama belum terbaca');
 return res}

/* ===== Scan KK (OCR di perangkat) ===== */
function ocrLoad(){return new Promise(function(res,rej){if(window.Tesseract)return res();var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=res;s.onerror=function(){rej(new Error('Mesin pembaca gagal diunduh. Periksa internet (hanya dibutuhkan saat pertama kali).'))};document.head.appendChild(s)})}
function kkQual(cv){var w=Math.min(800,cv.width),h=Math.max(2,Math.round(cv.height*w/cv.width)),t=document.createElement('canvas');t.width=w;t.height=h;var x=t.getContext('2d');x.drawImage(cv,0,0,w,h);
 var d=x.getImageData(0,0,w,h).data,n=w*h,g=new Float32Array(n),i,sum=0,hist=new Uint32Array(256);
 for(i=0;i<n;i++){var v=0.299*d[i*4]+0.587*d[i*4+1]+0.114*d[i*4+2];g[i]=v;sum+=v;hist[v|0]++}
 var c=0,lo=0,hi=255;for(i=0;i<256;i++){c+=hist[i];if(c>=n*0.02){lo=i;break}}c=0;for(i=255;i>=0;i--){c+=hist[i];if(c>=n*0.02){hi=i;break}}
 var s=0,s2=0,k=0,y,xx;for(y=1;y<h-1;y++)for(xx=1;xx<w-1;xx++){var p=y*w+xx,l=4*g[p]-g[p-1]-g[p+1]-g[p-w]-g[p+w];s+=l;s2+=l*l;k++}
 return{lap:s2/k-(s/k)*(s/k),mean:sum/n,contrast:hi-lo,lo:lo,hi:hi}}
async function kkPrep(file){var bmp;
 try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){bmp=await new Promise(function(res,rej){var im=new Image();im.onload=function(){res(im)};im.onerror=function(){rej(new Error('File bukan gambar yang valid'))};im.src=URL.createObjectURL(file)})}
 var w=bmp.width,h=bmp.height,lg=Math.max(w,h),sc=2800/lg,cv=document.createElement('canvas');cv.width=Math.round(w*sc);cv.height=Math.round(h*sc);
 var x=cv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,cv.width,cv.height);
 var q=kkQual(cv);q.ow=w;q.oh=h;var jpg=cv.toDataURL('image/jpeg',0.85).split(',')[1];
 var id=x.getImageData(0,0,cv.width,cv.height),d=id.data,k=255/Math.max(1,q.hi-q.lo),i,g;
 for(i=0;i<d.length;i+=4){g=(d[i+2]-q.lo)*k;g=g<0?0:g>255?255:g;d[i]=d[i+1]=d[i+2]=g}
 x.putImageData(id,0,0);return{cv:cv,q:q,jpg:jpg}}
function kkClean(g,w,h,T){var n=w*h,o=new Uint8Array(n),i,j,k,I=new Float64Array((w+1)*(h+1)),r=Math.max(8,Math.round(w/80));
 for(j=0;j<h;j++){var row=0;for(i=0;i<w;i++){row+=g[j*w+i];I[(j+1)*(w+1)+i+1]=I[j*(w+1)+i+1]+row}}
 for(j=0;j<h;j++){var y0=Math.max(0,j-r),y1=Math.min(h,j+r+1);for(i=0;i<w;i++){var x0=Math.max(0,i-r),x1=Math.min(w,i+r+1),m=(I[y1*(w+1)+x1]-I[y0*(w+1)+x1]-I[y1*(w+1)+x0]+I[y0*(w+1)+x0])/((x1-x0)*(y1-y0));o[j*w+i]=g[j*w+i]<m-T?1:0}}
 var er=new Uint8Array(n);
 function scan(outer,inner,step,jump,min){for(var a=0;a<outer;a++){var s=0;for(var b=0;b<=inner;b++){if(b<inner&&o[a*jump+b*step])continue;if(b-s>min)for(k=s;k<b;k++)er[a*jump+k*step]=1;s=b+1}}}
 scan(h,w,1,w,Math.round(w/20));scan(w,h,w,1,Math.round(w/32));
 var out=new Uint8Array(n);for(j=0;j<h;j++)for(i=0;i<w;i++){var p=j*w+i,d=er[p]||(i>0&&er[p-1])||(i<w-1&&er[p+1])||(j>0&&er[p-w])||(j<h-1&&er[p+w]);out[p]=o[p]&&!d?0:255}
 return out}
function kkCanvas(cv,T){var w=cv.width,h=cv.height,d=cv.getContext('2d').getImageData(0,0,w,h).data,g=new Uint8Array(w*h),i;
 for(i=0;i<w*h;i++)g[i]=d[i*4];
 var p=kkClean(g,w,h,T),c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d'),id=x.createImageData(w,h),o=id.data;
 for(i=0;i<w*h;i++){o[i*4]=o[i*4+1]=o[i*4+2]=p[i];o[i*4+3]=255}
 x.putImageData(id,0,0);return c}
async function kkNames(w,data,cv,p){
 // baca per kolom: posisi NIK jadi patokan, nama diambil dari kolom di kirinya pada baris yang sama
 var nik=[],head=null;
 (data.lines||[]).forEach(function(l){l.words.forEach(function(x){
  var c=/\d{12}/.test(x.text)&&kkCands(x.text)[0],m=c&&p.members.find(function(m){return m.nik===c.v});if(m)nik.push({m:m,b:x.bbox});
  if(!head&&/^\W*nama\W*$/i.test(x.text))head=x.bbox})});
 if(!nik.length)return;
 var right=Math.min.apply(null,nik.map(function(o){return o.b.x0}))-6;
 // batas kiri kolom: sedikit di kiri judul "Nama Lengkap" bila terbaca
 var left=head&&head.x0<right?Math.max(0,head.x0-(right-head.x0)*0.45):0;
 await w.setParameters({tessedit_pageseg_mode:'7'});
 for(const o of nik){
  var y=Math.max(0,o.b.y0-8),cw=right-left,ch=o.b.y1+8-y;if(cw<20)continue;
  var read=async function(x0,wd){var t=document.createElement('canvas');t.width=wd*2+60;t.height=ch*2+60;var x=t.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,t.width,t.height);x.drawImage(cv,x0,y,wd,ch,30,30,wd*2,ch*2);return(await w.recognize(t)).data};
  var d=await read(left,cw),ws=(d.words||[]).filter(function(z){return /[A-Za-z]{2}/.test(z.text)});
  // baca sekali lagi dengan potongan pas di tulisan nama, agar spasi antar kata terbaca
  if(ws.length){var a=left+Math.max(0,(ws[0].bbox.x0-30)/2-6),z=left+(ws[ws.length-1].bbox.x1-30)/2+8;d=await read(a,z-a)}
  var nm=kkName(d.text).replace(/^(([A-Z]|NO)[ .]+|[. ]+)+/,'').replace(/( [A-Z]| *\.)+$/,'');
  if(nm&&!KKNO.test(nm))o.m.nama=nm}}
function kkWarn(q,conf,p){var w=[];
 if(q.lap<60)w.push('Foto tampak BURAM. Hasil bacaan kemungkinan banyak salah. Ambil ulang dengan kamera diam dan fokus.');
 else if(q.lap<250)w.push('Foto agak buram. Periksa semua angka dengan teliti.');
 if(q.mean<90||q.contrast<60)w.push('Foto terlalu gelap atau kontras rendah. Cari cahaya yang lebih terang tanpa bayangan.');
 if(Math.max(q.ow,q.oh)<1400)w.push('Resolusi foto rendah ('+q.ow+' x '+q.oh+'). Dekatkan kamera atau pakai foto asli.');
 if(q.oh>q.ow*1.15)w.push('Foto berorientasi tegak. Ambil KK secara mendatar (landscape) agar tabel terbaca.');
 if(conf!=null&&conf<60)w.push('Tingkat keyakinan pembacaan rendah ('+Math.round(conf)+'%). Periksa semua data.');
 return w.concat(p.notes)}
function kbOff(x){['kb','kb2','mf','mm'].forEach(function(i){if($(i))$(i).disabled=x})}
function kkSt(t,c,p){var e=$('kst');if(!e)return;e.className='st '+(c||'info');e.textContent=t;var b=$('kpg');if(!b)return;if(p==null)b.style.display='none';else{b.style.display='block';b.firstChild.style.width=Math.round(p*100)+'%'}}
async function kkStart(f){
 KK=null;$('kres').innerHTML='';$('kw').innerHTML='';$('kraw').innerHTML='';
 if(KKI)URL.revokeObjectURL(KKI);KKI=URL.createObjectURL(f);var im=$('kim');im.src=KKI;im.style.display='block';kbOff(true);
 try{
  kkSt('Menyiapkan foto...','info',0.02);var pr=await kkPrep(f),note='';
  kkSt('Menyiapkan mesin pembaca (sekali saja, butuh internet)...'+note,'info',0.05);await ocrLoad();
  var w=await Tesseract.createWorker('ind',1,{logger:function(m){if(m.status==='recognizing text')kkSt('Membaca teks... '+Math.round(m.progress*100)+'%'+note,'info',0.1+m.progress*0.85);else kkSt('Menyiapkan data bahasa...','info',0.07)}});
  var PS=window.Tesseract.PSM||{};
  await w.setParameters({tessedit_pageseg_mode:PS.SINGLE_BLOCK||'6',preserve_interword_spaces:'1'});
  function good(p){return p.members.filter(function(m){return m.nik.length===16&&!m.cut}).length}
  function full(p){return p.kk&&p.alamat&&p.rt&&p.rw}
  var clean=kkCanvas(pr.cv,25),ps=[[clean,'4'],[clean,'6'],[pr.cv,'4']],all=[],best=null,bd,txt,conf;
  for(var pi=0;pi<ps.length;pi++){
   if(pi)kkSt('Memeriksa ulang ('+(pi+1)+' dari 3)...'+note,'info',0.3+pi*0.2);
   await w.setParameters({tessedit_pageseg_mode:ps[pi][1]});
   var r=await w.recognize(ps[pi][0]),p=parseKK(r.data.text);all.push(p);
   if(!best||good(p)>good(best)||(good(p)===good(best)&&p.notes.length<best.notes.length)){best=p;bd=r.data;txt=r.data.text;conf=r.data.confidence}}
  if(!good(best)&&GS.on){try{kkSt('Mencoba lewat Google Drive...','info',0.9);var g=await gsCall({action:'ocr',image:pr.jpg,mime:'image/jpeg'});
    if(g&&g.text&&parseKK(g.text).members.length){try{await w.terminate()}catch(e){}kkFinish(g.text,null,pr.q,'Google Drive');kbOff(false);return}}catch(e){}}
  kkSt('Membaca per kolom (versi kolom-1)...'+note,'info',0.92);
  try{await kkNames(w,bd,clean,best)}catch(e){}
  var head={};['kk','alamat','rt','rw'].forEach(function(f){all.some(function(p){return head[f]=best[f]||p[f]})});
  try{await w.terminate()}catch(e){}
  kkFinish(txt,conf,pr.q,'mesin di perangkat, versi kolom-1');
  if(KK){Object.keys(head).forEach(function(f){if(head[f])KK[f]=head[f]});KK.rows.forEach(function(row){var m=best.members.find(function(m){return m.nik===row.nik});if(m)row.nama=m.nama});kkRender()}
 }catch(e){kkSt('Gagal membaca foto: '+(e&&e.message||e),'bad')}
 kbOff(false)}

window.parseKK=parseKK;window.kkStart=kkStart;window.barcode=barcode;window.kkSt=kkSt;
})();
