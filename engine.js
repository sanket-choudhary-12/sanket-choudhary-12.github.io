// The Forward Pass: one particle body, morphing between shapes. Raw WebGL2, no libraries.
export const CAM = 3.4;
export const MAX_SKILLS = 40, MAX_LINKS = 16, BINS = 128, ROWS = 48;

const VS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 a_uv; in vec4 a_r; in float a_j;
uniform int u_A, u_B;
uniform float u_mix, u_time, u_aspect, u_px, u_intro, u_count, u_scan, u_gate, u_rowShift, u_sizeK, u_dim;
uniform vec4 u_poseA, u_poseB;   // offset x, offset y, scale, brightness
uniform vec2 u_rotA, u_rotB;     // yaw, pitch
uniform vec4 u_lowA, u_hiA, u_lowB, u_hiB;
uniform vec3 u_ptr;              // world x, y, strength
uniform vec2 u_lens;             // kernel position in image space
uniform float u_kernel[9];
uniform vec3 u_skill[${MAX_SKILLS}]; uniform float u_skillW[${MAX_SKILLS}]; uniform int u_nSkill;
uniform vec4 u_link[${MAX_LINKS}]; uniform float u_linkW[${MAX_LINKS}];
uniform sampler2D u_img, u_audio, u_poster;
uniform float u_level, u_prog, u_nDots;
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
  if(id==0){                                            // spectrogram terrain
    float row=floor(a_j*${ROWS}.), x=r.x;
    float h=texture(u_audio, vec2(x*.98+.01,(row+.5)/${ROWS}.)).r;
    float d=(row+u_rowShift)/${ROWS}.;
    float fade=smoothstep(0.,.06,d)*(1.-smoothstep(.7,1.,d));
    heat=.12+h*.95; size=(.95+h*1.5)*fade;
    return vec3((x-.5)*4.6, h*.95*smoothstep(0.,.05,x)*smoothstep(1.,.9,x), 1.1-d*3.4);
  }
  if(id==1){                                            // portrait: sound ripples through it, and a real 3x3 convolution reads it
    vec2 uv=a_uv; vec4 c=texture(u_img,uv); float px=2./300., o=0.; int k=0;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) o+=u_kernel[k++]*texture(u_img,uv+vec2(x,y)*px).r;
    float l=c.r, z=c.b*.75-.2, on=step(.001,u_scan)*step(u_scan,1.139), edge=exp(-pow((uv.y-u_scan)*80.,2.))*on;
    vec2 q=abs(uv-u_lens); float box=max(q.x,q.y), lens=step(box,.10), rim=lens*step(.092,box);
    float g=clamp(abs(o),0.,1.), f=max(step(uv.y,u_scan)*step(u_scan-.13,uv.y)*on,lens);  // a passing band and a small window, never the whole face
    heat=mix(.14+l*.95,.35+g*.9,f); size=mix(.34+l*1.35,g*1.7,f);
    z+=f*g*.10+edge*.1+lens*.06; heat=max(heat,max(edge,rim)); size=max(size,max(edge*1.5,rim*1.3));
    z+=sin(length(uv-vec2(.5,.62))*46.-t*4.5)*(.006+.10*u_level);          // rings leave the mouth
    float rag=smoothstep(.30,.50,abs(uv.x-.5))+smoothstep(.78,1.,uv.y);     // the edges dissolve into waves
    float wave=sin(uv.x*34.-t*2.6+floor(uv.y*75.)*.35); size*=1.-.5*clamp(rag,0.,1.);
    return vec3((uv.x-.5)*1.9,-(uv.y-.5)*1.9+wave*(.003+.022*u_level+.045*rag),z);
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
  if(id==2){                                            // skill clouds
    int k=int(a_j*float(u_nSkill)*1.18);
    if(k>=u_nSkill){ heat=.1; size=.5; return gauss(r.wzyx)*1.5; }
    float w=u_skillW[k]; heat=.25+w*.75; size=.5+w*.7;
    vec3 g=gauss(r); return u_skill[k]+g*(.085+.06*w)*(1.+.12*sin(t*1.3+r.w*TAU));
  }
  if(id==3){                                            // attention links
    int k=int(a_j*${MAX_LINKS}.); vec4 L=u_link[k]; float w=u_linkW[k];
    float u=fract(r.x+t*(.03+.05*r.y)); float e=smoothstep(0.,1.,u);
    vec2 p=vec2(mix(L.x,L.z,u),mix(L.y,L.w,e));
    float sp=(.006+.02*sin(PI*u))*(.4+w);
    heat=w; size=(.3+w*.9)*smoothstep(0.,.04,u)*smoothstep(1.,.96,u);
    vec3 g=gauss(r.yzwx); return vec3(p+g.xy*sp, g.z*.1*sin(PI*u));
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
  if(id==6){                                            // voice orb
    float n=a_j*u_count; float y=1.-2.*a_j, a=n*2.39996323; float s=sqrt(1.-y*y);
    vec3 d=vec3(cos(a)*s,y,sin(a)*s);
    float h=texture(u_audio,vec2(abs(d.y)*.6+.03,.02+.35*abs(d.x))).r;
    float w=sin(d.y*9.-t*2.2)*.5+.5; heat=clamp(.18+h*.9+w*.2,0.,1.); size=.6+h*.9;
    return d*(.62+h*.3+.035*w);
  }
  if(id==7){                                            // loss landscape with a descent path
    if(a_j<.07){ float u=pow(r.x,.8); float R=1.45*(1.-u)*(1.-u*.15)+.02, a=2.2+u*5.5;
      vec2 p=vec2(cos(a),sin(a))*R; float f=fract(t*.11); float b=exp(-pow((u-f)*26.,2.));
      heat=1.; size=1.1+b*1.9; vec3 g=gauss(r.yzwx)*.014; return vec3(p.x,land(p)-.42+.025,p.y)+g; }
    vec2 p; float line=floor(r.y*44.)/43.*2.-1.; float s=r.x*2.-1.;
    p=(r.z<.5?vec2(s,line):vec2(line,s))*1.45; heat=.15+.3*land(p); size=.62; return vec3(p.x,land(p)-.42,p.y);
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

export function createEngine(canvas, img, poster, small) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 2) return null;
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
  if (small) { pts.length = 0; const G = 236; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const u = (x + .5) / G, v = (y + .5) / G; if (tex[((v * S | 0) * S + (u * S | 0)) * 4 + 1] > 140) pts.push([u, v]); } } // phones get a coarser, even grid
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
  texture(0, S, S, gl.RGBA8, gl.RGBA, tex); texture(1, BINS, ROWS, gl.R8, gl.RED, new Uint8Array(BINS * ROWS));
  const pc = document.createElement('canvas'); pc.width = pc.height = 450; const px = pc.getContext('2d'); px.fillStyle = '#cb1b4f'; px.fillRect(0, 0, 450, 450); px.drawImage(poster, 0, 0, 450, 450);
  texture(2, 450, 450, gl.RGBA8, gl.RGBA, new Uint8Array(px.getImageData(0, 0, 450, 450).data.buffer)); gl.uniform1i(U('u_poster'), 2); 
  gl.uniform1i(U('u_img'), 0); gl.uniform1i(U('u_audio'), 1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let count = N;
  return {
    total: N, get count() { return count; },
    thin() { if (count > N * .4) count = Math.floor(count * .8); },
    pixel: (u, v) => tex[(Math.min(S - 1, Math.max(0, Math.round(v * S))) * S + Math.min(S - 1, Math.max(0, Math.round(u * S)))) * 4],
    audio(d) { gl.activeTexture(gl.TEXTURE1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BINS, ROWS, gl.RED, gl.UNSIGNED_BYTE, d); },
    resize(w, h, dpr) { canvas.width = w * dpr; canvas.height = h * dpr; gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(U('u_aspect'), w / h); gl.uniform1f(U('u_px'), canvas.height / 300 * .78); },
    f: (n, v) => gl.uniform1f(U(n), v), i: (n, v) => gl.uniform1i(U(n), v), v2: (n, a) => gl.uniform2fv(U(n), a), v3: (n, a) => gl.uniform3fv(U(n), a), v4: (n, a) => gl.uniform4fv(U(n), a), fv: (n, a) => gl.uniform1fv(U(n + '[0]'), a), v3v: (n, a) => gl.uniform3fv(U(n + '[0]'), a), v4v: (n, a) => gl.uniform4fv(U(n + '[0]'), a),
    draw(bg) { gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U('u_count'), N); gl.uniform1f(U('u_sizeK'), Math.min(1.5, Math.sqrt(50000 / count))); gl.drawArrays(gl.POINTS, 0, count); },
  };
}
