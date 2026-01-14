// src/analyzer/advancedAnalyzer.ts - ЗАСАГДСАН (Unique IDs)
import * as vscode from "vscode";
import * as path from "path";
import * as ts from "typescript";

export interface DetailedNode {
  id: string;
  label: string;
  type:
    | "file"
    | "component"
    | "function"
    | "class"
    | "import"
    | "export"
    | "variable"
    | "interface";
  filePath?: string;
  line?: number;
  description?: string;
  metadata: {
    isAsync?: boolean;
    isExported?: boolean;
    parameters?: string[];
    returnType?: string;
    imports?: string[];
    props?: string[];
    extends?: string;
  };
}

export interface DetailedEdge {
  from: string;
  to: string;
  type: "imports" | "exports" | "contains" | "uses" | "extends";
  label?: string;
}

export interface DetailedAnalysis {
  nodes: DetailedNode[];
  edges: DetailedEdge[];
  stats: {
    totalFiles: number;
    totalComponents: number;
    totalFunctions: number;
    totalClasses: number;
    totalImports: number;
  };
}

export class AdvancedAnalyzer {
  private globalNodeCounter = 0; // ✅ Global counter

  private getUniqueId(prefix: string): string {
    return `${prefix}_${this.globalNodeCounter++}`;
  }

  async analyzeWorkspace(): Promise<DetailedAnalysis> {
    this.globalNodeCounter = 0; // Reset counter

    const workspaceFolders = vscode.workspace.workspaceFolders;

    if (!workspaceFolders) {
      throw new Error("Workspace олдсонгүй!");
    }

    const nodes: DetailedNode[] = [];
    const edges: DetailedEdge[] = [];

    const pattern = new vscode.RelativePattern(
      workspaceFolders[0],
      "**/*.{ts,tsx,js,jsx}"
    );

    const files = await vscode.workspace.findFiles(
      pattern,
      "**/node_modules/**"
    );

    // Файл бүрийг задлах
    for (const fileUri of files.slice(0, 30)) {
      try {
        const document = await vscode.workspace.openTextDocument(fileUri);
        const content = document.getText();
        const fileName = path.basename(fileUri.fsPath);
        const fileId = this.getUniqueId("file");

        const fileType = this.detectFileType(fileName, content);

        nodes.push({
          id: fileId,
          label: fileName,
          type: "file",
          filePath: fileUri.fsPath,
          description: fileType,
          metadata: {},
        });

        // TypeScript AST задлах
        const sourceFile = ts.createSourceFile(
          fileUri.fsPath,
          content,
          ts.ScriptTarget.Latest,
          true
        );

        this.analyzeSourceFile(
          sourceFile,
          fileId,
          fileUri.fsPath,
          nodes,
          edges
        );
      } catch (error) {
        console.error(`Failed to analyze ${fileUri.fsPath}:`, error);
      }
    }

    return {
      nodes,
      edges,
      stats: {
        totalFiles: files.length,
        totalComponents: nodes.filter((n) => n.type === "component").length,
        totalFunctions: nodes.filter((n) => n.type === "function").length,
        totalClasses: nodes.filter((n) => n.type === "class").length,
        totalImports: nodes.filter((n) => n.type === "import").length,
      },
    };
  }

  private analyzeSourceFile(
    sourceFile: ts.SourceFile,
    fileId: string,
    filePath: string,
    nodes: DetailedNode[],
    edges: DetailedEdge[]
  ) {
    const visit = (node: ts.Node) => {
      // Import declarations
      if (ts.isImportDeclaration(node)) {
        const moduleSpecifier = (node.moduleSpecifier as ts.StringLiteral).text;
        const importId = this.getUniqueId("import");

        const specifiers: string[] = [];
        if (node.importClause) {
          if (node.importClause.name) {
            specifiers.push(node.importClause.name.text);
          }
          if (node.importClause.namedBindings) {
            if (ts.isNamedImports(node.importClause.namedBindings)) {
              node.importClause.namedBindings.elements.forEach((elem) => {
                specifiers.push(elem.name.text);
              });
            }
          }
        }

        nodes.push({
          id: importId,
          label: specifiers[0] || path.basename(moduleSpecifier),
          type: "import",
          line:
            sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1,
          description: `Import: ${moduleSpecifier}`,
          metadata: {
            imports: [moduleSpecifier],
          },
        });

        edges.push({
          from: fileId,
          to: importId,
          type: "imports",
          label: "imports",
        });
      }

      // Function declarations
      if (ts.isFunctionDeclaration(node) && node.name) {
        const funcId = this.getUniqueId("func");
        const isAsync =
          node.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword) ??
          false;
        const isExported =
          node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ??
          false;
        const params = node.parameters.map((p) => p.name.getText(sourceFile));
        const returnType = node.type ? node.type.getText(sourceFile) : "void";

        nodes.push({
          id: funcId,
          label: node.name.text,
          type: "function",
          line:
            sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1,
          description: isAsync ? "Async Function" : "Function",
          metadata: {
            isAsync,
            isExported,
            parameters: params,
            returnType,
          },
        });

        edges.push({
          from: fileId,
          to: funcId,
          type: "contains",
        });
      }

      // Arrow functions / React components
      if (ts.isVariableStatement(node)) {
        node.declarationList.declarations.forEach((decl) => {
          if (decl.initializer && ts.isArrowFunction(decl.initializer)) {
            const name = (decl.name as ts.Identifier).text;
            const isComponent = /^[A-Z]/.test(name);

            if (isComponent) {
              const compId = this.getUniqueId("comp");
              const params = decl.initializer.parameters.map((p) =>
                p.name.getText(sourceFile)
              );

              nodes.push({
                id: compId,
                label: name,
                type: "component",
                line:
                  sourceFile.getLineAndCharacterOfPosition(node.getStart())
                    .line + 1,
                description: "React Component",
                metadata: {
                  parameters: params,
                  props: this.extractProps(decl.initializer, sourceFile),
                },
              });

              edges.push({
                from: fileId,
                to: compId,
                type: "exports",
              });
            } else {
              const funcId = this.getUniqueId("func");

              nodes.push({
                id: funcId,
                label: name,
                type: "function",
                line:
                  sourceFile.getLineAndCharacterOfPosition(node.getStart())
                    .line + 1,
                description: "Arrow Function",
                metadata: {},
              });

              edges.push({
                from: fileId,
                to: funcId,
                type: "contains",
              });
            }
          }
        });
      }

      // Class declarations
      if (ts.isClassDeclaration(node) && node.name) {
        const classId = this.getUniqueId("class");
        const isExported =
          node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ??
          false;

        let extendsClass = "";
        if (node.heritageClauses) {
          node.heritageClauses.forEach((clause) => {
            if (clause.token === ts.SyntaxKind.ExtendsKeyword) {
              extendsClass = clause.types[0].expression.getText(sourceFile);
            }
          });
        }

        const isComponent = extendsClass.includes("Component");

        nodes.push({
          id: classId,
          label: node.name.text,
          type: isComponent ? "component" : "class",
          line:
            sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1,
          description: isComponent ? "React Class Component" : "Class",
          metadata: {
            isExported,
            extends: extendsClass,
          },
        });

        edges.push({
          from: fileId,
          to: classId,
          type: "contains",
        });
      }

      // Interface declarations
      if (ts.isInterfaceDeclaration(node)) {
        const intfId = this.getUniqueId("intf");

        nodes.push({
          id: intfId,
          label: node.name.text,
          type: "interface",
          line:
            sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1,
          description: "Interface",
          metadata: {},
        });

        edges.push({
          from: fileId,
          to: intfId,
          type: "contains",
        });
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
  }

  private extractProps(
    func: ts.ArrowFunction,
    sourceFile: ts.SourceFile
  ): string[] {
    const props: string[] = [];

    if (func.parameters.length > 0) {
      const firstParam = func.parameters[0];

      if (firstParam.type && ts.isTypeLiteralNode(firstParam.type)) {
        firstParam.type.members.forEach((member) => {
          if (ts.isPropertySignature(member) && member.name) {
            props.push((member.name as ts.Identifier).text);
          }
        });
      }
    }

    return props;
  }

  private detectFileType(fileName: string, content: string): string {
    if (fileName.endsWith(".tsx") || fileName.endsWith(".jsx")) {
      return "React Component";
    }
    if (fileName.endsWith(".ts")) {
      if (content.includes("interface ") || content.includes("type ")) {
        return "TypeScript Types";
      }
      return "TypeScript";
    }
    if (fileName.includes(".test.") || fileName.includes(".spec.")) {
      return "Test File";
    }
    if (fileName.includes("utils") || fileName.includes("helper")) {
      return "Utility";
    }
    if (fileName.includes("api") || fileName.includes("service")) {
      return "API/Service";
    }
    return "JavaScript";
  }

  async analyzeFile(fileUri: vscode.Uri): Promise<DetailedAnalysis> {
    this.globalNodeCounter = 0; // Reset

    const nodes: DetailedNode[] = [];
    const edges: DetailedEdge[] = [];

    const document = await vscode.workspace.openTextDocument(fileUri);
    const content = document.getText();
    const fileName = path.basename(fileUri.fsPath);

    const fileId = this.getUniqueId("file");
    nodes.push({
      id: fileId,
      label: fileName,
      type: "file",
      filePath: fileUri.fsPath,
      description: this.detectFileType(fileName, content),
      metadata: {},
    });

    const sourceFile = ts.createSourceFile(
      fileUri.fsPath,
      content,
      ts.ScriptTarget.Latest,
      true
    );

    this.analyzeSourceFile(sourceFile, fileId, fileUri.fsPath, nodes, edges);

    return {
      nodes,
      edges,
      stats: {
        totalFiles: 1,
        totalComponents: nodes.filter((n) => n.type === "component").length,
        totalFunctions: nodes.filter((n) => n.type === "function").length,
        totalClasses: nodes.filter((n) => n.type === "class").length,
        totalImports: nodes.filter((n) => n.type === "import").length,
      },
    };
  }

  async analyzeCode(code: string, fileName: string): Promise<DetailedAnalysis> {
    this.globalNodeCounter = 0; // Reset

    const nodes: DetailedNode[] = [];
    const edges: DetailedEdge[] = [];

    const rootId = this.getUniqueId("selection");
    nodes.push({
      id: rootId,
      label: "Selected Code",
      type: "file",
      description: fileName,
      metadata: {},
    });

    // Regex analysis
    const varMatches = code.matchAll(/(?:const|let|var)\s+(\w+)\s*=/g);

    for (const match of varMatches) {
      const varId = this.getUniqueId("var");
      nodes.push({
        id: varId,
        label: match[1],
        type: "variable",
        description: "Variable",
        metadata: {},
      });
      edges.push({ from: rootId, to: varId, type: "contains" });
    }

    const funcMatches = code.matchAll(
      /(?:function|const)\s+(\w+)\s*(?:=\s*)?\(/g
    );
    for (const match of funcMatches) {
      const funcId = this.getUniqueId("func");
      nodes.push({
        id: funcId,
        label: match[1],
        type: "function",
        description: "Function",
        metadata: {},
      });
      edges.push({ from: rootId, to: funcId, type: "contains" });
    }

    return {
      nodes,
      edges,
      stats: {
        totalFiles: 0,
        totalComponents: 0,
        totalFunctions: nodes.filter((n) => n.type === "function").length,
        totalClasses: 0,
        totalImports: 0,
      },
    };
  }
}
