page((db, m) => {
  const u = db.users.find(x => x.id === me()?.id);
  if (!u) return m.innerHTML = '<a href="login.html">Hãy đăng nhập</a>';
  if (u.role !== 'student') return m.textContent = `${u.name} (${u.email})`;
  const options = db.languages.map(l => `<option ${l.name === u.language ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
  m.innerHTML = `<p>Bạn muốn học ngôn ngữ nào? Có thể đổi lại sau.</p><select id="lang" aria-label="Ngôn ngữ">${options}</select><button id="ok">Lưu và vào học</button>`;
  $('#ok').onclick = () => { u.language = $('#lang').value; save(db); location.href = 'student-problem-list.html'; };
});
