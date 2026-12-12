// A tiny, dependency-free renderer. World units are metres, +Z is down the road.
(() => {
  'use strict';
  const colors = new Map();
  function rgb(hex) {
    if (!colors.has(hex)) {
      const c = parseInt(hex.slice(1),16);
      colors.set(hex, [(c>>16)/255, (c>>8&255)/255, (c&255)/255]);
    }
    return colors.get(hex);
  }
  class Mesh {
    constructor() { this.data = []; this.material = 0; }
    tri(a,b,c,color) {
      const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
      const i=v*z-w*y,j=w*x-u*z,k=u*y-v*x, inv=1/(Math.hypot(i,j,k)||1);
      const [r,g,blue]=rgb(color);
      for (const p of [a,b,c]) this.data.push(p[0],p[1],p[2],i*inv,j*inv,k*inv,r,g,blue,this.material);
    }
    quad(a,b,c,d,color) { this.tri(a,b,c,color);this.tri(c,d,a,color); }
    box(x,y,z,w,h,l,c) {
      const a=x-w/2,b=x+w/2,r=y-h/2,s=y+h/2,t=z-l/2,u=z+l/2;
      const P=[a,r,t],Q=[b,r,t],R=[b,r,u],S=[a,r,u],A=[a,s,t],B=[b,s,t],C=[b,s,u],D=[a,s,u];
      this.quad(A,B,C,D,c);this.quad(P,Q,R,S,c);this.quad(A,B,Q,P,c);
      this.quad(C,D,S,R,c);this.quad(B,C,R,Q,c);this.quad(A,D,S,P,c);
    }
  }
  const common=`
    precision highp float;
    uniform vec3 center, origin;
    uniform vec2 turn, heading, pitch, sun, incline;
    uniform float span, aspect, shadowSize, time, lens, framing;
    uniform bool sky;
    mat3 spin(vec2 t) {return mat3(t.x,0.,-t.y,0.,1.,0.,t.y,0.,t.x);}
    vec3 shadowPos(vec3 p) {return vec3((p.xz-p.y*sun)/shadowSize,-p.y/40.);}
  `;
  const vertex=`#version 300 es
    ${common}
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 tint;
    layout(location=3) in float kind;
    out vec3 world, n, base, shadeCoord;
    out float material;
    uniform bool lightPass;
    void main() {
      if(sky){
        vec2 plane=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
        gl_Position=vec4(plane,1.,1.);
        world=spin(heading)*vec3((plane.x-framing)*aspect,plane.y*pitch.y-lens*pitch.x,lens*pitch.y+plane.y*pitch.x);
        return;
      }
      mat3 rot=spin(turn)*mat3(1.,0.,0.,0.,incline.x,-incline.y,0.,incline.y,incline.x);
      world=rot*pos+origin;
      vec3 p=world-center;
      vec3 sh=shadowPos(p);
      if (lightPass) {gl_Position=vec4(sh,1.); return;}
      vec3 v=spin(vec2(heading.x,-heading.y))*p;
      float depth=v.z*pitch.y-v.y*pitch.x;
      float perspective=1.+depth*.30/span;
      gl_Position=vec4(2.*v.x/aspect/span,2.*(v.z*pitch.x+v.y*pitch.y)/span,depth/(span*3.),perspective);
      if(lens>0.) gl_Position=vec4(v.x*lens/aspect,(v.z*pitch.x+v.y*pitch.y)*lens,depth*1.0016-.20,depth);
      gl_Position.x+=framing*gl_Position.w;
      n=rot*normal; base=tint; material=kind;shadeCoord=sh*.5+.5;
    }`;
  const fragment=`#version 300 es
    ${common}
    in vec3 world, n, base, shadeCoord;
    in float material;
    out vec4 color;
    uniform highp sampler2DShadow shadows;
    uniform int theme;
    uniform bool garage;
    float hash(vec2 p) { vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z); }
    float noise(vec2 p) {vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);}
    vec3 horizon() {
      return theme==0?vec3(1.,.765,.52):theme==1?vec3(.90,.935,.885):vec3(.99,.53,.43);
    }
    float ridge(float a) {
      return abs(fract(a)-.5)*2.;
    }
    vec3 skyLight(vec3 dir) {
      float h=dir.y, az=atan(dir.x,dir.z);
      float altitude=max(h,0.);
      vec3 zenith=theme==0?vec3(.22,.51,.77):theme==1?vec3(.16,.58,.83):vec3(.094,.09,.325);
      vec3 middle=theme==0?vec3(.98,.555,.355):theme==1?vec3(.56,.813,.93):vec3(.61,.33,.59);
      vec3 air=mix(horizon(),middle,smoothstep(0.,.185,altitude));
      air=mix(air,zenith,smoothstep(.10,.68,altitude));
      float dist=length(vec2(az-.48,h-(theme==1?.32:.166)));
      vec3 disk=theme==2?vec3(1.,.89,.83):vec3(1.,.937,.64);
      air+=disk*.36*exp(-7.*dist);
      air=mix(air,disk,1.-smoothstep(.048,.050,dist));
      vec2 uv=vec2(az*3.+time*.009,h*16.);
      float clouds=noise(uv)*.62+noise(uv*2.4)*.26+noise(uv*5.)*.12;
      vec3 cloudColor=theme==1?vec3(1.,.99,.92):vec3(1.,.724,.563);
      air=mix(air,cloudColor,.68*smoothstep(.54,.685,clouds)*smoothstep(.045,.25,h));
      if(theme==2&&h>.22)air+=smoothstep(.996,1.,hash(floor(vec2(az,h)*259.)))*.55;
      for(int i=0;i<3;i++){
        float l=float(i);
        float a=az+l*3.492+center.z*(.00010+.00023*l);
        float crest=.45*ridge(a*1.64)+.29*ridge(a*3.31)+.085*ridge(a*12.)+.035*ridge(a*41.);
        float height=(.235-l*.061)*crest+.017;
        if(theme==0)height=height*(1.-smoothstep(-.3,.53,az)*.79);
        if(theme==1)height*=1.76;
        if(theme==2)height=.037+.15*smoothstep(.41,.52,crest)-l*.026+crest*.036;
        if(h<height) {
          vec3 peak=theme==2?vec3(.37,.184,.34):theme==1?vec3(.105,.347,.435):vec3(.266,.364,.51);
          float lit=smoothstep(.49,.51,fract(a*3.31));
          peak+=vec3(.083,.046,.018)*lit;
          if(theme==1&&h>.225+.045*ridge(a*7.5))peak=mix(peak,vec3(.95,.96,.98),.66+lit*.31);
          if(theme==2&&height-h<.015)peak+=vec3(.27,.092,.016);
          air=mix(peak,horizon(),.58-l*.205);
        }
      }
      if(h<0.)air=mix(horizon(),theme==0?vec3(.31,.61,.7):vec3(.36,.44,.54),smoothstep(0.,.055,-h));
      return air;
    }
    void main(){
      if(sky){color=vec4(skyLight(normalize(world)),1.);return;}
      vec3 eye=vec3(-heading.y*pitch.y,pitch.x,-heading.x*pitch.y);
      if(lens>0.)eye=normalize(center-world);
      vec3 N=dot(n,eye)<0.?-n:n;
      vec3 L=normalize(vec3(sun.x,1.,sun.y));
      float lambert=max(0.,dot(N,L));
      float vis=1.;
      if (max(abs(shadeCoord.x-.5),abs(shadeCoord.y-.5))<.497) {
        float bias=(.00052+.00040*(1.-lambert))*min(1.,span*.12);
        vec3 uv=shadeCoord-vec3(0.,0.,bias);
        vec2 d=vec2(.00036,0.);
        vis=(texture(shadows,uv+d.xyx)+texture(shadows,uv-d.xyx)+texture(shadows,uv+d.yxx)+texture(shadows,uv-d.yxx))*.25;
      }
      vec3 ambient=theme==2?vec3(.56,.55,.75):vec3(.54,.62,.73);
      vec3 sunlight=theme==2?vec3(.68,.42,.39):theme==1?vec3(.59,.58,.44):vec3(.83,.59,.35);
      if(garage){ambient=vec3(.66,.69,.76);sunlight=vec3(.61,.55,.46);}
      vec3 albedo=base;
      vec2 p=world.xz;
      if(material>1.5&&material<2.5){
        float a=noise(p*vec2(1.5,8.)+vec2(time*.5,time*.85));
        float b=noise(p*vec2(.48,3.5)-vec2(time*.18,time*.68));
        float sparkle=smoothstep(.69,.84,.52*a+.48*b);
        albedo+=vec3(.15,.15,.12)*(a+b-1.)+vec3(.99,.73,.48)*sparkle;
      } else if(material>.5&&material<1.5) {
        albedo+=.036*(hash(floor(p*38.))-.5)+.043*(noise(p*1.4)-.5);
      }
      vec3 lit=albedo*(ambient+sunlight*lambert*vis);
      if(material>2.5) {
        float glint=pow(max(0.,dot(N,normalize(eye+L))),14.);
        lit=albedo*(1.04+.19*lambert)+vec3(1.,.91,.61)*glint*.75;
      }
      if(material<.5) {
        float shine=pow(max(0.,dot(N,normalize(eye+L))),22.);
        lit+=vis*shine*.13+vec3(.85,.58,.32)*pow(1.-max(dot(N,eye),0.),4.)*lambert*vis*.22;
      }
      if (!garage) {
        float warm=noise(p*.075+vec2(time*.025,0.));
        lit*=.93+.12*warm;
        vec2 screen=(world.xz-center.xz)/span;
        vec3 mist=theme==0?vec3(1.,.77,.48):theme==1?vec3(.72,.93,.90):vec3(.86,.53,.68);
        if(lens>0.) {
          float dist=distance(world,center);
          float glow=pow(max(0.,dot(-eye,normalize(vec3(.49,.18,1.)))),16.);
          lit+=glow*vec3(.172,.099,.035)*(1.-smoothstep(20.,92.,dist));
          lit=mix(lit,horizon(),min(1.,smoothstep(4.,100.,dist)*.78+smoothstep(55.,91.,dist)*.22));
        }else lit=mix(lit,mist,smoothstep(.23,1.15,dot(screen,heading.yx)+.24*screen.x)*.28);
      }
      color=vec4(lit,1.);
    }`;
  class Renderer {
    constructor(canvas) {
      this.canvas=canvas;
      const gl=this.gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false});
      if(!gl) throw new Error('Slowlane needs WebGL 2. Please enable graphics acceleration in your browser.');
      const compile=(kind,src)=>{
        const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
        return s;
      };
      this.programs=[fragment,'#version 300 es\nprecision highp float;void main(){}'].map(src=>{
        const pr=gl.createProgram();
        gl.attachShader(pr,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(pr,compile(gl.FRAGMENT_SHADER,src));gl.linkProgram(pr);
        if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
        const loc={};
        'center origin turn heading pitch sun span aspect shadowSize time lightPass theme garage sky lens incline framing'.split(' ').forEach(k=>loc[k]=gl.getUniformLocation(pr,k));
        return {pr,loc};
      });
      const tex=this.shadow=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
      this.res=2048;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,this.res,this.res,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
      for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
      const f=this.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
      gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    }
    upload(mesh,old) {
      const gl=this.gl,buffer=old?.buffer||gl.createBuffer(),vao=old?.vao||gl.createVertexArray();
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.data),old?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
      for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);}
      return {buffer,vao,count:mesh.data.length/10};
    }
    free(obj){if(obj){this.gl.deleteBuffer(obj.buffer);this.gl.deleteVertexArray(obj.vao);}}
    render(items,cam) {
      const {gl,canvas}=this, dpr=Math.min(1.75,window.devicePixelRatio||1,2100/canvas.clientWidth);
      const W=Math.round(canvas.clientWidth*dpr),H=Math.round(canvas.clientHeight*dpr);
      if(W<1||H<1)return;
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
      const ratio=W/H;
      for(const light of [1,0]) {
        const {pr,loc}=this.programs[light];
        gl.useProgram(pr);
        gl.bindFramebuffer(gl.FRAMEBUFFER,light?this.fbo:null);gl.bindTexture(gl.TEXTURE_2D,light?null:this.shadow);
        gl.viewport(0,0,light?this.res:W,light?this.res:H);
        gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform3fv(loc.center,cam.center); gl.uniform2f(loc.heading,Math.cos(cam.yaw),Math.sin(cam.yaw));
        gl.uniform2f(loc.pitch,Math.sin(cam.pitch),Math.cos(cam.pitch));
        gl.uniform2fv(loc.sun,cam.garage?[.75,.75]:cam.theme===1?[.95,1.05]:[1.45,.92]);
        gl.uniform1f(loc.span,cam.span);gl.uniform1f(loc.aspect,ratio);
        gl.uniform1f(loc.shadowSize,cam.span*Math.max(1.12,ratio*.8));gl.uniform1f(loc.time,cam.time);
        gl.uniform1i(loc.lightPass,light);gl.uniform1i(loc.theme,cam.theme);gl.uniform1i(loc.garage,cam.garage?1:0);
        gl.uniform1f(loc.lens,cam.lens||0);
        gl.uniform1f(loc.framing,cam.framing||0);
        if(!light&&cam.lens) {
          gl.bindVertexArray(null); gl.uniform1i(loc.sky,1);
          gl.drawArrays(gl.TRIANGLES,0,3);
        }
        gl.uniform1i(loc.sky,0);
        for(const {model,pos=[0,0,0],angle=0,incline=0,shadowOnly=false} of items) {
          if(shadowOnly&&!light)continue;
          gl.uniform2f(loc.incline,Math.cos(incline),Math.sin(incline));
          gl.uniform3fv(loc.origin,pos);gl.uniform2f(loc.turn,Math.cos(angle),Math.sin(angle));
          gl.bindVertexArray(model.vao);gl.drawArrays(gl.TRIANGLES,0,model.count);
        }
      }
    }
  }
  window.Mesh=Mesh;window.Renderer=Renderer;
})();
