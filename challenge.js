// Each gate blocks just one lane. The coin line moves to the safe side
// before the gate and stays there until there is space to change lanes.
(() => {
  'use strict';
  const kinds=[['barrier','crate','rock'],['logs','barrier','rock'],['rock','crate','barrier']];
  const smooth=t=>{t=Math.min(1,Math.max(t,0));return t*t*(3-2*t);};
  function gate(i,theme){
    const z=i===0?66:66+i*76+Math.floor(World.hash(i,57)*20)-10;
    const side=i===0?-1:World.hash(i,79)<.52?-1:1;
    const kind=i===0?'barrier':kinds[theme][Math.floor(World.hash(i,37)*3)];
    return {z,side,kind};
  }
  function segment(i,theme){
    const prev=i>0?gate(i-1,theme):{z:-2,side:1};
    const current=gate(i,theme),gap=current.z-prev.z;
    const objects=[];
    function place(kind,z,lane,id){
      objects.push({kind,id:i+'-'+id,z,lane,x:World.atLane(z,lane,theme),
        y:World.elevation(z,theme),angle:Math.atan(World.slope(z,theme))});
    }
    const count=Math.max(5,Math.round(gap/8.6));
    const weave=i>0&&current.side===prev.side&&World.hash(i,19)<.64;
    for(let j=1;j<=count;j++){
      const f=j/count, z=prev.z+gap*f;
      const s=smooth((f-(i?.18:.45))/(i?.54:.40));
      let lane=prev.side+(current.side-prev.side)*s;
      if(weave)lane*=1-.93*Math.sin(Math.PI*f)**2;
      place('coin',z,lane*Math.min(1.93,World.width(z,theme)*.485),j);
    }
    place(current.kind,current.z,-current.side*Math.min(2.13,World.width(current.z,theme)*.495),'hazard');
    return objects;
  }
  class Run {
    constructor(theme,renderer){
      this.theme=theme;this.renderer=renderer;
      this.coins=0;this.score=0;this.streak=0;this.bestStreak=0;this.hits=0;this.ended=false;this.hitKind='';this.multiplier=1;
      this.resolved=new Set();this.models={};this.objects=[];this.block=-1;
      for(const kind of ['coin',...kinds[theme]]) this.models[kind]=renderer.upload(makeProp(kind));
      this.refresh(0);
    }
    refresh(z){
      const block=Math.max(0,Math.floor(z/76));
      if(block===this.block)return;
      this.block=block;
      this.objects=[];
      for(let i=Math.max(0,block-2);i<=block+3;i++){
        for(const obj of segment(i,this.theme))if(!this.resolved.has(obj.id))this.objects.push(obj);
      }
    }
    breakChain(){this.streak=0;this.multiplier=1;}
    step(r,bike,onEvent){
      if(this.ended)return;
      this.refresh(r.z);
      const travel=Math.cos(r.direction)*r.speed;
      if(Math.abs(travel)<=.001)return;
      const reach=bike?1.02:2.12;
      for(const obj of this.objects){
        if(obj.done)continue;
        const dz=obj.z-r.z;
        if(dz>5)break;
        const pickup=obj.kind==='coin';
        // Test the swept front of the vehicle in the road's local coordinates.
        const dx=obj.x-r.x,cs=Math.cos(obj.angle),sn=Math.sin(obj.angle);
        const along=dz*cs+dx*sn,across=dx*cs-dz*sn;
        const skew=Math.sin(r.direction-obj.angle);
        const lateral=Math.abs(across-skew*Math.max(0,Math.min(along,reach)));
        const hit=along<reach+.17&&along>=-.35&&lateral<(bike?.95:1.31);
        if(!pickup){
          if(Math.abs(dz)>5)continue;
          const distance=Math.abs(along);
          const offset=Math.abs(across-skew*Math.max(-reach,Math.min(along,reach)));
          if(distance<=reach+.56&&offset<(bike?1.32:1.91)){
            r.speed=0;
            r.throttle=0;
            this.ended=true;
            this.hitKind=obj.kind;
            this.hits++;
            onEvent('hit',obj.kind);
            return;
          }
          continue;
        }
        if(travel<=0||(!hit&&dz> -2.8))continue;
        obj.done=true;this.resolved.add(obj.id);
        if(hit){
          this.coins++;
          this.streak++;
          this.bestStreak=Math.max(this.streak,this.bestStreak);
          this.multiplier=Math.min(5,1+Math.floor((this.streak-1)/5));
          const gain=10*this.multiplier;
          this.score+=gain;onEvent('coin',gain);
        } else this.breakChain();
      }
    }
    draw(items,r){
      this.refresh(r.z);
      const nearby=[];
      for(const o of this.objects){
        const dz=o.z-r.z;
        if(o.done||dz< -45||dz>150)continue;
        nearby.push(o);
        if(dz>90)continue;
        const coin=o.kind==='coin';
        // A limited rotation keeps a visible gold face even at shallow angles.
        const spin=coin?Math.sin(r.time*2.75+o.z*.09)*.97:0;
        const y=o.y+(coin?1.03+.10*Math.sin(r.time*3.6+o.z*.28):.05);
        items.push({model:this.models[o.kind],pos:[o.x,y,o.z],angle:o.angle+spin,
          incline:coin?.32:Math.atan(World.grade(o.z,this.theme))});
      }
      return nearby;
    }
    destroy(){Object.values(this.models).forEach(model=>this.renderer.free(model));}
  }
  window.Challenge={Run,segment};
})();
