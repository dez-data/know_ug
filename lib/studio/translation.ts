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
