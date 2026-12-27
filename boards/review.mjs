import {create,tour} from './tour.mjs'
import {pose,direction,fingers,encode,fileText} from './runlog.mjs'
const $=id=>document.getElementById(id)
const set=(id,text)=>{const el=$(id);if(el.textContent!==text)el.textContent=text}
const colors=['#64ffff','#efff35','#ffa580','#ca97ff']
const url=hash=>location.origin+'/streetline/#'+hash
export function download(log){
  const a=document.createElement('a')
  a.download='Streetline-run.txt'
  a.href=URL.createObjectURL(new Blob([fileText(log)],{type:'text/plain'}))
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
export async function copyRun(log,notify,field){
  try{
    // Start clipboard access in the tap handler for mobile browsers that
    // end user activation while the compressor is still running.
    const link=encode(log).then(url)
    try{
      if(window.ClipboardItem&&navigator.clipboard?.write){
        const data=link.then(value=>new Blob([value],{type:'text/plain'}))
        data.catch(()=>{})
        await navigator.clipboard.write([new ClipboardItem({'text/plain':data})])
      }else await navigator.clipboard.writeText(await link)
    }catch{
      const text=await link
      try{
        await navigator.clipboard.writeText(text)
        notify('Replay copied. Paste the link in chat.')
        return
      }catch{}
      field.value=text;field.hidden=false;field.focus();field.select()
      field.setSelectionRange(0,field.value.length)
      notify('Select and copy the replay link.')
      return
    }
    notify('Replay copied. Paste the link in chat.')
  }catch{notify('Use Save file and attach Streetline-run.txt.')}
}
export class Review{
  constructor(log,view,suit,reduced,shared){
    this.log=log;this.view=view;this.suit=suit;this.reduced=reduced
    this.t=0;this.rate=1;this.running=true
    this.player=create(log.park,true)
    this.player.dynamics.blood=false
    pose(this.player,log,0)
    view.resize();view.course(this.player)
    $('review').hidden=false
    set('reviewExit',shared?'Home':'Back')
    set('reviewPark',tour[log.park].name)
    set('reviewRate','1×')
    $('reviewLink').hidden=true
    $('reviewSeek').max=log.length
    $('reviewSeek').oninput=e=>{this.running=false;this.seek(+e.target.value)}
    this.seek(0)
  }
  seek(t){
    if(Math.abs(t-this.t)>10||t<this.t){
      const p=this.player
      pose(p,this.log,t)
      this.view.studio.yaw=p.heading+p.flow.grindYaw
      this.view.studio.alt=p.displayHeight
      if(this.view.town)this.view.town.yaw=this.view.studio.yaw
      this.view.last=-1
    }
    this.t=t;this.draw()
  }
  toggle(){
    if(this.t>=this.log.length){this.running=true;this.seek(0)}
    else{this.running=!this.running;this.draw()}
  }
  speed(){
    this.rate=this.rate===1?.5:1
    set('reviewRate',this.rate===1?'1×':'½×')
  }
  frame(dt){
    if(!this.running)return
    this.t=Math.min(this.log.length,this.t+dt*90*this.rate)
    if(this.t===this.log.length)this.running=false
    this.draw()
  }
  draw(){
    const {log,t,player:p,view}=this
    const {surface,steer,keys,note}=pose(p,log,t)
    view.draw(p,p.t,this.suit,null,this.reduced)
    const g=view.g,w=view.W,h=view.H
    g.save()
    g.textAlign='center';g.font='bold 13px Body, sans-serif'
    for(const {path,slot,role,opacity} of fingers(log,t)){
      const color=colors[slot],pt=path.at(-1),x=pt[3]*w/1000,y=pt[4]*h/1000
      g.globalAlpha=opacity;g.strokeStyle=color;g.lineJoin=g.lineCap='round'
      g.lineWidth=5;g.beginPath()
      for(const a of path)g.lineTo(a[3]*w/1000,a[4]*h/1000)
      g.stroke()
      g.fillStyle='#031326a8';g.lineWidth=3;g.beginPath();g.arc(x,y,18,0,Math.PI*2);g.fill();g.stroke()
      g.fillStyle=color;g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill()
      const l=g.measureText(role).width+16,left=Math.min(w-l-4,Math.max(4,x-l/2)),top=y>120?y-48:y+23
      g.fillStyle='#031326f0';g.fillRect(left,top,l,22)
      g.fillStyle=color;g.fillText(role,left+l/2,top+16)
    }
    g.restore()
    $('reviewSeek').value=Math.round(t)
    set('reviewTime',(t/90).toFixed(1)+' / '+(log.length/90).toFixed(1)+'s')
    set('reviewToggle',this.running?'Pause':t>=log.length?'Replay':'Play')
    set('reviewRead',direction(steer)+'  ·  '+Math.round(3.6*p.v)+' km/h  ·  '+surface)
    set('reviewEvent',note||keys||'')
  }
}
