import {useEffect,useRef,useState} from 'react';
import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {ArcRotateCamera} from '@babylonjs/core/Cameras/arcRotateCamera';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder';
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder';
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import '@babylonjs/core/Culling/ray';
import '@babylonjs/core/Materials/standardMaterial';
import {FACTIONS} from './engine';
const MeshBuilder={CreateBox,CreateSphere,CreateCylinder,CreateTorus,CreatePlane};

export default function Arena({frame,onInspect,onLeave}) {
  const canvas=useRef(), world=useRef(), latest=useRef(frame), [failed,setFailed]=useState(false);
  latest.current=frame;
  useEffect(()=>{
    let engine,scene,observer;
    try {
      engine=new Engine(canvas.current,true,{preserveDrawingBuffer:true,stencil:true});
      scene=new Scene(engine);scene.clearColor=new Color4(0.025,0.055,0.068,1);
      const camera=new ArcRotateCamera('camera',Math.PI/2,0.72,17,new Vector3(0,0,0),scene);
      camera.lowerRadiusLimit=16;camera.upperRadiusLimit=25;
      const light=new HemisphericLight('sky',new Vector3(0,1,0),scene);light.intensity=1.3;
      const material=(name,color,glow=0)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(color);m.emissiveColor=m.diffuseColor.scale(glow);m.specularColor=new Color3(.1,.1,.1);return m;};
      const stone=material('stone','#183039'),gold=material('gold','#bc9965',.25),tiles=[material('friendly tile','#254047'),material('enemy tile','#3b323e')];
      const floor=MeshBuilder.CreateBox('floating arena',{width:13,height:.6,depth:10},scene);floor.position.y=-.6;floor.material=stone;
      for(const side of ['player','enemy'])for(let slot=0;slot<6;slot++){
        const tile=MeshBuilder.CreateBox('formation tile',{width:2.3,height:.06,depth:1.7},scene);
        tile.position=new Vector3(-(slot%3-1)*3,-.23,(side==='player'?1:-1)*(slot<3?1.2:3.3));tile.material=tiles[side==='player'?0:1];
      }
      for(const x of [-6.4,6.4])for(const z of [-4.8,4.8]){const pillar=MeshBuilder.CreateCylinder('obelisk',{height:1.8,diameterTop:.3,diameterBottom:.65,tessellation:6},scene);pillar.position=new Vector3(x,.2,z);pillar.material=gold;}
      const line=MeshBuilder.CreateBox('center line',{width:12,height:.035,depth:.035},scene);line.material=gold;line.position.y=-.2;
      const meshes=new Map(),mats={};
      for(const [id,f] of Object.entries(FACTIONS))mats[id]=material(id,f.color,.15);
      const eyeMat=material('eyes','#0b1820'), hpMat=material('life','#9fd2b3',.6), hurtMat=material('hurt','#e79191',.5);
      world.current={scene,meshes};
      engine.runRenderLoop(()=>{
        const f=latest.current;const alive=new Set();
        for(const u of f?.units||[]){
          if(u.hp<=0)continue;alive.add(u.uid);let mesh=meshes.get(u.uid);
          if(!mesh){
            mesh=MeshBuilder.CreateSphere(u.uid,{diameter:1,segments:12},scene);mesh.scaling=new Vector3(.83,1.2,.83);mesh.material=mats[u.faction];
            if(u.faction==='voltari'||u.faction==='bizi'){mesh.scaling=new Vector3(1.05,.65,1.05);}
            for(const x of [-.17,.17]){const eye=MeshBuilder.CreateSphere('eye',{diameter:.12,segments:6},scene);eye.parent=mesh;eye.position=new Vector3(x,.17,u.side==='player'?-.43:.43);eye.material=eyeMat;}
            if(u.tier>=4){const crown=MeshBuilder.CreateTorus('rank',{diameter:.7,thickness:.13,tessellation:16},scene);crown.parent=mesh;crown.position.y=.6;crown.material=gold;}
            if(['sheen','zynarth','rumin','frumo'].includes(u.faction))for(const direction of [-1,1]){
              const limb=MeshBuilder.CreateCylinder('faction silhouette',{height:u.faction==='sheen'?.8:.55,diameterTop:.04,diameterBottom:.16,tessellation:5},scene);
              limb.parent=mesh;limb.material=mats[u.faction];limb.position=new Vector3(direction*.46,u.faction==='sheen'?.35:-.15,0);limb.rotation.z=direction*(u.faction==='sheen'?.6:1.2);
            }
            if(u.faction==='voltari'){const ring=MeshBuilder.CreateTorus('charge ring',{diameter:1.4,thickness:.12,tessellation:18},scene);ring.parent=mesh;ring.material=gold;}
            if(!u.token){
              const texture=new DynamicTexture('unit name',{width:512,height:64},scene,false);
              texture.drawText(u.name.split(',')[0],null,43,'bold 29px Arial','#eef0dd','#14262deb',true);
              const labelMaterial=new StandardMaterial('unit label',scene);labelMaterial.diffuseTexture=texture;labelMaterial.emissiveColor=Color3.White();labelMaterial.disableLighting=true;
              const label=MeshBuilder.CreatePlane('name',{width:2.5,height:.31},scene);label.parent=mesh;label.position.y=1.12;label.billboardMode=7;label.material=labelMaterial;
              mesh.labelMaterial=labelMaterial;mesh.labelTexture=texture;
            }
            const bar=MeshBuilder.CreateBox('health',{width:1.1,height:.07,depth:.07},scene);bar.parent=mesh;bar.position.y=.9;bar.material=u.side==='player'?hpMat:hurtMat;mesh.hpBar=bar;
            meshes.set(u.uid,mesh);
          }
          const token=u.slot>=6;const x=token?-(u.slot-8.5)*1.7:-(u.slot%3-1)*3;
          const z=(u.side==='player'?1:-1)*(token?4.45:u.slot<3?1.2:3.3);
          const lunge=f.actor===u.uid ? Math.sin(performance.now()/100)*.22 : 0;
          mesh.position=new Vector3(x,.55+(u.token?-.1:0)+Math.sin(performance.now()/650+x)*.035,z+lunge);
          mesh.hpBar.scaling.x=Math.max(.02,u.hp/u.maxHp);mesh.visibility=f.target===u.uid ? .72 : 1;
        }
        for(const [id,m] of meshes)if(!alive.has(id)){m.labelMaterial?.dispose();m.labelTexture?.dispose();m.dispose();meshes.delete(id);}
        scene.render();
      });
      observer=new ResizeObserver(()=>engine.resize());observer.observe(canvas.current);
    } catch(error){setFailed(true);}
    return ()=>{observer?.disconnect();world.current=null;scene?.dispose();engine?.dispose();};
  },[]);
  const inspect=e=>{const scene=world.current?.scene;if(!scene)return;const rect=e.currentTarget.getBoundingClientRect();let mesh=scene.pick((e.clientX-rect.left)*e.currentTarget.width/rect.width,(e.clientY-rect.top)*e.currentTarget.height/rect.height)?.pickedMesh;while(mesh?.parent)mesh=mesh.parent;const u=latest.current?.units.find(u=>u.uid===mesh?.name);if(u)onInspect?.(e,u);else onLeave?.();};
  return <div className="ab-arena"><canvas ref={canvas} onPointerMove={inspect} onPointerLeave={onLeave} aria-label="Babylon 3D arena. Hover a unit for stats. Unit names and health are listed below."/>{failed&&<div className="ab-render-fallback">3D rendering is unavailable. Combat and the accessible unit display remain playable.</div>}<div className="ab-arena-label">REATH • THE CONVERGENCE</div></div>;
}
