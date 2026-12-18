import { spawn } from 'node:child_process';
import { localStatusEnvironment } from '../../../scripts/lib/local-db-environment.mjs';
import { assertLocalContainers } from '../../../scripts/lib/local-db-containers.mjs';
const env=localStatusEnvironment(); assertLocalContainers(env);
env.NODE_ENV='development'; env.NEXT_TELEMETRY_DISABLED='1';
env.NODE_OPTIONS='--import='+new URL('./network.mjs',import.meta.url).href;
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','-p','3003','-H','127.0.0.1'],{env,stdio:'inherit'});
child.on('exit',code=>process.exit(code??1));
