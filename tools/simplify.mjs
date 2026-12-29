import {readFileSync,writeFileSync} from 'fs';
import {MeshoptSimplifier as S} from 'meshoptimizer';
await S.ready;
const [,,src,out,kStr]=process.argv, k=+kStr||1;
const T=k<.5?{outsole:16000,midsole:16000,seven1:4000,seven2:4000,foam:2000,cork:1200,insole:1600,last:2400,lining:6000,toe:7000,upper:34000,tongue:6000,laces:24000}:{outsole:30000,midsole:26000,seven1:7000,seven2:7000,foam:26000,cork:4000,insole:7000,last:5000,lining:9000,toe:15000,upper:72000,tongue:11000,laces:30000};
const f=readFileSync(src), n=f.readUInt32LE(12), j=JSON.parse(f.subarray(20,20+n)), bin=f.subarray(20+n+8);
const get=(i,A)=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView];const c={SCALAR:1,VEC2:2,VEC3:3}[a.type];return new A(bin.buffer.slice(bin.byteOffset+v.byteOffset,bin.byteOffset+v.byteOffset+a.count*c*4));};
const chunks=[],views=[],accs=[];let off=0;
const push=(buf,extra)=>{const b=Buffer.from(buf.buffer,buf.byteOffset,buf.byteLength);const p=(4-off%4)%4;if(p){chunks.push(Buffer.alloc(p));off+=p}views.push({buffer:0,byteOffset:off,byteLength:b.length,...extra});chunks.push(b);off+=b.length;return views.length-1};
let tot=0;const UPPER=new Set(['lining','toe','upper','tongue','laces']);
for(const m of j.meshes){const p=m.primitives[0],P=get(p.attributes.POSITION,Float32Array),N=get(p.attributes.NORMAL,Float32Array),U=get(p.attributes.TEXCOORD_0,Float32Array),I=get(p.indices,Uint32Array);
 const attr=new Float32Array(P.length/3*5);for(let i=0;i<P.length/3;i++){attr.set([N[i*3],N[i*3+1],N[i*3+2],U[i*2],U[i*2+1]],i*5)}
 const [idx,err]=S.simplifyWithAttributes(I,P,3,attr,5,[1,1,1,1,1],null,Math.floor(T[m.name]*k)*3,k<.5?.02:.004,UPPER.has(m.name)?['LockBorder']:[]);
 const map=new Map(),ni=new Uint32Array(idx.length);let c=0;const op=[],on=[],ou=[];
 idx.forEach((v,i)=>{if(!map.has(v)){map.set(v,c++);op.push(P[v*3],P[v*3+1],P[v*3+2]);on.push(N[v*3],N[v*3+1],N[v*3+2]);ou.push(U[v*2],U[v*2+1])}ni[i]=map.get(v)});
 const A=(arr,t,mm)=>{const a={bufferView:push(arr,{target:34962}),componentType:5126,count:c,type:t};if(mm){a.min=[1e9,1e9,1e9];a.max=[-1e9,-1e9,-1e9];for(let i=0;i<arr.length;i++){a.min[i%3]=Math.min(a.min[i%3],arr[i]);a.max[i%3]=Math.max(a.max[i%3],arr[i])}}accs.push(a);return accs.length-1};
 p.attributes={POSITION:A(new Float32Array(op),'VEC3',1),NORMAL:A(new Float32Array(on),'VEC3'),TEXCOORD_0:A(new Float32Array(ou),'VEC2')};
 accs.push({bufferView:push(ni,{target:34963}),componentType:5125,count:ni.length,type:'SCALAR'});p.indices=accs.length-1;tot+=ni.length/3;console.log(m.name,ni.length/3,'err',err.toFixed(4))}
for(const im of j.images){const v=j.bufferViews[im.bufferView];im.bufferView=push(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength),{})}
const pad=(4-off%4)%4;chunks.push(Buffer.alloc(pad));off+=pad;j.accessors=accs;j.bufferViews=views;j.buffers=[{byteLength:off}];
let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const h=Buffer.alloc(20);h.writeUInt32LE(0x46546C67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+off,8);h.writeUInt32LE(js.length,12);h.writeUInt32LE(0x4E4F534A,16);const h2=Buffer.alloc(8);h2.writeUInt32LE(off,0);h2.writeUInt32LE(0x004E4942,4);
writeFileSync(out,Buffer.concat([h,js,h2,...chunks]));console.log('total',tot);
