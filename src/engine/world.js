(() => {
  'use strict';
  const {sin,cos,PI}=Math,TAU=PI*2;
  const palettes=[
    {road:'#545463',edge:'#bd9264',sand:'#f5cc8a',rock:['#9f6757','#cb8c65','#b57450'],grass:['#bdaf51','#dfb757','#849541'],leaf:['#467148','#235d50','#638140'],water:'#239699',shallow:'#5fd3bf'},
    {road:'#53616a',edge:'#ab9678',sand:'#aeb989',rock:['#72787a','#898985','#a1a298'],grass:['#73944c','#9fc668','#B5BC64'],leaf:['#22604c','#326953','#41835b'],water:'#208b93',shallow:'#72d7c6'},
    {road:'#504963',edge:'#d67f58',sand:'#dd906a',rock:['#b45445','#db7951','#953d40'],grass:['#e6a564','#e28e57','#b56a4f'],leaf:['#488978','#557456','#88a162'],water:'#447481',shallow:'#90c1a5'}
  ];
  function randomSource(seed) {
    return ()=>{
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    };
  }
  // Blend straight roads, climbing turns and switchbacks. A new seed changes
  // the course, while revisiting any stretch of the same ride is deterministic.
  let seed=0;
  function setSeed(n){seed=n|0;}
  function hash(i,salt) {
    let x=(Math.imul(i,1566083941)^seed^Math.imul(salt,374761393))|0;
    x=Math.imul(x^(x>>>16),0x7feb352d);
    x=Math.imul(x^(x>>>15),0x846ca68b);
    return ((x^(x>>>16))>>>0)/4294967296;
  }
  function ease(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);}
  function terrainStyle(i,t){
    if(i===0)return 0;
    return (Math.floor(hash(Math.floor(i/4),t+50)*4)+i*3+400000)%4;
  }
  function road(z,t){
    const i=Math.floor(z/300),u=z-i*300,style=terrainStyle(i,t);
    const sign=hash(i,t+83)<.5?-1:1;
    const offset=k=>k===0?0:(hash(k,t+61)-.5)*39;
    const start=i===0?86:0;
    const q=Math.max(0,(u-start)/(300-start));
    const w=ease(q*4)*ease((1-q)*4);
    const base=offset(i)*(1-ease(q))+offset(i+1)*ease(q);
    const phase=2*PI*q;
    const curve=style===0?9*sin(phase):style===1?13*sin(phase*2)+3*sin(phase*3):
      style===2?4.5*sin(phase*.82):18*sin(phase*1.4)+4*sin(phase*3.1);
    return base+w*curve*sign*(t===1?1.12:1);
  }
  function slope(z,t){return (road(z+.25,t)-road(z-.25,t))*2;}
  function width(z,t){
    const i=Math.floor(z/300),u=z-i*300,k=terrainStyle(i,t);
    const change=[.18,-.82,.63,-.51][k];
    return 4.56+change*ease(u/58)*ease((300-u)/60)+.08*sin(z*.041);
  }
  function elevation(z,t){
    const i=Math.floor(z/300),u=(z-i*300)/300;
    const peak=(t===0?6.8:t===1?11:8.5)*(.61+.39*hash(i,107+t));
    return peak*sin(PI*u)**2 + (t===0?.54:1.24)*sin(z*.038)**2;
  }
  function grade(z,t){return (elevation(z+.5,t)-elevation(z-.5,t))/Math.hypot(1,slope(z,t));}
  function atLane(z,lane,t){return road(z,t)+lane*Math.hypot(1,slope(z,t));}
  function section(z,t){
    return [['Promenade','Hillside','Sunset straight','Cliff bends'],
      ['Cedar rise','Summit turns','Pine valley','Ridge pass'],
      ['Red flats','Coyote bends','Salt straight','Canyon pass']][t][terrainStyle(Math.floor(z/300),t)];
  }
  function radial(m,x,y,z,r,h,top,c,n=8,skew=0,rot=0,rz=1) {
    const at=(i,R,Y)=>[x+R*cos(i*TAU/n+rot)+(Y?skew:0),y+Y,z+R*sin(i*TAU/n+rot)*rz];
    for(let i=0;i<n;i++){
      let a=at(i,r,0),b=at(i+1,r,0),d=at(i,top,h),e=at(i+1,top,h);
      if(!top) m.tri(a,b,d,c);
      else {m.quad(a,b,e,d,c);m.tri(d,e,[x+skew,y+h,z],c);}
    }
  }
  function chunk(index,t) {
    const m=new Mesh(),p=palettes[t],rand=randomSource((80643+index*611+t*15209)^seed),pick=a=>a[Math.floor(rand()*a.length)];
    const start=index*32;
    const scale=z=>Math.hypot(1,slope(z,t));
    const X=(z,u)=>{
      const shift=(width(z,t)-4.56)*Math.sign(u)*Math.min(1,Math.abs(u)/4.56);
      return road(z,t)+scale(z)*(u+shift);
    };
    const point=(z,u,h)=>[X(z,u),h,z];
    const shore=z=>9+1.7*sin(.12*z)+1.6*cos(.087*z+1);
    function band(a,b,u,v,h,c){
      m.quad(point(a,u,h),point(a,v,h),point(b,v,h),point(b,u,h),c);
    }
    function stone(x,y,z,r,high=1) {
      const c=pick(p.rock),n=5+Math.floor(rand()*3),rot=rand()*3;
      radial(m,x,y-.15*r,z,r,r*high*.77,r*.62,c,n,.19*r,rot,.77);
      radial(m,x+.19*r,y+.62*r*high-.15*r*(1-high),z,.62*r,r*high*.32,.18*r,c,n,-.17*r,rot,.77);
    }
    function shrub(x,y,z,r) {
      const c=pick(p.leaf);
      radial(m,x,y,z,r,r*.9,r*.5,c,6,.05);
      radial(m,x+.05,y+r*.9,z,r*.5,r*.25,0,c,6,-.05);
    }
    function tree(x,y,z,s) {
      if(t===2) {
        radial(m,x,y,z,.175*s,2.85*s,.15*s,p.leaf[0],7);
        for(const d of [-1,1]){
          const k=(d===1?1.15:1.65)*s;
          m.box(x+d*.27*s,y+k,z,.66*s,.26*s,.27*s,p.leaf[0]);
          radial(m,x+d*.54*s,y+k-.1*s,z,.145*s,(.62+rand()*.51)*s,.12*s,p.leaf[0],6);
        } return;
      }
      radial(m,x,y-.2,z,.23*s,3.9*s,.115*s,'#704735',7,.13*s);
      if(t===1||rand()<.24) {
        for (let j=0;j<3;j++) {
          const r=(1.95-j*.39)*s*(t===0?.5:1);
          radial(m,x,y+s*(1.05+1.42*j),z,r,3.55*s,0,p.leaf[j],8,.12,j*.48);
        }
      }else{
        for(let j=0;j<5;j++){
          const a=j*2.3,r=(j?1.22:0)*s;
          let xx=x+r*cos(a),zz=z+r*sin(a),Y=y+s*(j?3.15+rand()*.5:4.05),R=(1.29+rand()*.54)*s;
          radial(m,xx,Y-.58*s,zz,.28*R,.7*s,R,p.leaf[1],7);
          radial(m,xx,Y+.12*s,zz,R,.88*s,.57*R,p.leaf[j%3],7,.05);
        }
      }
    }
    function cottage(x,z) {
      const c=t===1?'#884f36':'#fff0ce',roof=t===1?'#345368':'#c74f2e';
      m.box(x,1.55,z,5,3.2,6,c);
      for(const d of [-1,1]){
        m.tri([x-2.5,3.15,z+3*d],[x,4.65,z+3*d],[x+2.5,3.15,z+3*d],c);
        m.quad([x,4.72,z-3.4],[x,4.72,z+3.4],[x+2.95*d,3,z+3.4],[x+2.95*d,3,z-3.4],roof);
        for(let j=-4;j<=4;j++){
          const a=z+j*.74;
          m.quad([x,4.735,a],[x,4.735,a+.035],[x+2.95*d,3.015,a+.035],[x+2.95*d,3.015,a],t?'#567080':'#ea8761');
        }
        m.box(x+1.32*d,1.6,z-3.02,.98,1.14,.08,'#235263');
        m.box(x+1.32*d,1.6,z-3.08,.065,1.14,.06,c);
        m.box(x+2.51,1.6,z+d*1.75,.06,1.3,1.2,'#244451');
        m.box(x+2.57,1.6,z+d*1.75,.08,.06,1.2,c);
      }
      m.box(x+2.51,1.04,z,.12,2.08,.98,'#397578');m.box(x+1.55,4,z+1.75,.63,2,.6,c);
      m.box(x+1.55,5,z+1.75,.75,.19,.73,roof);
    }
    function boat(x,z) {
      const y=-1.87;
      radial(m,x,y-.12,z,.63,.48,.85,'#fff7df',8,0,0,2.38);
      radial(m,x,y+.37,z,.71,.03,.71,'#a86546',8,0,0,2.38);
      m.box(x,y+2.37,z,.074,4.35,.074,'#e5ddd2');
      m.tri([x,y+4.44,z],[x,y+.78,z],[x+1.68,y+.93,z-.95],'#fff3ca');
      m.tri([x,y+3.8,z+.08],[x,y+.76,z+.1],[x-.58,y+.83,z+1.56],'#f88047');
    }
    function tower(x,z){
      radial(m,x,-2.4,z,3.8,2.7,2.65,p.rock[0],9);
      for(let j=0;j<4;j++)radial(m,x,.3+j*1.3,z,1.5-.13*j,1.3,1.37-.13*j,j%2?'#f7eee1':'#cf4336',12);
      radial(m,x,5.5,z,1.38,.27,1.38,'#364051',12);radial(m,x,5.77,z,.79,1.13,.79,'#ffdc78',10);
      radial(m,x,6.9,z,1.2,.95,0,'#bf432c',10);
    }
    function terrain(z) {
      const s=shore(z),v=sin(z*.23),g=sin(z*.13+.5);
      const land=[[-85,5],[-29,2+v],[-18,.08],[-12,.025],[-6,0],[-4.7,0],[4.7,0],[5.8,0]];
      if(t===2)return [...land,[10,.09],[17,.18],[30,1+g],[85,4]];
      return [...land,[s*.25+4.35,.015],[s,-.12],[s+1.2,-1.34],[s+1.9,-1.9],[s+2.4,-2.12],[s+5,-2.32],[s+9,-2.4],[85,-2.4]];
    }
    const terrainColors=[p.grass[0],p.grass[1],p.grass[1],p.grass[0],p.grass[2],p.edge,p.grass[2],p.grass[1],p.grass[0],p.rock[0],p.sand,'#e0fff1',p.shallow,p.water,p.water];
    for(let z=start;z<start+32;z+=2) {
      const a=terrain(z),b=terrain(z+2);
      for(let j=0;j<a.length-1;j++){
        m.material=j>=11?2:1;
        const col=t===2&&j>=7?['#e6a164','#e8a768','#d48762','#b76551'][j-7]:terrainColors[j];
        m.quad(point(z,...a[j]),point(z,...a[j+1]),point(z+2,...b[j+1]),point(z+2,...b[j]),col);
      }
      m.material=1;
      band(z,z+2,-4.56,4.56,.025,p.road);
      for(const side of [-1,1]){
        band(z,z+2,side*4.23,side*4.35,.038,'#f3edd9');
        band(z,z+2,side*.069,side*.161,.04,'#ffc150');
        band(z,z+2,side*4.48,side*4.58,.036,'#847877');
      }
      m.material=0;
      if(t!==2&&index%5!==2) {
        const a=point(z,4.96,.68),b=point(z+2,4.96,.68);
        m.quad(a,b,[b[0],.48,z+2],[a[0],.48,z],'#88959a');
        m.quad(a,b,[b[0]+.12,.68,z+2],[a[0]+.12,.68,z],'#d7d6c8');
        if(z%4===0){
          m.box(a[0]+.09,.35,z,.13,.72,.16,'#616778');m.box(a[0]-.018,.6,z,.05,.12,.17,'#ffae39');
        }
      }
      if(z%16===0){
        const x=X(z,-4.95);
        m.box(x,.49,z,.14,.98,.18,'#efe9dd');m.box(x,.79,z,.15,.23,.19,'#263648');m.box(x,.8,z-.105,.12,.09,.025,'#ff8353');
      }
      for(let j=0;j<19;j++) {
        const Z=z+rand()*2,side=rand()<.68?-1:1,x=X(Z,side*(4.65+rand()*(side>0?1.7:5.1)));
        const h=.1+.28*rand(),c=pick([p.grass[2],p.grass[1],'#e4c96c',p.leaf[2]]);
        for(let d=-1;d<=1;d++)
          m.tri([x-.038,.016,Z+d*.036],[x+.038,.016,Z+d*.036],[x+d*h*.57,h*(.7+rand()*.5),Z+.09],c);
        if(j%4===0)radial(m,x,h*.86,Z,.06,.08,.109,pick(t===1?['#c7a8ff','#faf5c8']:['#ffe051','#fff7d0','#ff8741']),4);
      }
      for (let j=0;j<4;j++) {
        const Z=z+rand()*2;
        const x=X(Z,-6-rand()*15),r=rand()*.86+.33;
        if(j===0&&t===2) stone(x,0,Z,r);
        else shrub(x,0,Z,r*(t===2?.55:1));
      }
      if(t!==2) {
        const r=rand()*1.35+.45;
        if(rand()<.64)stone(X(z,shore(z)+1.3+rand()*2),-1.95,z,r);
        if(rand()<.27)shrub(X(z,5.88),0,z,.47);
      }
    }
    const mod=Math.floor(hash(index,t+28)*12);
    for(let j=0;j<7+Math.floor(hash(index,t+20)*16);j++) {
      const z=start+rand()*32;
      if((mod===1||mod===5)&&Math.abs(z-start-15)<5)continue;
      const u=-7.8-rand()*15;
      if(j%3===0||t===2)stone(X(z,u),0,z,1+rand()*2.4,1.06);
      else tree(X(z,u),0,z,.72+rand()*.74);
    }
    if(mod===1||mod===5) {
      const z=start+15;
      if(t!==2)cottage(X(z,-10.9),z);
      else for(let j=0;j<4;j++)tree(X(z+j*1.6,-9-rand()*3),0,z+j*1.6,1.1);
    }
    if(t===0) {
      if(mod===3) tower(X(start+12,16),start+12);
      if(mod===0||mod===6||mod===4)boat(X(start+9,17.7),start+9);
      if(mod===2) for(let j=0;j<3;j++){
        const z=start+6+j*7,x=X(z,6.9);
        m.box(x,1.08,z,.075,2.16,.075,'#f7ead6');
        for(let k=0;k<10;k++){
          const rim=i=>[x+1.38*cos(i*TAU/10),1.85,z+1.38*sin(i*TAU/10)];
          m.tri([x,2.39,z],rim(k),rim(k+1),k%2?'#fdf6cb':['#ee7048','#208d9c','#f7b128'][j]);
        }
      }
    }
    if(t===1){
      for(let j=0;j<13;j++) {
        const z=start+rand()*32,x=X(z,18+rand()*6);
        stone(x,-2.56,z,3.4,1.05);tree(x,-.35,z,.91+rand()*.67);
      }
      for(let j=0;j<3;j++){const z=start+j*12+1;tree(X(z,6.8),0,z,.75+rand()*.37);}
    }
    if(t===2) {
      for(let j=0;j<16;j++){
        const z=start+rand()*32,x=X(z,6+rand()*14);
        if(j%3)tree(x,0,z,rand()*.8+.59);else shrub(x,.04,z,.72);
      }
      for(const d of [-1,1]){
        const z=start+11+rand()*10,x=X(z,d*(16+rand()*7)),r=3+rand()*3;
        const layers=2+Math.floor(rand()*4);
        for(let j=0;j<layers;j++)radial(m,x,j*1.8,z,r*(1-.14*j),1.81,r*(.86-.14*j),j===layers-1?'#eb965b':p.rock[j%3],7,0,.4,1.46);
      }
    }
    // Lay the entire strip over the same height field used by the tyres.
    // Coastal water stays level, even as the cliffs climb above it.
    const levels=new Map();
    for(let j=0;j<m.data.length;j+=10){
      const z=m.data[j+2];
      if(!levels.has(z))levels.set(z,[elevation(z,t),grade(z,t)*scale(z)]);
      const [h,g]=levels.get(z);
      if(t===0){
        const side=(m.data[j]-road(z,t))/scale(z);
        const blend=ease((side-shore(z)+.15)/1.89);
        m.data[j+1]+=h*(1-blend);
      }else m.data[j+1]+=h;
      m.data[j+5]-=g*m.data[j+4];
      const norm=Math.hypot(m.data[j+3],m.data[j+4],m.data[j+5])||1;
      for(let k=3;k<=5;k++)m.data[j+k]/=norm;
    }
    return m;
  }
  class Landscape {
    constructor(renderer,theme){ this.renderer=renderer;this.theme=theme;this.parts=new Map(); }
    around(z,range,ahead=0) {
      const lo=Math.floor((z-range)/32),hi=Math.floor((z+Math.max(range,ahead))/32),items=[];
      for(const [i,model] of this.parts) if(i<lo||i>hi){this.renderer.free(model);this.parts.delete(i);}
      for(let i=lo;i<=hi;i++){
        if(!this.parts.has(i)) this.parts.set(i,this.renderer.upload(chunk(i,this.theme)));
        items.push({model:this.parts.get(i)});
      }
      return items;
    }
    destroy(){for(const obj of this.parts.values())this.renderer.free(obj);this.parts.clear();}
  }
  window.World={road,slope,width,elevation,grade,atLane,section,setSeed,hash,Landscape,radial,chunk};
})();
