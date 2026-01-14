import * as vscode from "vscode";
import * as path from "path";

export interface GraphNode {
  id: string;
  label: string;
  type: "file" | "component" | "function" | "import" | "export";
  filePath?: string;
}

export interface GraphEdge {
  from: string;
  to: string;
}

export interface AnalysisResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export class WorkspaceAnalyzer {
  async analyzeWorkspace(): Promise<AnalysisResult> {
    const workspaceFolders = vscode.workspace.workspaceFolders;

    if (!workspaceFolders) {
      throw new Error("Workspace олдсонгүй!");
    }

    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    let nodeIdCounter = 0;

    const pattern = new vscode.RelativePattern(
      workspaceFolders[0],
      "**/*.{ts,tsx,js,jsx}"
    );

    const files = await vscode.workspace.findFiles(
      pattern,
      "**/node_modules/**"
    );

    for (const fileUri of files.slice(0, 20)) {
      const document = await vscode.workspace.openTextDocument(fileUri);
      const content = document.getText();
      const fileName = path.basename(fileUri.fsPath);

      const fileId = `file_${nodeIdCounter++}`;

      nodes.push({
        id: fileId,
        label: fileName,
        type: "file",
        filePath: fileUri.fsPath,
      });

      const functionMatches = content.matchAll(/function\s+(\w+)/g);
      for (const match of functionMatches) {
        const funcId = `func_${nodeIdCounter++}`;
        nodes.push({
          id: funcId,
          label: match[1],
          type: "function",
        });
        edges.push({ from: fileId, to: funcId });
      }
    }

    return { nodes, edges };
  }

  async analyzeFile(fileUri: vscode.Uri): Promise<AnalysisResult> {
    const document = await vscode.workspace.openTextDocument(fileUri);
    const content = document.getText();
    const fileName = path.basename(fileUri.fsPath);

    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    let nodeIdCounter = 0;

    const fileId = "file_0";
    nodes.push({
      id: fileId,
      label: fileName,
      type: "file",
      filePath: fileUri.fsPath,
    });

    const functionMatches = content.matchAll(/function\s+(\w+)/g);
    for (const match of functionMatches) {
      const funcId = `func_${nodeIdCounter++}`;
      nodes.push({ id: funcId, label: match[1], type: "function" });
      edges.push({ from: fileId, to: funcId });
    }

    return { nodes, edges };
  }

  async analyzeCode(code: string, fileName: string): Promise<AnalysisResult> {
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    let nodeIdCounter = 0;

    const rootId = "selection_0";
    nodes.push({ id: rootId, label: "Selected Code", type: "file" });

    const varMatches = code.matchAll(/(?:const|let|var)\s+(\w+)/g);
    for (const match of varMatches) {
      const varId = `var_${nodeIdCounter++}`;
      nodes.push({ id: varId, label: match[1], type: "function" });
      edges.push({ from: rootId, to: varId });
    }

    return { nodes, edges };
  }
}
5