export function Scripts(): string {
  return `
const vscode = acquireVsCodeApi();
let all = null, dir = 'TB', max = 50;

mermaid.initialize({ startOnLoad:false, theme:'default' });

window.addEventListener('message', e => {
  if(e.data.cmd === 'update') { all = e.data.data; render(all); }
});

function render(d) {
  let nodes = d.nodes.slice(0,max);
  let ids = new Set(nodes.map(n=>n.id));
  let edges = d.edges.filter(e=>ids.has(e.from)&&ids.has(e.to));
  
  let code = \`flowchart \${dir}\\n\`;
  nodes.forEach(n => {
    let id = n.id.replace(/[^a-zA-Z0-9_]/g,'_');
    let lbl = n.label.substring(0,25);
    code += \`  \${id}["\${lbl}"]:::\${n.type}\\n\`;
  });
  edges.forEach(e => {
    let from = e.from.replace(/[^a-zA-Z0-9_]/g,'_');
    let to = e.to.replace(/[^a-zA-Z0-9_]/g,'_');
    code += \`  \${from}-->\${to}\\n\`;
  });
  
  let c = document.getElementById('m');
  c.innerHTML = '';
  let div = document.createElement('div');
  div.className = 'mermaid';
  div.textContent = code;
  c.appendChild(div);
  mermaid.run({nodes:[div]});
  
  document.getElementById('n').textContent = d.nodes.length;
  document.getElementById('e').textContent = d.edges.length;
}

document.getElementById('dir').onchange = e => { dir=e.target.value; if(all)render(all); };
document.getElementById('max').onchange = e => { max=parseInt(e.target.value); if(all)render(all); };
document.getElementById('q').oninput = e => {
  if(!all) return;
  let q = e.target.value.toLowerCase();
  if(!q) { render(all); return; }
  render({
    nodes: all.nodes.filter(n=>n.label.toLowerCase().includes(q)),
    edges: all.edges,
    stats: all.stats
  });
};

document.querySelectorAll('input[type="checkbox"]').forEach(cb => {
  cb.onchange = () => {
    if(!all) return;
    let types = Array.from(document.querySelectorAll('input:checked')).map(c=>c.value);
    render({
      nodes: all.nodes.filter(n=>types.includes(n.type)),
      edges: all.edges.filter(e=>{
        let f=all.nodes.find(n=>n.id===e.from);
        let t=all.nodes.find(n=>n.id===e.to);
        return f&&t&&types.includes(f.type)&&types.includes(t.type);
      }),
      stats: all.stats
    });
  };
});

document.getElementById('ref').onclick = () => { if(all)render(all); };
document.getElementById('in').onclick = () => {
  let svg = document.querySelector('#m svg');
  if(svg) { svg.style.transform = \`scale(\${parseFloat(svg.style.transform.replace(/[^0-9.]/g,'')||1)*1.2})\`; }
};
document.getElementById('out').onclick = () => {
  let svg = document.querySelector('#m svg');
  if(svg) { svg.style.transform = \`scale(\${parseFloat(svg.style.transform.replace(/[^0-9.]/g,'')||1)*0.8})\`; }
};
document.getElementById('fit').onclick = () => {
  let svg = document.querySelector('#m svg');
  if(svg) svg.style.transform = 'scale(1)';
};
`;
}
