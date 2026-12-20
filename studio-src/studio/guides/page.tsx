import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export default function GuidesPage() {
  const root=process.cwd();
  const guides=readdirSync(join(root,"content","guides")).filter((f)=>f.endsWith(".json")).map((f)=>JSON.parse(readFileSync(join(root,"content","guides",f),"utf8")) as {slug:string;title:string;listed:boolean;sections:Record<string,{status:string}>});
  return <><h1>Guides</h1><p>Search and open any guide, including guides that are not listed on the site.</p><label htmlFor="guide-search">Search guides</label><input id="guide-search" type="search" />
    <ul>{guides.map((guide)=><li key={guide.slug}><a href={`/studio/guides/${guide.slug}`}>{guide.title}</a><br /><small>{guide.slug}</small><span> — {guide.listed?"Listed":"Unlisted"}</span></li>)}</ul>
  </>;
}
