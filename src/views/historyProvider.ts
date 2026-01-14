// ============================================
// src/views/historyProvider.ts - HISTORY VIEW
// ============================================

import * as vscode from "vscode";

interface AnalysisHistory {
  id: string;
  timestamp: number;
  label: string;
  data: any;
}

export class HistoryProvider implements vscode.TreeDataProvider<HistoryItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<
    HistoryItem | undefined
  >();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private history: AnalysisHistory[] = [];

  addToHistory(label: string, data: any) {
    const id = Date.now().toString();

    this.history.unshift({
      id,
      timestamp: Date.now(),
      label,
      data,
    });

    // 20 хүртэл хадгалах
    if (this.history.length > 20) {
      this.history.pop();
    }

    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element: HistoryItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: HistoryItem): Thenable<HistoryItem[]> {
    if (!element) {
      // Root level - бүх түүхийг харуулах
      return Promise.resolve(
        this.history.map((h) => {
          const item = new HistoryItem(
            h.label,
            h.id,
            vscode.TreeItemCollapsibleState.None
          );

          // Он цагийг харуулах
          const date = new Date(h.timestamp);
          item.description = date.toLocaleTimeString();

          // Icon
          item.iconPath = new vscode.ThemeIcon("history");

          // Command - дарахад graph харуулах
          item.command = {
            command: "codeAnalyzer.loadHistory",
            title: "Load from History",
            arguments: [h.data],
          };

          return item;
        })
      );
    }

    return Promise.resolve([]);
  }

  clear() {
    this.history = [];
    this._onDidChangeTreeData.fire(undefined);
  }
}

class HistoryItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly id: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState
  ) {
    super(label, collapsibleState);
  }
}
