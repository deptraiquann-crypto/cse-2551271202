// Mô phỏng: đăng nhập và phân quyền ở frontend KHÔNG bảo mật thật.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const me = () => JSON.parse(localStorage.getItem('me'));
const save = db => localStorage.setItem('db', JSON.stringify(db));
async function getDB() {
  let db = JSON.parse(localStorage.getItem('db'));
  if (db?.version !== 3) {
    const res = await fetch('../db.json');
    if (!res.ok) throw new Error('Không tải được db.json');
    db = await res.json(); save(db);
  }
  return db;
}
const MENU = {"guest": [["visitor-problem-overview", "Tổng quan bài tập"], ["visitor-problem-statements", "Đề bài mẫu"], ["visitor-topic-feedback", "Góp ý chủ đề"], ["login", "Đăng nhập"], ["register", "Đăng ký"]], "student": [["student-code-editor", "Sandbox"], ["profile", "Đổi ngôn ngữ"], ["student-problem-list", "Danh sách bài tập"], ["student-test-result", "Kết quả test"], ["student-dashboard", "Bảng điều khiển SV"], ["student-code-explain", "Giải thích code"], ["student-program-quiz", "Trắc nghiệm"], ["chat", "Trò chuyện"]], "teacher": [["teacher-dashboard", "Bảng điều khiển GV"], ["teacher-problem-manage", "Quản lý bài tập"], ["teacher-test-case-build", "Cấu hình bộ test"], ["teacher-grading", "Chấm bài"], ["teacher-analysis", "Phân tích năng lực"], ["teacher-classes", "Quản lý lớp"], ["chat", "Trò chuyện"]], "admin": [["admin-dashboard", "Bảng điều khiển QT"], ["admin-user-management", "Quản lý người dùng"], ["admin-problem-config", "Cấu hình hệ thống"]]};
const HOME = { student: 'student-problem-list', teacher: 'teacher-grading', admin: 'admin-dashboard' };
// PBKDF2 có muối. Vẫn là mô phỏng: hash nằm trong repo public nên mật khẩu yếu vẫn dò được.
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hashPassword(password, salt = hex(crypto.getRandomValues(new Uint8Array(16)))) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 600000, hash: 'SHA-256' }, key, 256);
  return salt + ':' + hex(bits);
}
const checkPassword = async (u, password) => u.passwordHash
  ? await hashPassword(password, u.passwordHash.split(':')[0]) === u.passwordHash : u.password === password;
function signIn(u) {
  localStorage.setItem('me', JSON.stringify({ id: u.id, name: u.name, role: u.role }));
  location.href = u.role === 'student' && !u.language ? 'profile.html' : HOME[u.role] + '.html';
}
async function page(render) {
  const u = me(), role = u ? u.role : 'guest';
  const need = location.pathname.split('/').pop().split('-')[0];
  if (['student', 'teacher', 'admin'].includes(need) && need !== role) return location.replace('403.html');
  $('nav').innerHTML = MENU[role].map(([f, n]) => `<a href="${f}.html">${n}</a>`).join('') + (u ? '<button id="out">Đăng xuất</button>' : '');
  if (u) $('#out').onclick = () => { localStorage.removeItem('me'); location.href = 'login.html'; };
  const main = $('main');
  main.textContent = 'Đang tải…';
  try { await render(await getDB(), main); }
  catch (e) { main.innerHTML = `<p class="bad">Lỗi: ${esc(e.message)}</p>`; }
}
