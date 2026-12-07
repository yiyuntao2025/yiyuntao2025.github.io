/* ============================================================
 * question-loader.js —— 题库解析器
 * 读取 window.QUESTION_BANK（由 questions/*.js 注入的 String.raw 字符串），
 * 解析为题目对象数组，供各答题页调用 getBank(id) 获取。
 *
 * 题库格式：
 *   # 注释行 / 空行忽略
 *   choice：题型|题干|选项A;选项B;选项C;选项D|正确答案|解析
 *   fill  ：题型|题干|(留空)|正确答案|解析
 *   match ：题型|题干|左侧项1;左侧项2;左侧项3|右侧项1;右侧项2;右侧项3|左序-右序;...|解析
 *           （match 的右项在解析时随机打乱，配对下标随打乱重新映射）
 * ============================================================ */

(function (global) {
  'use strict';

  // 已解析缓存，避免重复解析
  var cache = {};

  // 按 ; 切分并去除空项
  function splitList(raw) {
    return String(raw).split(';')
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s !== ''; });
  }

  // 解析 match 型题目
  function parseMatch(parts) {
    var stem = (parts[1] || '').trim();
    var left = splitList(parts[2] || '');
    var rightOrig = splitList(parts[3] || '');
    var pairsRaw = splitList(parts[4] || '');
    var explanation = (parts[5] || '').trim();

    // 解析原始配对（基于未打乱的 right 下标）
    var origPairs = [];
    for (var i = 0; i < pairsRaw.length; i++) {
      var seg = pairsRaw[i].split('-');
      if (seg.length >= 2) {
        origPairs.push({
          l: parseInt(seg[0], 10),
          r: parseInt(seg[1], 10)
        });
      }
    }

    // 打乱 right，并记录 oldIndex -> newIndex 的映射
    var rightWithIdx = rightOrig.map(function (v, idx) { return { v: v, idx: idx }; });
    for (var k = rightWithIdx.length - 1; k > 0; k--) {
      var j = Math.floor(Math.random() * (k + 1));
      var t = rightWithIdx[k]; rightWithIdx[k] = rightWithIdx[j]; rightWithIdx[j] = t;
    }
    var right = rightWithIdx.map(function (o) { return o.v; });
    var oldToNew = {};
    for (var m = 0; m < rightWithIdx.length; m++) {
      oldToNew[rightWithIdx[m].idx] = m;
    }

    // 把 pairs 的 r 重新映射到打乱后的下标
    var pairs = origPairs.map(function (p) {
      return { l: p.l, r: oldToNew[p.r] };
    });

    return {
      type: 'match',
      stem: stem,
      left: left,
      right: right,
      pairs: pairs,
      explanation: explanation
    };
  }

  // 解析单份题库原始字符串
  function parseRaw(raw) {
    if (!raw) return [];
    var lines = String(raw).split(/\r?\n/);
    var list = [];

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      // 跳过空行与注释行
      if (!line || line.charAt(0) === '#') continue;

      var parts = line.split('|');
      if (parts.length < 5) continue;

      var type = parts[0].trim();

      if (type === 'match') {
        list.push(parseMatch(parts));
        continue;
      }

      // choice / fill（及其它旧题型）保持兼容
      var question = parts[1].trim();
      var optionsRaw = parts[2].trim();
      var answer = parts[3].trim();
      var analysis = parts[4].trim();

      var options = [];
      if (type === 'choice') {
        options = splitList(optionsRaw);
      }

      list.push({
        type: type,
        question: question,
        options: options,
        answer: answer,
        analysis: analysis
      });
    }
    return list;
  }

  // 获取指定 id 的题库（如 'level1'）
  function getBank(id) {
    if (cache[id]) return cache[id];
    var bank = global.QUESTION_BANK || {};
    var list = parseRaw(bank[id]);
    cache[id] = list;
    return list;
  }

  // 校验 match 题的用户配对是否正确。
  // 按「内容」比对而非下标：右侧若存在相同文本的项，用户交换它们也判定为正确。
  function checkMatch(q, userPairs) {
    if (!q || !userPairs) return false;
    if (userPairs.length !== q.pairs.length) return false;

    // 每个左项对应的正确右侧「内容」
    var correctValue = {};
    for (var i = 0; i < q.pairs.length; i++) {
      correctValue[q.pairs[i].l] = q.right[q.pairs[i].r];
    }

    // 检查每个用户配对：左项配到的右侧内容是否等于正确内容
    for (var j = 0; j < userPairs.length; j++) {
      var u = userPairs[j];
      if (correctValue[u.l] === undefined) return false; // 未知左项
      if (q.right[u.r] !== correctValue[u.l]) return false;
    }
    return true;
  }

  global.getBank = getBank;
  global.checkMatch = checkMatch;

})(window);
