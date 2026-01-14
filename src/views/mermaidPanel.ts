import * as vscode from "vscode";
import { buildHTML } from "./components";


export class MermaidPanel {
  private static panel?: MermaidPanel;
  private readonly _panel: vscode.WebviewPanel;

  public static createOrShow(uri: vscode.Uri, data?: any) {
    if (MermaidPanel.panel) {
      MermaidPanel.panel._panel.reveal(vscode.ViewColumn.One);
      if (data) MermaidPanel.panel.update(data);
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      "ultra",
      "Graph",
      vscode.ViewColumn.One,
      { enableScripts: true, retainContextWhenHidden: true }
    );

    MermaidPanel.panel = new MermaidPanel(panel, data);
  }

  private constructor(panel: vscode.WebviewPanel, data?: any) {
    this._panel = panel;
    this._panel.webview.html = buildHTML();
    this._panel.onDidDispose(() => {
      MermaidPanel.panel = undefined;
    });
    if (data) setTimeout(() => this.update(data), 500);
  }

  public update(data: any) {
    this._panel.webview.postMessage({ cmd: "update", data });
  }
}
