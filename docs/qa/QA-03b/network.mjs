const original=globalThis.fetch;
globalThis.fetch=(input,init)=>{const url=new URL(typeof input==='string'||input instanceof URL?input:input.url);if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw new Error('QA03b blocked nonlocal fetch');return original(input,{...init,redirect:'error'});};
