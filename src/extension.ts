// src/extension.ts - САЙЖРУУЛСАН ХУВИЛБАР
import * as vscode from "vscode";

// Providers import хийх
import { SidebarProvider } from "./views/sidebarProvider";
import { HistoryProvider } from "./views/historyProvider";

import { AdvancedAnalyzer } from "./analyzer/advancedAnalyzer";
import { MermaidPanel } from "./views/mermaidPanel";

export function activate(context: vscode.ExtensionContext) {
  console.log("🚀 Code Analyzer Extension activated!");

  // ===== PROVIDERS ҮҮСГЭХ =====
  const sidebarProvider = new SidebarProvider(context.extensionUri);
  const historyProvider = new HistoryProvider();
  const analyzer = new AdvancedAnalyzer();

  // ===== SIDEBAR БҮРТГЭХ =====
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("codeGraphView", sidebarProvider)
  );

  // ===== HISTORY TREE VIEW БҮРТГЭХ =====
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider("analysisHistory", historyProvider)
  );

  // ===== COMMAND 1: Workspace задлах (ТОМ ГРАФИК) =====
  const analyzeWorkspaceCommand = vscode.commands.registerCommand(
    "codeAnalyzer.analyzeWorkspace",
    async () => {
      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "Кодыг задлаж байна...",
          cancellable: false,
        },
        async (progress) => {
          try {
            progress.report({
              increment: 30,
              message: "Файлууд уншиж байна...",
            });

            const result = await analyzer.analyzeWorkspace();

            progress.report({
              increment: 70,
              message: "Graph үүсгэж байна...",
            });

            // ТОМ ГРАФИК PANEL нээх (Энгийн vis.js)
            MermaidPanel.createOrShow(context.extensionUri, result);

            // History-д нэмэх
            historyProvider.addToHistory(
              `Workspace - ${new Date().toLocaleTimeString()}`,
              result
            );

            vscode.window.showInformationMessage(
              `✅ ${result.nodes.length} node, ${result.stats.totalComponents} component олдлоо`
            );
          } catch (error) {
            const message =
              error instanceof Error ? error.message : String(error);
            vscode.window.showErrorMessage(`❌ Алдаа: ${message}`);
          }
        }
      );
    }
  );

  // ===== COMMAND 2: Сонгосон кодыг задлах =====
  const analyzeSelectionCommand = vscode.commands.registerCommand(
    "codeAnalyzer.analyzeSelection",
    async () => {
      const editor = vscode.window.activeTextEditor;

      if (!editor) {
        vscode.window.showWarningMessage("Файл нээгдээгүй байна!");
        return;
      }

      const selection = editor.selection;
      const selectedText = editor.document.getText(selection);

      if (!selectedText) {
        vscode.window.showWarningMessage("Код сонгоно уу!");
        return;
      }

      try {
        const result = await analyzer.analyzeCode(
          selectedText,
          editor.document.fileName
        );

        sidebarProvider.updateGraph(result);

        historyProvider.addToHistory(
          `Selection - ${editor.document.fileName.split("/").pop()}`,
          result
        );

        vscode.window.showInformationMessage(
          `✅ ${result.nodes.length} элемент олдлоо`
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        vscode.window.showErrorMessage(`❌ Алдаа: ${message}`);
      }
    }
  );

  // ===== COMMAND 3: Идэвхтэй файлыг задлах (ТОМ ГРАФИК) =====
  const analyzeCurrentFileCommand = vscode.commands.registerCommand(
    "codeAnalyzer.analyzeCurrentFile",
    async () => {
      const editor = vscode.window.activeTextEditor;

      if (!editor) {
        vscode.window.showWarningMessage("Файл нээгдээгүй байна!");
        return;
      }

      try {
        const result = await analyzer.analyzeFile(editor.document.uri);

        // ТОМ ГРАФИК PANEL нээх (Энгийн vis.js)
        MermaidPanel.createOrShow(context.extensionUri, result);

        historyProvider.addToHistory(
          `File - ${editor.document.fileName.split("/").pop()}`,
          result
        );

        vscode.window.showInformationMessage(
          `✅ ${result.stats.totalFunctions} function, ${result.stats.totalComponents} component олдлоо`
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        vscode.window.showErrorMessage(`❌ Алдаа: ${message}`);
      }
    }
  );

  // ===== COMMAND 4: Graph цэвэрлэх =====
  const clearGraphCommand = vscode.commands.registerCommand(
    "codeAnalyzer.clearGraph",
    () => {
      sidebarProvider.clearGraph();
      vscode.window.showInformationMessage("Graph цэвэрлэгдлээ");
    }
  );

  // ===== COMMAND 5: History-аас ачаалах =====
  const loadHistoryCommand = vscode.commands.registerCommand(
    "codeAnalyzer.loadHistory",
    (data: any) => {
      sidebarProvider.updateGraph(data);
      vscode.window.showInformationMessage("History-аас ачаалагдлаа");
    }
  );

  // ===== COMMANDS БҮРТГЭХ =====
  context.subscriptions.push(
    analyzeWorkspaceCommand,
    analyzeSelectionCommand,
    analyzeCurrentFileCommand,
    clearGraphCommand,
    loadHistoryCommand
  );

  // ===== STATUS BAR ITEM =====
  const statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  statusBarItem.command = "codeAnalyzer.analyzeWorkspace";
  statusBarItem.text = "$(graph) Analyze";
  statusBarItem.tooltip = "Кодын бүтцийг задлах";
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);

  console.log("✅ Code Analyzer ready!");
}

export function deactivate() {
  console.log("Code Analyzer Extension deactivated");
}
