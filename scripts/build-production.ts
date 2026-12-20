import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { execFileSync } from "node:child_process";

const root=process.cwd();
const temp=mkdtempSync(join(tmpdir(),"know-uganda-build-"));
// Production builds run in an isolated temporary copy. Studio source is removed
// only in that copy, so a local build cannot modify the working tree.
const excluded=[".git",".next","node_modules",".studio","app/studio","app/api/studio"];
cpSync(root,temp,{recursive:true,filter:(source)=>{
  const rel=relative(root,source).replace(/\\/g,"/");
  return !excluded.some((entry)=>rel===entry||rel.startsWith(`${entry}/`));
}});
for(const studioPath of [join(temp,"app","studio"),join(temp,"app","api","studio")]) rmSync(studioPath,{recursive:true,force:true});
cpSync(join(root,"node_modules"),join(temp,"node_modules"),{recursive:true});
try {
  const npmCli=process.env.npm_execpath;
  if (!npmCli) throw new Error("npm CLI was not found.");
  for(const script of ["validate:guides","validate:translations","build:kb"]) execFileSync(process.execPath,[npmCli,"run",script],{cwd:temp,stdio:"inherit"});
  execFileSync(process.execPath,[join(temp,"node_modules","next","dist","bin","next"),"build"],{cwd:temp,stdio:"inherit",env:{...process.env,NODE_ENV:"production"}});
} finally {
  rmSync(temp,{recursive:true,force:true});
}
