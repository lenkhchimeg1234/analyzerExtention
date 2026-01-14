import * as vscode from "vscode";

export interface CodeNode {
  id: string;
  label: string;
  filePath: string;
  type: "file" | "function" | "component";
}

export interface CodeEdge {
  from: string;
  to: string;
}

export class SimpleParser {
  parseWorkspace(): { nodes: CodeNode[]; edges: CodeEdge[] } {
    const nodes: CodeNode[] = [
      { id: "1", label: "App.tsx", filePath: "/src/App.tsx", type: "file" },
      {
        id: "2",
        label: "Button",
        filePath: "/src/components/Button.tsx",
        type: "component",
      },
      { id: "3", label: "utils", filePath: "/src/utils.ts", type: "file" },
    ];

    const edges: CodeEdge[] = [
      { from: "1", to: "2" },
      { from: "1", to: "3" },
    ];

    return { nodes, edges };
  }
}
