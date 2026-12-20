import { readFileSync } from "node:fs";
import { join } from "node:path";

export default function ReviewQueuePage() {
  const handle=process.env.STUDIO_GITHUB_HANDLE ?? "";
  const reviewers=JSON.parse(readFileSync(join(process.cwd(),"content","REVIEWERS.json"),"utf8")) as Record<string,string[]>;
  const languages=["lug","nyn","ach"].filter((lang)=>reviewers[lang]?.includes(handle));
  return <><h1>Review queue</h1><p>{languages.length?`Your review languages: ${languages.join(", ")}`:"This handle is not a reviewer for an available language."}</p><p>Entries awaiting review appear here by language and scope.</p></>;
}
