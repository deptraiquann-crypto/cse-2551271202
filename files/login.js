page((db, m) => {
  m.innerHTML = '<form><input name="email" type="email" required placeholder="Email"><input name="password" type="password" required placeholder="Mật khẩu"><button>Đăng nhập</button><p class="bad" role="alert"></p></form><p>Chưa có tài khoản? <a href="register.html">Đăng ký</a></p>';
  m.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.target));
    const u = db.users.find(x => x.active && x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || !await checkPassword(u, password)) return m.querySelector('.bad').textContent = 'Sai thông tin hoặc tài khoản bị khóa.';
    signIn(u);
  };
});
