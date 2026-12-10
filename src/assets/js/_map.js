/* ================= 3D ================= */
/* One satellite globe serves both modes. East Africa is the same view, zoomed,
   with a higher-resolution imagery patch laid over the region. No terrain
   relief: the map reads as photography, not as a model. */

var stage=document.getElementById("stage"),labelBox=document.getElementById("labels"),
    boot=document.getElementById("boot"),
    reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function fail(msg){
  var f=document.getElementById("fallback");
  if(f){f.style.display="flex";if(msg)f.innerHTML='<p class="maperr">'+msg+'</p>';}
  if(boot)boot.classList.add("gone");
  if(msg)console.warn("[map] "+msg);
}
function webglOK(){
  try{var c=document.createElement("canvas");
    return !!(window.WebGLRenderingContext&&(c.getContext("webgl")||c.getContext("experimental-webgl")));
  }catch(e){return false;}
}
if(!stage){/* page has no map */}
else if(typeof THREE==="undefined"){fail("three.js did not load. Check that /js/three.min.js is being served.");}
else if(!webglOK()){fail("This browser has WebGL switched off, so the map cannot draw.<br><br>In Chrome: Settings \u2192 System \u2192 turn on \u201CUse graphics acceleration when available\u201D, then restart Chrome.");}
else{setTimeout(function(){try{build();}catch(e){console.error(e);fail("Map error: "+e.message);}},30);}

function build(){

function cl(v,a,b){return v<a?a:v>b?b:v;}
var DEG=Math.PI/180;

/* ---------- renderer ---------- */
var renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
renderer.setClearColor(0x071A2B,1);
if(renderer.outputEncoding!==undefined)renderer.outputEncoding=THREE.sRGBEncoding;
stage.insertBefore(renderer.domElement,labelBox);

var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(40,1,0.05,400);
scene.add(new THREE.HemisphereLight(0xC2DCEC,0x22405C,0.92));
var SUN=new THREE.Vector3(-0.42,0.40,0.81).normalize();
var keyL=new THREE.DirectionalLight(0xFFF6E8,0.82);keyL.position.copy(SUN).multiplyScalar(60);scene.add(keyL);
var rimL=new THREE.DirectionalLight(0x5FA8D0,0.26);rimL.position.set(30,14,-40);scene.add(rimL);

/* ---------- globe ---------- */
var GLB=new THREE.Group();scene.add(GLB);
var R=2.3;

/* drawn Earth first, so something sensible shows instantly */
var LAND=[
/* Africa */[[-5.9,35.8],[1,36.8],[10,37],[15,32.5],[19,30.6],[21,32.8],[25,32],[29,31],[32,31.5],[34.4,28.5],[36.8,22],[39,15],[43,12.5],[48,11.5],[51.4,11.8],[49,5],[45,2],[41.5,-1],[40,-3],[39.6,-5],[40.5,-10],[40.7,-15],[35.5,-19],[35,-24],[32.6,-26],[32,-29],[28,-32],[25,-34],[20,-34.8],[18.3,-33],[16.5,-28],[14.5,-22],[11.7,-18],[13,-12],[12,-6],[9.3,-1],[9.5,4],[6,4.3],[3,6.3],[0,5.5],[-5,5],[-8,4.5],[-13,8],[-16,12],[-17.5,15],[-16,21],[-13,27],[-10,30],[-6,34]],
/* Madagascar */[[49.5,-12.3],[50.5,-15.5],[47.5,-25],[45,-25.5],[43.3,-22],[43.5,-16],[46,-15.7],[48,-13.5]],
/* Eurasia */[[-9.5,38],[-9.2,43],[-1.5,43.5],[-4.5,48.6],[0.5,49.5],[3.5,51.5],[4.5,53.5],[8.5,54],[8.2,57],[10.8,57.7],[9.5,54.8],[13,54.3],[18.5,54.6],[21,56],[24,59.5],[28.5,59.8],[30.5,60],[27,64.5],[24,65.8],[21.5,63.5],[18,61],[17.5,59],[12.5,56],[11,59],[7,58],[5.5,59],[5,62],[8,63],[12,65],[14,67],[16,69],[20,70],[25,71],[29,70.5],[33,70],[36,68],[40,66],[38,64.5],[44,66],[46,68],[52,69],[58,69],[62,71],[69,73],[73,71],[78,72],[84,73],[90,75],[98,76],[106,77],[113,74],[120,73],[128,73],[136,72],[146,71],[155,70],[162,69],[170,69],[178,66],[172,62],[163,61],[164,58],[158,54],[156,51],[160,57],[153,59],[142,54],[140,51],[137,54],[131,43],[127,39],[126,34],[129,35],[126,40],[122,40],[120,37],[122,31],[118,24],[114,22],[109,21],[106,18],[109,13],[106,10],[100,13],[100,8],[98,8],[98,16],[94,16],[90,22],[87,21],[80,15],[77,8],[73,15],[70,21],[67,24],[62,25],[57,25],[56,27],[50,29],[48,30],[50,27],[54,24],[57,22],[59,22],[55,17],[52,15],[45,13],[43,12.7],[39,21],[35,28],[34.5,29.5],[35,31.5],[36,36],[33,36],[30,36.5],[27,37],[26,40],[29,41],[33,42],[38,41],[41,41],[40,43],[37,44],[34,45],[31,46],[29,45],[28,44],[28,42],[24,42],[23,40],[24,40.5],[23,37],[21,37],[19,40],[16,42],[13,45],[12,44],[14,42],[16,41],[18,40],[16,38],[12,38],[10,44],[8,44],[4,43],[3,42],[0,39],[-1,37],[-5,36],[-7,37]],
/* Britain */[[-5,50],[-3,51.5],[-5,53],[-3,54],[-3,55],[-5,56],[-5,58.5],[-3,58.5],[-2,57.5],[-1,56],[0,53.5],[1.7,52.7],[1,51.4]],
/* Ireland */[[-10,51.5],[-6,52],[-6,54.5],[-8,55.3],[-10,54]],
/* Japan */[[130.5,31],[132,33],[135,34],[137,34.6],[140,35],[141,38],[141,41],[140.5,41.5],[139,38],[136,37],[133,35.5],[131,34],[130,33]],
[[140,42],[143,42.5],[145,43.5],[144,45],[141,45.5]],
/* Sri Lanka */[[80,9.5],[81.8,7.5],[81,6],[80,6],[79.8,8]],
/* Sumatra, Java, Borneo, New Guinea */
[[95,5.5],[98,3],[102,-1],[105,-6],[103,-5.5],[100,-2],[97,2]],
[[105,-6],[110,-6.5],[114,-8],[112,-8.5],[106,-7.5]],
[[109,2],[113,3],[117,4.5],[119,1],[117,-3],[114,-3.5],[110,-2]],
[[131,-1],[138,-2],[144,-4],[147,-8],[143,-9],[137,-8],[132,-5]],
/* Australia, Tasmania, NZ */
[[113,-22],[114,-26],[115,-31],[118,-35],[123,-34],[129,-32],[134,-32],[136,-35],[138,-35],[140,-38],[145,-38.5],[148,-37.5],[150,-35],[153,-28],[153,-25],[149,-21],[146,-19],[142,-11],[137,-12],[136,-16],[131,-12],[129,-15],[125,-14],[122,-17],[117,-20]],
[[145,-41],[148,-41],[148,-43.5],[145,-43]],
[[173,-35],[175,-37],[178,-38],[177,-40],[175,-41],[172,-41],[171,-43],[168,-47],[166,-46],[170,-43],[173,-39]],
/* North America */
[[-168,66],[-162,67],[-156,71],[-145,70],[-135,69],[-125,70],[-115,69],[-105,68],[-95,68],[-92,62],[-87,58],[-80,57],[-78,62],[-78,55],[-69,58],[-64,60],[-58,54],[-56,51],[-60,47],[-66,45],[-70,43],[-74,40],[-76,35],[-81,32],[-80,25],[-82,27],[-84,30],[-89,29],[-94,29],[-97,26],[-97,21],[-92,18],[-87,21],[-88,16],[-83,9],[-79,9],[-83,8],[-86,11],[-92,15],[-96,16],[-105,20],[-110,24],[-114,31],[-117,33],[-122,37],[-124,42],[-124,48],[-130,54],[-136,58],[-145,60],[-152,59],[-160,56],[-165,60]],
/* Greenland */
[[-45,60],[-50,64],[-53,67],[-55,70],[-60,76],[-55,82],[-30,83],[-20,76],[-22,70],[-38,65]],
/* South America */
[[-81,0],[-79,-5],[-76,-14],[-71,-18],[-70,-23],[-71,-30],[-73,-37],[-74,-44],[-75,-50],[-69,-55],[-65,-55],[-62,-50],[-62,-44],[-57,-38],[-56,-34],[-48,-25],[-40,-22],[-39,-13],[-35,-6],[-44,-2],[-50,0],[-52,4],[-60,8],[-66,11],[-72,12],[-77,8],[-79,2]]
];
var TW=1024,TH=512,tc=document.createElement("canvas");tc.width=TW;tc.height=TH;
var g2=tc.getContext("2d");
g2.fillStyle="#081A2B";g2.fillRect(0,0,TW,TH);
function txu(lon){return (lon+180)/360*TW;} function tyv(lat){return (90-lat)/180*TH;}
g2.lineJoin="round";
LAND.forEach(function(poly){
  g2.beginPath();
  poly.forEach(function(pt,i){i?g2.lineTo(txu(pt[0]),tyv(pt[1])):g2.moveTo(txu(pt[0]),tyv(pt[1]));});
  g2.closePath();g2.fillStyle="#1A4741";g2.fill();
});
var earthTex=new THREE.CanvasTexture(tc);earthTex.anisotropy=4;
if(earthTex.encoding!==undefined)earthTex.encoding=THREE.sRGBEncoding;
var globeMat=new THREE.MeshBasicMaterial({map:earthTex});
GLB.add(new THREE.Mesh(new THREE.SphereGeometry(R,128,88),globeMat));

var loader=new THREE.TextureLoader();
loader.load("/images/earth.jpg",function(t){
  if(t.encoding!==undefined)t.encoding=THREE.sRGBEncoding;
  t.anisotropy=8;globeMat.map=t;globeMat.needsUpdate=true;
},undefined,function(){});

/* sharper imagery for East Africa, laid over exactly its own bounds
   (lon 24-46, lat 8 to -12) so it lines up with the globe underneath */
loader.load("/images/east-africa.jpg",function(t){
  if(t.encoding!==undefined)t.encoding=THREE.sRGBEncoding;
  t.anisotropy=16;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;
  GLB.add(new THREE.Mesh(
    new THREE.SphereGeometry(R*1.0015,120,96,(24+180)*DEG,22*DEG,(90-8)*DEG,20*DEG),
    new THREE.MeshBasicMaterial({map:t,
      polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})));
},undefined,function(){console.warn("[map] /images/east-africa.jpg did not load - East Africa will look soft.");});

var atm=new THREE.Mesh(new THREE.SphereGeometry(R*1.045,64,44),
  new THREE.MeshBasicMaterial({color:0x5FB4D8,transparent:true,opacity:0.16,side:THREE.BackSide,depthWrite:false}));
GLB.add(atm);

var sg=new THREE.BufferGeometry(),sp=new Float32Array(1500);
for(var si=0;si<500;si++){var th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1),rr=60+Math.random()*60;
  sp[si*3]=rr*Math.sin(ph)*Math.cos(th);sp[si*3+1]=rr*Math.cos(ph);sp[si*3+2]=rr*Math.sin(ph)*Math.sin(th);}
sg.setAttribute("position",new THREE.BufferAttribute(sp,3));
scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xBFD6E4,size:0.3,sizeAttenuation:true,transparent:true,opacity:0.5})));

function sph(lat,lon,r){
  var pol=(90-lat)*DEG,t=(lon+180)*DEG;
  return new THREE.Vector3(-r*Math.sin(pol)*Math.cos(t),r*Math.cos(pol),r*Math.sin(pol)*Math.sin(t));
}

/* ---------- markers ---------- */
var dotOff=new THREE.MeshBasicMaterial({color:0xF2F6F9}),
    dotOn=new THREE.MeshBasicMaterial({color:0xE8C34A});
var marks={},labels={};
function addMarks(set,region){
  Object.keys(set).forEach(function(k){
    var d=set[k],v=sph(d[1],d[2],R*1.006),g=new THREE.Group();
    g.position.copy(v);
    var dot=new THREE.Mesh(new THREE.SphereGeometry(0.030,12,10),dotOff);g.add(dot);
    var ring=new THREE.Mesh(new THREE.RingGeometry(0.052,0.068,28),
      new THREE.MeshBasicMaterial({color:0xF2F6F9,transparent:true,opacity:0,side:THREE.DoubleSide}));
    ring.lookAt(v.clone().multiplyScalar(2));g.add(ring);
    g.userData={dot:dot,ring:ring,dir:v.clone().normalize()};
    g.visible=false;GLB.add(g);
    var id=region+":"+k;marks[id]=g;
    var el=document.createElement("div");el.className="pin-label";el.textContent=d[0];
    el.style.display="none";labelBox.appendChild(el);labels[id]=el;
  });
}
addMarks(P,"ea");addMarks(W,"intl");

/* country and sea names, shown over East Africa only */
var COUNTRIES=[["KENYA",0.4,37.9],["TANZANIA",-6.2,34.9],["UGANDA",1.5,32.4],
  ["SOMALIA",4.4,45.0],["ETHIOPIA",7.4,39.4],["SOUTH SUDAN",7.0,30.2],
  ["RWANDA",-2.0,29.9],["BURUNDI",-3.5,29.9],["DR CONGO",-3.0,26.6],
  ["INDIAN OCEAN",-5.0,43.6]];
var geoEls=COUNTRIES.map(function(c){
  var el=document.createElement("div");
  el.className="geo-label"+(c[0]==="INDIAN OCEAN"?" sea":"");
  el.textContent=c[0];el.style.display="none";labelBox.appendChild(el);
  return {el:el,dir:sph(c[1],c[2],1).normalize()};
});
function mkey(t,s){return t.region+":"+s;}

/* great-circle length of a route, in km */
function legKm(a,b){
  var r=6371,p1=a[1]*DEG,p2=b[1]*DEG,dp=(b[1]-a[1])*DEG,dl=(b[2]-a[2])*DEG;
  var h=Math.sin(dp/2)*Math.sin(dp/2)+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)*Math.sin(dl/2);
  return 2*r*Math.asin(Math.min(1,Math.sqrt(h)));
}
function routeKm(t){
  var X=t.region==="intl"?W:P,km=0;
  for(var i=0;i<t.stops.length-1;i++)km+=legKm(X[t.stops[i]],X[t.stops[i+1]]);
  return Math.round(km/10)*10;
}

/* ---------- routes ---------- */
var routeMat=new THREE.MeshBasicMaterial({color:0xF0D978});
var route=null,drawT=0,idxTotal=0,span=1;
function clearRoute(){if(route){GLB.remove(route);route.geometry.dispose();route=null;}}
function makeRoute(t){
  clearRoute();
  var pts=[],maxAng=0;
  for(var s=0;s<t.stops.length-1;s++){
    var a=marks[mkey(t,t.stops[s])],b=marks[mkey(t,t.stops[s+1])];
    if(!a||!b)continue;
    var va=a.userData.dir,vb=b.userData.dir,ang=va.angleTo(vb);
    if(ang<0.004)continue;
    if(ang>maxAng)maxAng=ang;
    var n=Math.max(30,Math.round(ang*60)),lift=0.015+0.34*(ang/Math.PI);
    for(var j=(pts.length?1:0);j<=n;j++){
      var tt=j/n,v=va.clone().lerp(vb,tt).normalize();
      pts.push(v.multiplyScalar(R*(1.005+lift*Math.sin(Math.PI*tt))));
    }
  }
  if(pts.length<2)return;
  var rad=cl(0.004+maxAng*0.032,0.0045,0.024);
  var g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,"catmullrom",0.2),
    Math.min(760,pts.length*5),rad,10,false);
  route=new THREE.Mesh(g,routeMat);GLB.add(route);
  idxTotal=g.index.count;g.setDrawRange(0,0);drawT=0;
}

/* ---------- camera ---------- */
var FRONT=new THREE.Vector3(0,0,1),TAN=Math.tan(20*DEG);
var camPos=new THREE.Vector3(0,0,R+4.3),camTgt=new THREE.Vector3(),
    wantPos=camPos.clone(),wantTgt=new THREE.Vector3(),wantD=R+4.3,wantOx=0,wantOy=0,
    globeQ=new THREE.Quaternion(),wantQ=new THREE.Quaternion(),spin=0,mx=0,my=0;
var DEF=["mara","amboseli","samburu","tsavoe","nakuru","diani","nairobi"];

/* Distance that puts an angular radius of alpha inside the frustum, exactly:
   tan(fov/2) = R sin(alpha) / (d - R cos(alpha)).  Padding keeps surrounding
   country in shot, so you can read how far apart two places actually are. */
function distFor(alpha){
  alpha=cl(alpha,0.07,1.35);
  return R*Math.cos(alpha)+R*Math.sin(alpha)/TAN;
}
var lastMid=null,boost=0;
/* Shift the globe clear of the side panel by a share of what is actually
   visible at this distance, so the framing holds from a 17 degree view of
   Kenya to a 155 degree view of half the planet. */
function applyOffset(){
  var depth=Math.max(0.25,wantD-R),         /* camera to the surface we are looking at */
      asp=camera.aspect||1.6,
      narrow=window.innerWidth<900;
  wantOx=narrow?0:-depth*TAN*asp*0.30;
  wantOy=narrow?-depth*TAN*0.22:0;          /* on mobile the panel is below, so lift it */
}
function frameDirs(dirs){
  var mid=new THREE.Vector3();
  dirs.forEach(function(d){mid.add(d);});
  if(mid.lengthSq()<1e-6)mid.set(0,0,1);
  mid.normalize();
  var ang=0;
  dirs.forEach(function(d){ang=Math.max(ang,mid.angleTo(d));});
  span=ang;
  wantD=distFor(ang*2.6+0.03);
  applyOffset();
  /* pull back on the way across, the way an atlas feels to turn */
  boost=Math.min(1.0,(lastMid?lastMid.angleTo(mid):0)*0.85);
  lastMid=mid.clone();
  wantQ.setFromUnitVectors(mid,FRONT);
}
function frameDefault(){
  if(MODE==="ea"){
    frameDirs(DEF.map(function(k){return marks["ea:"+k].userData.dir;}));
  }else{
    span=1.2;wantD=distFor(1.25);
    applyOffset();
    boost=0;lastMid=marks["intl:nbo"].userData.dir.clone();
    wantQ.setFromUnitVectors(lastMid,FRONT);
  }
}

/* ---------- selection ---------- */
var current=null;
function showMarks(ids,active){
  var s=cl(0.30+span*1.10,0.30,1.05);
  Object.keys(marks).forEach(function(id){
    var on=ids.indexOf(id)>-1,act=active.indexOf(id)>-1,g=marks[id];
    g.visible=on;g.scale.setScalar(s);
    labels[id].style.display=on?"block":"none";
    labels[id].classList.toggle("on",act);
    g.userData.dot.material=act?dotOn:dotOff;
    g.userData.ring.material.opacity=act?0.85:0;
  });
}
function showCountries(on){
  geoEls.forEach(function(o){o.el.style.display=on?"block":"none";});
}
function defaultView(){
  frameDefault();
  showCountries(MODE==="ea");
  var pre=MODE==="ea"?"ea:":"intl:";
  showMarks((MODE==="ea"?DEF:["nbo"]).map(function(k){return pre+k;}),[]);
}
function select(id){
  var t=ALL.filter(function(x){return x.id===id;})[0];if(!t)return;
  current=(current&&current.id===id)?null:t;
  Array.prototype.forEach.call(document.querySelectorAll(".trip"),function(b){
    b.setAttribute("aria-pressed",(current&&b.dataset.id===current.id)?"true":"false");});
  if(!current){clearRoute();if(detail)detail.innerHTML="";defaultView();return;}
  var ids=current.stops.map(function(s){return mkey(current,s);})
    .filter(function(v,i,a){return a.indexOf(v)===i;});
  frameDirs(ids.map(function(i){return marks[i].userData.dir;}));
  showMarks(ids,ids);
  showCountries(current.region==="ea");
  makeRoute(current);
  if(detail)detail.innerHTML='<div class="thumb" id="mw-thumb" style="background-image:url('+
    sceneURL(KIND[current.id]||"mara",560,315)+')"></div>'+
    '<p class="route">'+seqOf(current).join(" <i>\u2192</i> ")+
    '<b class="km">'+routeKm(current).toLocaleString("en-US")+' km'+(current.mode==="air"?' by air':' on the road')+'</b></p>'+
    '<p>'+current.blurb+'</p>'+
    '<div class="acts"><a class="btn sm" href="'+(current.href||"#enquire")+'">Full itinerary</a>'+
    '<a class="btn line sm" href="#enquire">Enquire</a></div>';
  if(selEl&&selEl.querySelector('option[value="'+current.id+'"]')){selEl.value=current.id;refresh();}
  showThumbPhoto(current);
}
/* a photograph dropped on the home page, or a real file on the server, beats
   the painted stand-in */
function showThumbPhoto(t){
  var box=document.getElementById("mw-thumb");
  if(!box)return;
  var p=(D.photos&&D.photos[t.id])||null;
  if(!p)return;
  var dropped=(typeof photoFor==="function")?
    (photoFor(p.key)||photoFor(p.src)||photoFor(p.alt)):null;
  var queue=dropped?[dropped]:[p.src,p.alt],q=0;
  (function next(){
    while(q<queue.length&&!queue[q])q++;
    if(q>=queue.length)return;
    var img=new Image();
    img.alt=t.name;
    img.onload=function(){box.appendChild(img);};
    img.onerror=next;
    img.src=queue[q++];
  })();
}
if(listEl)listEl.addEventListener("click",function(e){
  var b=e.target.closest?e.target.closest(".trip"):null;if(b)select(b.dataset.id);});

/* ---------- mode ---------- */
var mEA=document.getElementById("m-ea"),mW=document.getElementById("m-world");
function setMode(m){
  if(MODE===m)return;
  MODE=m;current=null;clearRoute();
  if(detail)detail.innerHTML="";
  if(mEA)mEA.setAttribute("aria-selected",m==="ea");
  if(mW)mW.setAttribute("aria-selected",m==="intl");
  renderList();defaultView();
}
if(mEA)mEA.addEventListener("click",function(){setMode("ea");});
if(mW)mW.addEventListener("click",function(){setMode("intl");});
var navW=document.getElementById("nav-world");
if(navW)navW.addEventListener("click",function(){setMode("intl");});

/* ---------- loop ---------- */
function resize(){
  var w=stage.clientWidth,h=stage.clientHeight;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  applyOffset();
  if(current){var ids=current.stops.map(function(s){return mkey(current,s);});
    frameDirs(ids.map(function(i){return marks[i].userData.dir;}));}
  else frameDefault();
}
window.addEventListener("resize",resize);
defaultView();resize();
camPos.copy(wantPos);camTgt.copy(wantTgt);globeQ.copy(wantQ);

if(!reduce)window.addEventListener("pointermove",function(e){
  mx=e.clientX/window.innerWidth-0.5;my=e.clientY/window.innerHeight-0.5;},{passive:true});

var scaleEl=document.createElement("div");
scaleEl.className="scalebar";
var scaleLine=document.createElement("i"),scaleTxt=document.createElement("span");
scaleEl.appendChild(scaleLine);scaleEl.appendChild(scaleTxt);
stage.appendChild(scaleEl);
var KM_PER_UNIT=6371/R,STEPS=[10,20,50,100,200,500,1000,2000,5000,10000];
function updateScale(){
  var d=camera.position.length(),depth=Math.max(0.05,d-R);
  var halfKm=depth*TAN*camera.aspect*KM_PER_UNIT;
  var kmPerPx=halfKm/(stage.clientWidth/2),pick=STEPS[0];
  for(var i=0;i<STEPS.length;i++){if(STEPS[i]/kmPerPx<=170)pick=STEPS[i];}
  var w=Math.round(pick/kmPerPx);
  if(w<40||!isFinite(w)){scaleEl.style.display="none";return;}
  scaleEl.style.display="flex";
  scaleLine.style.width=w+"px";
  scaleTxt.textContent=pick.toLocaleString("en-US")+" km";
}

var active3d=true,rates=document.getElementById("rates");
function onScroll(){
  var past=rates&&rates.getBoundingClientRect().top<window.innerHeight*0.55;
  stage.classList.toggle("off",!!past);active3d=!past;
}
window.addEventListener("scroll",onScroll,{passive:true});onScroll();

var v=new THREE.Vector3(),wp=new THREE.Vector3(),placed=[],clock=new THREE.Clock();
function tick(){
  requestAnimationFrame(tick);
  var dt=Math.min(clock.getDelta(),0.05);
  if(!active3d)return;
  if(!current&&MODE!=="ea"&&!reduce){
    spin+=dt*0.045;
    wantQ.setFromUnitVectors(sph(14,10+spin*57.3,1).normalize(),FRONT);
  }
  if(boost>0.0005)boost*=Math.pow(0.08,dt); else boost=0;
  var dEff=wantD*(1+boost*0.55);
  wantPos.set(wantOx,wantOy,dEff);wantTgt.set(wantOx,wantOy,0);
  var k=reduce?1:1-Math.pow(0.0022,dt);
  camPos.lerp(wantPos,k);camTgt.lerp(wantTgt,k);
  globeQ.slerp(wantQ,reduce?1:1-Math.pow(0.004,dt));
  GLB.quaternion.copy(globeQ);
  var par=cl(span*0.5,0.04,0.55);
  camera.position.set(camPos.x+(reduce?0:mx*par),camPos.y+(reduce?0:-my*par*0.6),camPos.z);
  camera.lookAt(camTgt);
  placed.length=0;
  Object.keys(marks).forEach(function(id){
    var el=labels[id];
    if(el.style.display==="none")return;
    wp.copy(marks[id].userData.dir).applyQuaternion(globeQ).multiplyScalar(R*1.006);
    if(wp.dot(camera.position)<R*R*0.18){el.style.visibility="hidden";return;}
    el.style.visibility="visible";
    v.copy(wp).multiplyScalar(1.012).project(camera);
    var lx=(v.x*0.5+0.5)*stage.clientWidth, ly=(-v.y*0.5+0.5)*stage.clientHeight-10;
    /* nudge downward until this label clears the ones already placed */
    for(var pi=0,guard=0;pi<placed.length&&guard<12;pi++){
      var q=placed[pi];
      if(Math.abs(q[0]-lx)<110&&Math.abs(q[1]-ly)<17){ly=q[1]+17;pi=-1;guard++;}
    }
    placed.push([lx,ly]);
    el.style.left=lx+"px";el.style.top=ly+"px";
  });
  geoEls.forEach(function(o){
    var el=o.el;
    if(el.style.display==="none")return;
    wp.copy(o.dir).applyQuaternion(globeQ).multiplyScalar(R*1.006);
    if(wp.dot(camera.position)<R*R*0.25){el.style.visibility="hidden";return;}
    el.style.visibility="visible";
    v.copy(wp).project(camera);
    var lx=(v.x*0.5+0.5)*stage.clientWidth,ly=(-v.y*0.5+0.5)*stage.clientHeight;
    for(var pi=0,guard=0;pi<placed.length&&guard<10;pi++){
      var q=placed[pi];
      if(Math.abs(q[0]-lx)<120&&Math.abs(q[1]-ly)<18){ly=q[1]+18;pi=-1;guard++;}
    }
    placed.push([lx,ly]);
    el.style.left=lx+"px";el.style.top=ly+"px";
  });
  updateScale();

  if(route&&drawT<1){
    drawT=Math.min(1,drawT+dt*0.7);
    var e=1-Math.pow(1-drawT,3);
    route.geometry.setDrawRange(0,Math.floor(idxTotal*e/3)*3);
  }
  renderer.render(scene,camera);
}
tick();
boot.classList.add("gone");
}
