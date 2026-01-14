import * as vscode from 'vscode';

export class SidebarProvider implements vscode.WebviewViewProvider {
  private _view?: vscode.WebviewView;

  constructor(private readonly _extensionUri: vscode.Uri) {}

  public resolveWebviewView(webviewView: vscode.WebviewView) {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };

    webviewView.webview.html = this._getHtmlContent(webviewView.webview);

    // Message handler
    webviewView.webview.onDidReceiveMessage(data => {
      switch (data.type) {
        case 'onNodeClick':
          this._handleNodeClick(data.value);
          break;
      }
    });
  }

  public updateGraph(data: any) {
    if (this._view) {
      this._view.webview.postMessage({
        type: 'updateGraph',
        data: data
      });
    }
  }

  public clearGraph() {
    if (this._view) {
      this._view.webview.postMessage({
        type: 'clearGraph'
      });
    }
  }

  private _handleNodeClick(nodeData: any) {
    if (nodeData.filePath) {
      const uri = vscode.Uri.file(nodeData.filePath);
      vscode.window.showTextDocument(uri);
    }
  }

  private _getHtmlContent(webview: vscode.Webview): string {
    const visNetworkUri = 'https://cdnjs.cloudflare.com/ajax/libs/vis-network/9.1.2/dist/vis-network.min.js';
    const visCssUri = 'https://cdnjs.cloudflare.com/ajax/libs/vis-network/9.1.2/dist/dist/vis-network.min.css';

    return `<!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <link href="${visCssUri}" rel="stylesheet" />
      <script src="${visNetworkUri}"></script>
      <style>
        body { 
          margin: 0; 
          padding: 0; 
          background: var(--vscode-editor-background);
          color: var(--vscode-editor-foreground);
        }
        #controls {
          padding: 10px;
          background: var(--vscode-sideBar-background);
          border-bottom: 1px solid var(--vscode-panel-border);
        }
        #searchInput {
          width: 100%;
          padding: 6px;
          background: var(--vscode-input-background);
          color: var(--vscode-input-foreground);
          border: 1px solid var(--vscode-input-border);
          border-radius: 3px;
        }
        #network {
          width: 100%;
          height: calc(100vh - 100px);
        }
        .stats {
          padding: 8px 10px;
          font-size: 11px;
          background: var(--vscode-sideBar-background);
        }
      </style>
    </head>
    <body>
      <div id="controls">
        <input type="text" id="searchInput" placeholder="Хайх..." />
      </div>
      <div class="stats" id="stats">Код задална уу</div>
      <div id="network"></div>

      <script>
        const vscode = acquireVsCodeApi();
        let network = null;
        
        const colorMap = {
          file: '#4A90E2',
          component: '#7ED321',
          function: '#F5A623',
          import: '#BD10E0',
          export: '#FF6B6B'
        };

        window.addEventListener('message', event => {
          const message = event.data;
          if (message.type === 'updateGraph') {
            renderGraph(message.data);
          } else if (message.type === 'clearGraph') {
            clearGraph();
          }
        });

        function renderGraph(data) {
          const nodes = new vis.DataSet(
            data.nodes.map(node => ({
              id: node.id,
              label: node.label,
              color: colorMap[node.type] || '#9B9B9B',
              shape: 'box',
              font: { color: '#ffffff', size: 12 }
            }))
          );

          const edges = new vis.DataSet(
            data.edges.map(edge => ({
              from: edge.from,
              to: edge.to,
              arrows: 'to'
            }))
          );

          const container = document.getElementById('network');
          const graphData = { nodes, edges };
          const options = {
            physics: {
              enabled: true,
              stabilization: { iterations: 100 }
            }
          };

          if (network) network.destroy();
          network = new vis.Network(container, graphData, options);

          network.on('click', params => {
            if (params.nodes.length > 0) {
              const nodeId = params.nodes[0];
              const node = data.nodes.find(n => n.id === nodeId);
              vscode.postMessage({
                type: 'onNodeClick',
                value: node
              });
            }
          });

          document.getElementById('stats').textContent = 
            \`Nodes: \${data.nodes.length} | Edges: \${data.edges.length}\`;
        }

        function clearGraph() {
          if (network) network.destroy();
          document.getElementById('stats').textContent = 'Цэвэрлэгдлээ';
        }
      </script>
    </body>
    </html>`;
  }
}