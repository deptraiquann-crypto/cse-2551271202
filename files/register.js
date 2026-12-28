// Chỉ sinh viên tự đăng ký. Giảng viên gửi yêu cầu, quản trị viên xác nhận.
page((db, m) => {
  m.innerHTML = `<h2>Sinh viên đăng ký</h2><form id="sv"><input name="name" required placeholder="Họ tên"><input name="email" type="email" required placeholder="Email">
    <input name="password" type="password" required minlength="6" placeholder="Mật khẩu (từ 6 ký tự)"><input name="confirm" type="password" required placeholder="Nhập lại mật khẩu"><button>Đăng ký</button><p class="bad" role="alert"></p></form>
    <details class="card"><summary>Tôi là giảng viên, muốn mở lớp</summary><form id="gv"><input name="gmail" type="email" required pattern=".+@gmail\\.com" title="Địa chỉ @gmail.com" placeholder="Gmail của bạn"><button>Yêu cầu mở lớp</button></form><p id="sent"></p></details>`;
  $('#sv').onsubmit = async e => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    const name = form.name.trim(), email = form.email.trim().toLowerCase();
    const fail = text => $('#sv .bad').textContent = text;
    if (!name) return fail('Hãy nhập họ tên.');
    if (form.password !== form.confirm) return fail('Mật khẩu nhập lại không khớp.');
    const passwordHash = await hashPassword(form.password);
    if (db.users.some(u => u.email.toLowerCase() === email)) return fail('Email đã được dùng.');
    const now = new Date().toISOString();
    const user = { id: Date.now(), name, email, passwordHash, role: 'student', active: true, createdAt: now, updatedAt: now };
    db.users.push(user);
    save(db);
    signIn(user);
  };
  $('#gv').onsubmit = e => {
    e.preventDefault();
    const gmail = new FormData(e.target).get('gmail').trim();
    const admins = db.users.filter(u => u.role === 'admin').map(u => u.email).join(',');
    const link = `https://mail.google.com/mail/?view=cm&fs=1&to=${admins}&su=${encodeURIComponent('Yêu cầu mở lớp')}&body=${encodeURIComponent('Gmail giảng viên: ' + gmail)}`;
    $('#sent').innerHTML = `<a href="${link}" target="_blank" rel="noopener">Bấm vào đây rồi nhấn Gửi trong Gmail</a>. Nhóm quản trị sẽ gửi xác nhận mở lớp tới ${esc(gmail)}.`;
  };
});
