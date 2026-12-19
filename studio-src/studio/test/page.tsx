import Link from "next/link";

export default function TestPage() {
  const languages=[["English","en"],["Luganda","lug"],["Runyankole","nyn"],["Acholi","ach"]] as const;
  return <><h1>Test</h1><div className="studio-panel"><h2>Preview links</h2><ul>{languages.map(([name,code])=><li key={code}><Link href={`/${code}/guides`}>{name} guides</Link> · <Link href={`/${code}/ask`}>{name} Crane</Link></li>)}</ul></div>
    <div className="studio-panel"><h2>Crane console SHELL</h2><p>Crane model connection is reserved for Stage 6.5.</p>
      <label>Language<select><option>English</option><option>Luganda</option><option>Runyankole</option><option>Acholi</option></select></label>
      <label>Question<input /></label><button>Ask (shell only)</button>
      <h3>Retrieved chunks</h3><div className="studio-panel">Empty panel</div><h3>Raw output</h3><div className="studio-panel">Empty panel</div><h3>Grounding result</h3><div className="studio-panel">Empty panel</div>
    </div></>;
}
