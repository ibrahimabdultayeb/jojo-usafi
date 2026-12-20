const sharp=require('sharp');(async()=>{for(let name of ['overview','orders','detail','products','settings']){
const [a,b]=await Promise.all([3102,3001].map(port=>sharp('.a2/'+port+'-1440'+name+'.png').removeAlpha().raw().toBuffer()))
for(let i=0;i<a.length;i+=3){const d=a[i]!=b[i]||a[i+1]!=b[i+1]||a[i+2]!=b[i+2];a[i]=d?255:a[i]/2;a[i+1]=d?40:a[i+1]/2;a[i+2]=d?50:a[i+2]/2}
await sharp(a,{raw:{width:1440,height:900,channels:3}}).resize(720).png().toFile('.a2/'+name+'.png')
}})()