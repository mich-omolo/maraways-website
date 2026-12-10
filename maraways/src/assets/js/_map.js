/* ================= 3D ================= */
var stage=document.getElementById("stage"),labelBox=document.getElementById("labels"),boot=document.getElementById("boot"),
    reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function fail(){var f=document.getElementById("fallback");if(f)f.style.display="block";if(boot)boot.classList.add("gone");}
if(!stage){/* page has no map */}else if(typeof THREE==="undefined"){fail();}else{setTimeout(function(){try{build();}catch(e){console.error(e);fail();}},30);}

function build(){

/* ---------- noise helpers ---------- */
function hash(x,y){var n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
function vnoise(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  return hash(xi,yi)*(1-u)*(1-v)+hash(xi+1,yi)*u*(1-v)+hash(xi,yi+1)*(1-u)*v+hash(xi+1,yi+1)*u*v;}
function fbm(x,y,o){var s=0,a=.5,f=1;for(var i=0;i<(o||5);i++){s+=a*vnoise(x*f,y*f);f*=2.03;a*=.5;}return s;}
function ridge(x,y){var s=0,a=.5,f=1;for(var i=0;i<4;i++){s+=a*(1-Math.abs(vnoise(x*f,y*f)*2-1));f*=2.07;a*=.5;}return s;}
function G(lo,la,cl,ca,sx,sy){var a=(lo-cl)/sx,b=(la-ca)/sy;return Math.exp(-(a*a+b*b));}
function cl01(v){return v<0?0:v>1?1:v;}
function sstep(a,b,x){x=cl01((x-a)/(b-a));return x*x*(3-2*x);}
function mix(a,b,t){return a+(b-a)*t;}

/* ---------- renderer ---------- */
var renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
renderer.setClearColor(0x0B2D4A,1);
if(renderer.outputEncoding!==undefined)renderer.outputEncoding=THREE.sRGBEncoding;
stage.insertBefore(renderer.domElement,labelBox);
var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(40,1,0.1,400);
scene.add(new THREE.HemisphereLight(0x9FC6DE,0x2A3326,0.70));
var SUN=new THREE.Vector3(-0.56,0.70,0.44).normalize();
var key=new THREE.DirectionalLight(0xFFF0D2,1.25);key.position.copy(SUN).multiplyScalar(40);scene.add(key);
var rim=new THREE.DirectionalLight(0x79B6D4,0.35);rim.position.set(20,10,-20);scene.add(rim);

/* ================================================================
   A.  EAST AFRICA RELIEF
   ================================================================ */
var EAG=new THREE.Group();scene.add(EAG);

var COAST=[[-1.20,41.75],[-1.70,41.20],[-2.25,40.95],[-2.55,40.50],[-3.00,40.12],[-3.40,39.98],
           [-3.90,39.72],[-4.30,39.55],[-4.70,39.22],[-5.40,38.95],[-6.20,38.85],[-7.0,38.9]];
function coastLon(lat){
  if(lat>=COAST[0][0])return COAST[0][1];
  for(var i=0;i<COAST.length-1;i++){
    if(lat<=COAST[i][0]&&lat>=COAST[i+1][0]){
      var t=(COAST[i][0]-lat)/(COAST[i][0]-COAST[i+1][0]);
      return COAST[i][1]+(COAST[i+1][1]-COAST[i][1])*t;}}
  return COAST[COAST.length-1][1];
}
function shore(lat){return coastLon(lat)+(vnoise(lat*7+3,11)-.5)*0.10;}
function lakeDepth(lo,la){
  var d=0,a,b;
  a=(lo-33.25)/1.72;b=(la+1.10)/1.78;d=Math.max(d,1-(a*a+b*b));
  a=(lo-34.35)/0.62;b=(la+0.18)/0.26;d=Math.max(d,(1-(a*a+b*b))*0.9);
  a=(lo-36.12)/0.20;b=(la-3.05)/1.25;d=Math.max(d,1-(a*a+b*b));
  a=(lo-29.95)/0.22;b=(la+1.95)/0.45;d=Math.max(d,1-(a*a+b*b));
  a=(lo-31.25)/0.75;b=(la+1.60)/0.30;d=Math.max(d,(1-(a*a+b*b))*0.7);
  a=(lo-36.33)/0.09;b=(la+0.77)/0.09;d=Math.max(d,(1-(a*a+b*b))*0.5);
  a=(lo-36.08)/0.07;b=(la+0.37)/0.09;d=Math.max(d,(1-(a*a+b*b))*0.5);
  a=(lo-36.09)/0.05;b=(la-0.25)/0.14;d=Math.max(d,(1-(a*a+b*b))*0.5);
  a=(lo-36.08)/0.08;b=(la-0.60)/0.10;d=Math.max(d,(1-(a*a+b*b))*0.5);
  return d>0?d:0;
}
var MASS=[[37.31,-0.15,0.20,0.20,1.15],[37.35,-3.07,0.30,0.30,1.08],[36.75,-3.25,0.15,0.15,0.62],
 [34.55,1.13,0.26,0.26,0.72],[36.70,-0.45,0.20,0.52,0.66],[35.70,-0.42,0.28,0.58,0.58],
 [35.48,-3.18,0.42,0.33,0.62],[37.30,1.18,0.20,0.42,0.44],[36.62,2.05,0.30,0.42,0.40],
 [38.35,-3.40,0.16,0.16,0.36],[35.35,0.90,0.30,0.48,0.50],[30.00,-0.55,0.32,0.55,0.70],
 [29.70,-1.20,0.26,0.26,0.56],[34.90,-2.70,0.35,0.30,0.30]];
function riftAxis(la){return 36.12+0.14*Math.sin(la*0.85)-0.05*la;}
function elev(lo,la){
  var sh=shore(la);
  if(lo>=sh)return -0.05-sstep(0,2.2,lo-sh)*0.42;
  var ld=lakeDepth(lo,la); if(ld>0)return -0.03-ld*0.16;
  var h=0.10+0.26*fbm(lo*0.9+11,la*0.9+7)+0.10*ridge(lo*1.7+3,la*1.7+5);
  h+=0.30*G(lo,la,36.70,-0.25,2.10,2.50)+0.20*G(lo,la,32.60,0.50,2.40,2.00)+0.14*G(lo,la,34.90,-2.60,1.80,1.60);
  for(var i=0;i<MASS.length;i++){var m=MASS[i];h+=m[4]*G(lo,la,m[0],m[1],m[2],m[3])*(0.75+0.25*ridge(lo*9+i,la*9));}
  var dx=Math.abs(lo-riftAxis(la)),within=Math.exp(-Math.pow((la-0.2)/4.2,4));
  h-=0.30*Math.exp(-Math.pow(dx/0.30,2))*within;
  h+=0.17*Math.exp(-Math.pow((dx-0.62)/0.26,2))*within;
  h*=mix(0.10,1,sstep(0,0.85,sh-lo));
  return h<0.012?0.012:h;
}
function moisture(lo,la){
  var m=0.30+0.44*G(lo,la,36.70,-0.30,2.0,2.4)+0.36*G(lo,la,33.40,-0.40,2.3,2.2)
       +0.30*sstep(1.6,0.25,shore(la)-lo)+0.16*G(lo,la,35.0,-2.6,1.6,1.4);
  m-=0.42*sstep(0.1,2.6,la); m-=0.26*sstep(38.2,40.6,lo)*sstep(-4.0,0.5,la);
  return cl01(m);
}
var LON0=28,LON1=42,LAT0=3.5,LAT1=-6,NX=420,NZ=300,HG=new Float32Array(NX*NZ);
for(var gz=0;gz<NZ;gz++){var la0=LAT0+(LAT1-LAT0)*gz/(NZ-1);
  for(var gx=0;gx<NX;gx++)HG[gz*NX+gx]=elev(LON0+(LON1-LON0)*gx/(NX-1),la0);}
function sampleH(lo,la){
  var fx=(lo-LON0)/(LON1-LON0)*(NX-1),fz=(la-LAT0)/(LAT1-LAT0)*(NZ-1);
  if(fx<0||fz<0||fx>NX-1.01||fz>NZ-1.01)return -0.4;
  var x0=fx|0,z0=fz|0,tx=fx-x0,tz=fz-z0,i=z0*NX+x0;
  return mix(mix(HG[i],HG[i+1],tx),mix(HG[i+NX],HG[i+NX+1],tx),tz);
}
function sunShadow(lo,la,h){
  var t=0.028,blocked=0;
  for(var s=1;s<=42;s++){var d=s*t,hh=sampleH(lo+SUN.x*d,la-SUN.z*d),ray=h+SUN.y*d;
    if(hh>ray){var o=hh-ray;if(o>blocked)blocked=o;}}
  return 1-cl01(blocked*3.2);
}
function X(lo){return lo-35;} function Z(la){return -la-1.25;}
var DRY=[0x6F6246,0x9C8A5F,0xBFA878,0xA89968,0x8C8460],WET=[0x3C5A33,0x56753F,0x6E8C4B,0x40613A,0x2E4A2B];
function rampAt(set,t){var f=cl01(t)*4,i=Math.min(3,f|0),k=f-i,A=set[i],B=set[i+1];
  return [mix(A>>16&255,B>>16&255,k)/255,mix(A>>8&255,B>>8&255,k)/255,mix(A&255,B&255,k)/255];}

var geo=new THREE.PlaneGeometry(14,9.5,250,180);geo.rotateX(-Math.PI/2);
var pos=geo.attributes.position,cols=new Float32Array(pos.count*3);
for(var i=0;i<pos.count;i++){
  var x=pos.getX(i),z=pos.getZ(i),lo=35+x,la=-(z+1.25),h=elev(lo,la),r,g,b;
  pos.setY(i,h);
  if(h<0){var dep=cl01(-h/0.47),lk=lakeDepth(lo,la)>0;
    r=mix(0.26,0.03,dep);g=mix(0.56,0.14,dep);b=mix(0.57,0.27,dep);
    if(lk){r=mix(0.17,0.05,dep);g=mix(0.42,0.17,dep);b=mix(0.50,0.33,dep);}
  }else{
    var mo=moisture(lo,la),t=cl01((h-0.03)/0.95);
    var d=rampAt(DRY,0.25+t*0.9),w=rampAt(WET,0.18+t*0.95),k=sstep(0.26,0.72,mo);
    r=mix(d[0],w[0],k);g=mix(d[1],w[1],k);b=mix(d[2],w[2],k);
    var rock=sstep(0.80,1.05,h);r=mix(r,0.44,rock);g=mix(g,0.42,rock);b=mix(b,0.38,rock);
    var snow=sstep(1.08,1.22,h);r=mix(r,0.95,snow);g=mix(g,0.96,snow);b=mix(b,0.98,snow);
    var sa=sstep(0.30,0.02,shore(la)-lo)*sstep(0.16,0.03,h);
    r=mix(r,0.88,sa*0.8);g=mix(g,0.82,sa*0.8);b=mix(b,0.66,sa*0.8);
    var hN=sampleH(lo,la);
    var ao=cl01(1-(((sampleH(lo-0.09,la)+sampleH(lo+0.09,la)+sampleH(lo,la-0.09)+sampleH(lo,la+0.09))/4-hN)*1.6));
    var f=(0.52+0.48*sunShadow(lo,la,h))*mix(0.80,1,ao)*(0.95+0.1*vnoise(lo*14,la*14));
    r*=f;g*=f;b*=f;
  }
  cols[i*3]=cl01(r);cols[i*3+1]=cl01(g);cols[i*3+2]=cl01(b);
}
geo.setAttribute("color",new THREE.BufferAttribute(cols,3));geo.computeVertexNormals();
EAG.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95})));
var water=new THREE.Mesh(new THREE.PlaneGeometry(15.6,10.6),
  new THREE.MeshStandardMaterial({color:0x0E4A63,roughness:0.08,metalness:0.55,transparent:true,opacity:0.62}));
water.rotation.x=-Math.PI/2;water.position.y=0.004;EAG.add(water);

/* cirrus */
var cc=document.createElement("canvas");cc.width=cc.height=256;var cx2=cc.getContext("2d"),im=cx2.createImageData(256,256);
for(var p=0;p<65536;p++){var px=p%256,py=(p/256)|0,a=cl01((fbm(px/22,py/22,4)-0.52)*3.4);
  im.data[p*4]=255;im.data[p*4+1]=255;im.data[p*4+2]=255;im.data[p*4+3]=a*110;}
cx2.putImageData(im,0,0);
var ctex=new THREE.CanvasTexture(cc);ctex.wrapS=ctex.wrapT=THREE.RepeatWrapping;ctex.repeat.set(2,1.5);
var clouds=new THREE.Mesh(new THREE.PlaneGeometry(30,22),
  new THREE.MeshBasicMaterial({map:ctex,transparent:true,opacity:0.3,depthWrite:false}));
clouds.rotation.x=-Math.PI/2;clouds.position.y=3.1;EAG.add(clouds);

/* ================================================================
   B.  WORLD GLOBE
   ================================================================ */
var GLB=new THREE.Group();GLB.visible=false;scene.add(GLB);
var R=2.3;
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
var TW=2048,TH=1024,tc=document.createElement("canvas");tc.width=TW;tc.height=TH;
var g2=tc.getContext("2d");
g2.fillStyle="#0C3C58";g2.fillRect(0,0,TW,TH);
/* faint ocean depth mottle */
for(var oy=0;oy<TH;oy+=8)for(var ox=0;ox<TW;ox+=8){
  var nv=fbm(ox/90,oy/90,3);g2.fillStyle="rgba(255,255,255,"+(nv*0.035).toFixed(3)+")";g2.fillRect(ox,oy,8,8);}
function px(lo){return (lo+180)/360*TW;} function py(la){return (90-la)/180*TH;}
g2.lineJoin="round";
LAND.forEach(function(poly){
  g2.beginPath();
  poly.forEach(function(pt,i){ i?g2.lineTo(px(pt[0]),py(pt[1])):g2.moveTo(px(pt[0]),py(pt[1])); });
  g2.closePath();
  g2.fillStyle="#2E5F4A";g2.fill();
  g2.strokeStyle="rgba(212,175,55,.30)";g2.lineWidth=2.5;g2.stroke();
});
/* polar caps */
g2.fillStyle="#DDE7EC";g2.fillRect(0,0,TW,26);g2.fillRect(0,TH-56,TW,56);
/* graticule */
g2.strokeStyle="rgba(255,255,255,.10)";g2.lineWidth=1.5;
for(var gl=-150;gl<=150;gl+=30){g2.beginPath();g2.moveTo(px(gl),0);g2.lineTo(px(gl),TH);g2.stroke();}
for(var gt=-60;gt<=60;gt+=30){g2.beginPath();g2.moveTo(0,py(gt));g2.lineTo(TW,py(gt));g2.stroke();}
g2.strokeStyle="rgba(212,175,55,.22)";g2.beginPath();g2.moveTo(0,py(0));g2.lineTo(TW,py(0));g2.stroke();
var earth=new THREE.CanvasTexture(tc);earth.anisotropy=4;
if(earth.encoding!==undefined)earth.encoding=THREE.sRGBEncoding;
GLB.add(new THREE.Mesh(new THREE.SphereGeometry(R,96,64),
  new THREE.MeshStandardMaterial({map:earth,roughness:0.88,metalness:0.05})));
/* atmosphere */
var atm=new THREE.Mesh(new THREE.SphereGeometry(R*1.055,64,40),
  new THREE.MeshBasicMaterial({color:0x4FA7C9,transparent:true,opacity:0.12,side:THREE.BackSide,depthWrite:false}));
GLB.add(atm);
/* stars */
var sg=new THREE.BufferGeometry(),sp=new Float32Array(1200);
for(var si=0;si<400;si++){var th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1),rr=40+Math.random()*40;
  sp[si*3]=rr*Math.sin(ph)*Math.cos(th);sp[si*3+1]=rr*Math.cos(ph);sp[si*3+2]=rr*Math.sin(ph)*Math.sin(th);}
sg.setAttribute("position",new THREE.BufferAttribute(sp,3));
scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xBFD6E4,size:0.22,sizeAttenuation:true,transparent:true,opacity:0.55})));

function sph(la,lo,r){
  var pol=(90-la)*Math.PI/180,th=(lo+180)*Math.PI/180;
  return new THREE.Vector3(-r*Math.sin(pol)*Math.cos(th),r*Math.cos(pol),r*Math.sin(pol)*Math.sin(th));
}

/* ---------- markers ---------- */
var matOff=new THREE.MeshStandardMaterial({color:0xE9EFF4,roughness:0.45}),
    matOn=new THREE.MeshStandardMaterial({color:0xD4AF37,emissive:0x5A4607,roughness:0.3,metalness:0.4}),
    stemOff=new THREE.MeshStandardMaterial({color:0x9FB4C6,roughness:0.6}),
    stemOn=new THREE.MeshStandardMaterial({color:0x00A896,emissive:0x00392F,roughness:0.4});

var pins={},labels={};
Object.keys(P).forEach(function(k){
  var d=P[k],y=Math.max(0.02,elev(d[2],d[1])),g=new THREE.Group();
  g.position.set(X(d[2]),y,Z(d[1]));
  var st=new THREE.Mesh(new THREE.CylinderGeometry(0.011,0.011,0.30,6),stemOff);st.position.y=0.15;g.add(st);
  var hd=new THREE.Mesh(new THREE.SphereGeometry(0.046,16,12),matOff);hd.position.y=0.325;g.add(hd);
  var rg=new THREE.Mesh(new THREE.RingGeometry(0.055,0.075,24),
    new THREE.MeshBasicMaterial({color:0xD4AF37,transparent:true,opacity:0,side:THREE.DoubleSide}));
  rg.rotation.x=-Math.PI/2;rg.position.y=0.012;g.add(rg);
  g.userData={stem:st,head:hd,ring:rg,top:new THREE.Vector3(X(d[2]),y+0.42,Z(d[1]))};
  EAG.add(g);pins["ea_"+k]=g;
  var el=document.createElement("div");el.className="pin-label";el.textContent=d[0];labelBox.appendChild(el);labels["ea_"+k]=el;
});
var wpins={},wlabels={};
Object.keys(W).forEach(function(k){
  var d=W[k],v=sph(d[1],d[2],R),g=new THREE.Group();g.position.copy(v);
  var hd=new THREE.Mesh(new THREE.SphereGeometry(0.038,14,10),matOff);g.add(hd);
  var rg=new THREE.Mesh(new THREE.RingGeometry(0.055,0.08,22),
    new THREE.MeshBasicMaterial({color:0xD4AF37,transparent:true,opacity:0,side:THREE.DoubleSide}));
  rg.lookAt(v.clone().multiplyScalar(2));g.add(rg);
  g.userData={head:hd,ring:rg,dir:v.clone().normalize()};
  GLB.add(g);wpins[k]=g;
  var el=document.createElement("div");el.className="pin-label";el.textContent=d[0];el.style.display="none";
  labelBox.appendChild(el);wlabels[k]=el;
});

/* region labels (relief only) */
var GEO=[["KENYA",0.9,38.6,0],["TANZANIA",-4.6,35.2,0],["UGANDA",1.4,31.6,0],
         ["INDIAN OCEAN",-3.2,41.2,1],["LAKE VICTORIA",-1.2,33.3,1]];
var geoEls=GEO.map(function(d){
  var e=document.createElement("div");e.className="geo-label"+(d[3]?" sea":"");e.textContent=d[0];
  labelBox.appendChild(e);
  return {el:e,v:new THREE.Vector3(X(d[2]),d[3]?0.03:elev(d[2],d[1])+0.06,Z(d[1]))};
});

/* ---------- routes ---------- */
var routeMat=new THREE.MeshStandardMaterial({color:0xD4AF37,emissive:0x6A5208,emissiveIntensity:0.9,roughness:0.35,metalness:0.5});
var route=null,drawT=0,idxTotal=0,routeParent=EAG;
function clearRoute(){if(route){routeParent.remove(route);route.geometry.dispose();route=null;}}
function tubeFrom(pts,parent,rad){
  var g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,"catmullrom",0.2),
    Math.min(700,pts.length*6),rad,10,false);
  route=new THREE.Mesh(g,routeMat);routeParent=parent;parent.add(route);
  idxTotal=g.index.count;g.setDrawRange(0,0);drawT=0;
}
function makeRouteEA(t){
  clearRoute();var pts=[],lift=t.mode==="air"?1.05:0.40;
  for(var s=0;s<t.stops.length-1;s++){
    var a=pins["ea_"+t.stops[s]].userData.top,b=pins["ea_"+t.stops[s+1]].userData.top;
    if(a.distanceTo(b)<0.05)continue;
    var dd=a.distanceTo(b),hgt=lift*Math.min(1.7,0.45+dd*0.17);
    var mid=new THREE.Vector3().addVectors(a,b).multiplyScalar(0.5);mid.y+=hgt;
    var q=new THREE.QuadraticBezierCurve3(a.clone(),mid,b.clone());
    for(var j=(s===0?0:1);j<=28;j++)pts.push(q.getPoint(j/28));
  }
  if(pts.length>1)tubeFrom(pts,EAG,0.030);
}
function makeRouteW(t){
  clearRoute();var pts=[];
  for(var s=0;s<t.stops.length-1;s++){
    var va=wpins[t.stops[s]].userData.dir,vb=wpins[t.stops[s+1]].userData.dir;
    var ang=va.angleTo(vb); if(ang<0.004)continue;
    var n=Math.max(26,Math.round(ang*48)),lift=0.055+0.30*(ang/Math.PI);
    for(var j=(s===0?0:1);j<=n;j++){
      var tt=j/n,v=va.clone().lerp(vb,tt).normalize();
      pts.push(v.multiplyScalar(R*(1+lift*Math.sin(Math.PI*tt))));
    }
  }
  if(pts.length>1)tubeFrom(pts,GLB,0.022);
}

/* ---------- camera ---------- */
var homeEA={pos:new THREE.Vector3(1.4,8.0,8.4),tgt:new THREE.Vector3(1.1,0,0.9)};
var camPos=homeEA.pos.clone(),camTgt=homeEA.tgt.clone(),
    wantPos=homeEA.pos.clone(),wantTgt=homeEA.tgt.clone(),mx=0,my=0;
var globeQ=new THREE.Quaternion(),wantQ=new THREE.Quaternion(),spin=0;
function frameEA(t){
  if(!t){wantPos.copy(homeEA.pos);wantTgt.copy(homeEA.tgt);return;}
  var box=new THREE.Box3();
  t.stops.forEach(function(k){box.expandByPoint(pins["ea_"+k].userData.top);});
  var c=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  var span=Math.max(size.x,size.z,1.7),dist=span*1.70+2.7,narrow=window.innerWidth<880;
  wantTgt.set(c.x+(narrow?0:span*0.28),0,c.z+(narrow?span*0.32:0.1));
  wantPos.set(wantTgt.x-dist*0.16,dist*0.80,wantTgt.z+dist*0.70);
}
var FRONT=new THREE.Vector3(0,0.22,1).normalize();
function frameW(t){
  var narrow=window.innerWidth<880,dist=narrow?6.3:6.6;
  wantTgt.set(narrow?0:-1.0,narrow?0.9:0,0);
  wantPos.set(wantTgt.x,wantTgt.y+0.9,dist);
  if(t){
    var mid=new THREE.Vector3();
    t.stops.forEach(function(k){mid.add(wpins[k].userData.dir);});
    mid.normalize();
    wantQ.setFromUnitVectors(mid,FRONT);
  }
}

/* ---------- selection ---------- */
var current=null,shown={},DEF=["mara","amboseli","samburu","tsavoe","nakuru","diani","nairobi"];
function setEALabels(keys){
  Object.keys(labels).forEach(function(kk){
    var k=kk.slice(3),on=keys.indexOf(k)>-1,act=!!current&&current.region==="ea"&&current.stops.indexOf(k)>-1,g=pins[kk];
    shown[kk]=on&&MODE==="ea";labels[kk].style.display=shown[kk]?"block":"none";
    labels[kk].classList.toggle("on",act);
    g.visible=on;g.userData.head.material=act?matOn:matOff;g.userData.stem.material=act?stemOn:stemOff;
    g.userData.ring.material.opacity=act?0.55:0;
  });
}
function setWLabels(){
  var act=current&&current.region==="intl"?current.stops:[];
  Object.keys(wpins).forEach(function(k){
    var on=act.indexOf(k)>-1||k==="nbo",g=wpins[k],a=act.indexOf(k)>-1;
    g.visible=on;g.userData.head.material=a?matOn:matOff;g.userData.ring.material.opacity=a?0.6:0;
    wlabels[k].classList.toggle("on",a);
    wlabels[k].dataset.on=on?"1":"";
  });
}
setEALabels(DEF);

function select(id){
  var t=ALL.filter(function(x){return x.id===id;})[0];
  current=(current&&current.id===id)?null:t;
  Array.prototype.forEach.call(document.querySelectorAll(".trip"),function(b){
    b.setAttribute("aria-pressed",(current&&b.dataset.id===current.id)?"true":"false");});
  if(current){
    if(current.region==="ea"){
      setEALabels(current.stops.filter(function(v,j,a){return a.indexOf(v)===j;}));
      makeRouteEA(current);frameEA(current);
    }else{ setWLabels();makeRouteW(current);frameW(current); }
    detail.innerHTML='<div class="thumb" style="background-image:url('+
      sceneURL(KIND[current.id]||"mara",560,315)+')"></div>'+
      '<p class="route">'+seqOf(current).join(" <i>→</i> ")+'</p><p>'+current.blurb+'</p>'+
      '<div class="acts"><a class="btn sm" href="'+(current.href||"#enquire")+'">Full itinerary</a>'+
      '<a class="btn line sm" href="#enquire">Enquire</a>'+
      '<a class="btn line sm" href="https://wa.me/254722659377?text='+
      encodeURIComponent("Hello Maraways — can you quote "+current.name+"?")+'">WhatsApp</a></div>';
    if(selEl.querySelector('option[value="'+current.id+'"]')){selEl.value=current.id;refresh();}
  }else{
    clearRoute();detail.innerHTML="";
    if(MODE==="ea"){setEALabels(DEF);frameEA(null);}else{setWLabels();frameW(null);}
  }
}
listEl.addEventListener("click",function(e){
  var b=e.target.closest?e.target.closest(".trip"):null;if(b)select(b.dataset.id);
});

/* ---------- mode ---------- */
var mEA=document.getElementById("m-ea"),mW=document.getElementById("m-world");
function setMode(m){
  if(MODE===m)return;
  MODE=m;current=null;clearRoute();detail.innerHTML="";
  mEA.setAttribute("aria-selected",m==="ea");mW.setAttribute("aria-selected",m==="intl");
  EAG.visible=m==="ea";GLB.visible=m==="intl";
  geoEls.forEach(function(o){o.el.style.display=m==="ea"?"block":"none";});
  renderList();
  if(m==="ea"){setEALabels(DEF);setWLabels();frameEA(null);}
  else{setEALabels([]);setWLabels();frameW(null);}
  camPos.copy(wantPos);camTgt.copy(wantTgt);
}
mEA.addEventListener("click",function(){setMode("ea");});
mW.addEventListener("click",function(){setMode("intl");});
document.getElementById("nav-world").addEventListener("click",function(){setMode("intl");});

/* ---------- loop ---------- */
function resize(){var w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();MODE==="ea"?frameEA(current):frameW(current);}
window.addEventListener("resize",resize);resize();
if(!reduce)window.addEventListener("pointermove",function(e){
  mx=e.clientX/window.innerWidth-0.5;my=e.clientY/window.innerHeight-0.5;},{passive:true});
var active=true,rates=document.getElementById("rates");
function onScroll(){var past=rates.getBoundingClientRect().top<window.innerHeight*0.55;
  stage.classList.toggle("off",past);active=!past;}
window.addEventListener("scroll",onScroll,{passive:true});onScroll();

var v=new THREE.Vector3(),wp=new THREE.Vector3(),clock=new THREE.Clock();
function place(el,vec){
  v.copy(vec).project(camera);
  if(v.z>1){el.style.display="none";return false;}
  el.style.display="block";
  el.style.left=((v.x*0.5+0.5)*stage.clientWidth)+"px";
  el.style.top=((-v.y*0.5+0.5)*stage.clientHeight-6)+"px";
  return true;
}
function tick(){
  requestAnimationFrame(tick);
  var dt=Math.min(clock.getDelta(),0.05);
  if(!active)return;
  var k=reduce?1:1-Math.pow(0.0022,dt);
  camPos.lerp(wantPos,k);camTgt.lerp(wantTgt,k);
  camera.position.set(camPos.x+(reduce?0:mx*0.85),camPos.y+(reduce?0:-my*0.45),camPos.z);
  camera.lookAt(camTgt);

  if(MODE==="ea"){
    if(!reduce){ctex.offset.x+=dt*0.0035;ctex.offset.y-=dt*0.0012;}
    Object.keys(labels).forEach(function(kk){ if(shown[kk])place(labels[kk],pins[kk].userData.top); });
    geoEls.forEach(function(o){place(o.el,o.v);});
  }else{
    if(!current){ spin+=dt*0.055;
      wantQ.setFromUnitVectors(sph(12,-20+spin*57.3,1).normalize(),FRONT); }
    globeQ.slerp(wantQ,reduce?1:1-Math.pow(0.004,dt));
    GLB.quaternion.copy(globeQ);
    Object.keys(wpins).forEach(function(kk){
      var el=wlabels[kk];
      if(!el.dataset.on){el.style.display="none";return;}
      wp.copy(wpins[kk].userData.dir).applyQuaternion(globeQ).multiplyScalar(R);
      if(wp.dot(camera.position)<R*R*0.35){el.style.display="none";return;}
      place(el,wp.clone().multiplyScalar(1.05));
    });
  }
  if(route&&drawT<1){drawT=Math.min(1,drawT+dt*0.70);
    var e=1-Math.pow(1-drawT,3);route.geometry.setDrawRange(0,Math.floor(idxTotal*e/3)*3);}
  renderer.render(scene,camera);
}
tick();boot.classList.add("gone");
setTimeout(function(){if(!current&&listEl)select(EA[0].id);},900);
}
