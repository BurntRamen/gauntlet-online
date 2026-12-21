import {useEffect,useRef,useState} from 'react';

// An original, synthesized tavern score. No downloaded tracks or audio dependencies.
export default function Music(){
  const audio=useRef(null),[playing,setPlaying]=useState(false),[volume,setVolume]=useState(25),[error,setError]=useState('');
  useEffect(()=>()=>{if(audio.current){clearInterval(audio.current.timer);audio.current.context.close();}},[]);
  useEffect(()=>{
    const visibility=()=>{const a=audio.current;if(!a)return;if(document.hidden)a.context.suspend();else a.context.resume().catch(()=>{setPlaying(false);});};
    if(playing)document.addEventListener('visibilitychange',visibility);
    return()=>document.removeEventListener('visibilitychange',visibility);
  },[playing]);
  const toggle=async()=>{
    if(audio.current){clearInterval(audio.current.timer);audio.current.context.close();audio.current=null;setPlaying(false);return;}
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      const context=new Context(),master=context.createGain();master.gain.value=volume/100*.22;master.connect(context.destination);
      let beat=0,time=context.currentTime+.05;
      const chords=[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,59]];
      const note=(midi,start,duration,gain,type='sine')=>{const o=context.createOscillator(),g=context.createGain();o.type=type;o.frequency.value=440*Math.pow(2,(midi-69)/12);g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(gain,start+.04);g.gain.exponentialRampToValueAtTime(.001,start+duration);o.connect(g);g.connect(master);o.start(start);o.stop(start+duration+.1);o.onended=()=>{o.disconnect();g.disconnect();};};
      const schedule=()=>{while(time<context.currentTime+.5){const chord=chords[Math.floor(beat/16)%4];note(chord[[0,2,1,3,2,1,3,2][beat%8]]+12,time,1.5,.26);if(beat%8===0){for(const n of chord)note(n,time,3,.09,'triangle');note(chord[0]-12,time,2.6,.17);}time+=.375;beat++;}};
      audio.current={context,master,timer:null};await context.resume();schedule();audio.current.timer=setInterval(schedule,150);setPlaying(true);setError('');
    }catch{if(audio.current){audio.current.context.close();audio.current=null;}setError('Audio unavailable in this browser.');}
  };
  return <div className="ab-music"><button onClick={toggle} aria-pressed={playing}>{playing?'♫ Music on':'♫ Music off'}</button>{playing&&<label>Volume<input aria-label="Music volume" type="range" min="0" max="100" value={volume} onChange={e=>{const v=Number(e.target.value);setVolume(v);audio.current?.master.gain.setTargetAtTime(v/100*.22,audio.current.context.currentTime,.1);}}/></label>}{error&&<span role="status">{error}</span>}</div>;
}
