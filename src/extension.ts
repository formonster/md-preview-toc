import * as vscode from 'vscode';
import MarkdownIt = require('markdown-it');
import { parseToc } from './toc-parser';

// highlight.js is CJS
const hljs = require('highlight.js');

let lastPreviewPanel: vscode.WebviewPanel | undefined;
let panelDisposed = false;

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand('mdPreviewToc.showPreview', () => {
      const activeTextEditor = vscode.window.activeTextEditor;
      if (!activeTextEditor) {
        vscode.window.showErrorMessage(
          'No active editor. Open a Markdown file first.'
        );
        return;
      }

      const document = activeTextEditor.document;
      if (document.languageId !== 'markdown') {
        vscode.window.showErrorMessage('This command is for Markdown files only.');
        return;
      }

      if (!lastPreviewPanel || panelDisposed) {
        const panelHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline' https://cdnjs.cloudflare.com; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; img-src vscode-resource: data:; font-src 'self' vscode-resource:;">
<title>MD Preview</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/vs2015.min.css">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{height:100%;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans SC",sans-serif;color:#c9d1d9;background:#0d1117}
#noise-overlay{position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999;opacity:0.4;background:url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' fill='%23eaeaea' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E") repeat;background-size:512px 512px;mix-blend-mode:color-dodge}
#app{display:flex;height:100%;overflow:hidden}
#toc-sidebar{width:260px;min-width:150px;border-right:2px solid #30363d;background:#161b22;overflow-y:auto;flex-shrink:0;display:flex;flex-direction:column}
#toc-header{padding:12px 16px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#8b949e;background:#0d1117;position:sticky;top:0;z-index:10;user-select:none;flex-shrink:0}
#toc-list{list-style:none;padding:0;margin:0;flex:1;overflow-y:auto}
#toc-list a{display:block;padding:4px 16px;color:#8b949e;text-decoration:none;line-height:1.5;border-left:3px solid transparent;transition:all .15s ease;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#toc-list li[data-level="1"]>a{padding-left:16px;font-size:14px;font-weight:600}
#toc-list li[data-level="2"]>a{padding-left:28px;font-size:13px;font-weight:500}
#toc-list li[data-level="3"]>a{padding-left:40px;font-size:12.5px}
#toc-list li[data-level="4"]>a{padding-left:52px;font-size:12px}
#toc-list li[data-level="5"]>a{padding-left:64px;font-size:11.5px}
#toc-list li[data-level="6"]>a{padding-left:76px;font-size:11px;color:#6e7681}
#toc-list a:hover{background:#1c2333;color:#58a6ff;border-left-color:#58a6ff}
#toc-list a.active{color:#58a6ff;border-left-color:#58a6ff}
#toc-empty{padding:16px;color:#484f58;font-size:13px;font-style:italic}
#resize-handle{width:6px;cursor:col-resize;background:#21262d;position:relative;flex-shrink:0;z-index:20;transition:background .15s}
#resize-handle:hover,#resize-handle.active{background:#58a6ff}
#preview-pane{flex:1;overflow-y:auto;padding:32px 40px;min-width:0}
#preview-content{max-width:860px;margin:0 auto;line-height:1.75;font-size:14px;color:#c9d1d9}
#preview-content h1,#preview-content h2,#preview-content h3,#preview-content h4,#preview-content h5,#preview-content h6{margin-top:2em;margin-bottom:0.75em;font-weight:700;line-height:1.3;color:#e6edf3;scroll-margin-top:20px}
#preview-content h1:first-child,#preview-content h2:first-child{margin-top:0}
#preview-content h1{font-size:26px;padding-bottom:0.3em}
#preview-content h2{font-size:22px;padding-bottom:0.3em}
#preview-content h3{font-size:18px}
#preview-content h4{font-size:16px;color:#8b949e}
#preview-content h5{font-size:14px;color:#8b949e}
#preview-content h6{font-size:14px;color:#6e7681}
#preview-content p{margin:1em 0;color:#c9d1d9}
#preview-content a{color:#58a6ff;text-decoration:none}
#preview-content a:hover{text-decoration:underline}
#preview-content code{background:#161b22;border-radius:3px;padding:0.2em 0.4em;font-size:85%;color:#ff7b72;font-family:"SFMono-Regular",Consolas,"Liberation Mono",Menlo,monospace}
#preview-content pre{background:#161b22;border-radius:6px;padding:16px;overflow:auto;margin:1em 0;border:1px solid #30363d}
#preview-content pre code{background:transparent;padding:0;font-size:85%;color:#c9d1d9}
#preview-content blockquote{padding:12px 16px;margin:1.5em 0;color:#6e7681;font-size:14px;border-left:3px solid #30363d;line-height:1.6}
#preview-content ul,#preview-content ol{padding-left:2em;margin:1em 0;color:#c9d1d9}
#preview-content li{margin:0.25em 0}
#preview-content img{max-width:100%;border-radius:4px}
#preview-content table{border-collapse:collapse;width:100%;margin:1em 0}
#preview-content th,#preview-content td{border:1px solid #30363d;padding:6px 13px;color:#c9d1d9}
#preview-content th{background:#161b22;font-weight:600}
#preview-content hr{height:0.25em;padding:0;margin:24px 0;background-color:#30363d;border:0}
#toc-sidebar::-webkit-scrollbar,#preview-pane::-webkit-scrollbar{width:6px}
#toc-sidebar::-webkit-scrollbar-thumb,#preview-pane::-webkit-scrollbar-thumb{background:#30363d;border-radius:3px}
#toc-sidebar::-webkit-scrollbar-thumb:hover,#preview-pane::-webkit-scrollbar-thumb:hover{background:#484f58}
</style>
</head>
<body>
<div id="app">
  <div id="toc-sidebar">
    <div id="toc-header">Table of Contents</div>
    <ul id="toc-list"></ul>
    <div id="toc-empty" style="display:none">No headings found</div>
  </div>
  <div id="resize-handle"></div>
  <div id="preview-pane">
    <div id="preview-content"></div>
  </div>
</div>
<div id="noise-overlay"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
<script>
(function(){
  var vs = acquireVsCodeApi();
  function buildToc(items){
    var list = document.getElementById('toc-list');
    var empty = document.getElementById('toc-empty');
    list.innerHTML = '';
    if(items.length === 0){empty.style.display='block';return;}
    empty.style.display='none';
    items.forEach(function(item){
      var li = document.createElement('li');
      li.dataset.level = item.level;
      var a = document.createElement('a');
      a.href = '#';
      a.dataset.anchor = item.anchorId;
      a.textContent = item.text;
      li.appendChild(a);
      list.appendChild(li);
    });
    list.addEventListener('click', function(e){
      var a = e.target.closest('a');
      if(a && a.dataset.anchor){
        e.preventDefault();
        var t = document.getElementById(a.dataset.anchor);
        if(t) t.scrollIntoView({behavior:'smooth',block:'start'});
      }
    });
  }
  // Resize handle drag logic
  var handle = document.getElementById('resize-handle');
  var tocSidebar = document.getElementById('toc-sidebar');
  var isResizing = false;
  var startX = 0;
  var startWidth = 0;
  handle.addEventListener('mousedown', function(e){
    isResizing = true;
    startX = e.clientX;
    startWidth = tocSidebar.offsetWidth;
    handle.classList.add('active');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    e.preventDefault();
  });
  document.addEventListener('mousemove', function(e){
    if(!isResizing) return;
    var diff = e.clientX - startX;
    var newWidth = Math.max(150, Math.min(500, startWidth + diff));
    tocSidebar.style.width = newWidth + 'px';
  });
  document.addEventListener('mouseup', function(){
    if(isResizing){
      isResizing = false;
      handle.classList.remove('active');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  });
  window.addEventListener('message', function(e){
    var data = e.data;
    if(!data) return;
    if(data.command === 'render'){
      document.getElementById('preview-content').innerHTML = data.html;
      buildToc(data.toc);
    }
  });
})();
</script>
</body>
</html>`;
        lastPreviewPanel = vscode.window.createWebviewPanel(
          'mdPreviewToc',
          `Preview: ${document.fileName.split(/[/\\]/).pop() || 'Untitled'}`,
          vscode.ViewColumn.Beside,
          {
            enableScripts: true,
            retainContextWhenHidden: true,
          }
        );
        lastPreviewPanel.webview.html = panelHtml;
        lastPreviewPanel.onDidDispose(() => {
          panelDisposed = true;
          lastPreviewPanel = undefined;
        });
      } else {
        lastPreviewPanel.reveal();
      }

      updatePanel(lastPreviewPanel, document);

      // Re-render on file save/change
      const changeListener = vscode.workspace.onDidSaveTextDocument((changedDoc) => {
        if (changedDoc.uri.fsPath === document.uri.fsPath) {
          updatePanel(lastPreviewPanel!, changedDoc);
        }
      });

      // Also listen for editor focus changes (manual updates)
      const activeListener = vscode.window.onDidChangeActiveTextEditor((editor) => {
        if (editor && editor.document.uri.fsPath === document.uri.fsPath) {
          updatePanel(lastPreviewPanel!, editor.document);
        }
      });

      lastPreviewPanel.onDidDispose(() => {
        changeListener.dispose();
        activeListener.dispose();
      });
    })
  );
}

function updatePanel(panel: vscode.WebviewPanel, document: vscode.TextDocument) {
  const content = document.getText();

  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: true,
  });

  // Post-process rendered HTML to inject IDs into heading tags.
  // Using heading_open token mutation can cause nesting issues in some
  // markdown-it versions when inline content contains special chars.
  // Post-processing on the final HTML is safer and guarantees correct structure.
  const renderedHtml = md.render(content);

  // Syntax highlight fenced code blocks using highlight.js
  let headingCounter = 0;
  const highlighted = renderedHtml.replace(
    /<pre><code class="language-(\w+)">([\s\S]*?)<\/code><\/pre>/gi,
    (match, lang, code) => {
      const escaped = code
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      let cls = 'hljs';
      if (lang && hljs.getLanguage(lang)) {
        try {
          const result = hljs.highlight(escaped, { language: lang });
          return '<pre><code class="language-' + lang + ' hljs">' + result.value + '</code></pre>';
        } catch (e) {
          // fallback
        }
      }
      return '<pre><code class="language-' + lang + '">' + escaped + '</code></pre>';
    }
  );
  const htmlWithIds = highlighted.replace(
    /<(h[1-6])([^>]*)>/g,
    (match, tag, attrs) => {
      headingCounter++;
      return `<${tag}${attrs} id="heading-${headingCounter}">`;
    }
  );

  const tocItems = parseToc(content);
  const webviewToc = tocItems.map((item, index) => ({
    level: item.level,
    text: item.text,
    anchorId: 'heading-' + (index + 1),
  }));

  panel.webview.postMessage({
    command: 'render',
    html: htmlWithIds,
    toc: webviewToc,
  });
}
