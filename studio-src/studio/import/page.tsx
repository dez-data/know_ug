export default function ImportPage() {
  return <><h1>Import guides</h1><div className="studio-panel"><label htmlFor="import">Paste import JSON</label><textarea id="import" /><p>Schema and live-field stripping results appear here.</p><button className="primary">Check import</button></div><div className="studio-panel"><h2>Diff</h2><p>Apply section changes after reviewing replace, merge or skip choices.</p></div></>;
}
