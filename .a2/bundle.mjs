import {build} from 'vite';
import path from 'node:path';
await build({configFile:false,oxc:{jsx:{runtime:'automatic'}},resolve:{alias:{'@':path.resolve('src')}},define:{'process.env.NODE_ENV':'"production"'},build:{outDir:'.a2/dist',lib:{entry:'.a2/proof.tsx',name:'Proof',formats:['iife'],fileName:()=> 'proof.js'}}})
