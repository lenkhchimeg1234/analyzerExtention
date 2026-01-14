export function Styles(): string {
  return `
* { margin:0; padding:0; box-sizing:border-box; }
body { display:flex; height:100vh; font:12px Arial; background:#1e1e1e; color:#ccc; }
#sidebar { width:260px; background:#252526; border-right:1px solid #444; overflow-y:auto; }
.sec { padding:12px; border-bottom:1px solid #444; }
h3 { font-size:11px; margin-bottom:6px; text-transform:uppercase; }
select,input { width:100%; padding:5px; background:#3c3c3c; border:1px solid #555; color:#ccc; border-radius:3px; margin-bottom:6px; }
label { display:block; margin:4px 0; cursor:pointer; }
#main { flex:1; display:flex; flex-direction:column; }
#toolbar { height:40px; background:#2d2d30; border-bottom:1px solid #444; display:flex; align-items:center; padding:0 10px; gap:6px; }
button { padding:5px 10px; background:#0e639c; color:#fff; border:none; border-radius:3px; cursor:pointer; }
button:hover { background:#1177bb; }
#graph { flex:1; overflow:auto; background:#fff; padding:15px; }
.file rect { fill:#e8f4f8!important; stroke:#06c!important; }
.component rect { fill:#90EE90!important; stroke:#228B22!important; }
.function rect { fill:#FFE4B5!important; stroke:#FF8C00!important; }
`;
}