// Independent pointer capture lets both thumbs work at once, including a
// held boost underneath a tap. A control keeps its role until release.
const clamp=x=>Math.min(1,Math.max(-1,x))
export class TouchDeck{
  constructor(root,ready,wake){
    this.root=root
    this.stick=root.querySelector('#steerKey')
    this.touches=new Map()
    this.reset()
    const position=(e,t)=>{
      const box=this.stick.getBoundingClientRect()
      const d=(e.clientX-box.left)/box.width-.5
      // Broad targets for either thumb. The middle remains a continuous
      // axis so one finger can trim or reverse a carve without lifting.
      t.axis=clamp(Math.sign(d)*Math.max(0,Math.abs(d)-(this.easy?.018:.045))*(this.easy?5.3:3.15))
      this.stick.style.setProperty('--axis',t.axis)
    }
    for(const key of root.querySelectorAll('[data-control]')){
      key.addEventListener('pointerdown',e=>{
        if(e.button!==0||!ready(key.dataset.control))return
        e.preventDefault();wake()
        const t={key,role:key.dataset.control,axis:0,started:performance.now()}
        this.touches.set(e.pointerId,t)
        key.setPointerCapture(e.pointerId)
        key.classList.add('held')
        if(t.role==='steer')position(e,t)
        else this.edges[t.role]=true
      })
      key.addEventListener('pointermove',e=>{
        const t=this.touches.get(e.pointerId)
        if(t?.role==='steer')position(e,t)
      })
      for(const type of ['pointerup','pointercancel','lostpointercapture'])key.addEventListener(type,e=>{
        const t=this.touches.get(e.pointerId)
        if(!t)return
        this.touches.delete(e.pointerId)
        if(!Array.from(this.touches.values()).some(o=>o.key===key))key.classList.remove('held')
        if(t.role==='steer'){
          if(type==='pointerup'&&performance.now()-t.started<115)this.pulse=t.axis
          this.age=0
          this.stick.style.setProperty('--axis',0)
        }
      })
      key.addEventListener('click',e=>{if(!e.detail&&ready(key.dataset.control)&&key!==this.stick)this.edges[key.dataset.control]=true})
    }
    this.turn=root.querySelector('#turnKey')
    this.boost=root.querySelector('#boostKey')
    this.mode=''
  }
  reset(){
    for(const {key} of this.touches.values())key.classList.remove('held')
    this.touches.clear();this.pulse=0;this.age=0;this.edges={}
    this.stick.style.setProperty('--axis',0)
  }
  read(){
    const out=this.edges
    this.edges={}
    if(this.pulse){out.axis=this.pulse;this.pulse=Math.abs(this.pulse)>.06?this.pulse*.76:0}
    for(const t of this.touches.values()){
      if(t.role==='steer'){
        // Hold for a full carve. Start with a smaller turn for a tap.
        out.axis=t.axis*(this.easy?Math.min(1,.56+this.age++*.025):1)
      }
      else if(t.role==='auto')out.held=true
      else if(['boost','brake','manual','hold'].includes(t.role))out[t.role]=true
    }
    return out
  }
  paint(s,visible,assisting,easy=false){
    if(!visible&&this.touches.size)this.reset()
    this.root.hidden=!visible
    if(!visible)return
    if(this.easy!==easy){
      this.easy=easy;this.mode=''
      this.root.classList.toggle('easy',easy)
    }
    const mode=s.rail?'rail':s.air?'air':s.dynamics.wall?'wall':'ground'
    if(this.mode!==mode){
      this.mode=mode
      const set=(el,role,title)=>{
        el.dataset.control=role
        el.querySelector('span').textContent=title
      }
      const manual=this.root.querySelector('#manualKey')
      if(mode==='air'&&s.c.map!==10)set(manual,'hold','Grab')
      else set(manual,'manual',mode==='air'?'Rim':'Manual')
      if(mode==='air'){set(this.turn,'spin','Spin');set(this.boost,'flip','Flip')}
      else if(mode==='rail'){set(this.turn,'slide','Slide');set(this.boost,'grind','5-0')}
      else{set(this.turn,'reverse',easy?'180°':'Turn');set(this.boost,'boost','Boost')}
    }
    this.root.classList.toggle('assisting',!!assisting)
  }
}
