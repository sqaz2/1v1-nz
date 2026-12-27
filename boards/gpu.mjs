// WebGL2 and the CPU rasterizer use the same indexed mesh, texture layers and
// directional light. No device or user-agent checks. If the context is lost,
// the driver can hand the current frame to Wasm without restarting the run.
const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in uint color;
layout(location=4) in uint material;
uniform vec3 eye;
uniform vec4 lens;
uniform vec2 yaw;
uniform vec2 light;
uniform vec2 anchor;
uniform bool shadow;
out vec3 N;
out vec3 base;
out vec3 world;
out vec3 projected;
out vec2 tex;
flat out int flags;
void main(){
  flags=int(material);
  N=normal;
  world=position;
  tex=uv;
  base=vec3(float((color>>16u)&255u),float((color>>8u)&255u),float(color&255u))/255.;
  vec2 point=(position.xz-position.y*light-anchor)/44.;
  projected=vec3(.5+point,.5-position.y/96.);
  if(shadow){
    gl_Position=((flags&288)!=0)?vec4(2.,2.,2.,1.):vec4(projected*2.-1.,1.);
  }else{
    vec3 ray=position-eye;
    float d=dot(ray.xz,yaw);
    float x=dot(ray.xz,vec2(yaw.y,-yaw.x));
    gl_Position=vec4(x*lens.x,ray.y*lens.y+lens.z*d,d*1.001-.38019,d);
  }
}`
const fragment=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
precision highp sampler2DShadow;
uniform sampler2DArray maps;
uniform sampler2DShadow shadows;
uniform bool shadow;
uniform bool quick;
uniform vec3 eye;
uniform vec2 light;
uniform vec4 atmosphere;
uniform vec2 grade;
in vec3 N;
in vec3 base;
in vec3 world;
in vec3 projected;
in vec2 tex;
flat in int flags;
out vec4 result;
float visibility(){
  vec2 edge=abs(projected.xy-.5);
  float amount=1.-smoothstep(.407,.495,max(edge.x,edge.y));
  if(amount==0.)return 1.;
  vec3 p=projected-vec3(0.,0.,.00076);
  if(quick)return mix(1.,texture(shadows,vec3(p.xy*.5,p.z-.00052)),amount*grade.y);
  vec2 d=vec2(.00034,0.);
  float sun=.25*(texture(shadows,p+d.xyy)+texture(shadows,p-d.xyy)
                 +texture(shadows,p+d.yxy)+texture(shadows,p-d.yxy));
  return mix(1.,sun,amount*grade.y);
}
void main(){
  int layer=flags&31;
  // Opaque casters only write depth. Cutout leaves still need their mask.
  if(shadow&&(flags&2048)==0){result=vec4(1.);return;}
  vec4 sampleColor=vec4(.502,.502,.502,1.);
  if(layer!=0)sampleColor=texture(maps,vec3(tex,float(layer)));
  if((flags&2048)!=0&&sampleColor.a<.40)discard;
  if(shadow){result=vec4(1.);return;}
  if((flags&4096)!=0){
    vec2 p=tex*2.-1.;
    float opacity=max(0.,1.-dot(p,p));
    result=vec4(.012,.029,.064,opacity*opacity*.57);
    return;
  }
  vec3 c=base*sampleColor.rgb*1.9921875;
  float alpha=1.;
  float distanceToEye=length(world-eye);
  if((flags&64)==0){
    vec3 n=normalize(N);
    vec3 sun=normalize(vec3(light.x,1.,light.y));
    vec3 view=normalize(eye-world);
    float d=max(0.,dot(n,sun));
    float rim=1.-abs(dot(n,view));
    float lit=visibility();
    float env=.493+.17*n.y+.53*d;
    vec3 curve=vec3(env*(.94+.13*grade.x)+.11*d,env,env*(1.11-.17*grade.x)-.14*d);
    vec3 refl=reflect(-view,n);
    float high=max(dot(refl,sun),0.);
    if((flags&1152)!=0){
      float sky=smoothstep(-.09,.19,refl.y);
      curve*=.65+.56*sky;
      c+=vec3(.82,.94,1.)*(pow(high,30.)*.83*lit+rim*rim*.17+sky*.11);
    }else if(layer==1||layer==2||layer==5||layer==23){
      // Ice grains and polished surfaces pick up a broad grazing highlight.
      float polish=layer==1?.11:layer==2?.065:.16;
      c+=polish*lit*(pow(high,11.)+pow(rim,4.)*.43)*vec3(1.,.97,.88);
    }
    c*=curve;
    c+=vec3(1.,1.,1.16)*(.032+d*.19)*rim*rim*rim;
    c*=mix(vec3(.53,.61,.75),vec3(1.),lit);
  }
  if((flags&256)!=0){c=vec3(.23,.86,1.);alpha=.47;}
  float fog=clamp((distanceToEye-5.)/atmosphere.w,0.,1.);
  c=mix(c,atmosphere.rgb,fog*(.57+.43*fog));
  result=vec4(c,alpha);
}`
const side=1280
export function accelerator(){
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,failIfMajorPerformanceCaveat:true})
  if(!gl)return null
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const u={}
  for(const k of ['eye','lens','yaw','light','anchor','atmosphere','shadow','grade','maps','shadows','quick'])u[k]=gl.getUniformLocation(program,k)
  gl.uniform1i(u.maps,0);gl.uniform1i(u.shadows,1)
  const data=gl.createBuffer(),index=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,data)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)
  for(let j=0;j<5;j++){
    gl.enableVertexAttribArray(j)
    if(j<3)gl.vertexAttribPointer(j,j===2?2:3,gl.FLOAT,false,40,j*12)
    else gl.vertexAttribIPointer(j,1,gl.UNSIGNED_INT,40,32+(j-3)*4)
  }
  const maps=gl.createTexture(),target=gl.TEXTURE_2D_ARRAY
  gl.bindTexture(target,maps)
  gl.texStorage3D(target,10,gl.RGBA8,512,512,25)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const ext=gl.getExtension('EXT_texture_filter_anisotropic')
  if(ext)gl.texParameterf(target,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  gl.activeTexture(gl.TEXTURE1)
  const map=gl.createTexture(),fb=gl.createFramebuffer(),D=gl.TEXTURE_2D
  gl.bindTexture(D,map)
  gl.texStorage2D(D,1,gl.DEPTH_COMPONENT24,side,side)
  gl.texParameteri(D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,D,map,0)
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('No depth map')
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  if(gl.getError()!==gl.NO_ERROR)throw new Error('3D initialization failed')
  return {
    canvas,
    upload(api){
      gl.activeTexture(gl.TEXTURE0)
      for(let id=1;id<25;id++){
        const a=new Uint8Array(api.memory.buffer,api.texture_ptr(id),512*512*4)
        gl.texSubImage3D(target,0,0,0,id,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,a)
      }
      gl.generateMipmap(target)
      gl.activeTexture(gl.TEXTURE1)
    },
    draw(m,w,h,camera,lights,zoom){
      if(gl.isContextLost())throw new Error('Context lost')
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      const [f,horizon,x,y,z,sn,cs]=camera,[lx,lz,tx,tz,fog,range,heat,strength]=lights
      gl.bufferData(gl.ARRAY_BUFFER,m.v.subarray(0,m.n*10),gl.STREAM_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i.subarray(0,m.count),gl.STREAM_DRAW)
      gl.uniform3f(u.eye,x,y,z)
      gl.uniform4f(u.lens,2*f*zoom/w,2*f*zoom/h,1-2*horizon*zoom/h,0)
      gl.uniform2f(u.yaw,sn,cs)
      gl.uniform2f(u.light,lx,lz)
      const quick=!!(m.fast&&m.map>=9),size=quick?side/2:side
      gl.uniform1i(u.quick,quick?1:0)
      gl.uniform2f(u.anchor,Math.floor(tx*size/44)*44/size,Math.floor(tz*size/44)*44/size)
      gl.uniform4f(u.atmosphere,(fog>>16)/255,((fog>>8)&255)/255,(fog&255)/255,range)
      gl.uniform2f(u.grade,heat,strength)
      gl.bindTexture(D,null)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
      gl.viewport(0,0,size,size)
      gl.uniform1i(u.shadow,1)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.bindTexture(D,map)
      gl.viewport(0,0,w,h)
      gl.uniform1i(u.shadow,0)
      gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
      gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,0)
    }
  }
}
