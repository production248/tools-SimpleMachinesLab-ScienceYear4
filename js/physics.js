(function(root){
  'use strict';
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const WEIGHT=100;
  function lever(pivot,effort,angle=0){
    const effortArm=pivot-125,loadArm=650-pivot;
    if(effortArm<=0||loadArm<=0)throw new RangeError('Fulcrum must lie between effort and load.');
    const factor=Math.cos(angle*Math.PI/180);
    const effortTorque=effort*effortArm*factor,loadTorque=WEIGHT*loadArm*factor;
    return {effortArm,loadArm,required:WEIGHT*loadArm/effortArm,effortTorque,loadTorque,lifts:effortTorque>loadTorque+1e-7};
  }
  function rotatePoint(x,y,cx,cy,degrees){const a=degrees*Math.PI/180;return{x:cx+(x-cx)*Math.cos(a)-(y-cy)*Math.sin(a),y:cy+(x-cx)*Math.sin(a)+(y-cy)*Math.cos(a)};}
  function pulley(pull,segments=1){if(![1,2].includes(segments))throw new RangeError('Unsupported pulley configuration');return{segments,required:WEIGHT/segments,pull:Math.max(0,pull),height:Math.max(0,pull)/segments};}
  function gears(degrees,driverTeeth=20,drivenTeeth=10){if(driverTeeth<=0||drivenTeeth<=0)throw new RangeError('Teeth must be positive');return{driverAngle:degrees,drivenAngle:-degrees*driverTeeth/drivenTeeth,driverTurns:degrees/360,drivenTurns:-degrees*driverTeeth/drivenTeeth/360};}
  function incline(length,height=1){if(length<=height||height<=0)throw new RangeError('Ramp length must exceed positive height');const angle=Math.asin(height/length);return{length,height,run:Math.sqrt(length*length-height*height),angle,required:WEIGHT*height/length};}
  function inclinePoint(length,distance,height=1){const m=incline(length,height),d=clamp(distance,0,length);return{x:m.run*d/length,y:height*d/length};}
  // Finite crate crosses the ramp/platform corner continuously. Solve endpoint
  // contact heights so the underside never penetrates either support surface.
  function inclinePose(length,distance,height=1,scale=125,boxWidth=86,topX=650,topY=235){
    const m=incline(length,height),t=clamp(distance/length,0,1),half=boxWidth/2;
    const startX=topX-m.run*scale;
    const x=startX+m.run*scale*t+half*(Math.cos(m.angle)+(1-Math.cos(m.angle))*t);
    const blend=clamp((x-(topX-half*Math.cos(m.angle)))/(half*(1+Math.cos(m.angle))),0,1);
    const angle=-m.angle*(1-blend),dx=half*Math.cos(angle),dy=half*Math.sin(angle);
    const surface=px=>px>=topX?topY:topY+(topX-px)*Math.tan(m.angle);
    const y=Math.min(surface(x-dx)+dy,surface(x+dx)-dy);
    return{x,y,degrees:angle*180/Math.PI};
  }
  const api={WEIGHT,clamp,lever,rotatePoint,pulley,gears,incline,inclinePoint,inclinePose};
  root.LabPhysics=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);

