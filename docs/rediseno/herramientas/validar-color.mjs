// Validación reproducible de los colores de AshaKids. Sin dependencias.
const lin = x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
const enc = x => 255 * (x <= .0031308 ? 12.92*x : 1.055*x**(1/2.4)-.055);
const rgb = h => h.match(/[\da-f]{2}/gi).map(x => parseInt(x,16));
const hex = a => '#'+a.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('').toUpperCase();
const luminance = c => { const [r,g,b]=rgb(c).map(lin); return .2126*r+.7152*g+.0722*b; };
const contrast = (a,b) => {const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const matrices = {
  Protanopia:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],
  Deuteranopia:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.011820,.042940,.968881]],
  Tritanopia:[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.303900]]
};
// Mantener RGB lineal en precisión decimal; se limita al gamut antes de convertir a Lab.
function simulated(c, mode) { const v=rgb(c).map(lin); if(mode==='Normal') return v; if(mode==='Grises') {const y=.2126*v[0]+.7152*v[1]+.0722*v[2]; return [y,y,y]}; return matrices[mode].map(row=>Math.max(0,Math.min(1,row.reduce((s,x,i)=>s+x*v[i],0)))); }
function lab(c,mode) {const [r,g,b]=simulated(c,mode); const xyz=[(.4124564*r+.3575761*g+.1804375*b)/.95047, (.2126729*r+.7151522*g+.072175*b),(.0193339*r+.119192*g+.9503041*b)/1.08883].map(t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116); return [116*xyz[1]-16,500*(xyz[0]-xyz[1]),200*(xyz[1]-xyz[2])];}
// CIEDE2000 (Sharma et al.); Lab D65, observador 2°.
function deltaE(a,b) {
 const [L1,a1,b1]=a,[L2,a2,b2]=b, rad=Math.PI/180, deg=180/Math.PI;
 const C1=Math.hypot(a1,b1),C2=Math.hypot(a2,b2), C=(C1+C2)/2, G=.5*(1-Math.sqrt(C**7/(C**7+25**7)));
 const ap1=(1+G)*a1,ap2=(1+G)*a2,cp1=Math.hypot(ap1,b1),cp2=Math.hypot(ap2,b2);
 const hue=(x,y)=>{if(x===0&&y===0)return 0;const h=Math.atan2(y,x)*deg;return h<0?h+360:h};
 const h1=hue(ap1,b1),h2=hue(ap2,b2),dL=L2-L1,dC=cp2-cp1;
 let dh=h2-h1;if(cp1*cp2===0)dh=0;else if(dh>180)dh-=360;else if(dh< -180)dh+=360;
 const dH=2*Math.sqrt(cp1*cp2)*Math.sin(dh*rad/2),Lm=(L1+L2)/2,Cm=(cp1+cp2)/2;
 let hm;if(cp1*cp2===0)hm=h1+h2;else if(Math.abs(h1-h2)<=180)hm=(h1+h2)/2;else hm=(h1+h2+(h1+h2<360?360:-360))/2;
 const T=1-.17*Math.cos((hm-30)*rad)+.24*Math.cos(2*hm*rad)+.32*Math.cos((3*hm+6)*rad)-.20*Math.cos((4*hm-63)*rad);
 const SL=1+.015*(Lm-50)**2/Math.sqrt(20+(Lm-50)**2), SC=1+.045*Cm, SH=1+.015*Cm*T;
 const RT=-2*Math.sqrt(Cm**7/(Cm**7+25**7))*Math.sin(60*Math.exp(-(((hm-275)/25)**2))*rad);
 return Math.sqrt((dL/SL)**2+(dC/SC)**2+(dH/SH)**2+RT*(dC/SC)*(dH/SH));
}
function hsl(c){const [r,g,b]=rgb(c).map(x=>x/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;let h=0;if(d){if(max===r)h=((g-b)/d)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h=(h/6+1)%1}return [h,d?d/(1-Math.abs(2*l-1)):0,l]}
function fromHsl(h,s,l){const a=s*Math.min(l,1-l);return hex([0,8,4].map(n=>{const k=(n+h*12)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))}))}
// Busca el cambio absoluto mínimo de L HSL, manteniendo H y S antes del redondeo a 8 bits.
function proposal(fg,bg,threshold){const changeBackground=fg==='#FFFFFF';const original=changeBackground?bg:fg,other=changeBackground?fg:bg;const [h,s,l]=hsl(original);let best=null;for(let i=0;i<=100000;i++){const L=i/100000,c=fromHsl(h,s,L);if(contrast(c,other)>=threshold&&(!best||Math.abs(L-l)<best.diff))best={c,diff:Math.abs(L-l),L,ratio:contrast(c,other)}}return best?`${changeBackground?'fondo':'color'} ${best.c} (${best.ratio.toFixed(2)}:1; L ${(best.L*100).toFixed(3)}%)`:'Sin solución';}
const rows=[];function add(group,label,fg,bg,min,required=true){rows.push({group,label,fg,bg,min,required})}
const surfaces=[['blanco','#FFFFFF'],['paper','#F7F6FB'],['mist','#F1EFF8']];
for(const [name,c] of [['ink-900','#1C1135'],['ink-700','#4B4264'],['ink-600','#615274'],['ink-500','#6E6386'],['ink-400','#9E95B7']])for(const [n,b] of surfaces)add('Tintas',`${name} / ${n}`,c,b,4.5,name!=='ink-400');
for(const [n,b] of surfaces.slice(0,2))add('Bordes',`line-500 / ${n}`,'#9389B2',b,3);
for(const bg of ['#21654D','#1A5240','#143F31'])add('Terapeuta',`blanco / ${bg}`,'#FFFFFF',bg,4.5);
for(const bg of ['#E5F2E9','#C6E2CF'])add('Terapeuta',`texto / ${bg}`,'#1A5240',bg,4.5);
for(const bg of ['#FFFFFF','#F7F6FB','#E5F2E9'])add('Terapeuta',`foco / ${bg}`,'#21654D',bg,3);
for(const [fg,bg] of [['#FFFFFF','#6B46FE'],['#FFFFFF','#5833EA'],['#5B21B6','#EDE9FE']])add('Violeta (referencia)',`${fg} / ${bg}`,fg,bg,4.5,false);
for(const [n,bg,border,fg] of [['Éxito','#EEF6E3','#B9D99A','#3A6B12'],['Atención','#FEF4DC','#F1CF7A','#7A4A00'],['Error','#FDECEC','#F2B8B5','#B3261E'],['Información','#E8F1FC','#B3CFF2','#1C5BA6']]){add('Estados',`${n} fg / fondo`,fg,bg,4.5);add('Estados',`${n} fg / blanco`,fg,'#FFFFFF',4.5);add('Estados',`${n} borde / blanco`,border,'#FFFFFF',3,false)}
const data=['#21654D','#6B46FE','#C2620A','#1C5BA6','#B0306A','#5E7A0E'];data.forEach((c,i)=>add('Datos',`Dato ${i+1} / blanco`,c,'#FFFFFF',3));
console.log('## Contraste WCAG 2.x\n\n| Grupo | Par | Color | Fondo | Mínimo | Contraste | Resultado | Propuesta si falla (color ajustado) |\n| --- | --- | --- | --- | ---: | ---: | --- | --- |');
const sharedLine = proposal('#A79FC0','#F7F6FB',3).match(/#[0-9A-F]{6}/)[0];
for(const r of rows){const v=contrast(r.fg,r.bg),pass=v>=r.min;console.log(`| ${r.group} | ${r.label} | ${r.fg} | ${r.bg} | ${r.min.toFixed(1)}:1 | ${v.toFixed(2)}:1 | ${pass?'Cumple':'No cumple'}${r.required?'':' (informativo)'} | ${!pass&&r.required?(r.group==='Bordes'?`${sharedLine} (${contrast(sharedLine,r.bg).toFixed(2)}:1; ajuste comun)`:proposal(r.fg,r.bg,r.min)):'—'} |`)}
const pairs=[['Terapeuta / éxito','#21654D','#3A6B12'],['Salvia / éxito fondo','#E5F2E9','#EEF6E3'],['Salvia / blanco','#E5F2E9','#FFFFFF'],['Información / Administración','#1C5BA6','#19596A'],['Soporte / atención','#864320','#7A4A00']];
for(let i=0;i<data.length;i++)for(let j=i+1;j<data.length;j++)pairs.push([`Dato ${i+1} / dato ${j+1}`,data[i],data[j]]);
const modes=['Normal','Protanopia','Deuteranopia','Tritanopia','Grises'];
console.log('\n## Distinguibilidad CIEDE2000\n\n| Par | Color 1 | Color 2 | Normal | Protanopia | Deuteranopia | Tritanopia | Grises |\n| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |');
for(const [n,a,b] of pairs){const values=modes.map(m=>{const d=deltaE(lab(a,m),lab(b,m));return `${d.toFixed(2)}${d<10?' ⚠':''}`});console.log(`| ${n} | ${a} | ${b} | ${values.join(' | ')} |`)}
if(rows.some(r=>r.required&&contrast(r.fg,r.bg)<r.min))process.exitCode=1;

