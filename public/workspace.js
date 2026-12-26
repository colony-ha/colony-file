(() => {
  const API = "https://colony-file-api.colonyus666.workers.dev";
  const area = document.getElementById("workspace-area");
  if (!area) return;
  const $ = id => document.getElementById(id);
  let user = null, folderId = null;
  const words = {
    en:{myCloud:"MY CLOUD SPACE",myFiles:"My files",storageUsed:"Storage used",signOut:"Sign out",newFolder:"New folder",uploadFiles:"Upload files",available:"available",empty:"Your files and folders will appear here.",emptyFolder:"This folder is empty.",folderCreated:"Folder created.",uploading:"Uploading",uploaded:"Upload complete.",download:"Download",share:"Share",delete:"Delete",open:"Open",confirmDelete:"Permanently delete this file?",deleteFolder:"Delete folder",confirmDeleteFolder:"Delete this folder and all its contents permanently?",loading:"Loading your cloud space…"},
    fr:{myCloud:"MON ESPACE CLOUD",myFiles:"Mes fichiers",storageUsed:"Stockage utilisé",signOut:"Déconnexion",newFolder:"Nouveau dossier",uploadFiles:"Importer des fichiers",available:"disponible",empty:"Vos fichiers et dossiers apparaîtront ici.",emptyFolder:"Ce dossier est vide.",folderCreated:"Dossier créé.",uploading:"Importation",uploaded:"Importation terminée.",download:"Télécharger",share:"Partager",delete:"Supprimer",open:"Ouvrir",confirmDelete:"Supprimer définitivement ce fichier ?",deleteFolder:"Supprimer le dossier",confirmDeleteFolder:"Supprimer définitivement ce dossier et tout son contenu ?",loading:"Chargement de votre espace cloud…"},
    ar:{myCloud:"مساحتي السحابية",myFiles:"ملفاتي",storageUsed:"المساحة المستعملة",signOut:"تسجيل الخروج",newFolder:"مجلد جديد",uploadFiles:"رفع الملفات",available:"متاحة",empty:"ستظهر ملفاتك ومجلداتك هنا.",emptyFolder:"هذا المجلد فارغ.",folderCreated:"تم إنشاء المجلد.",uploading:"جارٍ رفع",uploaded:"اكتمل الرفع.",download:"تنزيل",share:"مشاركة",delete:"حذف",open:"فتح",confirmDelete:"هل تريد حذف هذا الملف نهائياً؟",deleteFolder:"حذف المجلد",confirmDeleteFolder:"هل تريد حذف هذا المجلد وجميع محتوياته نهائياً؟",loading:"جارٍ تحميل مساحتك السحابية…"}
  };
  const lang = () => document.getElementById("language")?.value || "en";
  const t = key => words[lang()]?.[key] || words.en[key] || key;
  const bytes = n => { if (!n) return "0 B"; const u=["B","KB","MB","GB","TB"],i=Math.min(Math.floor(Math.log(n)/Math.log(1024)),4); return (n/Math.pow(1024,i)).toFixed(i?2:0)+" "+u[i]; };
  async function request(path, options={}) {
    const r=await fetch(API+path,{credentials:"include",...options});
    const d=await r.json().catch(()=>({}));
    if(!r.ok) throw new Error(d.error||"Request failed.");
    return d;
  }
  function reveal() {
    area.hidden=false;
    $("workspace-email").textContent=user.email;
    $("workspace-title").textContent=user.display_name||t("myFiles");
    document.body.style.overflow="";
  }
  async function load(id=null) {
    $("workspace-message").textContent=t("loading");
    try {
      const d=await request(id?"/folders/"+encodeURIComponent(id):"/workspace");
      folderId=id;
      if(d.user) user=d.user;
      const used=Number(user.storage_used_bytes||0), limit=Number(user.storage_limit_bytes||1073741824);
      $("storage-numbers").textContent=bytes(used)+" / "+bytes(limit);
      $("storage-progress").style.width=(limit?Math.min(100,used/limit*100):0)+"%";
      $("storage-remaining").textContent=bytes(Math.max(0,limit-used))+" "+t("available");
      $("plan-label").textContent=user.plan||"FREE";
      $("root-folder").hidden=!id;
      $("folder-current").textContent=d.folder?" / "+d.folder.name:"";
      const grid=$("workspace-items"); grid.replaceChildren();
      const folders=d.folders||[], files=d.files||[];
      if(!folders.length&&!files.length){const p=document.createElement("p");p.className="workspace-empty";p.textContent=t(id?"emptyFolder":"empty");grid.append(p);}
      folders.forEach(f=>{
        const card=document.createElement("article");card.className="workspace-item";
        const ic=document.createElement("span");ic.className="item-icon";ic.textContent="▰";
        const info=document.createElement("div");info.className="item-info";
        const name=document.createElement("strong");name.textContent=f.name;
        const meta=document.createElement("small");meta.textContent=t("open");
        const actions=document.createElement("div");actions.className="file-actions";
        const open=document.createElement("button");open.textContent=t("open");open.onclick=()=>load(f.id);
        const del=document.createElement("button");del.type="button";del.className="file-action file-action-delete";del.textContent=t("deleteFolder");del.title=t("deleteFolder");del.onclick=()=>removeFolder(f);
        info.append(name,meta);actions.append(open,del);card.append(ic,info,actions);grid.append(card);
      });
      files.forEach(f=>{
        const card=document.createElement("article");card.className="workspace-item";
        const ic=document.createElement("span");ic.className="item-icon";ic.textContent="▤";
        const info=document.createElement("div");info.className="item-info";
        const name=document.createElement("strong");name.textContent=f.original_name;
        const meta=document.createElement("small");meta.textContent=bytes(f.size_bytes);
        info.append(name,meta);
        const actions=document.createElement("div");actions.className="file-actions";
        const dl=document.createElement("button");dl.type="button";dl.className="file-action";dl.textContent=t("download");dl.title=t("download");dl.onclick=()=>download(f);
        const share=document.createElement("button");share.type="button";share.className="file-action file-action-share";share.textContent=t("share");share.title=t("share");share.onclick=()=>createShare(f);
        const del=document.createElement("button");del.type="button";del.className="file-action file-action-delete";del.textContent=t("delete");del.title=t("delete");del.onclick=()=>remove(f);
        actions.append(dl,share,del);card.append(ic,info,actions);grid.append(card);
      });
      $("workspace-message").textContent="";
    } catch(e){$("workspace-message").textContent=e.message;}
  }
  async function createShare(f) {
    try {
      const d=await request("/files/"+encodeURIComponent(f.id)+"/share",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
      let copied=false;
      try { await navigator.clipboard.writeText(d.url); copied=true; } catch(_) {}
      $("workspace-message").textContent=(lang()==="ar"?(copied?"تم إنشاء الرابط ونسخه: ":"رابط المشاركة: "):lang()==="fr"?(copied?"Lien créé et copié : ":"Lien de partage : "):(copied?"Share link created and copied: ":"Share link: "))+d.url;
    } catch(e) {$("workspace-message").textContent=e.message+" — "+(lang()==="ar"?"انسخ الرابط يدوياً إذا لزم الأمر.":"");}
  }
  async function download(f) {
    try { const r=await fetch(API+"/files/"+encodeURIComponent(f.id)+"/download",{credentials:"include"}); if(!r.ok) throw new Error("Download failed."); const blob=await r.blob(),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=f.original_name;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url); }
    catch(e){$("workspace-message").textContent=e.message;}
  }
  async function removeFolder(folder) {
    if(!confirm(t("confirmDeleteFolder"))) return;
    try { await request("/folders/"+encodeURIComponent(folder.id)+"/delete",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}); await load(folderId); }
    catch(e){$("workspace-message").textContent=e.message;}
  }
  async function remove(f) {
    if(!confirm(t("confirmDelete"))) return;
    try { await request("/files/"+encodeURIComponent(f.id)+"/delete",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}); await load(folderId); }
    catch(e){$("workspace-message").textContent=e.message;}
  }
  $("folder-create-form").addEventListener("submit",async e=>{
    e.preventDefault();const form=e.currentTarget,name=new FormData(form).get("name");
    try { await request("/folders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,parentId:folderId})});form.reset();$("workspace-message").textContent=t("folderCreated");await load(folderId); }
    catch(err){$("workspace-message").textContent=err.message;}
  });
  $("root-folder").addEventListener("click",()=>load(null));
  function sendUploadPart(url, blob, partNumber, onProgress) {
    return new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      xhr.open("POST",url);
      xhr.withCredentials=true;
      xhr.setRequestHeader("Content-Type","application/octet-stream");
      xhr.setRequestHeader("X-Part-Number",String(partNumber));
      xhr.upload.onprogress=event=>{ if(event.lengthComputable) onProgress(event.loaded); };
      xhr.onload=()=>{
        let data={};try{data=JSON.parse(xhr.responseText||"{}")}catch(_){}
        if(xhr.status>=200&&xhr.status<300)resolve(data);
        else reject(new Error(data.error||"Upload part failed."));
      };
      xhr.onerror=()=>reject(new Error("Network error during upload."));
      xhr.onabort=()=>reject(new Error("Upload cancelled."));
      xhr.send(blob);
    });
  }
  async function uploadMultipart(file) {
    const start=await request("/files/upload-multipart/start",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({name:file.name,size:file.size,mime:file.type||"application/octet-stream",folderId})
    });
    const uploadId=start.uploadId, chunkSize=Number(start.chunkSize)||8*1024*1024, parts=[];
    try {
      const totalParts=Math.ceil(file.size/chunkSize);
      for(let index=0;index<totalParts;index++){
        const offset=index*chunkSize, chunk=file.slice(offset,Math.min(file.size,offset+chunkSize));
        const result=await sendUploadPart(API+"/files/upload-multipart/"+encodeURIComponent(uploadId)+"/part",chunk,index+1,loaded=>{
          const percent=Math.min(100,Math.round((offset+loaded)/file.size*100));
          $("workspace-message").textContent=t("uploading")+" "+file.name+" — "+percent+"%";
        });
        parts.push({partNumber:index+1,etag:result.etag});
        const percent=Math.min(99,Math.round(Math.min(file.size,offset+chunk.size)/file.size*100));
        $("workspace-message").textContent=t("uploading")+" "+file.name+" — "+percent+"%";
      }
      return await request("/files/upload-multipart/"+encodeURIComponent(uploadId)+"/complete",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({parts})
      });
    } catch(error) {
      try { await request("/files/upload-multipart/"+encodeURIComponent(uploadId)+"/abort",{method:"POST"}); } catch(_){}
      throw error;
    }
  }
  function uploadWithProgress(file) {
    if(file.size>80*1024*1024) return uploadMultipart(file);
    return new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      xhr.open("POST",API+"/files/upload");
      xhr.withCredentials=true;
      xhr.setRequestHeader("Content-Type",file.type||"application/octet-stream");
      xhr.setRequestHeader("X-File-Name",encodeURIComponent(file.name));
      xhr.setRequestHeader("X-File-Size",String(file.size));
      if(folderId)xhr.setRequestHeader("X-Folder-Id",folderId);
      xhr.upload.onprogress=event=>{
        if(event.lengthComputable){
          const percent=Math.round(event.loaded/event.total*100);
          $("workspace-message").textContent=t("uploading")+" "+file.name+" — "+percent+"%";
        }
      };
      xhr.onload=()=>{
        let data={};try{data=JSON.parse(xhr.responseText||"{}")}catch(_){}
        if(xhr.status>=200&&xhr.status<300)resolve(data);
        else reject(new Error(data.error||"Upload failed."));
      };
      xhr.onerror=()=>reject(new Error("Network error during upload."));
      xhr.onabort=()=>reject(new Error("Upload cancelled."));
      xhr.send(file);
    });
  }
  $("file-picker").addEventListener("change",async e=>{
    const selected=[...e.target.files];e.target.value="";
    for(const f of selected){
      try { await uploadWithProgress(f); }
      catch(err){$("workspace-message").textContent=err.message;return;}
    }
    $("workspace-message").textContent=t("uploaded");await load(folderId);
  });
  $("logout-button").addEventListener("click",async()=>{
    try{await request("/auth/logout",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});}catch(_){}
    area.hidden=true;user=null;folderId=null;
    window.location.assign("/");
  });
  document.getElementById("language").addEventListener("change",()=>{if(user){$("workspace-title").textContent=user.display_name||t("myFiles");$("workspace-email").textContent=user.email;}});
  async function restore(){
    try {const d=await request("/auth/me");if(!d.user)return;if(d.user.role==="admin")return;if(d.user.must_change_password)return;user=d.user;reveal();await load();}
    catch(_){}
  }
  restore();
})();