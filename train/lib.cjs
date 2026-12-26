const fs=require('fs'),path=require('path'),FT=__dirname+'/../';
const ink=require(FT+'ink.js');const m={exports:{}};new Function('module',fs.readFileSync(FT+'engine.js','utf8')+';module.exports.parse=parse')(m);
const parse=m.exports.parse;
const strip=l=>JSON.stringify(l.expr||l.alts);const canon=s=>{try{return strip(parse(s))}catch{return 'bad:'+s}};
function uji(chars){const L=fs.readFileSync(__dirname+'/data/ujipenchars2.txt','utf8').split('\n'),o=[];for(let i=0;i<L.length;i++){const a=L[i].match(/^WORD (\S) (\S+)/);if(!a||!chars.includes(a[1]))continue;const n=+L[i+1].match(/\d+/)[0],st=[];for(let k=0;k<n;k++){const q=L[i+2+k].split('#')[1].trim().split(/\s+/).map(Number),s=[];for(let j=0;j<q.length;j+=2)s.push([q[j],q[j+1]]);st.push(s)}o.push({c:a[1],w:a[2].slice(0,-3),st})}return o}
module.exports={ink,parse,canon,uji,FT};
