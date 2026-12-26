// builds training shapes from UJI + a few composed ones
const {ink,uji}=require('./lib.cjs');
const move=(st,dx,dy,k=1,ky=k)=>st.map(s=>s.map(([x,y])=>[x*k+dx,y*ky+dy]));
const fit=(st,x,y,w,h)=>{const b=ink.boxOf(st);return st.map(s=>s.map(([a,c])=>[x+(a-b.x0)/(b.w||1)*w,y+(c-b.y0)/(b.h||1)*h]))};
exports.build=chars=>{const d=uji(chars+'()-1');const by=c=>d.filter(q=>q.c===c).map(q=>q.st);
 const o=d.filter(q=>q.c!=='-').map(q=>({c:q.c,st:q.st,w:q.w}));const L=by('('),R=by(')'),M=by('-'),I=by('1').filter(s=>s.length===1&&ink.boxOf(s).w<.35*ink.boxOf(s).h);
 for(let i=0;i<60;i++){const w=30+i%5*8,g=[-6,-3,0,3][i%4];o.push({c:'x',w:'syn',st:[...fit(R[i],0,0,w,100),...fit(L[i],w+g,0,w,100)]});
  const p=I[i%I.length],vh=70+i%6*12;o.push({c:'+',w:'syn',st:[...fit(M[i],0,44+i%4*4,100,3+i%5),...fit(p,40+i%5*5,50-vh/2,3+i%7,vh)]})}
 for(let i=0;i<60;i++){const u=i/60*6.28,cx=50+12*Math.cos(u*3),cy=50+10*Math.sin(u*5),h=80+20*Math.sin(u*7),v=[[cx+4,cy-h/2],[cx,cy],[cx-2,cy+h/2]];o.push({c:'+',w:'syn',st:i%3?[v,[[0,50+4*Math.sin(u*9)],[100,48]]]:[[...v,[2,cy+4],[50,cy],[100,cy-3]]]});if(i%3===1)o.push({c:'+',w:'syn',st:[[[0,50],[100,48],[cx,cy-h/2],[cx,cy+h/2]]]})}
 const pi=(a,b,c)=>[[[0,8+a],[15,2],[50,0+a],[100,-3]],[[32,2],[30,40],[20+b,75],[8+b,90]],[[68,0],[66,45],[68+c,78],[80+c,90],[92+c,82]]];
 for(let i=0;i<20;i++){const g=i%5*3;o.push({c:'π',w:'syn',st:i%2?[[[0,5],[50,0],[100,2]],[[30,2],[28,50],[22+g,92]],[[70,1],[70,50],[74+g,90]]]:[[[0,12],[20,2],[60,0],[100,1]],[[20+g,90],[30,50],[32,4],[68,3],[68,50],[72,86],[86,84]]]})}
 for(let i=0;i<9;i++)o.push({c:'π',w:'syn',st:pi(i%3*4,i%4*3,i%5*2)});
 return o};
