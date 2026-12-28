const MONACO = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs';
const TEMPLATE = '#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n';
// [chế độ Monaco, tên file, mã khởi đầu]
const LANGS = {
  'C++': ['cpp', 'main.cpp', TEMPLATE],
  'C': ['c', 'main.c', '#include <stdio.h>\n\nint main() {\n    \n    return 0;\n}\n'],
  'Python': ['python', 'main.py', '# Viết mã Python ở đây\n'],
  'Java': ['java', 'Main.java', 'import java.util.*;\n\nclass Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        \n    }\n}\n'],
  'JavaScript': ['javascript', 'main.js', "const input = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/);\n"]
};
let compilers;
async function pickCompiler(lang) {
  if (lang === 'C++') return 'gcc-head';
  compilers ??= await (await fetch('https://wandbox.org/api/list.json')).json();
  const found = compilers.find(c => c.language === lang);
  if (!found) throw new Error('Wandbox không hỗ trợ ' + lang);
  return found.name;
}
// Biên dịch thật qua API công khai Wandbox (mã được gửi lên máy chủ bên thứ ba)
async function run(lang, code, stdin) {
  if (lang === 'Java') code = code.replace(/public\s+class/g, 'class');
  const compiler = await pickCompiler(lang);
  const res = await fetch('https://wandbox.org/api/compile.json', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compiler, code, stdin }), signal: AbortSignal.timeout(30000)
  });
  if (!res.ok) throw new Error('Máy chủ biên dịch trả lỗi ' + res.status);
  const r = await res.json();
  const err = r.signal || (r.status !== '0' ? r.compiler_error || r.program_error || 'Mã thoát ' + r.status : '');
  return { out: r.program_output || '', err };
}
page((db, m) => {
  const p = db.problems.find(x => x.id == new URLSearchParams(location.search).get('id'));
  const lang = db.users.find(x => x.id === me().id)?.language || 'C++';
  const [mode, file, template] = LANGS[lang] || LANGS['C++'];
  const key = `code-${me().id}-${lang}-${p ? p.id : 'free'}`;
  const tree = db.topics.map(t => `<details ${p?.topicId === t.id ? 'open' : ''}><summary>${t.id}. ${esc(t.name)}</summary>${db.problems
    .filter(x => x.topicId === t.id && !x.archived)
    .map(x => `<a class="${x.id === p?.id ? 'on' : ''}" href="?id=${x.id}">${esc(x.title)}</a>`).join('')}</details>`).join('');
  m.innerHTML = `<aside><a href="student-code-editor.html">Nháp tự do</a>${tree}</aside>
    <section><div class="bar"><b>${file}</b><button id="runBtn">▶ Chạy (Ctrl+Enter)</button>${p ? '<button id="send">Nộp bài</button>' : ''}</div>
    <p>${p ? esc(p.title + ': ' + p.statement) : 'Viết thử mã ' + esc(lang) + ' bất kỳ.'}</p><div id="editor"></div>
    <div class="term"><textarea id="stdin" placeholder="Input (stdin)"></textarea><pre id="out">Output</pre></div></section>`;
  require.config({ paths: { vs: MONACO } });
  require(['vs/editor/editor.main'], () => {
    const editor = monaco.editor.create($('#editor'), { value: localStorage.getItem(key) ?? template, language: mode, theme: 'vs-dark', automaticLayout: true, minimap: { enabled: false } });
    editor.onDidChangeModelContent(() => localStorage.setItem(key, editor.getValue()));
    const busy = async job => {
      const buttons = m.querySelectorAll('button');
      buttons.forEach(b => b.disabled = true);
      $('#out').textContent = 'Đang biên dịch…';
      try { await job(); } catch (e) { $('#out').textContent = 'Lỗi: ' + e.message; }
      buttons.forEach(b => b.disabled = false);
    };
    $('#runBtn').onclick = () => busy(async () => {
      const r = await run(lang, editor.getValue(), $('#stdin').value);
      $('#out').textContent = r.err ? r.out + '\n' + r.err : r.out || '(không có output)';
    });
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => $('#runBtn').click());
    if (p) $('#send').onclick = () => busy(async () => {
      const norm = s => s.trim().split(/\s+/).join(' '), results = [];
      for (const t of db.testCases.filter(t => t.problemId === p.id)) {
        const r = await run(lang, editor.getValue(), t.input);
        results.push({ testCaseId: t.id, actual: r.err || r.out, pass: !r.err && norm(r.out) === norm(t.expectedOutput) });
      }
      const id = Date.now(), now = new Date().toISOString(), stamp = { createdAt: now, updatedAt: now };
      const score = results.length ? Math.round(10 * results.filter(r => r.pass).length / results.length) : 0;
      db.submissions.push({ id, problemId: p.id, userId: me().id, code: editor.getValue(), language: lang, score, status: 'Chờ chấm', ...stamp });
      results.forEach((r, i) => db.submissionResults.push({ id: id + i, submissionId: id, ...r, ...stamp }));
      save(db);
      location.href = 'student-test-result.html?id=' + id;
    });
  });
});
