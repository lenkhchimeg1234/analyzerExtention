import { Head } from "./head";
import { Scripts } from "./Scripts";
import { Sidebar } from "./sidebar";
import { Styles } from "./Styles";
import { Toolbar } from "./toolbar";


export function buildHTML(): string {
  return `<!DOCTYPE html>
<html>
${Head()}
<style>${Styles()}</style>
<body>
  ${Sidebar()}
  <div id="main">
    ${Toolbar()}
    <div id="graph"><div id="loading">...</div><div id="m"></div></div>
  </div>
  <script>${Scripts()}</script>
</body>
</html>`;
}