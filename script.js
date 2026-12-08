/* ===================================================
   H'PETS - MULTI-ROLE RBAC LOGIN & REGISTER LOGIC + SUPABASE GOOGLE AUTH
   Roles:
   1. Customer (Penerima Layanan): user / 12345 (atau Login Google)
   2. Groomer (Dokter & Groomer): groomer / 12345
   3. Admin (Super Admin Toko): admin / 12345
   =================================================== */

// Konfigurasi Supabase Auth
const SUPABASE_URL = 'https://onksllmofvbdeqgevdkc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_I3BMQoy2r_ZlppYd2AAO1A_8nsRyLhK';
const _supabase = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

// Fungsi Login dengan Google (Supabase OAuth)
async function loginGoogle() {
    if (!_supabase) {
        showToast("SDK Supabase belum termuat!", "error");
        return;
    }
    const { error } = await _supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: window.location.origin + '/dashboard.html'
        }
    });
    if (error) {
        showToast("Gagal login Google: " + error.message, "error");
    }
}

// Toast notification helper
function showToast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;
    const icon = type === 'error' ? '✕' : (type === 'info' ? 'ℹ' : '✓');

    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <div class="toast-msg">${message}</div>
        <button type="button" class="toast-close">&times;</button>
    `;

    toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

document.addEventListener("DOMContentLoaded", () => {
    let currentRole = "customer"; // default role

    // DOM Elements
    const roleTabCustomer = document.getElementById("roleTabCustomer");
    const roleTabGroomer = document.getElementById("roleTabGroomer");
    const roleTabAdmin = document.getElementById("roleTabAdmin");
    const roleDescBanner = document.getElementById("roleDescBanner");
    const usernameLabel = document.getElementById("usernameLabel");
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const loginForm = document.getElementById("loginForm");
    const message = document.getElementById("message");
    const registerSection = document.getElementById("registerSection");

    // Demo Chips
    const demoCustomerBtn = document.getElementById("demoCustomerBtn");
    const demoGroomerBtn = document.getElementById("demoGroomerBtn");
    const demoAdminBtn = document.getElementById("demoAdminBtn");

    // Modal Registrasi
    const registerModal = document.getElementById("registerModal");
    const openRegisterBtn = document.getElementById("openRegisterBtn");
    const closeRegisterBtn = document.getElementById("closeRegisterBtn");
    const registerForm = document.getElementById("registerForm");
    const regMessage = document.getElementById("regMessage");

    // Function to switch active role UI
    function setRole(role) {
        currentRole = role;

        [roleTabCustomer, roleTabGroomer, roleTabAdmin].forEach(tab => {
            if (tab) tab.classList.remove("active");
        });

        if (role === "customer") {
            roleTabCustomer?.classList.add("active");
            roleDescBanner.className = "role-desc-banner";
            roleDescBanner.innerHTML = `<span>👤</span><span id="roleDescText"><strong>POV Penerima Layanan (Pelanggan):</strong> Booking jadwal, pantau live pengerjaan anabul, & riwayat medis.</span>`;
            usernameLabel.textContent = "Username Pelanggan";
            usernameInput.placeholder = "Masukkan username (contoh: user)";
            if (registerSection) registerSection.style.display = "block";
        } else if (role === "groomer") {
            roleTabGroomer?.classList.add("active");
            roleDescBanner.className = "role-desc-banner groomer";
            roleDescBanner.innerHTML = `<span>👩‍⚕️</span><span id="roleDescText"><strong>POV Dokter Hewan & Groomer:</strong> Kendalikan live stepper perawatan & isi catatan medis pasien.</span>`;
            usernameLabel.textContent = "Username Dokter / Groomer";
            usernameInput.placeholder = "Masukkan username (contoh: groomer)";
            if (registerSection) registerSection.style.display = "none";
        } else if (role === "admin") {
            roleTabAdmin?.classList.add("active");
            roleDescBanner.className = "role-desc-banner admin";
            roleDescBanner.innerHTML = `<span>👑</span><span id="roleDescText"><strong>POV Super Admin Toko:</strong> Pantau analitik pendapatan, kelola jadwal reservasi & seluruh transaksi.</span>`;
            usernameLabel.textContent = "Username Super Admin";
            usernameInput.placeholder = "Masukkan username (contoh: admin)";
            if (registerSection) registerSection.style.display = "none";
        }
    }

    roleTabCustomer?.addEventListener("click", () => setRole("customer"));
    roleTabGroomer?.addEventListener("click", () => setRole("groomer"));
    roleTabAdmin?.addEventListener("click", () => setRole("admin"));

    // Demo Quick Fill & Auto Submit
    demoCustomerBtn?.addEventListener("click", () => {
        setRole("customer");
        usernameInput.value = "user";
        passwordInput.value = "12345";
        loginForm.dispatchEvent(new Event("submit"));
    });

    demoGroomerBtn?.addEventListener("click", () => {
        setRole("groomer");
        usernameInput.value = "groomer";
        passwordInput.value = "12345";
        loginForm.dispatchEvent(new Event("submit"));
    });

    demoAdminBtn?.addEventListener("click", () => {
        setRole("admin");
        usernameInput.value = "admin";
        passwordInput.value = "12345";
        loginForm.dispatchEvent(new Event("submit"));
    });

    // Submit Login Form
    loginForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = usernameInput.value.trim();
        const password = passwordInput.value.trim();

        message.textContent = "Memeriksa kredensial...";
        message.style.color = "#2c7a70";

        // 1. Cek ke Backend API lokal (jika server.js aktif)
        try {
            const res = await fetch("/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password, role: currentRole })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                localStorage.setItem("hpets_user", JSON.stringify({
                    ...data.user,
                    loggedIn: true
                }));
                message.textContent = "Login berhasil! Mengalihkan...";
                message.style.color = "#10b981";
                setTimeout(() => { window.location.href = "dashboard.html"; }, 600);
                return;
            }
        } catch (err) {
            console.warn("Server lokal tidak berjalan, memakai fallback autentikasi lokal.");
        }

        // 2. Fallback Akun Demo & Registrasi Lokal
        const demoAccounts = {
            user: { username: "user", fullName: "Siti Rahma", phone: "081234567890", role: "customer", roleTitle: "Pelanggan Terdaftar" },
            groomer: { username: "groomer", fullName: "drh. Sarah & Tim", phone: "081234567891", role: "groomer", roleTitle: "Dokter Hewan & Groomer" },
            admin: { username: "admin", fullName: "Budi Santoso (Admin)", phone: "081234567892", role: "admin", roleTitle: "Super Admin Toko" }
        };

        const registeredUsers = JSON.parse(localStorage.getItem("hpets_registered_users") || "{}");

        if (demoAccounts[username] && password === "12345") {
            const acc = demoAccounts[username];
            localStorage.setItem("hpets_user", JSON.stringify({ ...acc, loggedIn: true }));
            message.textContent = `Selamat datang, ${acc.fullName}! Mengalihkan...`;
            message.style.color = "#10b981";
            setTimeout(() => { window.location.href = "dashboard.html"; }, 600);
        } else if (registeredUsers[username] && registeredUsers[username].password === password) {
            const acc = registeredUsers[username];
            localStorage.setItem("hpets_user", JSON.stringify({ ...acc, loggedIn: true }));
            message.textContent = `Selamat datang kembali, ${acc.fullName}!`;
            message.style.color = "#10b981";
            setTimeout(() => { window.location.href = "dashboard.html"; }, 600);
        } else {
            message.textContent = "Username atau password salah! Gunakan akun demo atau Login Google.";
            message.style.color = "#ef4444";
            showToast("Username atau password salah!", "error");
        }
    });

    // Modal Registrasi Pelanggan Baru
    openRegisterBtn?.addEventListener("click", (e) => {
        e.preventDefault();
        registerModal?.classList.add("active");
    });

    closeRegisterBtn?.addEventListener("click", () => {
        registerModal?.classList.remove("active");
    });

    registerModal?.addEventListener("click", (e) => {
        if (e.target === registerModal) registerModal.classList.remove("active");
    });

    registerForm?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fullName = document.getElementById("regFullName").value.trim();
        const username = document.getElementById("regUsername").value.trim();
        const phone = document.getElementById("regPhone").value.trim();
        const petName = document.getElementById("regPetName").value.trim();
        const password = document.getElementById("regPassword").value.trim();

        if (password.length < 5) {
            regMessage.textContent = "Password minimal 5 karakter!";
            regMessage.style.color = "#ef4444";
            return;
        }

        const newUser = {
            username,
            fullName,
            phone,
            petName,
            password,
            role: "customer",
            roleTitle: "Pelanggan Terdaftar"
        };

        try {
            await fetch("/api/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newUser)
            });
        } catch (err) {
            console.warn("Registrasi disimpan secara lokal.");
        }

        const registeredUsers = JSON.parse(localStorage.getItem("hpets_registered_users") || "{}");
        registeredUsers[username] = newUser;
        localStorage.setItem("hpets_registered_users", JSON.stringify(registeredUsers));

        localStorage.setItem("hpets_user", JSON.stringify({ ...newUser, loggedIn: true }));
        regMessage.textContent = "Pendaftaran berhasil! Mengalihkan ke dashboard...";
        regMessage.style.color = "#10b981";
        showToast(`Akun ${fullName} berhasil dibuat!`, "success");

        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 700);
    });
});