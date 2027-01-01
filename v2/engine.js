// One body of particles, morphing between shapes. Raw WebGL2, no libraries.
export const CAM = 3.4, MAX_SKILLS = 40;

const VS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 a_uv; in vec4 a_r; in float a_j;
uniform int u_A, u_B;
uniform float u_mix, u_time, u_aspect, u_px, u_intro, u_count, u_gate, u_sizeK, u_dim, u_level, u_air, u_wind, u_prog, u_nDots;
uniform vec4 u_poseA, u_poseB;   // offset x, offset y, scale, brightness
uniform vec2 u_rotA, u_rotB;     // yaw, pitch
uniform vec4 u_lowA, u_hiA, u_lowB, u_hiB;
uniform vec3 u_ptr;              // world x, y, strength
uniform vec3 u_skill[${MAX_SKILLS}]; uniform float u_skillW[${MAX_SKILLS}]; uniform int u_nSkill;
uniform sampler2D u_img, u_net, u_poster, u_neuron;
vec3 g_paint=vec3(0.);
out vec4 v_col;
const float PI = 3.14159265, TAU = 6.2831853;

vec3 gauss(vec4 r){ float a=TAU*r.x, z=2.*r.y-1., m=pow(r.z,.7); return m*vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)), z); }
mat3 rot(vec2 a){ float c=cos(a.x),s=sin(a.x),d=cos(a.y),e=sin(a.y);
  return mat3(1,0,0, 0,d,e, 0,-e,d) * mat3(c,0,-s, 0,1,0, s,0,c); }
float land(vec2 p){ return .42*dot(p,p)*.62 + .13*sin(p.x*3.1+.6)*cos(p.y*2.7) + .06*sin(p.x*6.3+p.y*4.); }


// returns position, and writes heat (0..1 colour) and size
vec3 shape(int id, out float heat, out float size){
  float t=u_time; heat=.5; size=1.; vec4 r=a_r;
  if(id==0){                                            // a neuron, in ink. Signals leave the cell body; breath fills it.
    vec4 n=texelFetch(u_neuron,ivec2(gl_VertexID%256,gl_VertexID/256),0); float s=n.w;
    float f=fract(s*1.15-t*.20), fire=exp(-pow((f-.5)*15.,2.))*(.35+.65*step(.5,fract(r.w*7.)));
    fire=max(fire,u_level*1.4*exp(-pow((fract(s*2.-t*1.1)-.5)*6.,2.)));
    heat=clamp(fire,0.,1.); size=(1.28-.72*min(s,1.))*(1.+fire*.8);
    vec3 p=n.xyz*(1.+u_air*(.05+.11*min(s,1.2)));
    return p+.022*s*vec3(sin(t*.7+p.y*3.),cos(t*.6+p.x*2.5),sin(t*.5+p.x*3.));
  }
  if(id==1){                                            // the portrait, exactly as the network currently remembers it
    vec2 uv=a_uv; vec4 c=texture(u_img,uv); float l=texture(u_net,uv).r, err=abs(l-c.r), ink=1.-l;
    heat=smoothstep(.10,.34,err); size=.16+1.34*pow(ink,.85)+heat*.35;
    float z=(c.b-.35)*.55+heat*(r.x-.3)*.35;
    z+=sin(length(uv-vec2(.48,.36))*44.-t*5.)*.05*u_level;
    float y=-(uv.y-.5)*1.9, w=smoothstep(.45,.95,uv.y);
    return vec3((uv.x-.5)*1.9*(1.+.022*u_air*w),y+.012*u_air*(1.-w),z+.05*u_air*w);
  }
  if(id==2){                                            // skill clouds
    int k=int(a_j*float(u_nSkill)*1.18);
    if(k>=u_nSkill){ heat=.1; size=.5; return gauss(r.wzyx)*1.5; }
    float w=u_skillW[k]; heat=smoothstep(.2,.9,w); size=.6+w*.8;
    vec3 g=gauss(r); return u_skill[k]+g*(.085+.06*w)*(1.+.12*sin(t*1.3+r.w*TAU));
  }
  if(id==4){                                            // the gate: model proposes, code decides
    if(a_j<.16){ bool second=a_j>.105; float a=TAU*r.x, R=.30+.07*pow(r.y,2.);
      float on=second?u_gate:1.; heat=second?1.:.95; size=1.15*on;
      return vec3(second?.72:0., cos(a)*R, sin(a)*R)*vec3(1,mix(.2,1.,on),mix(.2,1.,on)); }
    float u=fract(r.x+t*.045*(.6+.6*r.y)); float x=(u-.5)*3.2; bool refused=r.w<2./15.;
    vec3 g=gauss(vec4(r.y,r.z,fract(r.w*7.),0.));
    float s=smoothstep(-1.5,-.05,x);
    vec3 wob=vec3(0.,sin(x*5.+r.z*TAU+t),cos(x*4.+r.y*TAU+t*.8))*.10*(1.-s);
    vec3 p=vec3(x, g.yz*mix(.85,.17,s))+wob; heat=.28+.2*r.y; size=.75;
    if(x>0.){ if(refused){ float q=x/1.6; p=vec3(-q*1.0, normalize(g.yz+.001)*(.25+q*1.1)); heat=1.; size=1.25*(1.-q); }
      else { float n=floor(r.y*7.), m=floor(r.z*3.)+1.; float a=n/7.*TAU+m; p=vec3(x, vec2(cos(a),sin(a))*.055*m); heat=.62; size=.9; } }
    return p;
  }
  if(id==5){                                            // one year of payments on a helix
    if(a_j*u_count>14316.){ size=0.; return vec3(0.); }
    float a,y,R=.66; if(r.w<.17){ float s=floor(r.x*14.), m=floor(r.y*12.); a=s/14.*TAU+sin(s*9.)*.1; y=m+a/TAU; heat=1.; size=1.9; R+=.03; a+=(r.z-.5)*.03; y+=(fract(r.x*14.)-.5)*.16; }
    else { a=r.x*TAU; y=floor(r.y*12.)+a/TAU; heat=.2+.25*r.z; size=.85; R+=(r.z-.5)*.10; y+=(fract(r.w*31.)-.5)*.3; }
    a+=t*.12; return vec3(cos(a)*R,(y/12.5-.5)*1.75,sin(a)*R);
  }
  if(id==6){                                            // a voice, as a sphere
    float n=a_j*u_count; float y=1.-2.*a_j, a=n*2.39996323; float s=sqrt(1.-y*y); vec3 d=vec3(cos(a)*s,y,sin(a)*s);
    float talk=.45+.35*sin(t*1.9)*sin(t*.73)+u_level, h=smoothstep(.0,.85,sin(d.y*9.-t*2.6)*sin(d.x*6.+t*1.1)+.35*cos(d.z*7.-t))*talk*1.5;
    heat=clamp(h*1.3,0.,1.); size=.42+h*1.5; return d*(.56+h*.30+.05*u_air);
  }
  if(id==7){                                            // loss landscape with a descent path
    if(a_j<.07){ float u=pow(r.x,.8); float R=1.45*(1.-u)*(1.-u*.15)+.02, a=2.2+u*5.5;
      vec2 p=vec2(cos(a),sin(a))*R; float f=fract(t*.11); float b=exp(-pow((u-f)*26.,2.));
      heat=1.; size=1.1+b*1.9; vec3 g=gauss(r.yzwx)*.014; return vec3(p.x,land(p)-.42+.025,p.y)+g; }
    vec2 p; float line=floor(r.y*44.)/43.*2.-1.; float s=r.x*2.-1.;
    p=(r.z<.5?vec2(s,line):vec2(line,s))*1.45; heat=.15+.3*land(p); size=.62; return vec3(p.x,land(p)-.42,p.y);
  }
  if(id==8){                                            // the poster, painted in its own colours
    vec2 uv=r.xy; g_paint=texture(u_poster,uv).rgb; heat=0.; size=2.1;
    return vec3((uv.x-.5)*1.9,-(uv.y-.5)*1.9,0.);
  }
  if(id==9){                                            // learning: noise on the left becomes a clean signal on the right
    float aw=u_aspect*2.1;
    if(a_j<.24){ int k=int(a_j/.24*u_nDots); float x=(float(k)+.5)/u_nDots, on=smoothstep(x-.5/u_nDots-.002,x-.5/u_nDots+.004,u_prog);
      float now=exp(-pow((x-u_prog)*u_nDots*.9,2.)); float nar=u_aspect<.9?.55:1.; vec3 g=gauss(r)*(.014+.012*on+.035*now)*nar;
      heat=.15+.85*on; size=(.5+on*.75+now*.6)*nar; float y=-.34+.62*nar*x*x+(1.-x)*.16*sin(float(k)*2.4);
      return vec3((x-.5)*aw*.94,y+.10,.12)+g; }
    float x=r.x, n=pow(1.-x,1.4), sN=floor(r.y*26.), q=sN/25.-.5;
    float noise=sin(x*61.+sN*7.3+t*1.1)*sin(x*23.-sN*3.1-t*.7)+.6*sin(x*143.+sN*13.7+t*2.);
    float clean=sin(x*26.-t*2.2+q*1.2);
    float nr=u_aspect<.9?.55:1.; float y=-.34+.62*nr*x*x+noise*n*.24+clean*(1.-n)*.085+q*(.10+.30*n), lit=smoothstep(u_prog+.01,u_prog-.03,x);
    heat=.08+lit*(.25+.6*(1.-n)); size=(.45+lit*.5)*nr; return vec3((x-.5)*aw,y,q*.9);
  }
  return vec3(0.);
}
void main(){
  float hA,sA,hB,sB; vec3 pA=shape(u_A,hA,sA), pB=pA; hB=hA; sB=sA;
  pA=rot(u_rotA)*pA*u_poseA.z+vec3(u_poseA.xy,0.);
  float m=0.;
  if(u_mix>0.){ pB=shape(u_B,hB,sB); pB=rot(u_rotB)*pB*u_poseB.z+vec3(u_poseB.xy,0.);
    float st=a_r.w*.45; m=clamp((u_mix-st)/.55,0.,1.); m=m*m*(3.-2.*m); }
  vec3 p=mix(pA,pB,m);
  float mid=sin(PI*m);
  p+=mid*.22*vec3(sin(p.y*3.+a_r.x*5.),cos(p.x*3.+a_r.y*5.),sin(p.x*2.+a_r.z*6.));
  float i=1.-pow(1.-clamp(u_intro*1.5-a_r.z*.5,0.,1.),3.);
  p=mix((a_r.xyz-.5)*vec3(7.,4.,4.),p,i);
  if(u_wind>0.){ float g=u_wind*pow(a_r.w,2.2); p+=g*vec3(.75+.5*sin(p.y*5.+u_time*3.),-.55+.45*cos(p.x*4.-u_time*2.4),.5*sin(p.x*3.+a_r.x*6.)); } // blown away
  else p.xy-=(p.xy-mix(u_poseA.xy,u_poseB.xy,m))*-u_wind*.13*(.5+a_r.w);                          // and pulled back in
  float persp=CAMD/(CAMD-min(p.z,CAMD-.6));
  vec2 s=p.xy*persp, d=s-u_ptr.xy; float q=exp(-dot(d,d)*26.)*u_ptr.z;
  p.xy+=normalize(d+1e-4)*q*.09/persp;
  gl_Position=vec4(p.x/u_aspect*CAMD,p.y*CAMD,0.,CAMD-min(p.z,CAMD-.6));
  float size=mix(sA,sB,m)*(1.-.3*mid);
  gl_PointSize=max(size*u_px*u_sizeK*persp*mix(u_poseA.z,u_poseB.z,m),0.);
  vec3 paint=g_paint; vec4 cA=mix(u_lowA,u_hiA,clamp(hA,0.,1.)), cB=mix(u_lowB,u_hiB,clamp(hB,0.,1.)), c; if(u_A==8) cA=vec4(paint,1.); if(u_B==8) cB=vec4(paint,1.); c=mix(cA,cB,m);
  float al=c.a*mix(u_poseA.w,u_poseB.w,m)*u_dim*min(1.,u_intro*2.);
  al*=min(1.,gl_PointSize*.8); if(size<.02){ al=0.; gl_Position=vec4(2.,2.,2.,1.); }
  gl_PointSize=max(gl_PointSize,1.);
  v_col=vec4(c.rgb,al);
}`.replace(/CAMD/g, CAM.toFixed(2));

const FS = `#version 300 es
precision mediump float; in vec4 v_col; uniform float u_cover; out vec4 o;
void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.32,d)*v_col.a; o=vec4(v_col.rgb*a,a*u_cover); }`;


// A neuron grown by branching: a cell body, dendrites, and one long axon. Each point keeps its distance from the cell.
function grow(N) {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, segs = [];
  const branch = (p, d, len, rad, s, depth) => {
    const steps = 7; let a = p;
    for (let i = 0; i < steps; i++) {
      d = d.map((v, k) => v + (rnd() - .5) * .42 * (k === 2 ? .8 : 1)); const m = Math.hypot(...d); d = d.map(v => v / m);
      const b = a.map((v, k) => v + d[k] * len / steps), r = rad * (1 - .07 * i); segs.push([a, b, r, rad * (1 - .07 * (i + 1)), s + len * i / steps, s + len * (i + 1) / steps]); a = b;
    }
    if (depth < 5) { const n = depth < 1 || rnd() > .72 ? 3 : 2; for (let j = 0; j < n; j++) branch(a, d.map(v => v + (rnd() - .5) * 1.5), len * (.60 + rnd() * .24), rad * .56, s + len, depth + 1); }
  };
  for (let i = 0; i < 9; i++) { const a = -.42 + i / 8 * (Math.PI + .84), d = [Math.cos(a), Math.sin(a) * .86, (rnd() - .5) * 1.1]; branch(d.map(v => v * .09), d, .36 + rnd() * .16, .034, .04, 0); }
  let a = [0, -.08, 0]; for (let i = 0; i < 46; i++) { const b = [.10 * Math.sin(i * .21), a[1] - .055, .05 * Math.sin(i * .3)], r = i % 7 === 6 ? .007 : .021; segs.push([a, b, r, r, .05 + i * .045, .05 + (i + 1) * .045]); a = b; }
  const w = []; let sum = 0; for (const g of segs) { sum += Math.hypot(...g[0].map((v, k) => v - g[1][k])) * (.007 + g[2]); w.push(sum); }
  const out = new Float32Array(Math.ceil(N / 256) * 256 * 4), soma = N * .09;
  for (let i = 0; i < N; i++) {
    const z = rnd() * 2 - 1, q = rnd() * 6.2832, c = Math.sqrt(1 - z * z), n = [Math.cos(q) * c, Math.sin(q) * c, z];
    if (i < soma) { const R = .112 * Math.pow(rnd(), .25); out.set([n[0] * R * 1.05, n[1] * R * 1.15, n[2] * R, 0], i * 4); continue; }
    const x = rnd() * sum; let lo = 0, hi = w.length - 1; while (lo < hi) { const m = lo + hi >> 1; w[m] < x ? lo = m + 1 : hi = m; }
    const g = segs[lo], u = rnd(), r = (g[2] + (g[3] - g[2]) * u) * Math.sqrt(rnd());
    out.set([...[0, 1, 2].map(k => g[0][k] + (g[1][k] - g[0][k]) * u + n[k] * r), g[4] + (g[5] - g[4]) * u], i * 4);
  }
  return out;
}

export function createEngine(canvas, img, poster, small) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 4) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const P = gl.createProgram(), v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(P, v); gl.attachShader(P, f);
  ['a_uv', 'a_r', 'a_j'].forEach((n, i) => gl.bindAttribLocation(P, i, n));
  gl.linkProgram(P);
  if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.error(gl.getShaderInfoLog(v), gl.getShaderInfoLog(f), gl.getProgramInfoLog(P)); return null; }
  gl.useProgram(P);
  const loc = {}, U = n => loc[n] ?? (loc[n] = gl.getUniformLocation(P, n));

  // the image arrives as three grey panels: brightness, mask, depth
  const S = img.height, c2 = document.createElement('canvas'); c2.width = S * 3; c2.height = S;
  const cx = c2.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const src = cx.getImageData(0, 0, S * 3, S).data, tex = new Uint8Array(S * S * 4), pts = [];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S + x) * 4, at = k => src[(y * S * 3 + x + k * S) * 4];
    tex[o] = at(0); tex[o + 1] = at(1); tex[o + 2] = at(2); tex[o + 3] = 255;
    if (at(1) > 140) pts.push([(x + .5) / S, (y + .5) / S]);
  }
  if (small) { pts.length = 0; const G = 220; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const u = (x + .5) / G, v = (y + .5) / G; if (tex[((v * S | 0) * S + (u * S | 0)) * 4 + 1] > 140) pts.push([u, v]); } } // phones get a coarser, even grid
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[pts[i], pts[j]] = [pts[j], pts[i]]; }
  const N = pts.length, data = new Float32Array(N * 7);
  for (let i = 0; i < N; i++) data.set([pts[i][0], pts[i][1], Math.random(), Math.random(), Math.random(), Math.random(), Math.random()], i * 7);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [[0, 2, 0], [1, 4, 8], [2, 1, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); });

  const texture = (unit, w, h, ifmt, fmt, d) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, gl.UNSIGNED_BYTE, d);
  };
  const tone = new Uint8Array(S * S), mask = new Uint8Array(S * S); for (let i = 0; i < S * S; i++) { tone[i] = tex[i * 4]; mask[i] = tex[i * 4 + 1]; }
  texture(0, S, S, gl.RGBA8, gl.RGBA, tex); texture(1, S, S, gl.R8, gl.RED, tone);
  const pc = document.createElement('canvas'), Q = 400; pc.width = pc.height = Q; const px = pc.getContext('2d'); px.fillStyle = '#ff4a1c'; px.fillRect(0, 0, Q, Q); px.drawImage(poster, 0, 0, Q, Q);
  texture(2, Q, Q, gl.RGBA8, gl.RGBA, new Uint8Array(px.getImageData(0, 0, Q, Q).data.buffer));
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, Math.ceil(N / 256), 0, gl.RGBA, gl.FLOAT, grow(N));
  ['u_img', 'u_net', 'u_poster', 'u_neuron'].forEach((n, i) => gl.uniform1i(U(n), i));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let count = N;
  return {
    total: N, get count() { return count; },
    thin() { if (count > N * .4) count = Math.floor(count * .8); },
    tone, mask, size: S,
    net(d) { gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, S, gl.RED, gl.UNSIGNED_BYTE, d); },
    resize(w, h, dpr) { canvas.width = w * dpr; canvas.height = h * dpr; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(U('u_aspect'), w / h); gl.uniform1f(U('u_px'), canvas.height / 300 * .78); },
    f: (n, v) => gl.uniform1f(U(n), v), i: (n, v) => gl.uniform1i(U(n), v), v2: (n, a) => gl.uniform2fv(U(n), a), v3: (n, a) => gl.uniform3fv(U(n), a), v4: (n, a) => gl.uniform4fv(U(n), a), fv: (n, a) => gl.uniform1fv(U(n + '[0]'), a), v3v: (n, a) => gl.uniform3fv(U(n + '[0]'), a),
    draw(bg) { gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U('u_count'), N); gl.uniform1f(U('u_sizeK'), Math.min(1.5, Math.sqrt(50000 / count))); gl.drawArrays(gl.POINTS, 0, count); },
  };
}
