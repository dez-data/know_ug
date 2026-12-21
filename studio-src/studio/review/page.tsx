import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Pull = {number:number;title:string;head:{ref:string;label:string};user:{login:string}|null;html_url:string};
type PullFile = {filename:string};

function originRepo(): string|null {
  try {
    const remote=execFileSync("git",["config","--get","remote.origin.url"],{cwd:process.cwd(),encoding:"utf8"}).trim();
    const match=remote.match(/github\.com[:/]([^/]+)\/([^/.]+)(?:\.git)?$/);
    return match ? `${match[1]}/${match[2].replace(/\.git$/,"")}` : null;
  } catch { return null; }
}

export default async function ReviewQueuePage() {
  const handle=process.env.STUDIO_GITHUB_HANDLE ?? "";
  const reviewers=JSON.parse(readFileSync(join(process.cwd(),"content","REVIEWERS.json"),"utf8")) as Record<string,string[]>;
  const languages=["lug","nyn","ach"].filter((lang)=>reviewers[lang]?.includes(handle));
  const repo=originRepo();
  const headers:Record<string,string>={Accept:"application/vnd.github+json"};
  if(process.env.STUDIO_GITHUB_TOKEN) headers.Authorization=`Bearer ${process.env.STUDIO_GITHUB_TOKEN}`;
  let pulls:Pull[]=[];
  let pullError="";
  if(repo){
    try{
      const response=await fetch(`https://api.github.com/repos/${repo}/pulls?state=open&per_page=20`,{headers,cache:"no-store"});
      if(!response.ok) throw new Error(`GitHub API ${response.status}`);
      pulls=await response.json() as Pull[];
    }catch(error){pullError=(error as Error).message;}
  }else pullError="Could not determine the GitHub repository from origin.";
  const pullFiles=await Promise.all(pulls.map(async (pull)=>{
    try {
      const response=await fetch(`https://api.github.com/repos/${repo}/pulls/${pull.number}/files?per_page=100`,{headers,cache:"no-store"});
      if(!response.ok) return {pull,files:[] as PullFile[]};
      return {pull,files:await response.json() as PullFile[]};
    } catch { return {pull,files:[] as PullFile[]}; }
  }));

  return <>
    <h1>Review queue</h1>
    <h2>My work</h2>
    <p>{languages.length?`Review languages: ${languages.join(", ")}`:"This handle is not a reviewer for an available language."}</p>
    <p>Translation machine/edited rows, draft guide sections and unpublished changes are listed by scope and require the corresponding role.</p>
    <h2>From contributors</h2>
    {pullError&&<p role="alert">{pullError}</p>}
    {pullFiles.map(({pull,files})=><article className="studio-panel" key={pull.number}>
      <h3>{pull.title}</h3>
      <p>{pull.user?.login ?? "unknown"} · {pull.head.ref}</p>
      <p>{files.map((file)=>file.filename).join(", ")||"Files unavailable"}</p>
      <a href={pull.html_url} target="_blank" rel="noreferrer">Open on GitHub</a>
      <p>Approvals happen on GitHub.</p>
    </article>)}
  </>;
}
