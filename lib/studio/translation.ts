export function readableKey(key:string,labels:Record<string,string>):string {
  const prefix=key.split(".")[0];
  const rest=key.includes(".")?key.slice(key.indexOf(".")+1):key;
  const words=rest.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/[._-]+/g," ").trim();
  const label=typeof labels[prefix] === "string" ? labels[prefix] : "Other";
  return `${label}${words ? ` — ${words}`:""}`;
}

export function placeholders(text:string):string[] {
  return [...text.matchAll(/\{[^{}]+\}/g)].map((match)=>match[0]);
}

export function protectedTerms(text:string):string[] {
  const terms=["NIRA","URSB","National ID"];
  return terms.filter((term)=>text.toLowerCase().includes(term.toLowerCase()));
}

export function translationProblems(english:string,translation:string):string[] {
  const problems:string[]=[];
  for(const placeholder of placeholders(english)) if(!translation.includes(placeholder)) problems.push(`Missing placeholder ${placeholder}.`);
  for(const term of protectedTerms(english)) if(!translation.toLocaleLowerCase().includes(term.toLocaleLowerCase())) problems.push(`Missing protected term ${term}.`);
  return problems;
}

export type TranslationRow = {
  key:string;
  english:string;
  status:"missing"|"stale"|"machine"|"edited"|"reviewed";
  kind?: "ui"|"guide"|"guide-item";
  slug?:string;
  location?:string;
};

export type TranslationStatusFilter = "all"|TranslationRow["status"];

export function filterAndOrderRows(
  rows:TranslationRow[],
  options:{status?:TranslationStatusFilter;search?:string;priority?:boolean;priorityGroups?:string[]},
):TranslationRow[] {
  const search=(options.search ?? "").trim().toLocaleLowerCase();
  const filtered=rows.filter((row)=>{
    if(options.status && options.status!== "all" && row.status!==options.status) return false;
    if(!search) return true;
    return `${row.key} ${row.location ?? ""} ${row.english}`.toLocaleLowerCase().includes(search);
  });
  if(!options.priority) return filtered;
  const groups=options.priorityGroups ?? [];
  const rank=(row:TranslationRow)=>{
    const prefix=row.key.startsWith("ui:") ? row.key.slice(3).split(".")[0] : "";
    const index=groups.indexOf(prefix);
    return index<0 ? groups.length : index;
  };
  return [...filtered].sort((a,b)=>{
    const difference=rank(a)-rank(b);
    return difference || a.key.localeCompare(b.key);
  });
}

export function onHumanEdit(
  handle:string,
  editedOn:string,
):{status:"edited";editedBy:string;editedOn:string;needsReview:boolean} {
  const trimmed=handle.trim();
  if(!trimmed) throw new Error("STUDIO_GITHUB_HANDLE is required to save a human edit.");
  return {status:"edited",editedBy:trimmed,editedOn,needsReview:true};
}

export function canReview(handle:string,language:string,reviewers:Record<string,string[]>):{ok:boolean;reason:string} {
  if(!handle.trim()) return {ok:false,reason:"STUDIO_GITHUB_HANDLE is required."};
  if(!reviewers[language]?.includes(handle)) return {ok:false,reason:`${handle} is not listed as a reviewer for ${language}.`};
  return {ok:true,reason:""};
}

export function onReview(
  handle:string,
  language:string,
  reviewedOn:string,
  reviewers:Record<string,string[]>,
):{status:"reviewed";reviewedBy:string;reviewedOn:string;needsReview:boolean} {
  const permission=canReview(handle,language,reviewers);
  if(!permission.ok) throw new Error(permission.reason);
  return {status:"reviewed",reviewedBy:handle,reviewedOn,needsReview:false};
}

export type BatchRow={key:string;english:string};
export type BatchResult={
  completed:string[];
  failed:Array<{key:string;reason:string}>;
  stopped?: "auth"|"rate_limit";
};

export async function runTranslationBatch(
  rows:BatchRow[],
  translate:(text:string)=>Promise<string>,
  save:(row:BatchRow,text:string)=>Promise<void>,
  onProgress:(completed:number,total:number)=>void,
):Promise<BatchResult> {
  const completed:string[]=[];
  const failed:Array<{key:string;reason:string}>=[];
  for(let index=0;index<rows.length;index++){
    const row=rows[index];
    try {
      const text=await translate(row.english);
      await save(row,text);
      completed.push(row.key);
    } catch(error){
      const code=(error as {code?:string}).code;
      if(code==="auth"||code==="rate_limit") {
        onProgress(completed.length,rows.length);
        return {completed,failed,stopped:code};
      }
      failed.push({key:row.key,reason:(error as Error).message});
    }
    onProgress(index+1,rows.length);
  }
  return {completed,failed};
}
