/* A glass face that slowly fills with water poured from above.
   Raymarched signed distance fields in one fragment shader, no model files. */
(function () {
  const canvas = document.getElementById('gl');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }';
  const FS = `
precision highp float;
uniform vec2 R; uniform float T; uniform float L; uniform float P; uniform vec2 M;

float sdE(vec3 p, vec3 r){ float k0=length(p/r); float k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }

mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }

/* the face, looking along +z */
float face(vec3 p){
  vec3 q=p; q.x=abs(q.x);
  float d=sdE(p-vec3(0.,.12,-.05),vec3(.70,.95,.78));                 // skull
  d=smin(d,sdE(p-vec3(0.,-.50,.12),vec3(.46,.42,.55)),.28);            // jaw and chin
  d=smin(d,sdE(q-vec3(.36,-.14,.44),vec3(.26,.22,.26)),.18);           // cheeks
  d=smin(d,sdE(q-vec3(.29,.33,.60),vec3(.21,.05,.13)),.07);            // brow ridge
  d=smax(d,-sdE(q-vec3(.28,.17,.66),vec3(.15,.065,.11)),.06);          // eye sockets
  d=smin(d,sdE(q-vec3(.28,.165,.60),vec3(.10,.035,.07)),.04);          // eyelids
  d=smin(d,sdE(p-vec3(0.,.0,.80),vec3(.075,.20,.10)),.07);             // nose bridge
  d=smin(d,sdE(p-vec3(0.,-.19,.83),vec3(.13,.07,.10)),.06);            // nose tip
  d=smin(d,sdE(p-vec3(0.,-.405,.72),vec3(.19,.042,.09)),.04);          // upper lip
  d=smin(d,sdE(p-vec3(0.,-.49,.71),vec3(.165,.05,.09)),.04);           // lower lip
  d=smax(d,-sdE(p-vec3(0.,-.447,.79),vec3(.17,.008,.05)),.01);         // mouth line
  d=smin(d,sdE(q-vec3(.70,.08,-.05),vec3(.06,.16,.09)),.05);           // ears
  d=smax(d,-(p.z+.55),.25);                                            // cut the back: a mask
  return d;
}

/* water: inside the face below the level, plus the pouring stream */
float wave(vec2 xz){
  float r=length(xz-vec2(0.,.05));
  return .018*sin(r*26.-T*7.)*exp(-r*3.)*P + .006*sin(xz.x*9.+T*1.3)*sin(xz.y*7.-T);
}
float stream(vec3 p){
  float top=2.6, bot=L;
  float y=clamp(p.y,bot,top);
  float w=.030+.010*sin(p.y*22.+T*18.)+.012*smoothstep(1.,2.6,p.y);
  vec2 c=vec2(.012*sin(p.y*5.+T*3.),.05);
  float d=length(vec3(p.x-c.x,p.y-y,p.z-c.y))-w*P;
  // falling droplets beside the stream
  for(int i=0;i<3;i++){
    float fi=float(i);
    float ph=fract(T*.45+fi*.33);
    vec3 dp=vec3(.05*sin(fi*7.),mix(top,L,ph),.05+.04*cos(fi*5.));
    d=min(d,length(p-dp)-.022*P);
  }
  return P<.01?9.:d;
}
float liquid(vec3 p){
  float inside=face(p)+.045;
  return max(inside,p.y-(L+wave(p.xz)));
}
float water(vec3 p){ return smin(liquid(p),stream(p),.06); }

/* surroundings: dark space, soft smoke, a light above */
vec3 env(vec3 d){
  float up=smoothstep(-.2,1.,d.y);
  vec3 c=vec3(.012,.013,.016)+vec3(.55,.58,.62)*pow(max(d.y,0.),6.)*.9;
  float s=fbm(d.xy*2.2+vec2(T*.015,0.)); float band=smoothstep(.55,.85,s)*smoothstep(-.6,.3,d.y);
  c+=vec3(.42,.44,.48)*band*.55;
  c+=vec3(.9)*smoothstep(.985,1.,dot(d,normalize(vec3(.6,.7,.4))))*1.2;   // key light
  c+=vec3(.25,.55,.9)*smoothstep(.97,1.,dot(d,normalize(vec3(-.8,.1,.3))))*.6; // cool rim light
  return c*(.6+.4*up);
}
vec3 bg(vec2 uv){
  vec3 c=vec3(.006,.006,.008);
  float s=fbm(uv*1.6+vec2(T*.01,-T*.004));
  float smoke=smoothstep(.5,.95,s)*(1.-smoothstep(.2,1.2,length(uv*vec2(.8,1.))));
  c+=vec3(.30,.31,.34)*smoke*.55;
  c+=vec3(.12,.12,.13)*exp(-dot(uv-vec2(0.,.35),uv-vec2(0.,.35))*3.);
  vec2 g=floor(uv*260.); float st=step(.996,hash(g))*hash(g+3.);
  c+=vec3(st)*.7;
  return c;
}

vec3 nFace(vec3 p){ vec2 e=vec2(.0015,0.); return normalize(vec3(face(p+e.xyy)-face(p-e.xyy),face(p+e.yxy)-face(p-e.yxy),face(p+e.yyx)-face(p-e.yyx))); }
vec3 nWater(vec3 p){ vec2 e=vec2(.002,0.); return normalize(vec3(water(p+e.xyy)-water(p-e.xyy),water(p+e.yxy)-water(p-e.yxy),water(p+e.yyx)-water(p-e.yyx))); }

vec3 shadeWater(vec3 p, vec3 rd){
  vec3 n=nWater(p);
  float fr=.04+.96*pow(1.-max(dot(-rd,n),0.),5.);
  vec3 refl=env(reflect(rd,n));
  vec3 body=vec3(.015,.06,.10)+vec3(.10,.40,.65)*pow(max(dot(n,vec3(0.,1.,0.)),0.),2.)*.35;
  body+=env(refract(rd,n,.75))*vec3(.35,.6,.8)*.5;
  return mix(body,refl,fr)+vec3(.6,.85,1.)*pow(max(dot(reflect(rd,n),normalize(vec3(.6,.7,.4))),0.),60.)*.8;
}

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y; uv*=max(1.,.95*R.y/R.x);
  vec3 ro=vec3(0.,.05,6.3);
  vec3 rd=normalize(vec3(uv-vec2(0.,.15),-1.75));
  // the head turns gently, and a little towards the pointer
  float yaw=.18*sin(T*.21)+M.x*.35, pit=.05*sin(T*.17)-M.y*.15;
  mat2 ry=rot(yaw), rx=rot(pit);
  ro.xz=ry*ro.xz; rd.xz=ry*rd.xz; ro.yz=rx*ro.yz; rd.yz=rx*rd.yz;
  ro.y-=.06;

  vec3 col=bg(uv);
  float t=0.; int hit=0; vec3 p;
  for(int i=0;i<130;i++){
    p=ro+rd*t;
    float df=face(p), dw=stream(p);
    float d=min(df,dw);
    if(d<.0012){ hit= df<dw?1:2; break; }
    t+=d*.9; if(t>10.) break;
  }
  if(hit==2){
    col=shadeWater(p,rd);
  } else if(hit==1){
    vec3 n=nFace(p);
    float ndv=max(dot(-rd,n),0.);
    float fr=.05+.95*pow(1.-ndv,4.);
    vec3 refl=env(reflect(rd,n));
    // into the glass
    vec3 r2=refract(rd,n,1./1.45);
    vec3 q=p+r2*.01; float s=0.; vec3 inside=vec3(0.); bool wet=false;
    for(int i=0;i<70;i++){
      vec3 x=q+r2*s;
      float dw=water(x), dexit=-face(x);
      if(dw<.0015){ inside=shadeWater(x,r2); wet=true; break; }
      if(dexit<.0015){ vec3 ne=-nFace(x); vec3 r3=refract(r2,ne,1.45); if(dot(r3,r3)<.01) r3=reflect(r2,ne);
        inside=env(r3)*.55+bg(uv+r3.xy*.06)*.6; break; }
      s+=min(dw,dexit)*.9; if(s>3.) break;
    }
    if(!wet) inside*=vec3(.85,.9,1.);
    col=mix(inside,refl,fr);
    // thin-film colour on the rims, as on glass
    float rim=pow(1.-ndv,3.);
    vec3 film=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+rim*1.6+p.y*.6));
    col+=film*rim*.22;
    col+=vec3(1.)*pow(max(dot(reflect(rd,n),normalize(vec3(.6,.7,.4))),0.),120.)*1.4;
  }
  // vignette and film grain
  col*=1.-.35*dot(uv,uv);
  col+=(hash(gl_FragCoord.xy+fract(T)*100.)-.5)*.018;
  col=pow(col,vec3(.92));
  gl_FragColor=vec4(col,1.);
}`;

  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const pr = gl.createProgram();
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  if (!v || !f) return;
  gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const uR = U('R'), uT = U('T'), uL = U('L'), uP = U('P'), uM = U('M');

  // render below screen resolution and let the browser scale it up: keeps it smooth on laptops
  let scale = Math.min(window.devicePixelRatio || 1, 1) * 0.62;
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener('resize', size); size();

  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5); ty = ((e.clientY - r.top) / r.height - .5); });

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CYCLE = 46;                     // seconds: pour and fill, hold, drain
  function state(t) {
    const c = t % CYCLE;
    const ease = x => x * x * (3 - 2 * x);
    let level, pour;
    if (c < 30) { level = -0.88 + 1.55 * ease(c / 30); pour = Math.min(1, c / 1.5); if (c > 28.5) pour = (30 - c) / 1.5; }
    else if (c < 38) { level = 0.67; pour = 0; }
    else { level = 0.67 - 1.55 * ease((c - 38) / 8); pour = 0; }
    return [level, Math.max(0, pour)];
  }

  let last = performance.now(), frames = 0, t0 = performance.now(), visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) requestAnimationFrame(frame); });
  function frame(now) {
    if (!visible) return;
    const t = reduce ? 14 : (now - t0) / 1000;
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    const [L, P] = state(t);
    gl.uniform2f(uR, canvas.width, canvas.height); gl.uniform1f(uT, t); gl.uniform1f(uL, L); gl.uniform1f(uP, P); gl.uniform2f(uM, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // adapt resolution once if the machine is slow
    frames++; if (frames === 40) { const fps = 40000 / (now - last); if (fps < 28 && scale > .42) { scale = .45; size(); } }
    if (frames === 1) last = now;
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
