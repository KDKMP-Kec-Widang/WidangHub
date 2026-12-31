// Jalankan setup() satu kali, lalu Deploy > Web app (Execute as: Me, Access: Anyone)
function setup(){
  var ss=SpreadsheetApp.getActive();
  if(ss.getSheetByName('users'))throw new Error('Sudah pernah setup. Data tidak ditimpa.');
  var db={};TABLES.forEach(function(t){db[t]=[]});
  var pin=String(Math.floor(100000+Math.random()*900000));
  db.users.push({id:'admin',pin:pin,role:'admin',cabang:'',tokens:[]});
  Logger.log('Username: admin, PIN: '+pin);TABLES.forEach(function(t){ss.insertSheet(t);tulis_(t,[],db[t])});
}
function baca_(t){
  var ss=SpreadsheetApp.getActive();
  var v=(ss.getSheetByName(t)||ss.insertSheet(t)).getDataRange().getValues();
  return v.filter(function(r){return r[0]}).map(function(r){return JSON.parse(r[0])});
}
// Satu baris = satu data (JSON di kolom A). Hanya baris berubah/baru yang ditulis.
function tulis_(t,lama,baru){
  var sh=SpreadsheetApp.getActive().getSheetByName(t);
  var s=baru.map(function(o){return JSON.stringify(o)}),i=0;
  while(i<lama.length&&i<s.length){if(lama[i]!==s[i])sh.getRange(i+1,1).setValue(s[i]);i++}
  if(s.length>i)sh.getRange(i+1,1,s.length-i,1).setValues(s.slice(i).map(function(x){return[x]}));
}
function doPost(e){
  var lock=LockService.getScriptLock(),out;
  try{
    lock.waitLock(20000);
    var db={},lama={};
    TABLES.forEach(function(t){db[t]=baca_(t);lama[t]=db[t].map(function(o){return JSON.stringify(o)})});
    var data=handle(db,JSON.parse(e.postData.contents));
    TABLES.forEach(function(t){tulis_(t,lama[t],db[t])});
    SpreadsheetApp.flush();
    out={ok:true,data:data};
  }catch(err){out={ok:false,error:err.message}}
  finally{lock.releaseLock()}
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
