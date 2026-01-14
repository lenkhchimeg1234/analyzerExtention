// src/views/workingGraphPanel.ts - 100% АЖИЛЛАХ ХУВИЛБАР
import * as vscode from "vscode";

export class WorkingGraphPanel {
  private static currentPanel: WorkingGraphPanel | undefined;
  private readonly _panel: vscode.WebviewPanel;
  private _disposables: vscode.Disposable[] = [];

  public static createOrShow(extensionUri: vscode.Uri, data?: any) {
    const column = vscode.ViewColumn.One;

    if (WorkingGraphPanel.currentPanel) {
      WorkingGraphPanel.currentPanel._panel.reveal(column);
      if (data) {
        WorkingGraphPanel.currentPanel.updateGraph(data);
      }
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      "workingGraph",
      "📊 Code Structure Graph",
      column,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
      }
    );

    WorkingGraphPanel.currentPanel = new WorkingGraphPanel(panel, data);
  }

  private constructor(panel: vscode.WebviewPanel, data?: any) {
    this._panel = panel;
    this._panel.webview.html = this._getHtmlContent();

    this._panel.webview.onDidReceiveMessage(
      (message) => {
        if (message.command === "nodeClicked" && message.data?.filePath) {
          const uri = vscode.Uri.file(message.data.filePath);
          vscode.window
            .showTextDocument(uri, {
              preview: false,
              viewColumn: vscode.ViewColumn.Beside,
            })
            .then((editor) => {
              if (message.data.line) {
                const pos = new vscode.Position(message.data.line - 1, 0);
                editor.selection = new vscode.Selection(pos, pos);
                editor.revealRange(new vscode.Range(pos, pos));
              }
            });
        }
      },
      null,
      this._disposables
    );

    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

    if (data) {
      setTimeout(() => this.updateGraph(data), 500);
    }
  }

  public updateGraph(data: any) {
    this._panel.webview.postMessage({
      command: "updateGraph",
      data: data,
    });
  }

  public dispose() {
    WorkingGraphPanel.currentPanel = undefined;
    this._panel.dispose();
    while (this._disposables.length) {
      const d = this._disposables.pop();
      if (d) d.dispose();
    }
  }

  private _getHtmlContent(): string {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Code Graph</title>
  <script src="https://unpkg.com/vis-network@latest/dist/vis-network.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #1e1e1e;
      color: white;
      overflow: hidden;
      display: flex;
      height: 100vh;
    }

    #sidebar {
      width: 280px;
      background: #252526;
      border-right: 1px solid #3e3e42;
      display: flex;
      flex-direction: column;
      overflow-y: auto;
    }

    #controls {
      padding: 15px;
      border-bottom: 1px solid #3e3e42;
    }

    h3 {
      font-size: 13px;
      margin-bottom: 10px;
      color: #cccccc;
    }

    .control-group {
      margin: 15px 0;
    }

    label {
      display: block;
      margin: 8px 0;
      font-size: 12px;
      cursor: pointer;
    }

    input[type="checkbox"] {
      margin-right: 8px;
    }

    input[type="text"] {
      width: 100%;
      padding: 6px;
      background: #3c3c3c;
      border: 1px solid #555;
      color: white;
      border-radius: 3px;
      font-size: 12px;
    }

    select {
      width: 100%;
      padding: 6px;
      background: #3c3c3c;
      border: 1px solid #555;
      color: white;
      border-radius: 3px;
      font-size: 12px;
    }

    .color-box {
      display: inline-block;
      width: 12px;
      height: 12px;
      margin-right: 5px;
      border-radius: 2px;
    }

    #stats {
      padding: 15px;
      border-bottom: 1px solid #3e3e42;
      font-size: 12px;
    }

    .stat {
      display: flex;
      justify-content: space-between;
      margin: 5px 0;
    }

    .stat-value {
      color: #4A90E2;
      font-weight: 600;
    }

    #details {
      padding: 15px;
      font-size: 12px;
      flex: 1;
      overflow-y: auto;
    }

    #main {
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    #toolbar {
      height: 50px;
      background: #2d2d30;
      border-bottom: 1px solid #3e3e42;
      display: flex;
      align-items: center;
      padding: 0 15px;
      gap: 8px;
    }

    button {
      padding: 6px 12px;
      background: #0e639c;
      color: white;
      border: none;
      border-radius: 3px;
      cursor: pointer;
      font-size: 12px;
    }

    button:hover {
      background: #1177bb;
    }

    #network {
      flex: 1;
      background: white;
    }

    #legend {
      position: absolute;
      bottom: 20px;
      right: 20px;
      background: rgba(37, 37, 38, 0.95);
      border: 1px solid #3e3e42;
      padding: 12px;
      border-radius: 5px;
      font-size: 11px;
    }

    .legend-item {
      margin: 5px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
  </style>
</head>
<body>
  <div id="sidebar">
    <div id="controls">
      <div class="control-group">
        <h3>Layout</h3>
        <select id="layoutSelect">
          <option value="hierarchical">Hierarchical (Шугаман)</option>
          <option value="force">Force Directed (Цэгэн)</option>
        </select>
      </div>

      <div class="control-group">
        <h3>Search</h3>
        <input type="text" id="searchInput" placeholder="Хайх..." />
      </div>

      <div class="control-group">
        <h3>Filters</h3>
        <label>
          <input type="checkbox" value="file" checked />
          <span class="color-box" style="background:#4A90E2"></span>
          Files
        </label>
        <label>
          <input type="checkbox" value="component" checked />
          <span class="color-box" style="background:#7ED321"></span>
          Components
        </label>
        <label>
          <input type="checkbox" value="function" checked />
          <span class="color-box" style="background:#F5A623"></span>
          Functions
        </label>
        <label>
          <input type="checkbox" value="class" checked />
          <span class="color-box" style="background:#BD10E0"></span>
          Classes
        </label>
        <label>
          <input type="checkbox" value="import" checked />
          <span class="color-box" style="background:#50E3C2"></span>
          Imports
        </label>
      </div>
    </div>

    <div id="stats">
      <h3>Statistics</h3>
      <div class="stat">
        <span>Nodes:</span>
        <span class="stat-value" id="nodeCount">0</span>
      </div>
      <div class="stat">
        <span>Edges:</span>
        <span class="stat-value" id="edgeCount">0</span>
      </div>
      <div class="stat">
        <span>Components:</span>
        <span class="stat-value" id="compCount">0</span>
      </div>
      <div class="stat">
        <span>Functions:</span>
        <span class="stat-value" id="funcCount">0</span>
      </div>
    </div>

    <div id="details">
      <h3>Selected Node</h3>
      <div id="detailsContent">Click a node...</div>
    </div>
  </div>

  <div id="main">
    <div id="toolbar">
      <button id="fitBtn">🔍 Fit</button>
      <button id="zoomIn">➕</button>
      <button id="zoomOut">➖</button>
      <button id="refresh">🔄 Refresh</button>
    </div>
    <div id="network"></div>
    <div id="legend">
      <div style="font-weight:600; margin-bottom:8px">Legend</div>
      <div class="legend-item">
        <span class="color-box" style="background:#4A90E2"></span>File
      </div>
      <div class="legend-item">
        <span class="color-box" style="background:#7ED321"></span>Component
      </div>
      <div class="legend-item">
        <span class="color-box" style="background:#F5A623"></span>Function
      </div>
      <div class="legend-item">
        <span class="color-box" style="background:#BD10E0"></span>Class
      </div>
      <div class="legend-item">
        <span class="color-box" style="background:#50E3C2"></span>Import
      </div>
    </div>
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    let network = null;
    let allData = null;
    let currentLayout = 'hierarchical';

    const colors = {
      file: '#4A90E2', component: '#7ED321', function: '#F5A623',
      class: '#BD10E0', import: '#50E3C2', export: '#FF6B6B',
      interface: '#9013FE', variable: '#F8E71C'
    };

    window.addEventListener('message', e => {
      if (e.data.command === 'updateGraph') {
        allData = e.data.data;
        renderGraph(allData);
      }
    });

    function renderGraph(data) {
      console.log('🎨 Rendering', data.nodes.length, 'nodes');

      // Limit
      const max = 80;
      let nodes = data.nodes.slice(0, max);
      const ids = new Set(nodes.map(n => n.id));
      let edges = data.edges.filter(e => ids.has(e.from) && ids.has(e.to));

      const visNodes = nodes.map(n => ({
        id: n.id,
        label: n.label,
        color: {
          background: colors[n.type] || '#999',
          border: '#222',
          highlight: { background: '#FFD700', border: '#FF8C00' }
        },
        font: { color: '#000', size: 13, face: 'Arial' },
        shape: n.type === 'file' ? 'box' : 
               n.type === 'component' ? 'ellipse' : 'dot',
        size: n.type === 'file' ? 25 : 15,
        title: \`\${n.label}\\n\${n.type}\${n.line ? '\\nLine: '+n.line : ''}\`,
        ...n
      }));

      const visEdges = edges.map((e, i) => ({
        id: 'e' + i,
        from: e.from,
        to: e.to,
        arrows: 'to',
        color: { color: '#666', opacity: 0.7 },
        width: 2
      }));

      const container = document.getElementById('network');
      
      const options = {
        layout: currentLayout === 'hierarchical' ? {
          hierarchical: {
            enabled: true,
            direction: 'UD',
            sortMethod: 'directed',
            levelSeparation: 150,
            nodeSpacing: 100
          }
        } : {
          randomSeed: 42
        },
        physics: currentLayout === 'force' ? {
          enabled: true,
          barnesHut: {
            gravitationalConstant: -5000,
            springLength: 200,
            avoidOverlap: 0.5
          },
          stabilization: { iterations: 150 }
        } : {
          enabled: false
        },
        interaction: {
          hover: true,
          zoomView: true,
          dragView: true
        }
      };

      if (network) network.destroy();
      
      network = new vis.Network(container, {
        nodes: new vis.DataSet(visNodes),
        edges: new vis.DataSet(visEdges)
      }, options);

      network.on('click', p => {
        if (p.nodes.length > 0) {
          const node = nodes.find(n => n.id === p.nodes[0]);
          showDetails(node);
          vscode.postMessage({ command: 'nodeClicked', data: node });
        }
      });

      if (currentLayout === 'force') {
        network.on('stabilizationIterationsDone', () => {
          network.fit();
        });
      } else {
        network.fit();
      }

      updateStats(data);
      console.log('✅ Done!');
    }

    function showDetails(n) {
      let html = \`<strong>\${n.label}</strong><br>\`;
      html += \`Type: \${n.type}<br>\`;
      if (n.line) html += \`Line: \${n.line}<br>\`;
      if (n.description) html += \`\${n.description}<br>\`;
      if (n.metadata?.parameters) {
        html += \`Params: \${n.metadata.parameters.join(', ')}<br>\`;
      }
      document.getElementById('detailsContent').innerHTML = html;
    }

    function updateStats(d) {
      document.getElementById('nodeCount').textContent = d.nodes.length;
      document.getElementById('edgeCount').textContent = d.edges.length;
      if (d.stats) {
        document.getElementById('compCount').textContent = d.stats.totalComponents || 0;
        document.getElementById('funcCount').textContent = d.stats.totalFunctions || 0;
      }
    }

    // Layout change
    document.getElementById('layoutSelect').addEventListener('change', e => {
      currentLayout = e.target.value;
      if (allData) renderGraph(allData);
    });

    // Search
    document.getElementById('searchInput').addEventListener('input', e => {
      if (!allData) return;
      const q = e.target.value.toLowerCase();
      if (!q) {
        renderGraph(allData);
        return;
      }
      const filtered = {
        nodes: allData.nodes.filter(n => n.label.toLowerCase().includes(q)),
        edges: allData.edges.filter(e => {
          const ids = allData.nodes
            .filter(n => n.label.toLowerCase().includes(q))
            .map(n => n.id);
          return ids.includes(e.from) || ids.includes(e.to);
        }),
        stats: allData.stats
      };
      renderGraph(filtered);
    });

    // Filters
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => {
        if (!allData) return;
        const types = Array.from(
          document.querySelectorAll('input[type="checkbox"]:checked')
        ).map(c => c.value);
        const filtered = {
          nodes: allData.nodes.filter(n => types.includes(n.type)),
          edges: allData.edges.filter(e => {
            const from = allData.nodes.find(n => n.id === e.from);
            const to = allData.nodes.find(n => n.id === e.to);
            return from && to && types.includes(from.type) && types.includes(to.type);
          }),
          stats: allData.stats
        };
        renderGraph(filtered);
      });
    });

    // Buttons
    document.getElementById('fitBtn').addEventListener('click', () => {
      if (network) network.fit();
    });
    document.getElementById('zoomIn').addEventListener('click', () => {
      if (network) network.moveTo({ scale: network.getScale() * 1.2 });
    });
    document.getElementById('zoomOut').addEventListener('click', () => {
      if (network) network.moveTo({ scale: network.getScale() * 0.8 });
    });
    document.getElementById('refresh').addEventListener('click', () => {
      if (allData) renderGraph(allData);
    });

    console.log('🚀 Ready');
  </script>
</body>
</html>`;
  }
}
