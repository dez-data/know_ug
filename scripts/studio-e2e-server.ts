import { cpSync,mkdtempSync,mkdirSync,rmSync,writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join,relative } from "node:path";
import { execFileSync,spawn } from "node:child_process";
import { createServer } from "node:http";

const root=process.cwd();
const temp=mkdtempSync(join(tmpdir(),"know-uganda-studio-e2e-"));
cpSync(root,temp,{recursive:true,filter:(source)=>{
  const rel=relative(root,source).replace(/\\/g,"/");
  return ![".git",".next","node_modules",".studio","app/studio","app/api/studio"].some((entry)=>rel===entry||rel.startsWith(`${entry}/`));
}});
cpSync(join(root,"node_modules"),join(temp,"node_modules"),{recursive:true});
rmSync(join(temp,"content","guides"),{recursive:true,force:true});mkdirSync(join(temp,"content","guides"),{recursive:true});
writeFileSync(join(temp,"content","guides","test-guide.json"),JSON.stringify({
  slug:"test-guide",listed:true,updatedOn:"2026-12-20",kind:"process",title:"Test guide",agency:"Test Agency",category:"Test",summary:"Fixture guide.",readMinutes:1,
  sections:Object.fromEntries(["bring","fees","where","time","rejection"].map((key)=>key==="bring"?[key,{status:"verified",items:["Bring NIRA card {language}."],sources:[{label:"Fixture",url:"https://nira.go.ug/",type:"official",accessed:"2026-12-20"}],lastVerified:"2026-12-20",verifiedBy:"dez-data",reviewDueDate:"2027-12-20"}]:[key,{status:"unverified",items:[],sources:[],lastVerified:null,verifiedBy:null,reviewDueDate:null}])),
  draft:{collectedOn:"2026-12-20",sections:Object.fromEntries(["bring","fees","where","time","rejection"].map((key)=>[key,{items:[],sources:[],conflicts:[],notes:""}]))},
},null,2)+"\n");
execFileSync(process.execPath,[join(temp,"node_modules","tsx","dist","cli.mjs"),join(temp,"scripts","prepare-studio.ts")],{cwd:temp,stdio:"inherit",env:{...process.env,STUDIO_ENABLED:"true",STUDIO_GITHUB_HANDLE:"dez-data"}});
execFileSync("git",["init","-b","main"],{cwd:temp,stdio:"ignore"});
execFileSync("git",["config","user.email","studio-e2e@example.invalid"],{cwd:temp});
execFileSync("git",["config","user.name","Studio E2E"],{cwd:temp});
execFileSync("git",["add","."],{cwd:temp,stdio:"ignore"});
execFileSync("git",["commit","-m","fixture"],{cwd:temp,stdio:"ignore"});
const bare=join(temp,"-e2e-origin.git");
execFileSync("git",["init","--bare",bare],{cwd:temp,stdio:"ignore"});
execFileSync("git",["--git-dir",bare,"symbolic-ref","HEAD","refs/heads/main"],{cwd:temp,stdio:"ignore"});
execFileSync("git",["remote","add","origin",bare],{cwd:temp,stdio:"ignore"});
execFileSync("git",["push","-u","origin","main"],{cwd:temp,stdio:"ignore"});
let mockRequests=0;
const mockSunbird=createServer((request,response)=>{
  let body="";
  request.on("data",(chunk)=>{body+=chunk;});
  request.on("end",()=>{
    mockRequests++;
    if(mockRequests===1){response.writeHead(429,{"Content-Type":"application/json","Retry-After":"0"});response.end("{}");return;}
    let payload:{text?:string}={}
    try{payload=JSON.parse(body)}catch{}
    response.writeHead(200,{"Content-Type":"application/json"});
    response.end(JSON.stringify({id:"mock",status:"COMPLETED",output:{translated_text:`Luganda: ${payload.text ?? ""}`,source_language:"eng",target_language:"lug"}}));
  });
});
mockSunbird.listen(3200,"127.0.0.1");
const child=spawn(process.execPath,[join(temp,"node_modules","next","dist","bin","next"),"dev","-H","127.0.0.1","-p","3100"],{cwd:temp,stdio:"inherit",env:{...process.env,STUDIO_ENABLED:"true",STUDIO_GITHUB_HANDLE:"dez-data",SUNBIRD_TRANSLATE_URL:"http://127.0.0.1:3200"}});
const shutdown=()=>{child.kill();mockSunbird.close();rmSync(temp,{recursive:true,force:true});process.exit();};
process.on("SIGINT",shutdown);process.on("SIGTERM",shutdown);
