import net from "node:net";import fs from "node:fs";
for(const host of ["127.0.0.1","::1"])await new Promise((resolve,reject)=>{const s=net.createServer();s.once("error",reject);s.listen(3015,host,()=>s.close(resolve));});
fs.writeFileSync("docs/qa/UI-19/cleanup.txt","Owned production server stopped; port 3015 bind checks PASS on 127.0.0.1 and ::1.\n");
console.log("Port 3015 free on IPv4 and IPv6");
