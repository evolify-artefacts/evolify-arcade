/* INCOGNITO — le voile qui cache un mot et le décor derrière les personnages : un seul rectangle WebGL, un shader par matière.
   Sans WebGL, le jeu reste entier : un aplat remplace le voile. */
import { decor, voile } from './themes.ts';
const HEAD = `#version 300 es
precision highp float;out vec4 O;uniform vec2 res,pt;uniform float t,open,press;uniform vec3 colA,colB,colC;
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 voro(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.,h=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;float k=hash(c),k2=hash(c+31.7);vec2 r=g+vec2(k,k2)*.8+.1-f;float d=length(r);if(d<a){b=a;a=d;h=k+k2*7.;}else if(d<b)b=d;}return vec3(a,b-a,h);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}
`;
const VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export class Gl {
  gl: WebGL2RenderingContext; private pr: WebGLProgram; private u: Record<string, WebGLUniformLocation | null> = {};
  constructor(public cv: HTMLCanvasElement, body: string, cols = ['#1f8f6c', '#7fe0b8', '#f0b429']) {
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) throw new Error('webgl'); this.gl = gl; const pr = this.pr = gl.createProgram()!;
    for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, HEAD + body]] as [number, string][]) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h) || 'shader'); gl.attachShader(pr, h); }
    gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['res', 'pt', 't', 'open', 'press', 'colA', 'colB', 'colC']) this.u[n] = gl.getUniformLocation(pr, n); (['colA', 'colB', 'colC'] as const).forEach((n, i) => gl.uniform3fv(this.u[n], hex(cols[i])));
  }
  draw(t: number, open: number, x: number, y: number, press: number) { const { gl, u, cv } = this; if (gl.isContextLost()) return; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(u.res, cv.width, cv.height); gl.uniform2f(u.pt, x, y); gl.uniform1f(u.t, t); gl.uniform1f(u.open, open); gl.uniform1f(u.press, press); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  free() { this.gl.deleteProgram(this.pr); this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
const COORD = 'vec2 gl=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),uv=gl/res,p=gl/min(res.x,res.y);';
export const veilBody = (id: string) => `vec4 V(vec2 gl,vec2 uv,vec2 p){${voile(id).g}}void main(){${COORD}O=open>.999?vec4(0.):V(gl,uv,p);}`;
export const backBody = (id: string) => `vec3 B(vec2 gl,vec2 uv,vec2 p){${decor(id).g}}void main(){${COORD}O=vec4(clamp(B(gl,uv,p),0.,1.),1.);}`;
/** peint un décor une fois pour toutes dans un canvas ordinaire */
export function paint(cv: HTMLCanvasElement, id: string, w: number, h: number, k: number) { try { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = new Gl(c, backBody(id)); g.draw(0, 0, 0, 0, 0); cv.width = c.width; cv.height = c.height; cv.getContext('2d')!.drawImage(c, 0, 0); g.free(); return true; } catch (e) { console.warn('décor simple', e); return false; } }
/** une image fixe d'un voile, pour les vignettes */
export function still(cv: HTMLCanvasElement, id: string, open: number) { try { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = new Gl(c, veilBody(id)); g.draw(3, open, c.width / 2, c.height / 2, 0); cv.getContext('2d')!.drawImage(c, 0, 0); g.free(); } catch { /* vignette unie */ } }
