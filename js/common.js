/* ============================================================
 * common.js —— 全局工具（所有子页面引用）
 * 包含：postMessage 通信封装、localStorage 读写封装、
 *       HTML 转义、填空答案归一化等
 * ============================================================ */

(function (global) {
  'use strict';

  /* ---------- 存储键常量 ---------- */
  var KEY_MISTAKES = 'math_mistakes';     // 错题本
  var KEY_PROGRESS = 'math_level_progress'; // 闯关进度

  /* ---------- postMessage 通信封装 ---------- */

  // 请求父页面切换 iframe（导航）
  function navTo(page) {
    window.parent.postMessage({ type: 'navigate', payload: page }, '*');
  }

  // 上报错题给父页面（父页面统一写入错题本）
  function reportWrong(obj) {
    window.parent.postMessage({ type: 'wrongAnswer', payload: obj }, '*');
  }

  /* ---------- 错题本读写 ---------- */

  function getMistakes() {
    try {
      var raw = localStorage.getItem(KEY_MISTAKES);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function setMistakes(arr) {
    localStorage.setItem(KEY_MISTAKES, JSON.stringify(arr || []));
  }

  // 新增错题：去重（同题干不重复）、补 id 与 time
  function addMistake(obj) {
    if (!obj || !obj.question) return;
    var list = getMistakes();
    // 同题干去重
    for (var i = 0; i < list.length; i++) {
      if (list[i].question === obj.question) {
        return; // 已存在则不重复添加
      }
    }
    obj.id = 'm_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    obj.time = Date.now();
    list.push(obj);
    setMistakes(list);
  }

  /* ---------- 闯关进度读写 ---------- */

  function getProgress() {
    try {
      var raw = localStorage.getItem(KEY_PROGRESS);
      var obj = raw ? JSON.parse(raw) : {};
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function setProgress(obj) {
    localStorage.setItem(KEY_PROGRESS, JSON.stringify(obj || {}));
  }

  /* ---------- 工具函数 ---------- */

  // HTML 转义，防止 XSS
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 归一化：去空格、全角转半角、统一符号，供填空答案比对
  function normalize(str) {
    if (str === null || str === undefined) return '';
    var s = String(str);
    // 全角转半角
    s = s.replace(/[\uFF01-\uFF5E]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    });
    // 统一正负号
    s = s.replace(/[−﹣－]/g, '-');
    s = s.replace(/[＋﹢]/g, '+');
    // 统一乘除
    s = s.replace(/[×✕✖]/g, '*');
    s = s.replace(/[÷]/g, '/');
    // 统一根号与 π 写法（保留多种写法以免误判，这里统一常见变体）
    s = s.replace(/√/g, '√');
    s = s.replace(/π/g, 'π');
    // 去除所有空白
    s = s.replace(/\s+/g, '');
    // 转小写
    s = s.toLowerCase();
    return s;
  }

  // 轻量 LaTeX 公式渲染（无外部依赖）：把常见 LaTeX 转为 HTML/Unicode
  function renderLatex(latex) {
    var s = esc(String(latex).trim());
    // 分数 \frac{a}{b}
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,
      '<span class="frac"><span class="frac-top">$1</span><span class="frac-bot">$2</span></span>');
    // 根号 \sqrt{x} 与 \sqrt x
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√<span class="sqrt">$1</span>');
    s = s.replace(/\\sqrt\s+([^\s]+)/g, '√$1');
    // 常用符号与希腊字母（长命令在前，避免前缀误替换）
    s = s.replace(/\\rightarrow/g, '→');
    s = s.replace(/\\Rightarrow/g, '⇒');
    s = s.replace(/\\Leftrightarrow/g, '⇔');
    s = s.replace(/\\therefore/g, '∴');
    s = s.replace(/\\because/g, '∵');
    s = s.replace(/\\infty/g, '∞');
    s = s.replace(/\\approx/g, '≈');
    s = s.replace(/\\times/g, '×');
    s = s.replace(/\\cdot/g, '·');
    s = s.replace(/\\div/g, '÷');
    s = s.replace(/\\neq/g, '≠');
    s = s.replace(/\\ne/g, '≠');
    s = s.replace(/\\leq/g, '≤');
    s = s.replace(/\\le/g, '≤');
    s = s.replace(/\\geq/g, '≥');
    s = s.replace(/\\ge/g, '≥');
    s = s.replace(/\\pm/g, '±');
    s = s.replace(/\\mp/g, '∓');
    s = s.replace(/\\to/g, '→');
    s = s.replace(/\\theta/g, 'θ');
    s = s.replace(/\\alpha/g, 'α');
    s = s.replace(/\\beta/g, 'β');
    s = s.replace(/\\gamma/g, 'γ');
    s = s.replace(/\\delta/g, 'δ');
    s = s.replace(/\\lambda/g, 'λ');
    s = s.replace(/\\mu/g, 'μ');
    s = s.replace(/\\sigma/g, 'σ');
    s = s.replace(/\\phi/g, 'φ');
    s = s.replace(/\\pi/g, 'π');
    s = s.replace(/\\perp/g, '⊥');
    s = s.replace(/\\angle/g, '∠');
    s = s.replace(/\\triangle/g, '△');
    s = s.replace(/\\degree/g, '°');
    // 上标 ^ 与下标 _（先 {..} 后单字符）
    s = s.replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>');
    s = s.replace(/\^(\S)/g, '<sup>$1</sup>');
    s = s.replace(/_\{([^}]+)\}/g, '<sub>$1</sub>');
    s = s.replace(/_(\S)/g, '<sub>$1</sub>');
    // 剩余未知命令去掉反斜杠
    s = s.replace(/\\([a-zA-Z]+)/g, '$1');
    return s;
  }

  // 公式渲染入口：优先使用本地 KaTeX（若已引入），否则回退到手写 renderLatex
  function renderFormula(latex, displayMode) {
    if (global.katex && typeof global.katex.renderToString === 'function') {
      try {
        return global.katex.renderToString(String(latex), {
          throwOnError: false,
          displayMode: !!displayMode
        });
      } catch (e) {
        // 渲染失败则回退到手写渲染
      }
    }
    return renderLatex(latex);
  }

  // 行内 Markdown：先转义 HTML，再套加粗/斜体/行内代码/链接
  function renderInline(s) {
    var out = esc(s);
    // 行内代码 `code`
    out = out.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    // 加粗 **x** 或 __x__
    out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
    // 斜体 *x* 或 _x_
    out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    out = out.replace(/(^|[^_])_([^_\n]+)_(?!_)/g, '$1<em>$2</em>');
    // 链接 [text](url)（仅允许 http/https/mailto，防 javascript:）
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, txt, url) {
      if (!/^(https?:|mailto:)/i.test(url)) return txt;
      return '<a href="' + url + '" target="_blank" rel="noopener">' + txt + '</a>';
    });
    return out;
  }

  // 轻量 Markdown 渲染（纯前端手写，无外部依赖，安全：先转义再套语法）
  // 支持：标题 #~######、无序/有序列表、代码块 ```、段落、加粗、斜体、行内代码、链接、
  //       LaTeX 公式（\(...\)、$...$ 行内，$$...$$、\[...\] 块级）
  function renderMarkdown(text) {
    if (text === null || text === undefined) return '';
    var src = String(text);
    var tokens = [];

    // 提取块级公式 $$..$$ 与 \[..\]
    src = src.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g, function (m, a, b) {
      var body = (a !== undefined ? a : b);
      tokens.push('<div class="math-block">' + renderFormula(body, true) + '</div>');
      return '\u0000' + (tokens.length - 1) + '\u0000';
    });
    // 提取行内公式 \(..\) 与 $..$
    src = src.replace(/\\\(([^\n]*?)\\\)|\$([^\n$]+?)\$/g, function (m, a, b) {
      var body = (a !== undefined ? a : b);
      tokens.push('<span class="math">' + renderFormula(body, false) + '</span>');
      return '\u0000' + (tokens.length - 1) + '\u0000';
    });

    var lines = src.split(/\r?\n/);
    var html = [];
    var inCode = false;
    var codeBuf = [];
    var listType = null; // 'ul' | 'ol' | null
    var para = []; // 累积普通段落行

    function flushPara() {
      if (para.length) {
        html.push('<p>' + para.map(renderInline).join('<br>') + '</p>');
        para = [];
      }
    }
    function closeList() {
      if (listType) {
        html.push('</' + listType + '>');
        listType = null;
      }
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var t = line.trim();

      // 代码块
      if (t.slice(0, 3) === '```') {
        if (inCode) {
          html.push('<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>');
          codeBuf = [];
          inCode = false;
        } else {
          flushPara();
          closeList();
          inCode = true;
        }
        continue;
      }
      if (inCode) { codeBuf.push(line); continue; }

      // 空行
      if (t === '') { flushPara(); closeList(); continue; }

      // 标题
      var hMatch = t.match(/^(#{1,6})\s+(.*)$/);
      if (hMatch) {
        flushPara();
        closeList();
        var level = hMatch[1].length;
        html.push('<h' + level + '>' + renderInline(hMatch[2]) + '</h' + level + '>');
        continue;
      }

      // 无序列表
      var ulMatch = t.match(/^[-*+]\s+(.*)$/);
      if (ulMatch) {
        flushPara();
        if (listType !== 'ul') { closeList(); html.push('<ul>'); listType = 'ul'; }
        html.push('<li>' + renderInline(ulMatch[1]) + '</li>');
        continue;
      }

      // 有序列表
      var olMatch = t.match(/^\d+\.\s+(.*)$/);
      if (olMatch) {
        flushPara();
        if (listType !== 'ol') { closeList(); html.push('<ol>'); listType = 'ol'; }
        html.push('<li>' + renderInline(olMatch[1]) + '</li>');
        continue;
      }

      // 普通段落行
      closeList();
      para.push(line);
    }

    if (inCode && codeBuf.length) {
      html.push('<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>');
    }
    flushPara();
    closeList();

    // 把公式占位符替换回渲染后的 HTML
    return html.join('\n').replace(/\u0000(\d+)\u0000/g, function (m, i) {
      return tokens[parseInt(i, 10)];
    });
  }

  /* ---------- 导出 ---------- */
  global.navTo = navTo;
  global.reportWrong = reportWrong;
  global.getMistakes = getMistakes;
  global.setMistakes = setMistakes;
  global.addMistake = addMistake;
  global.getProgress = getProgress;
  global.setProgress = setProgress;
  global.esc = esc;
  global.normalize = normalize;
  global.renderMarkdown = renderMarkdown;

})(window);
