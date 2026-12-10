function sr(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
function sky(x,w,h,stops){var g=x.createLinearGradient(0,0,0,h);
  stops.forEach(function(s){g.addColorStop(s[0],s[1]);});x.fillStyle=g;x.fillRect(0,0,w,h);}
function band(x,w,y0,y1,c0,c1){var g=x.createLinearGradient(0,y0,0,y1);
  g.addColorStop(0,c0);g.addColorStop(1,c1);x.fillStyle=g;x.fillRect(0,y0,w,y1-y0);}
function ridge(x,w,h,y0,amp,col,seed){
  var r=sr(seed),n=24,pts=[],i;
  for(i=0;i<=n;i++)pts.push([i/n*w,y0-Math.sin(i/n*3.3+seed)*amp*0.45-(r()-0.5)*amp]);
  x.beginPath();x.moveTo(0,h);x.lineTo(0,pts[0][1]);
  for(i=1;i<=n;i++)x.quadraticCurveTo(pts[i-1][0],pts[i-1][1],(pts[i][0]+pts[i-1][0])/2,(pts[i][1]+pts[i-1][1])/2);
  x.lineTo(w,pts[n][1]);x.lineTo(w,h);x.closePath();x.fillStyle=col;x.fill();
}
function disc(x,cx,cy,r,col,glow){
  if(glow){var g=x.createRadialGradient(cx,cy,r*0.6,cx,cy,r*5);
    g.addColorStop(0,glow);g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;
    x.beginPath();x.arc(cx,cy,r*5,0,6.3);x.fill();}
  x.fillStyle=col;x.beginPath();x.arc(cx,cy,r,0,6.3);x.fill();
}
function acacia(x,px,py,s,col){
  x.fillStyle=col;x.strokeStyle=col;x.lineCap="round";
  x.beginPath();x.moveTo(px-s*0.04,py);x.lineTo(px-s*0.013,py-s*0.44);
  x.lineTo(px+s*0.013,py-s*0.44);x.lineTo(px+s*0.04,py);x.closePath();x.fill();
  x.lineWidth=s*0.022;x.beginPath();
  x.moveTo(px,py-s*0.40);x.lineTo(px-s*0.23,py-s*0.53);
  x.moveTo(px,py-s*0.40);x.lineTo(px+s*0.23,py-s*0.52);x.stroke();
  x.beginPath();x.ellipse(px,py-s*0.60,s*0.42,s*0.115,0,0,6.3);x.fill();
  x.beginPath();x.ellipse(px-s*0.20,py-s*0.665,s*0.20,s*0.085,0,0,6.3);x.fill();
  x.beginPath();x.ellipse(px+s*0.19,py-s*0.655,s*0.22,s*0.09,0,0,6.3);x.fill();
}
function palm(x,px,py,s,col,lean){
  x.strokeStyle=col;x.lineCap="round";x.lineWidth=s*0.032;
  x.beginPath();x.moveTo(px,py);
  x.quadraticCurveTo(px+lean*s*0.14,py-s*0.46,px+lean*s*0.30,py-s*0.80);x.stroke();
  var tx=px+lean*s*0.30,ty=py-s*0.80;
  for(var i=0;i<7;i++){
    var a=-Math.PI*0.10-i*(Math.PI*0.80/6);
    x.lineWidth=s*0.026;x.beginPath();x.moveTo(tx,ty);
    x.quadraticCurveTo(tx+Math.cos(a)*s*0.20,ty+Math.sin(a)*s*0.20-s*0.07,
                       tx+Math.cos(a)*s*0.38,ty+Math.sin(a)*s*0.38+s*0.07);
    x.stroke();
  }
}
function elephant(x,px,py,s,col){
  x.fillStyle=col;x.strokeStyle=col;x.lineCap="round";
  [[-0.30,0.13],[-0.09,0.12],[0.16,0.12],[0.33,0.13]].forEach(function(l){
    x.fillRect(px+l[0]*s,py-0.31*s,l[1]*s,0.31*s);});
  x.beginPath();x.ellipse(px+0.02*s,py-0.48*s,0.42*s,0.27*s,0,0,6.3);x.fill();
  x.beginPath();x.ellipse(px-0.47*s,py-0.51*s,0.19*s,0.20*s,0,0,6.3);x.fill();
  x.beginPath();x.ellipse(px-0.38*s,py-0.49*s,0.16*s,0.21*s,0.18,0,6.3);x.fill();
  x.lineWidth=0.095*s;x.beginPath();x.moveTo(px-0.60*s,py-0.46*s);
  x.quadraticCurveTo(px-0.73*s,py-0.23*s,px-0.63*s,py-0.04*s);x.stroke();
  x.lineWidth=0.028*s;x.beginPath();x.moveTo(px+0.43*s,py-0.52*s);x.lineTo(px+0.50*s,py-0.27*s);x.stroke();
}
function giraffe(x,px,py,s,col){
  x.fillStyle=col;x.strokeStyle=col;x.lineCap="round";
  [[-0.15,0.042],[-0.03,0.038],[0.11,0.038],[0.21,0.042]].forEach(function(l){
    x.fillRect(px+l[0]*s,py-0.35*s,l[1]*s,0.35*s);});
  x.beginPath();x.ellipse(px+0.04*s,py-0.43*s,0.22*s,0.115*s,0,0,6.3);x.fill();
  x.lineWidth=0.062*s;x.beginPath();x.moveTo(px-0.12*s,py-0.48*s);
  x.quadraticCurveTo(px-0.31*s,py-0.72*s,px-0.30*s,py-0.93*s);x.stroke();
  x.beginPath();x.ellipse(px-0.33*s,py-0.97*s,0.07*s,0.042*s,-0.35,0,6.3);x.fill();
}
function grazer(x,px,py,s,col){
  x.fillStyle=col;x.strokeStyle=col;x.lineCap="round";
  [[-0.20,0.035],[-0.08,0.032],[0.08,0.032],[0.18,0.035]].forEach(function(l){
    x.fillRect(px+l[0]*s,py-0.22*s,l[1]*s,0.22*s);});
  x.beginPath();x.ellipse(px,py-0.30*s,0.26*s,0.125*s,0,0,6.3);x.fill();
  x.lineWidth=0.055*s;x.beginPath();x.moveTo(px-0.20*s,py-0.33*s);
  x.quadraticCurveTo(px-0.34*s,py-0.36*s,px-0.40*s,py-0.22*s);x.stroke();
  x.beginPath();x.ellipse(px-0.42*s,py-0.20*s,0.055*s,0.035*s,0.5,0,6.3);x.fill();
}
function flamingo(x,px,py,s,col){
  x.strokeStyle=col;x.fillStyle=col;x.lineCap="round";
  x.lineWidth=s*0.018;x.beginPath();x.moveTo(px,py);x.lineTo(px-s*0.01,py-s*0.25);x.stroke();
  x.beginPath();x.ellipse(px,py-s*0.32,s*0.14,s*0.072,0,0,6.3);x.fill();
  x.lineWidth=s*0.026;x.beginPath();x.moveTo(px-s*0.08,py-s*0.36);
  x.quadraticCurveTo(px-s*0.23,py-s*0.50,px-s*0.14,py-s*0.59);x.stroke();
  x.beginPath();x.ellipse(px-s*0.17,py-s*0.605,s*0.045,s*0.028,-0.5,0,6.3);x.fill();
}
function dhowBoat(x,px,py,s,col){
  x.fillStyle=col;
  x.beginPath();x.moveTo(px-0.50*s,py-0.03*s);x.quadraticCurveTo(px,py+0.10*s,px+0.50*s,py-0.04*s);
  x.lineTo(px+0.40*s,py-0.10*s);x.lineTo(px-0.44*s,py-0.09*s);x.closePath();x.fill();
  x.beginPath();x.moveTo(px-0.06*s,py-0.11*s);x.lineTo(px-0.06*s,py-0.74*s);
  x.lineTo(px+0.44*s,py-0.12*s);x.closePath();x.fill();
}
function birds(x,w,h,n,col,seed){
  var r=sr(seed);x.strokeStyle=col;x.lineCap="round";
  for(var i=0;i<n;i++){
    var bx=w*(0.1+r()*0.8),by=h*(0.08+r()*0.26),s=h*(0.012+r()*0.016);
    x.lineWidth=Math.max(1,s*0.22);x.beginPath();
    x.moveTo(bx-s,by);x.quadraticCurveTo(bx-s*0.4,by-s*0.6,bx,by-s*0.08);
    x.quadraticCurveTo(bx+s*0.4,by-s*0.6,bx+s,by);x.stroke();
  }
}
function peak(x,cx,baseY,wd,ht,col,snow){
  x.beginPath();x.moveTo(cx-wd,baseY);x.lineTo(cx-wd*0.24,baseY-ht*0.90);
  x.lineTo(cx-wd*0.04,baseY-ht);x.lineTo(cx+wd*0.18,baseY-ht*0.93);
  x.lineTo(cx+wd,baseY);x.closePath();
  x.save();x.clip();x.fillStyle=col;x.fillRect(cx-wd,baseY-ht,wd*2,ht);
  x.fillStyle=snow;x.beginPath();x.moveTo(cx-wd,baseY-ht*0.78);
  x.lineTo(cx-wd*0.4,baseY-ht*0.84);x.lineTo(cx,baseY-ht*0.74);
  x.lineTo(cx+wd*0.5,baseY-ht*0.86);x.lineTo(cx+wd,baseY-ht*0.80);
  x.lineTo(cx+wd,baseY-ht);x.lineTo(cx-wd,baseY-ht);x.closePath();x.fill();x.restore();
}
function grain(x,w,h){
  var r=sr(97);x.globalAlpha=0.05;
  for(var i=0;i<900;i++){x.fillStyle=r()>0.5?"#fff":"#000";
    x.fillRect(r()*w,r()*h,1.6,1.6);}
  x.globalAlpha=1;
  var g=x.createRadialGradient(w/2,h*0.42,h*0.2,w/2,h*0.5,h*1.05);
  g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(7,31,52,.38)");
  x.fillStyle=g;x.fillRect(0,0,w,h);
}
var SCENES={
 mara:function(x,w,h){
   sky(x,w,h,[[0,"#1C3A60"],[.34,"#6B6F85"],[.58,"#D4854E"],[.74,"#F3C277"]]);
   disc(x,w*0.70,h*0.615,h*0.075,"#FFE2A4","rgba(255,196,110,.42)");
   ridge(x,w,h,h*0.63,h*0.035,"#46506A",3);ridge(x,w,h,h*0.70,h*0.028,"#2E3850",8);
   band(x,w,h*0.72,h,"#3B3524","#1C1A12");
   acacia(x,w*0.17,h*0.80,h*0.60,"#14130D");
   acacia(x,w*0.86,h*0.755,h*0.42,"#14130D");
   giraffe(x,w*0.54,h*0.815,h*0.34,"#141208");
   giraffe(x,w*0.62,h*0.845,h*0.27,"#141208");
   birds(x,w,h,7,"rgba(20,18,12,.75)",5);
 },
 amboseli:function(x,w,h){
   sky(x,w,h,[[0,"#123F6C"],[.42,"#6098BE"],[.72,"#D9D6C2"],[.84,"#E6D9B8"]]);
   peak(x,w*0.62,h*0.68,w*0.40,h*0.40,"#33506B","#EDF4F7");
   x.fillStyle="rgba(222,226,214,.55)";x.fillRect(0,h*0.63,w,h*0.07);
   ridge(x,w,h,h*0.70,h*0.016,"#6E7A5E",4);
   band(x,w,h*0.71,h,"#958C5C","#5E5838");
   elephant(x,w*0.29,h*0.90,h*0.40,"#1B2016");
   elephant(x,w*0.45,h*0.855,h*0.29,"#1B2016");
   elephant(x,w*0.555,h*0.825,h*0.21,"#232A1C");
   acacia(x,w*0.90,h*0.84,h*0.38,"#1B2016");
   birds(x,w,h,5,"rgba(30,40,30,.6)",11);
 },
 samburu:function(x,w,h){
   sky(x,w,h,[[0,"#5A86AC"],[.42,"#B6B392"],[.68,"#E2C899"],[.8,"#EDD7A8"]]);
   ridge(x,w,h,h*0.56,h*0.05,"#8A6B4B",2);ridge(x,w,h,h*0.66,h*0.03,"#6B5137",6);
   band(x,w,h*0.68,h,"#B7935E","#7E6440");
   acacia(x,w*0.22,h*0.84,h*0.52,"#2B1E12");
   acacia(x,w*0.78,h*0.80,h*0.36,"#2B1E12");
   grazer(x,w*0.52,h*0.88,h*0.30,"#2B1E12");
   birds(x,w,h,4,"rgba(50,36,22,.6)",13);
 },
 nakuru:function(x,w,h){
   sky(x,w,h,[[0,"#2B4E76"],[.44,"#9FA9C2"],[.7,"#E3B3B3"],[.82,"#F0CFC2"]]);
   ridge(x,w,h,h*0.54,h*0.04,"#4D5B74",7);
   band(x,w,h*0.58,h,"#9FB3C4","#D2DEE2");
   x.globalAlpha=0.5;x.fillStyle="#fff";
   for(var i=0;i<16;i++)x.fillRect(w*0.05+i*w*0.057,h*(0.64+((i*37)%11)/42),w*0.03,1.5);
   x.globalAlpha=1;
   [[0.18,0.80,0.30],[0.28,0.86,0.34],[0.40,0.78,0.26],[0.55,0.88,0.36],
    [0.66,0.80,0.28],[0.78,0.90,0.33],[0.88,0.82,0.26]].forEach(function(f,i){
     flamingo(x,w*f[0],h*f[1],h*f[2],i%3?"#E0607E":"#EE8FA4");});
   birds(x,w,h,6,"rgba(224,96,126,.7)",21);
 },
 crater:function(x,w,h){
   sky(x,w,h,[[0,"#1D4A70"],[.44,"#7FA7C3"],[.72,"#C9D7C8"]]);
   ridge(x,w,h,h*0.45,h*0.05,"#2F4A38",9);ridge(x,w,h,h*0.56,h*0.03,"#3C5C41",4);
   band(x,w,h*0.60,h,"#75905A","#49663D");
   x.fillStyle="rgba(180,204,210,.75)";
   x.beginPath();x.ellipse(w*0.70,h*0.70,w*0.20,h*0.035,0,0,6.3);x.fill();
   grazer(x,w*0.26,h*0.86,h*0.26,"#1E2718");
   grazer(x,w*0.37,h*0.90,h*0.30,"#1E2718");
   grazer(x,w*0.47,h*0.83,h*0.21,"#27311F");
   acacia(x,w*0.86,h*0.82,h*0.34,"#1E2718");
 },
 tsavo:function(x,w,h){
   sky(x,w,h,[[0,"#2E5A80"],[.44,"#A58A75"],[.7,"#D9A271"],[.82,"#E9C295"]]);
   ridge(x,w,h,h*0.58,h*0.04,"#7A4F3A",5);
   band(x,w,h*0.64,h,"#A8542F","#6E3A22");
   elephant(x,w*0.33,h*0.90,h*0.42,"#3B1C11");
   elephant(x,w*0.50,h*0.855,h*0.28,"#3B1C11");
   acacia(x,w*0.80,h*0.84,h*0.40,"#2E1710");
   birds(x,w,h,5,"rgba(60,30,18,.6)",17);
 },
 beach:function(x,w,h){
   sky(x,w,h,[[0,"#1A7CB0"],[.34,"#62BEDA"],[.52,"#B9E6EE"]]);
   disc(x,w*0.80,h*0.17,h*0.055,"#FFF6DC","rgba(255,246,220,.5)");
   band(x,w,h*0.50,h*0.60,"#0C6B8C","#12889E");
   band(x,w,h*0.60,h*0.68,"#19A7B8","#38C6C4");
   band(x,w,h*0.68,h*0.75,"#5FD9CE","#93E9DC");
   x.fillStyle="rgba(255,255,255,.75)";
   for(var i=0;i<5;i++)x.fillRect(0,h*(0.735+i*0.012),w,h*0.004);
   band(x,w,h*0.75,h,"#F0E4C8","#D6C3A0");
   palm(x,w*0.13,h*0.95,h*0.98,"#11312E",-0.55);
   palm(x,w*0.27,h*0.99,h*0.76,"#11312E",0.40);
   palm(x,w*0.92,h*0.93,h*0.84,"#11312E",0.55);
   birds(x,w,h,4,"rgba(20,50,56,.5)",29);
 },
 dhow:function(x,w,h){
   sky(x,w,h,[[0,"#36306C"],[.36,"#B8566B"],[.60,"#EE9F5C"],[.72,"#FBD48D"]]);
   disc(x,w*0.34,h*0.645,h*0.095,"#FFE9B4","rgba(255,180,110,.5)");
   band(x,w,h*0.68,h,"#9A5A6B","#2A2347");
   x.globalAlpha=0.55;x.fillStyle="#FFD79A";
   for(var i=0;i<14;i++){var yy=h*(0.69+i*0.021),ww=w*(0.05+i*0.008);
     x.fillRect(w*0.34-ww/2,yy,ww,h*0.006);}
   x.globalAlpha=1;
   dhowBoat(x,w*0.62,h*0.80,h*0.44,"#16202F");
   birds(x,w,h,6,"rgba(22,32,47,.7)",33);
 },
 dubai:function(x,w,h){
   sky(x,w,h,[[0,"#17254F"],[.4,"#5E4A80"],[.66,"#D4795F"],[.8,"#F3B37A"]]);
   disc(x,w*0.24,h*0.66,h*0.07,"#FFE0A8","rgba(255,170,110,.45)");
   var r=sr(41);x.fillStyle="#141E35";
   for(var i=0;i<22;i++){var bw=w*(0.02+r()*0.04),bx=w*0.04+i*w*0.043,bh=h*(0.12+r()*0.34);
     x.fillRect(bx,h*0.74-bh,bw,bh+h*0.3);}
   x.fillStyle="#0E1628";
   x.beginPath();x.moveTo(w*0.56,h*0.74);x.lineTo(w*0.595,h*0.10);
   x.lineTo(w*0.63,h*0.74);x.closePath();x.fill();
   band(x,w,h*0.74,h,"#1B2A46","#0C1526");
   x.globalAlpha=0.4;x.fillStyle="#FFD79A";
   for(var j=0;j<10;j++)x.fillRect(w*(0.1+j*0.08),h*0.76+j%3*h*0.03,w*0.04,2);
   x.globalAlpha=1;
 }
};
var sceneCache={};
function sceneURL(kind,w,h){
  var k=kind+"_"+w;
  if(!sceneCache[k]){
    var c=document.createElement("canvas");c.width=w;c.height=h;
    var x=c.getContext("2d");(SCENES[kind]||SCENES.mara)(x,w,h);grain(x,w,h);
    sceneCache[k]=c.toDataURL("image/jpeg",0.84);
  }
  return sceneCache[k];
}


