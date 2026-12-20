const sharp=require('sharp'); (async()=>{
for(const width of [1440,390])for(const name of ['overview','orders','detail','products','settings']){
const [a,b,c]=await Promise.all([3211,3212,3101].map(port=>sharp('.a2/'+port+'-'+width+name+'.png').removeAlpha().raw().toBuffer()))
console.log(width,name,...[b,c].map(img=>{let n=0;for(let i=0;i<a.length;i+=3)if(a[i]!=img[i]||a[i+1]!=img[i+1]||a[i+2]!=img[i+2])n++;return n}))
}
})()