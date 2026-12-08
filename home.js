// ===================================================
// KONFIGURASI SUPABASE CLIENT (home.js)
// ===================================================
const SUPABASE_URL = 'https://onksllmofvbdeqgevdkc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_I3BMQoy2r_ZlppYd2AAO1A_8nsRyLhK'; 
const _supabase = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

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
        <button type="button" class="toast-close" aria-label="Tutup">&times;</button>
    `;

    toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(20px)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

document.addEventListener("DOMContentLoaded", async () => {
    // 1. Sinkronisasi Sesi Google Login dari Supabase
    if (_supabase) {
        try {
            const { data: { session } } = await _supabase.auth.getSession();
            if (session && session.user) {
                const gUser = session.user;
                const displayName = gUser.user_metadata?.full_name || gUser.email.split('@')[0];
                localStorage.setItem("hpets_user", JSON.stringify({
                    username: gUser.email,
                    fullName: displayName,
                    phone: "-",
                    role: "customer",
                    roleTitle: "Pelanggan (Google)",
                    supabaseId: gUser.id,
                    loggedIn: true
                }));
            }
        } catch (err) {
            console.warn("Supabase session check:", err.message);
        }
    }

    // 2. Update Status Login di Navbar (#authActionContainer)
    const userSession = JSON.parse(localStorage.getItem("hpets_user") || "null");
    const authActionContainer = document.getElementById("authActionContainer");

    if (userSession && userSession.loggedIn && authActionContainer) {
        const firstName = (userSession.fullName || userSession.username || "Member").split(" ")[0];
        authActionContainer.innerHTML = `
            <div class="user-status-pill">
                <a href="dashboard.html" style="text-decoration:none; color:inherit;">🐾 Dashboard (${firstName})</a>
                <a href="#" id="homeLogoutBtn" class="logout-link">Keluar</a>
            </div>
        `;
        document.getElementById("homeLogoutBtn")?.addEventListener("click", async (e) => {
            e.preventDefault();
            if (_supabase) await _supabase.auth.signOut();
            localStorage.removeItem("hpets_user");
            window.location.reload();
        });
    }

    // 3. Mobile Menu Drawer
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.querySelector(".nav-links");
    const mobileNavBackdrop = document.getElementById("mobileNavBackdrop");

    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener("click", () => {
            navLinks.classList.toggle("mobile-open");
            mobileNavBackdrop?.classList.toggle("active");
        });
        mobileNavBackdrop?.addEventListener("click", () => {
            navLinks.classList.remove("mobile-open");
            mobileNavBackdrop.classList.remove("active");
        });
    }

    // 4. State Form Reservasi Interaktif (Sesuai ID di index.html)
    const state = {
        petType: "Kucing 🐱",
        petSize: "Sedang (5 - 15 kg)",
        sizeDiff: 0,
        packageName: "Full Grooming & Styling",
        packagePrice: 130000,
        addons: [],
        timeSlot: "Pagi (09:00 - 11:30)"
    };

    const resDateInput = document.getElementById("resDate");
    if (resDateInput) {
        const today = new Date().toISOString().split("T")[0];
        resDateInput.min = today;
        resDateInput.value = today;
    }

    function formatRupiah(num) {
        return "Rp " + (Number(num) || 0).toLocaleString("id-ID");
    }

    function updateSummary() {
        const addonsTotal = state.addons.reduce((sum, a) => sum + a.price, 0);
        const total = Math.max(0, state.packagePrice + state.sizeDiff + addonsTotal);

        const elType = document.getElementById("sumPetType");
        const elSize = document.getElementById("sumPetSize");
        const elPkg = document.getElementById("sumPackage");
        const elAddons = document.getElementById("sumAddons");
        const elDateTime = document.getElementById("sumDateTime");
        const elTotal = document.getElementById("sumTotalPrice");

        if (elType) elType.textContent = state.petType;
        if (elSize) elSize.textContent = state.petSize;
        if (elPkg) elPkg.textContent = state.packageName;
        if (elAddons) {
            elAddons.textContent = state.addons.length > 0
                ? state.addons.map(a => a.name).join(", ")
                : "Tidak ada";
        }
        if (elDateTime) {
            const d = resDateInput?.value || "-";
            elDateTime.textContent = `${d} • ${state.timeSlot.split(" ")[0]}`;
        }
        if (elTotal) elTotal.textContent = formatRupiah(total);

        return total;
    }

    // Pilih Kategori Hewan
    document.querySelectorAll(".pet-type-card").forEach(card => {
        card.addEventListener("click", () => {
            document.querySelectorAll(".pet-type-card").forEach(c => c.classList.remove("selected"));
            card.classList.add("selected");
            state.petType = card.dataset.type || "Kucing 🐱";
            updateSummary();
        });
    });

    // Pilih Ukuran Hewan
    document.querySelectorAll(".pet-size-card").forEach(card => {
        card.addEventListener("click", () => {
            document.querySelectorAll(".pet-size-card").forEach(c => c.classList.remove("selected"));
            card.classList.add("selected");
            state.petSize = card.dataset.size || "Sedang (5 - 15 kg)";
            state.sizeDiff = parseInt(card.dataset.diff || "0", 10);
            updateSummary();
        });
    });

    // Pilih Paket Layanan
    document.querySelectorAll(".pkg-choice-card").forEach(card => {
        card.addEventListener("click", () => {
            document.querySelectorAll(".pkg-choice-card").forEach(c => c.classList.remove("selected"));
            card.classList.add("selected");
            state.packageName = card.dataset.pkg || "Full Grooming & Styling";
            state.packagePrice = parseInt(card.dataset.price || "130000", 10);
            updateSummary();
        });
    });

    // Tombol "Pilih Paket Ini" di Section Layanan
    document.querySelectorAll(".btn-select-service").forEach(btn => {
        btn.addEventListener("click", () => {
            const pkg = btn.dataset.pkg;
            const price = parseInt(btn.dataset.price || "130000", 10);
            state.packageName = pkg;
            state.packagePrice = price;

            document.querySelectorAll(".pkg-choice-card").forEach(c => {
                c.classList.toggle("selected", c.dataset.pkg === pkg);
            });
            updateSummary();
            document.getElementById("reservasi")?.scrollIntoView({ behavior: "smooth" });
            showToast(`Paket "${pkg}" dipilih!`, "info");
        });
    });

    // Checkbox Add-ons
    document.querySelectorAll(".addon-checkbox").forEach(chk => {
        chk.addEventListener("change", () => {
            const card = chk.closest(".addon-card");
            card?.classList.toggle("selected", chk.checked);
            const name = chk.dataset.name;
            const price = parseInt(chk.dataset.price || "0", 10);

            if (chk.checked) {
                state.addons.push({ name, price });
            } else {
                state.addons = state.addons.filter(a => a.name !== name);
            }
            updateSummary();
        });
    });

    // Pilih Sesi Waktu
    document.querySelectorAll(".time-slot-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".time-slot-btn").forEach(b => b.classList.remove("selected"));
            btn.classList.add("selected");
            state.timeSlot = btn.dataset.slot || "Pagi (09:00 - 11:30)";
            updateSummary();
        });
    });

    resDateInput?.addEventListener("change", () => {
        updateSummary();
        checkSlotAvailability();
    });

    // Cek Kuota Slot
    async function checkSlotAvailability() {
        const badges = ["slotBadgePagi", "slotBadgeSiang", "slotBadgeSore"];
        badges.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = "Tersedia";
        });
    }

    // Auto-fill nama jika sudah login
    if (userSession && userSession.loggedIn) {
        const ownerInput = document.getElementById("ownerName");
        if (ownerInput && userSession.fullName) ownerInput.value = userSession.fullName;
    }

    // 5. Submit Form Reservasi & Tampilkan Modal Konfirmasi
    const reservationForm = document.getElementById("reservationForm");
    const bookingSuccessModal = document.getElementById("bookingSuccessModal");
    const modalCloseBtn = document.getElementById("modalCloseBtn");

    if (reservationForm) {
        reservationForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const ownerName = document.getElementById("ownerName").value.trim();
            const phone = document.getElementById("ownerPhone").value.trim();
            const petName = document.getElementById("petName").value.trim();
            const petBreed = document.getElementById("petBreed").value.trim() || state.petType;
            const date = resDateInput.value;
            const notes = document.getElementById("petNotes").value.trim() || "-";
            const total = updateSummary();
            const code = "HPETS-" + Math.floor(1000 + Math.random() * 9000);

            const bookingData = {
                code,
                customerUsername: userSession?.username || "guest",
                ownerName,
                phone,
                petName,
                petType: state.petType,
                petBreed,
                petSize: state.petSize,
                packageName: state.packageName,
                addons: state.addons,
                timeSlot: state.timeSlot,
                date,
                notes,
                status: "pending",
                total,
                createdAt: new Date().toISOString()
            };

            try {
                await fetch("/api/bookings", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(bookingData)
                });
            } catch (err) {
                console.warn("API lokal offline, menyimpan di localStorage.");
            }

            const existing = JSON.parse(localStorage.getItem("hpets_bookings") || "[]");
            existing.unshift(bookingData);
            localStorage.setItem("hpets_bookings", JSON.stringify(existing));

            // Isi Modal Sukses
            document.getElementById("receiptCode").textContent = code;
            document.getElementById("receiptPet").textContent = `${petName} (${state.petType})`;
            document.getElementById("receiptService").textContent = state.packageName;
            document.getElementById("receiptDate").textContent = `${date} • ${state.timeSlot}`;
            document.getElementById("receiptTotal").textContent = formatRupiah(total);

            const waMsg = encodeURIComponent(
                `Halo H'pets! 🐾 Saya baru saja membuat reservasi:\n• Kode: *${code}*\n• Pemilik: ${ownerName}\n• Anabul: ${petName} (${state.petType})\n• Paket: ${state.packageName}\n• Jadwal: ${date} (${state.timeSlot})\n• Estimasi: ${formatRupiah(total)}`
            );
            document.getElementById("modalWaBtn").href = `https://wa.me/6281234567890?text=${waMsg}`;

            bookingSuccessModal?.classList.add("active");
            reservationForm.reset();
            if (resDateInput) resDateInput.value = new Date().toISOString().split("T")[0];
            renderTickets();
        });
    }

    modalCloseBtn?.addEventListener("click", () => {
        bookingSuccessModal?.classList.remove("active");
        document.getElementById("riwayat")?.scrollIntoView({ behavior: "smooth" });
    });

    // 6. Render Daftar Tiket Reservasi Aktif Saya (#activeBookingsList)
    function renderTickets() {
        const listEl = document.getElementById("activeBookingsList");
        if (!listEl) return;

        const bookings = JSON.parse(localStorage.getItem("hpets_bookings") || "[]");
        if (bookings.length === 0) {
            listEl.innerHTML = `<div class="empty-tickets-msg">Belum ada tiket reservasi aktif di perangkat ini. Buat reservasi pertamamu di atas! 🐾</div>`;
            return;
        }

        listEl.innerHTML = bookings.map(b => `
            <div class="ticket-card">
                <div class="ticket-top">
                    <span class="ticket-code">${b.code}</span>
                    <span class="ticket-status ${b.status || 'pending'}">⏳ Menunggu Konfirmasi</span>
                </div>
                <div class="ticket-body">
                    <div class="ticket-row"><span class="k">Anabul:</span><span class="v">${b.petName} (${b.petType})</span></div>
                    <div class="ticket-row"><span class="k">Paket:</span><span class="v">${b.packageName}</span></div>
                    <div class="ticket-row"><span class="k">Jadwal:</span><span class="v">${b.date} • ${b.timeSlot}</span></div>
                    <div class="ticket-row"><span class="k">Total:</span><span class="v" style="color:var(--primary);">${formatRupiah(b.total)}</span></div>
                </div>
                <div class="ticket-actions">
                    <a href="dashboard.html" class="btn-ticket-wa">📍 Pantau di Dashboard</a>
                </div>
            </div>
        `).join("");
    }

    updateSummary();
    checkSlotAvailability();
    renderTickets();
});