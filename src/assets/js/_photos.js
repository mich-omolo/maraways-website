/* ---- photo slots: painted art, then the company's own file, then anything
        the viewer drops in. Dropped files are resized in the browser and kept
        in this browser only. ---- */
var SLOTS=Array.prototype.slice.call(document.querySelectorAll("[data-kind]"));
var msgEl=document.getElementById("photo-msg")||document.createElement("p"),
    fileIn=document.getElementById("photo-input")||document.createElement("input"),
    pendingSlot=null,MSG0=msgEl.textContent;
function say(t,hold){msgEl.textContent=t;if(!hold)setTimeout(function(){msgEl.textContent=MSG0;},4200);}
var PHOTOS={};
function slotKey(el){return el.dataset.key||el.dataset.src||("slot:"+el.dataset.slot);}
function photoFor(src){return (src&&PHOTOS[src])||null;}
function tryLoad(el,list){
  var i=0;
  (function next(){
    while(i<list.length&&!list[i])i++;
    if(i>=list.length)return;
    var src=list[i++],img=new Image();
    img.onload=function(){applyPhoto(el,src);};
    img.onerror=next;
    img.src=src;
  })();
}
function store(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true;}
  catch(e){return false;}}
function recall(k){try{return localStorage.getItem(k);}catch(e){return null;}}

function applyPhoto(el,url){
  if(el.classList.contains("band")){el.style.backgroundImage="url("+url+")";}
  else{
    var img=el.querySelector("img");
    if(!img){img=new Image();el.insertBefore(img,el.firstChild);}
    var cap=el.querySelector("figcaption b");img.alt=cap?cap.textContent:"";
    img.src=url;
  }
  var dz=el.querySelector(".dz");if(dz){dz.classList.add("has");
    dz.innerHTML='<span>Replace photo<small>drop or click</small></span>';}
}
function shrink(file,cb){
  if(!/^image\//.test(file.type)){cb(null,"That file isn’t an image.");return;}
  var fr=new FileReader();
  fr.onerror=function(){cb(null,"Couldn’t read that file.");};
  fr.onload=function(){
    var im=new Image();
    im.onerror=function(){cb(null,"Couldn’t decode that image.");};
    im.onload=function(){
      var max=1500,sc=Math.min(1,max/Math.max(im.width,im.height));
      var c=document.createElement("canvas");
      c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);
      c.getContext("2d").drawImage(im,0,0,c.width,c.height);
      cb(c.toDataURL("image/jpeg",0.78),null);
    };
    im.src=fr.result;
  };
  fr.readAsDataURL(file);
}
function take(el,file){
  say("Resizing…",true);
  shrink(file,function(url,err){
    if(!url){say(err||"Couldn’t use that file.");return;}
    applyPhoto(el,url);
    var key=slotKey(el);
    PHOTOS[key]=url;
    SLOTS.forEach(function(o){if(o!==el&&slotKey(o)===key)applyPhoto(o,url);});
    say(store("mw_photo_"+key,url)?"Photo added. It will appear everywhere this picture is used.":
        "Photo added, but browser storage is full so it won’t survive a reload.");
  });
}

(function dress(){
  var i=0;
  SLOTS.forEach(function(el,n){el.dataset.slot="p"+n;});
  (function step(){
    if(i>=SLOTS.length){wirePhotos();return;}
    var el=SLOTS[i++],isBand=el.classList.contains("band"),
        w=isBand?1320:880,h=isBand?740:660;
    el.style.backgroundImage="url("+sceneURL(el.dataset.kind,w,h)+")";

    var dz=document.createElement("button");
    dz.className="dz";dz.type="button";
    dz.innerHTML='<span>Drop a photo<small>or click to choose</small></span>';
    el.appendChild(dz);

    var key=slotKey(el),saved=recall("mw_photo_"+key);
    if(!saved){                               /* photos saved before the keys changed */
      var legacy=(el.dataset.src?recall("mw_photo_"+el.dataset.src):null)||
                 recall("mw_photo_"+el.dataset.slot)||
                 (el.dataset.alt?recall("mw_photo_"+el.dataset.alt):null);
      if(legacy){saved=legacy;store("mw_photo_"+key,legacy);}
    }
    if(saved){PHOTOS[key]=saved;applyPhoto(el,saved);}
    else if(el.dataset.src){                  /* a real file on the server */
      tryLoad(el,[el.dataset.src,el.dataset.alt]);
    }
    requestAnimationFrame(step);
  })();
})();

function wirePhotos(){
  SLOTS.forEach(function(el){
    var dz=el.querySelector(".dz");
    ["dragenter","dragover"].forEach(function(ev){
      dz.addEventListener(ev,function(e){e.preventDefault();dz.classList.add("over");});});
    ["dragleave","dragend"].forEach(function(ev){
      dz.addEventListener(ev,function(){dz.classList.remove("over");});});
    dz.addEventListener("drop",function(e){
      e.preventDefault();dz.classList.remove("over");
      var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];
      if(f)take(el,f);
    });
    dz.addEventListener("click",function(){pendingSlot=el;fileIn.value="";fileIn.click();});
  });
  fileIn.addEventListener("change",function(){
    var fs=fileIn.files;if(!fs||!fs.length)return;
    if(fs.length>1){                         /* multi-select fills remaining slots in order */
      var start=SLOTS.indexOf(pendingSlot);if(start<0)start=0;
      for(var j=0;j<fs.length&&start+j<SLOTS.length;j++)take(SLOTS[start+j],fs[j]);
    }else if(pendingSlot)take(pendingSlot,fs[0]);
  });
  var fab=document.getElementById("photo-fab");if(fab)fab.addEventListener("click",function(){
    var on=document.body.classList.toggle("photomode");
    this.textContent=on?"Done":"Use real photos";
    if(on)document.getElementById("scenes").scrollIntoView({behavior:"smooth",block:"start"});
  });
  var clr=document.getElementById("photo-clear");if(clr)clr.addEventListener("click",function(){
    SLOTS.forEach(function(el){
      store("mw_photo_"+slotKey(el),null);delete PHOTOS[slotKey(el)];
      var im=el.querySelector("img");if(im)im.remove();
      var isBand=el.classList.contains("band");
      el.style.backgroundImage="url("+sceneURL(el.dataset.kind,isBand?1320:880,isBand?740:660)+")";
      var dz=el.querySelector(".dz");dz.classList.remove("has");
      dz.innerHTML='<span>Drop a photo<small>or click to choose</small></span>';
    });
    say("Cleared. Painted scenes are back.");
  });
}

