import { execFileSync, spawn } from "node:child_process";
import { join } from "node:path";

const handle=process.env.STUDIO_GITHUB_HANDLE;
if(!handle){console.error("STUDIO_GITHUB_HANDLE is not set. Set it in .env.local before starting Studio.");process.exit(1);}
execFileSync(process.execPath,[join(process.cwd(),"node_modules","tsx","dist","cli.mjs"),join(process.cwd(),"scripts","prepare-studio.ts")],{stdio:"inherit",env:{...process.env,STUDIO_ENABLED:"true"}});
console.log("Starting Studio at http://127.0.0.1:3000/studio");
const child=spawn(process.execPath,[join(process.cwd(),"node_modules","next","dist","bin","next"),"dev","-H","127.0.0.1","-p","3000"],{stdio:"inherit",env:{...process.env,STUDIO_ENABLED:"true"}});
child.on("exit",(code)=>process.exit(code ?? 0));
