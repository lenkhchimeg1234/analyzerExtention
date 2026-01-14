export function Sidebar(): string {
  return `
<div id="sidebar">
  <div class="sec">
    <h3>Layout</h3>
    <select id="dir">
      <option value="TB">Top-Bottom</option>
      <option value="LR">Left-Right</option>
    </select>
  </div>
  
  <div class="sec">
    <h3>Max</h3>
    <select id="max">
      <option value="30">30</option>
      <option value="50" selected>50</option>
    </select>
  </div>
  
  <div class="sec">
    <h3>Search</h3>
    <input id="q" placeholder="...">
  </div>
  
  <div class="sec">
    <h3>Filters</h3>
    <label><input type="checkbox" value="file" checked>File</label>
    <label><input type="checkbox" value="component" checked>Comp</label>
    <label><input type="checkbox" value="function" checked>Func</label>
  </div>
  
  <div class="sec">
    <h3>Stats</h3>
    <div><span>Nodes:</span><b id="n">0</b></div>
    <div><span>Edges:</span><b id="e">0</b></div>
  </div>
</div>`;
}
