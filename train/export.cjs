const fs=require('fs'),{CLASSES}=require('./net.cjs');const m=JSON.parse(fs.readFileSync(process.argv[2]));
const q=a=>{const s=a.reduce((m,v)=>Math.max(m,Math.abs(v)),0)/127;return{data:Buffer.from(Int8Array.from(a.map(v=>Math.round(v/s))).buffer).toString('base64'),scale:+s.toPrecision(5)}};
const o={classes:CLASSES.join(''),H:m.H,W1:q(m.W1),B1:q(m.B1),W2:q(m.W2),B2:q(m.B2)};
fs.writeFileSync(process.argv[3],"// The trained network. Made by train/train.cjs; do not edit by hand.\n// Learnt from UJI Pen Characters v2 and Pen-Based Handwritten Digits (UCI Machine Learning Repository, CC BY 4.0).\nconst MODEL = "+JSON.stringify(o)+";\nif (typeof module !== 'undefined') module.exports = { MODEL };\n");
