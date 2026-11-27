# AIGC 数学闯关 · 八年级上册

一个纯前端、游戏化、知识闯关式的数学学习网站。面向 Windows + Microsoft Edge，双击即可运行，无任何构建工具、服务器或网络 CDN 依赖（仅 DeepSeek API 例外）。

## 一、如何运行

1. 直接双击 `index.html`，用 **Microsoft Edge** 打开即可。
2. 无需安装 Node、无需启动本地服务器，全程 `file://` 协议运行。

## 二、题库维护

所有题库均位于 `questions/*.js`，以 `<script>` 注入方式加载（不是 fetch，见下方「技术说明」）。

### 题库格式

每份题库是一个 `String.raw` 模板字符串，挂在 `window.QUESTION_BANK` 下：

```js
window.QUESTION_BANK = window.QUESTION_BANK || {};
window.QUESTION_BANK["level1"] = String.raw`
# 题型：choice=选择题，fill=填空题
# 格式：题型|题干|选项A;选项B;选项C;选项D|正确答案|解析
# 填空题：题型|题干|(留空)|正确答案|解析

choice|下列各数中，是无理数的是？|3.14;√2;22/7;0.1010010001|B|√2 是无限不循环小数
fill|计算：(-2)³ = ____|(留空)|-8|负数的奇次幂为负
`;
```

规则：

- 每题一行，`|` 分隔 5 个字段：`题型|题干|选项|答案|解析`。
- `#` 开头为注释行，空行忽略。
- 选择题选项用 `;` 分隔，答案填选项字母 `A/B/C/D`。
- 填空题第 3 字段写 `(留空)`，答案填实际答案字符串。
- **加题只需在对应模板字符串里追加一行即可。**
- 用 `String.raw` 包裹，避免 `\n`、反斜杠、数学符号被转义。

### 键名约定

| 键名 | 用途 |
| --- | --- |
| `level1` / `level2` / `level3` | 知识闯关三关 |
| `quiz` | 趣味问答抽题池 |
| `timed` | 计时挑战题池 |

### 新增关卡

1. 在 `questions/` 下新建 `level4.js`（复制 `level1.js` 改内容与键名）。
2. 在 `pages/level.html` 的 `LEVELS` 数组中加一项：

```js
var LEVELS = [
  { id: 'level1', title: '第1关 · 实数' },
  { id: 'level2', title: '第2关 · 一次函数' },
  { id: 'level3', title: '第3关 · 全等三角形' },
  { id: 'level4', title: '第4关 · 你的新关卡' }   // ← 新增
];
```

关卡名 `id` 与题库键名保持一致即可。

## 三、巩固资料

- 替换 `assets/consolidate.pdf` 为你的真实 PDF。
- 修改 `assets/consolidate.js` 中的 `title` / `desc` 字段即可更新展示文案：

```js
window.CONSOLIDATE = {
  title: "8 年级上册数学 · 知识巩固",
  file: "assets/consolidate.pdf",
  desc: "点击在新标签打开 PDF 巩固资料"
};
```

## 四、修改 API Key

- 位置：`js/config.js` 中的 `DEEPSEEK_API_KEY`。
- **⚠️ 活动结束后务必删除该 Key！** 这是全站唯一存放密钥的地方，其余文件一律不得硬编码 Key。

```js
window.APP_CONFIG = {
  DEEPSEEK_API_KEY: "sk-此处替换",   // ← 改成你的 Key
  DEEPSEEK_API_URL: "https://api.deepseek.com/chat/completions",
  DEEPSEEK_MODEL: "deepseek-chat",
  BRAND_COLOR: "#4A90D9"
};
```

## 五、目录结构

```
project/
├── index.html              # 父页面：标题栏导航 + iframe 内容区
├── css/
│   └── common.css          # 全局样式（变量、按钮、卡片、进度条等）
├── js/
│   ├── config.js           # API Key、全局配置（活动后删 Key）
│   ├── question-loader.js  # 题库解析器 getBank(id)
│   └── common.js           # postMessage、localStorage、工具函数
├── pages/
│   ├── home.html           # 首页
│   ├── level.html          # 知识闯关
│   ├── quiz.html           # 趣味问答
│   ├── timed.html          # 计时挑战
│   ├── ai-teacher.html     # AI 老师（DeepSeek）
│   ├── mistakes.html       # 错题本
│   └── tools.html          # 实用工具（单位转换 + 计算器）
├── questions/
│   ├── level1.js / level2.js / level3.js   # 闯关题库
│   ├── quiz.js                             # 问答题库
│   └── timed.js                            # 计时题库
├── assets/
│   ├── consolidate.pdf     # 巩固资料（自行放入）
│   └── consolidate.js      # 巩固资料索引
└── README.md
```

## 六、技术说明（file:// 下已规避的坑）

- **本地数据不用 fetch/XHR**：`file://` 协议下浏览器会拦截 `fetch`/XHR 读取本地文件。因此题库、巩固资料索引全部改用 `.js` 文件经 `<script>` 注入（`window.QUESTION_BANK`、`window.CONSOLIDATE`），严禁 `fetch` 读本地 txt/json。
- **唯一网络请求例外**：AI 老师页面调用 DeepSeek API（跨域 HTTPS，浏览器允许）。
- **父子通信**：统一 `postMessage`，消息体 `{type, payload}`；`navigate` 切页、`wrongAnswer` 上报错题。
- **本地存储**：错题本存 `localStorage['math_mistakes']`，闯关进度存 `localStorage['math_level_progress']`，父页面与子页面读写同一键。
- **无外部依赖**：字体用系统字体（微软雅黑），样式、脚本全部本地自包含。
