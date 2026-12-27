// Interleaved vertices shared with tools/boards/raster.c. Each local frame is
// a rigid transform. Only the final positions and normals cross into Wasm.
export const SNOW=1, PAVING=2, GRIT=3, BRICK=4, OAK=5, CLOTH=6, PINE=7, LEAF=8, SIGN=9, WINDOWS=10, BADGE=11, POSTER=12, NEEDLES=13
export const STATIC=32, EMIT=64, CHROME=128, GHOST=256, GLASS=1024, CUT=2048, CONTACT=4096
export const ASPHALT=16, WALL=17, METAL=18, WEAR=19, SHUTTER=20, ART=21
const {cos,sin,hypot,PI,min}=Math
export const tint=(c,k)=>(min(255,(c>>16)*k)<<16)|(min(255,((c>>8)&255)*k)<<8)|min(255,(c&255)*k)
export const hex=s=>parseInt(s.slice(1),16)
const circles=[]
function circle(n){
  return circles[n]??=Array.from({length:n+1},(_,i)=>[cos(2*PI*i/n),sin(2*PI*i/n)])
}
const identity=[1,0,0,0,1,0,0,0,1,0,0,0]
export class Mesh {
  constructor(api){
    this.api=api
    this.v=new Float32Array(api.memory.buffer,api.vertex_ptr(),api.available()*10)
    this.c=new Uint32Array(api.memory.buffer,api.vertex_ptr(),this.v.length)
    this.i=new Uint32Array(api.memory.buffer,api.index_ptr(),api.capacity())
    this.transforms=Array.from({length:16},()=>new Float64Array(12))
    this.sections=new Map();this.bytes=0
    this.reset()
  }
  reset(){
    this.n=this.count=this.flags=this.level=0
    this.m=identity
  }
  // Store only fixed world-space pieces. Copy the interleaved data as
  // integer bits to preserve the packed colours and material flags. Rebase
  // the indices because the set of visible pieces changes every frame.
  fixed(key,build){
    if(this.flags||this.uncached)return build()
    const block=this.sections.get(key),start=this.n,index=this.count
    if(block){
      this.c.set(block.vertices,start*10)
      this.n+=block.vertices.length/10
      for(let j=0;j<block.indices.length;j++)this.i[index+j]=start+block.indices[j]
      this.count+=block.indices.length
      return
    }
    build()
    const bytes=40*(this.n-start)+4*(this.count-index)
    if(!bytes||bytes>524288||this.bytes+bytes>5242880)return
    const vertices=this.c.slice(start*10,this.n*10)
    const indices=this.i.slice(index,this.count)
    for(let j=0;j<indices.length;j++)indices[j]-=start
    this.sections.set(key,{vertices,indices});this.bytes+=bytes
  }
  venue(id){
    if(id===this.map)return
    this.sections.clear();this.bytes=0;this.map=id
  }
  push(x=0,y=0,z=0,yaw=0,pitch=0,roll=0){
    const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll)
    // Yaw, then local pitch, then local roll.
    const m=this.m,t=this.transforms[this.level++]
    for(let j=0;j<3;j++){
      let l=m[j],h=m[j+3],r=m[j+6],X=l*a-r*b,Z=l*b+r*a,Y=h*c+Z*d
      t[j]=X*e+Y*f;t[j+3]=Y*e-X*f;t[j+6]=Z*c-h*d
      t[j+9]=m[j+9]+x*l+y*h+z*r
    }
    this.m=t
  }
  pop(){this.m=--this.level?this.transforms[this.level-1]:identity}
  vertex(x,y,z,nx,ny,nz,u,v,color,material){
    const m=this.m,a=this.v,c=this.c,j=this.n++*10
    a[j]=m[9]+m[0]*x+m[3]*y+m[6]*z
    a[j+1]=m[10]+m[1]*x+m[4]*y+m[7]*z
    a[j+2]=m[11]+m[2]*x+m[5]*y+m[8]*z
    a[j+3]=m[0]*nx+m[3]*ny+m[6]*nz
    a[j+4]=m[1]*nx+m[4]*ny+m[7]*nz
    a[j+5]=m[2]*nx+m[5]*ny+m[8]*nz
    a[j+6]=u;a[j+7]=v;c[j+8]=color;c[j+9]=material|this.flags
  }
  tri(a,b,c){
    const i=this.i,j=this.count
    i[j]=a;i[j+1]=b;i[j+2]=c;this.count=j+3
  }
  join(a,b,c,d){this.tri(a,b,c);this.tri(c,d,a)}
  // Quads start at the texture's lower left. Normals are explicit for two-sided cloth.
  quad(a,b,c,d,col,mat=0,u=1,v=1,normal=[0,1,0],ox=0,oy=0){
    const j=this.n,[nx,ny,nz]=normal
    this.vertex(a[0],a[1],a[2],nx,ny,nz,ox,oy+v,col,mat)
    this.vertex(b[0],b[1],b[2],nx,ny,nz,ox+u,oy+v,col,mat)
    this.vertex(c[0],c[1],c[2],nx,ny,nz,ox+u,oy,col,mat)
    this.vertex(d[0],d[1],d[2],nx,ny,nz,ox,oy,col,mat)
    this.join(j,j+1,j+2,j+3)
  }
  box(x,y,z,w,h,d,col,mat=0,scale=1){
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z-d*.5,k=z+d*.5
    const A=[l,b,f],B=[r,b,f],C=[r,t,f],D=[l,t,f],E=[l,b,k],F=[r,b,k],G=[r,t,k],H=[l,t,k]
    this.quad(A,B,C,D,col,mat,w/scale,h/scale,[0,0,-1])
    this.quad(F,E,H,G,col,mat,w/scale,h/scale,[0,0,1])
    this.quad(E,A,D,H,col,mat,d/scale,h/scale,[-1,0,0])
    this.quad(B,F,G,C,col,mat,d/scale,h/scale,[1,0,0])
    this.quad(D,C,G,H,col,mat,w/scale,d/scale)
    this.quad(E,F,B,A,col,mat,w/scale,d/scale,[0,-1,0])
  }
  // A shaped panel made of elliptical cross-sections. Varying offsets form
  // seams, bent fabric and a natural taper without separate joint spheres.
  loft(rows,col,mat=0,n=12){
    const path=circle(n),a=rows[0][0],span=rows.at(-1)[0]-a||1
    for(let k=0;k<rows.length;k++){
      const [y,w,h=w,z=0,x=0,shade=1]=rows[k],color=tint(col,shade)
      const p=rows[k-1]||rows[k],q=rows[k+1]||rows[k]
      const slope=((p[1]-q[1])+((p[2]??p[1])-(q[2]??q[1])))*.5/(q[0]-p[0]||.001)
      const base=this.n,sy=1/hypot(1,slope)
      for(let i=0;i<=n;i++){
        const [cs,sn]=path[i]
        this.vertex(x+w*cs,y,z+h*sn,cs*sy,slope*sy,sn*sy,i/n,(y-a)/span,color,mat)
        if(k&&i){let j=base+i;this.join(j-1,j,j-n-1,j-n-2)}
      }
    }
  }
  oval(x,y,z,rx,ry,rz,color,mat=0,n=10,steps=6){
    const path=circle(n)
    for(let k=0;k<=steps;k++){
      const a=PI*(k/steps-.5),sy=sin(a),radius=cos(a),j=this.n
      for(let i=0;i<=n;i++){
        const nx=path[i][0]*radius,nz=path[i][1]*radius
        this.vertex(x+rx*nx,y+ry*sy,z+rz*nz,nx,sy,nz,i/n,1-k/steps,color,mat)
        if(k&&i)this.join(j+i-1,j+i,j+i-n-1,j+i-n-2)
      }
    }
  }
  link(a,b){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],h=hypot(x,y,z)
    this.push(a[0],a[1],a[2],0,Math.atan2(z,y),Math.atan2(-x,hypot(y,z)))
    return h
  }
  rod(a,b,r,col,mat=0,n=7,r2=r){
    const h=this.link(a,b)
    this.loft([[0,r],[h,r2]],col,mat,n)
    this.pop()
  }
}
export const FRONT=22,PAVERS=23,PORT=24
