// ADM-03 build only: prevent accidental API access during prerendering.
// Never log URLs, headers, environment values or credentials.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { syncBuiltinESMExports } from "node:module";
const deny = () => { throw new Error("ADM-03 offline build: outbound network is disabled"); };
globalThis.fetch = async () => deny();
http.request = deny;
http.get = deny;
https.request = deny;
https.get = deny;
net.Socket.prototype.connect = deny;
syncBuiltinESMExports();
