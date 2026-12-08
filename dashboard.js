/* ===================================================
   H'PETS - MULTI-ROLE DASHBOARD (SUPABASE INTEGRATED)
   =================================================== */

document.addEventListener("DOMContentLoaded", async () => {
    // Pastikan supabaseClient dari supabase-config.js tersedia
    if (typeof supabaseClient === "undefined") {
        alert("Error: File supabase-config.js belum dimuat di dashboard.html!");
        return;
    }

    // ---------------------------------------------------
    // 1. Cek Sesi Login Google / Supabase Auth
    // ---------------------------------------------------
    let currentUser = null;
    let userProfile = {
        id: null,
        full_name: "Tamu H'pets",
        email: "",
        phone: "081234567890",
        role: "customer"
    };

    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session && session.user) {
        currentUser = session.user;
        const { data: profileData } = await supabaseClient
            .from("profiles")
            .select("*")
            .eq("id", currentUser.id)
            .single();

        if (profileData) {
            userProfile = profileData;
        } else {
            userProfile.id = currentUser.id;
            userProfile.email = currentUser.email;
            userProfile.full_name = currentUser.user_metadata?.full_name || currentUser.email.split("@")[0];
        }
    } else {
        // Fallback jika dibuka langsung tanpa login Google
        const localSession = JSON.parse(localStorage.getItem("hpets_user") || "null");
        if (localSession) {
            userProfile.full_name = localSession.username || "Siti Rahma";
            userProfile.role = localSession.role || "customer";
        }
    }

    let currentRole = userProfile.role || "customer";
    let allBookings = [];
    let activeLiveBooking = null;

    // ---------------------------------------------------
    // 2. DOM Elements
    // ---------------------------------------------------
    const bodyEl = document.body;
    const userNameDisplay = document.getElementById("userNameDisplay");
    const userRoleBadge = document.getElementById("userRoleBadge");
    const userAvatar = document.getElementById("userAvatar");
    const logoutBtn = document.getElementById("logoutBtn");
    const dashBrandBadge = document.getElementById("dashBrandBadge");

    const btnHeaderSwitchPov = document.getElementById("btnHeaderSwitchPov");
    const switchPovText = document.getElementById("switchPovText");

    const povContextStrip = document.getElementById("povContextStrip");
    const contextEmoji = document.getElementById("contextEmoji");
    const contextText = document.getElementById("contextText");
    const contextHint = document.getElementById("contextHint");

    const welcomeTitle = document.getElementById("welcomeTitle");
    const welcomeSubtitle = document.getElementById("welcomeSubtitle");
    const statVal1 = document.getElementById("statVal1");
    const statLbl1 = document.getElementById("statLbl1");
    const statVal2 = document.getElementById("statVal2");
    const statLbl2 = document.getElementById("statLbl2");
    const statVal3 = document.getElementById("statVal3");
    const statLbl3 = document.getElementById("statLbl3");

    const tabIcon1 = document.getElementById("tabIcon1");
    const tabTitle1 = document.getElementById("tabTitle1");
    const tabDesc1 = document.getElementById("tabDesc1");
    const tabTitle2 = document.getElementById("tabTitle2");
    const tabDesc2 = document.getElementById("tabDesc2");
    const tabTitle3 = document.getElementById("tabTitle3");
    const tabDesc3 = document.getElementById("tabDesc3");

    const customerBookingSection = document.getElementById("customerBookingSection");
    const adminBookingsSection = document.getElementById("adminBookingsSection");

    const stepperRoleNotice = document.getElementById("stepperRoleNotice");
    const stepperRoleIcon = document.getElementById("stepperRoleIcon");
    const stepperRoleText = document.getElementById("stepperRoleText");
    const adminGroomingControlCard = document.getElementById("adminGroomingControlCard");
    const customerGroomingInfoCard = document.getElementById("customerGroomingInfoCard");
    const currentProgressSub = document.getElementById("currentProgressSub");

    function formatRupiah(num) {
        return "Rp " + (num || 0).toLocaleString("id-ID");
    }

    // ---------------------------------------------------
    // 3. Load Data Bookings dari Supabase
    // ---------------------------------------------------
    async function fetchBookingsFromSupabase() {
        const { data, error } = await supabaseClient
            .from("bookings")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Gagal memuat bookings:", error.message);
            return;
        }

        allBookings = data || [];

        // Cari booking yang sedang status 'progress' untuk ditampilkan di Live Tracker
        const inProgress = allBookings.find(b => b.status === "progress");
        if (inProgress) {
            activeLiveBooking = inProgress;
        } else if (allBookings.length > 0 && !activeLiveBooking) {
            activeLiveBooking = allBookings[0];
        }

        updateQuickStats();
        if (currentRole === "admin") {
            renderAdminBookings();
        } else {
            renderCustomerTickets();
        }
        renderStepper();
    }

    function updateQuickStats() {
        const progressCount = allBookings.filter(b => b.status === "progress").length;
        const doneCount = allBookings.filter(b => b.status === "done").length;

        if (currentRole === "admin") {
            if (statVal1) statVal1.textContent = allBookings.length;
            if (statLbl1) statLbl1.textContent = "Total Booking Masuk";
            if (statVal2) statVal2.textContent = progressCount + " ⚡";
            if (statLbl2) statLbl2.textContent = "Sedang Digrooming";
            if (statVal3) statVal3.textContent = doneCount;
            if (statLbl3) statLbl3.textContent = "Selesai Dikerjakan";
        } else {
            if (statVal1) statVal1.textContent = "2";
            if (statLbl1) statLbl1.textContent = "Anabul Terdaftar";
            if (statVal2) statVal2.textContent = progressCount + " ⚡";
            if (statLbl2) statLbl2.textContent = "Sedang Dirawat";
            if (statVal3) statVal3.textContent = allBookings.length;
            if (statLbl3) statLbl3.textContent = "Total Kunjungan";
        }
    }

    // ---------------------------------------------------
    // 4. Apply Role UI Configuration
    // ---------------------------------------------------
    function applyRole(role) {
        currentRole = role;
        const displayName = userProfile.full_name || "Pengguna H'pets";

        if (role === "admin") {
            bodyEl.className = "role-admin";
            if (userNameDisplay) userNameDisplay.textContent = displayName;
            if (userRoleBadge) {
                userRoleBadge.textContent = "Admin Toko";
                userRoleBadge.className = "role-tag-badge admin";
            }
            if (userAvatar) userAvatar.textContent = "👑";
            if (dashBrandBadge) dashBrandBadge.textContent = "Admin & Staf Portal";

            if (btnHeaderSwitchPov) {
                btnHeaderSwitchPov.className = "btn-pov-switch for-customer";
                if (switchPovText) switchPovText.textContent = "Ganti ke POV Pelanggan";
            }
            if (povContextStrip) povContextStrip.className = "pov-context-strip admin";
            if (contextEmoji) contextEmoji.textContent = "👑";
            if (contextText) {
                contextText.innerHTML = `<strong>POV Admin H'pets (${displayName}):</strong> Kelola reservasi masuk dari Supabase, atur live stepper pengerjaan, & kelola database medis.`;
            }
            if (contextHint) contextHint.textContent = `💡 Terhubung ke Supabase Realtime.`;

            if (welcomeTitle) welcomeTitle.textContent = `Panel Staf & Kontrol Grooming H'pets 👑`;
            if (welcomeSubtitle) welcomeSubtitle.textContent = "Pantau dan proses reservasi masuk dari pelanggan, kendalikan progres pengerjaan anabul, dan kelola database pasien.";

            if (tabIcon1) tabIcon1.textContent = "📥";
            if (tabTitle1) tabTitle1.textContent = "1. Reservasi Masuk";
            if (tabDesc1) tabDesc1.textContent = "Kelola booking dari pelanggan";

            if (tabTitle2) tabTitle2.innerHTML = `2. Stasiun Grooming <span class="badge-live-pulse">KONTROL ⚡</span>`;
            if (tabDesc2) tabDesc2.textContent = "Kendalikan progres pengerjaan";

            if (tabTitle3) tabTitle3.textContent = "3. Database Pasien";
            if (tabDesc3) tabDesc3.textContent = "Data pasien anabul & histori medis";

            if (customerBookingSection) customerBookingSection.style.display = "none";
            if (adminBookingsSection) adminBookingsSection.style.display = "block";

            if (stepperRoleNotice) {
                stepperRoleNotice.className = "stepper-role-notice";
                if (stepperRoleIcon) stepperRoleIcon.textContent = "🛠️";
                if (stepperRoleText) {
                    stepperRoleText.innerHTML = `<strong>Mode Kontrol Groomer (Admin):</strong> Anda memegang kendali atas tahapan pengerjaan. Perubahan langsung tersimpan ke database Supabase.`;
                }
            }
            if (adminGroomingControlCard) adminGroomingControlCard.style.display = "block";
            if (customerGroomingInfoCard) customerGroomingInfoCard.style.display = "none";
            if (currentProgressSub) currentProgressSub.textContent = "Kontrol Langsung oleh Admin";

            renderAdminBookings();
        } else {
            bodyEl.className = "role-customer";
            if (userNameDisplay) userNameDisplay.textContent = displayName;
            if (userRoleBadge) {
                userRoleBadge.textContent = "Pelanggan";
                userRoleBadge.className = "role-tag-badge customer";
            }
            if (userAvatar) userAvatar.textContent = "👤";
            if (dashBrandBadge) dashBrandBadge.textContent = "Member & Care Portal";

            if (btnHeaderSwitchPov) {
                btnHeaderSwitchPov.className = "btn-pov-switch";
                if (switchPovText) switchPovText.textContent = "Ganti ke POV Admin";
            }
            if (povContextStrip) povContextStrip.className = "pov-context-strip";
            if (contextEmoji) contextEmoji.textContent = "👤";
            if (contextText) {
                contextText.innerHTML = `<strong>POV Pelanggan (${displayName}):</strong> Anda dapat memesan jadwal baru, memantau pengerjaan anabul secara live, & melihat rekam medis.`;
            }
            if (contextHint) contextHint.textContent = `💡 Akun Google terverifikasi via Supabase Auth.`;

            if (welcomeTitle) welcomeTitle.textContent = `Selamat Datang, ${displayName}! 👋`;
            if (welcomeSubtitle) welcomeSubtitle.textContent = "Kelola jadwal perawatan, pantau proses grooming anabul secara live, dan akses riwayat kesehatan anabul Anda dalam satu tempat.";

            if (tabIcon1) tabIcon1.textContent = "📅";
            if (tabTitle1) tabTitle1.textContent = "1. Reservasi Layanan";
            if (tabDesc1) tabDesc1.textContent = "Booking jadwal grooming & spa";

            if (tabTitle2) tabTitle2.innerHTML = `2. Status Perawatan <span class="badge-live-pulse">LIVE ⚡</span>`;
            if (tabDesc2) tabDesc2.textContent = "Lacak progres grooming anabul";

            if (tabTitle3) tabTitle3.textContent = "3. Riwayat Hewan";
            if (tabDesc3) tabDesc3.textContent = "Rekam medis & histori kunjungan";

            if (customerBookingSection) customerBookingSection.style.display = "block";
            if (adminBookingsSection) adminBookingsSection.style.display = "none";

            if (stepperRoleNotice) {
                stepperRoleNotice.className = "stepper-role-notice customer";
                if (stepperRoleIcon) stepperRoleIcon.textContent = "👀";
                if (stepperRoleText) {
                    stepperRoleText.innerHTML = `<strong>Mode Live Tracker (Pelanggan):</strong> Anda sedang memantau tahapan perawatan anabul secara real-time dari database H'pets.`;
                }
            }
            if (adminGroomingControlCard) adminGroomingControlCard.style.display = "none";
            if (customerGroomingInfoCard) customerGroomingInfoCard.style.display = "block";
            if (currentProgressSub) currentProgressSub.textContent = "Update Real-Time oleh Groomer";

            renderCustomerTickets();
        }
        updateQuickStats();
    }

    if (btnHeaderSwitchPov) {
        btnHeaderSwitchPov.addEventListener("click", () => {
            const newRole = currentRole === "admin" ? "customer" : "admin";
            applyRole(newRole);
            renderStepper();
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", async (e) => {
            e.preventDefault();
            if (typeof logoutSupabase === "function") {
                await logoutSupabase();
            } else {
                await supabaseClient.auth.signOut();
                window.location.href = "login.html";
            }
        });
    }

    // ---------------------------------------------------
    // 5. Tab Navigation
    // ---------------------------------------------------
    const tabBtns = document.querySelectorAll(".tab-btn");
    const panes = document.querySelectorAll(".feature-pane");

    function switchTab(targetId) {
        tabBtns.forEach(btn => btn.classList.toggle("active", btn.dataset.target === targetId));
        panes.forEach(pane => pane.classList.toggle("active", pane.id === targetId));
    }

    tabBtns.forEach(btn => btn.addEventListener("click", () => switchTab(btn.dataset.target)));

    // ---------------------------------------------------
    // 6. ADMIN POV: Manajemen Reservasi Masuk (Supabase)
    // ---------------------------------------------------
    let currentAdminFilter = "all";

    function renderAdminBookings() {
        const tableBody = document.getElementById("adminBookingsTableBody");
        if (!tableBody) return;

        const countAll = document.getElementById("countAllBookings");
        const countPending = document.getElementById("countPendingBookings");
        const countProgress = document.getElementById("countProgressBookings");
        const countDone = document.getElementById("countDoneBookings");

        if (countAll) countAll.textContent = allBookings.length;
        if (countPending) countPending.textContent = allBookings.filter(b => b.status === "pending").length;
        if (countProgress) countProgress.textContent = allBookings.filter(b => b.status === "progress").length;
        if (countDone) countDone.textContent = allBookings.filter(b => b.status === "done").length;

        let filtered = currentAdminFilter === "all"
            ? allBookings
            : allBookings.filter(b => b.status === currentAdminFilter);

        if (filtered.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 30px; color: #64748b;">
                        Belum ada reservasi dalam kategori ini. Klik "+ Tambah Booking Baru" atau buat dari akun Pelanggan.
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = filtered.map(b => {
            let statusBadge = `<span class="status-chip pending">⏳ Menunggu</span>`;
            if (b.status === "progress") statusBadge = `<span class="status-chip progress">⚡ Dikerjakan</span>`;
            else if (b.status === "done") statusBadge = `<span class="status-chip done">✓ Selesai</span>`;
            else if (b.status === "cancelled") statusBadge = `<span class="status-chip cancelled">Dibatalkan</span>`;

            const addonsList = Array.isArray(b.addons) ? b.addons : [];
            const waMsg = encodeURIComponent(
                `Halo Kak ${b.owner_name}! Kami dari H'pets mengonfirmasi reservasi ${b.booking_code} untuk ${b.pet_name}. Jadwal: ${b.booking_date} (${b.time_slot}).`
            );

            return `
                <tr>
                    <td><span class="order-code-badge">${b.booking_code}</span></td>
                    <td>
                        <strong>${b.owner_name}</strong><br>
                        <small style="color: #64748b;">${b.phone}</small>
                    </td>
                    <td>
                        <strong>${b.pet_name}</strong><br>
                        <small style="color: #64748b;">${b.pet_breed || b.pet_type}</small>
                    </td>
                    <td>
                        <span style="font-weight: 600; color: #1e554e;">${b.package_name}</span>
                        ${addonsList.length ? `<br><small style="color: #64748b;">+ ${addonsList.map(a => a.name).join(', ')}</small>` : ''}
                    </td>
                    <td>
                        <span>${b.booking_date}</span><br>
                        <small style="color: #64748b;">${b.time_slot}</small>
                    </td>
                    <td><strong>${formatRupiah(b.total_price)}</strong></td>
                    <td>${statusBadge}</td>
                    <td>
                        <div class="admin-action-btn-group">
                            ${b.status !== "progress" && b.status !== "done" ? `
                                <button type="button" class="btn-admin-act btn-act-accept" onclick="window.adminAcceptBooking('${b.id}')">
                                    ✓ Kerjakan
                                </button>
                            ` : ''}
                            <a href="https://wa.me/6281234567890?text=${waMsg}" target="_blank" class="btn-admin-act btn-act-wa">
                                💬 WA
                            </a>
                            <button type="button" class="btn-admin-act btn-act-cancel" onclick="window.adminCancelBooking('${b.id}')">
                                ✕
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join("");
    }

    const filterBtns = document.querySelectorAll("#adminStatusFilters .filter-btn");
    filterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            filterBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentAdminFilter = btn.dataset.filter;
            renderAdminBookings();
        });
    });

    window.adminAcceptBooking = async function(id) {
        const { error } = await supabaseClient
            .from("bookings")
            .update({
                status: "progress",
                current_step: 1,
                groomer_note: "Anabul baru tiba di H'pets. Sedang dilakukan pemeriksaan fisik awal oleh Kak Sarah."
            })
            .eq("id", id);

        if (error) {
            alert("Gagal memproses booking: " + error.message);
            return;
        }

        await fetchBookingsFromSupabase();
        activeLiveBooking = allBookings.find(b => b.id === id) || activeLiveBooking;
        renderStepper();
        switchTab("pane-fitur2");
    };

    window.adminCancelBooking = async function(id) {
        if (!confirm("Yakin ingin membatalkan reservasi ini?")) return;
        const { error } = await supabaseClient
            .from("bookings")
            .update({ status: "cancelled" })
            .eq("id", id);

        if (error) {
            alert("Gagal membatalkan booking: " + error.message);
            return;
        }
        await fetchBookingsFromSupabase();
    };

    // Tombol "+ Tambah Booking Baru" di Admin POV (Simpan ke Supabase)
    const btnAdminAddSampleBooking = document.getElementById("btnAdminAddSampleBooking");
    if (btnAdminAddSampleBooking) {
        btnAdminAddSampleBooking.addEventListener("click", async () => {
            const code = "HPETS-" + Math.floor(1000 + Math.random() * 9000);
            const todayStr = new Date().toISOString().split("T")[0];

            const { error } = await supabaseClient.from("bookings").insert([{
                booking_code: code,
                customer_id: currentUser ? currentUser.id : null,
                owner_name: "Pelanggan Walk-In",
                phone: "081234567899",
                pet_name: "Brownie",
                pet_type: "Anjing 🐶",
                pet_breed: "Poodle",
                package_name: "Full Grooming & Styling",
                addons: [{ name: "Bersihkan Karang Gigi", price: 35000 }],
                booking_date: todayStr,
                time_slot: "Pagi (09:00 - 11:30)",
                notes: "Anabul ramah, bulu agak kusut.",
                status: "pending",
                current_step: 1,
                total_price: 165000
            }]);

            if (error) {
                alert("Gagal menambahkan booking ke Supabase: " + error.message);
                return;
            }

            await fetchBookingsFromSupabase();
            alert(`🎉 Booking baru "${code}" berhasil disimpan ke Supabase!`);
        });
    }

    // ---------------------------------------------------
    // 7. CUSTOMER POV: Tiket Reservasi & Form Booking
    // ---------------------------------------------------
    function renderCustomerTickets() {
        const container = document.getElementById("customerTicketsList");
        const countBadge = document.getElementById("myTicketsCount");
        if (!container) return;

        if (countBadge) countBadge.textContent = `${allBookings.length} Tiket`;

        if (allBookings.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 20px; color: #64748b; font-size: 13px;">
                    Belum ada tiket reservasi aktif. Silakan buat reservasi di formulir sebelah kiri 🐾
                </div>
            `;
            return;
        }

        container.innerHTML = allBookings.slice(0, 5).map(b => {
            let statusText = "● Menunggu Konfirmasi";
            let statusColor = "#b45309";
            if (b.status === "progress") {
                statusText = "⚡ Sedang Dirawat (Live)";
                statusColor = "#1e40af";
            } else if (b.status === "done") {
                statusText = "✓ Selesai & Harum";
                statusColor = "#15803d";
            }

            return `
                <div class="ticket-mini-card">
                    <div class="ticket-mini-info">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span class="order-code-badge">${b.booking_code}</span>
                            <span style="font-size: 11px; font-weight: 700; color: ${statusColor};">${statusText}</span>
                        </div>
                        <h4 style="margin-top: 6px;">${b.pet_name} • ${b.package_name}</h4>
                        <p>${b.booking_date} (${b.time_slot.split(' ')[0]}) • Total: ${formatRupiah(b.total_price)}</p>
                    </div>
                    <div style="text-align: right;">
                        <button type="button" class="btn-public-home" style="padding: 4px 8px; font-size: 11px; border: none; cursor: pointer;" onclick="window.viewTicketLive('${b.id}')">
                            Lacak ➔
                        </button>
                    </div>
                </div>
            `;
        }).join("");
    }

    window.viewTicketLive = function(id) {
        const found = allBookings.find(b => b.id === id);
        if (found) {
            activeLiveBooking = found;
            renderStepper();
        }
        switchTab("pane-fitur2");
    };

    // State Form Pembuatan Reservasi Customer
    const bookingState = {
        petName: "Milo (Golden Retriever)",
        petType: "Anjing 🐶",
        packageName: "Full Grooming & Styling",
        packagePrice: 130000,
        addons: [],
        date: "",
        timeSlot: "Pagi (09:00 - 11:30)",
        notes: ""
    };

    const petQuickItems = document.querySelectorAll(".pet-quick-item");
    const dashPkgCards = document.querySelectorAll(".dash-pkg-card");
    const dashAddonCheckboxes = document.querySelectorAll(".dash-addon-chk");
    const dashResDate = document.getElementById("dashResDate");
    const dashTimeSlot = document.getElementById("dashTimeSlot");
    const dashNotes = document.getElementById("dashNotes");
    const dashBookingForm = document.getElementById("dashBookingForm");

    const sumDashPet = document.getElementById("sumDashPet");
    const sumDashPkg = document.getElementById("sumDashPkg");
    const sumDashAddons = document.getElementById("sumDashAddons");
    const sumDashSchedule = document.getElementById("sumDashSchedule");
    const sumDashTotal = document.getElementById("sumDashTotal");

    if (dashResDate) {
        const today = new Date().toISOString().split("T")[0];
        dashResDate.min = today;
        dashResDate.value = today;
        bookingState.date = today;
    }

    function updateBookingSummary() {
        if (sumDashPet) sumDashPet.textContent = bookingState.petName;
        if (sumDashPkg) sumDashPkg.textContent = `${bookingState.packageName} (${formatRupiah(bookingState.packagePrice)})`;

        let addonsTotal = 0;
        if (bookingState.addons.length > 0) {
            addonsTotal = bookingState.addons.reduce((sum, item) => sum + item.price, 0);
            if (sumDashAddons) sumDashAddons.textContent = `${bookingState.addons.map(a => a.name).join(", ")} (+${formatRupiah(addonsTotal)})`;
        } else {
            if (sumDashAddons) sumDashAddons.textContent = "Tidak ada";
        }

        const dateStr = bookingState.date ? new Date(bookingState.date).toLocaleDateString("id-ID", {
            weekday: 'short', day: 'numeric', month: 'short'
        }) : "-";
        if (sumDashSchedule) sumDashSchedule.textContent = `${dateStr} • ${bookingState.timeSlot}`;

        const grandTotal = bookingState.packagePrice + addonsTotal;
        if (sumDashTotal) sumDashTotal.textContent = formatRupiah(grandTotal);
        return grandTotal;
    }

    petQuickItems.forEach(item => {
        item.addEventListener("click", () => {
            petQuickItems.forEach(p => p.classList.remove("selected"));
            item.classList.add("selected");
            bookingState.petName = item.dataset.petname;
            bookingState.petType = item.dataset.pettype;
            updateBookingSummary();
        });
    });

    dashPkgCards.forEach(card => {
        card.addEventListener("click", () => {
            dashPkgCards.forEach(p => p.classList.remove("selected"));
            card.classList.add("selected");
            bookingState.packageName = card.dataset.pkg;
            bookingState.packagePrice = parseInt(card.dataset.price);
            updateBookingSummary();
        });
    });

    dashAddonCheckboxes.forEach(chk => {
        chk.addEventListener("change", () => {
            if (chk.checked) {
                bookingState.addons.push({ name: chk.dataset.name, price: parseInt(chk.dataset.price) });
            } else {
                bookingState.addons = bookingState.addons.filter(a => a.name !== chk.dataset.name);
            }
            updateBookingSummary();
        });
    });

    if (dashResDate) dashResDate.addEventListener("change", (e) => { bookingState.date = e.target.value; updateBookingSummary(); });
    if (dashTimeSlot) dashTimeSlot.addEventListener("change", (e) => { bookingState.timeSlot = e.target.value; updateBookingSummary(); });
    updateBookingSummary();

    if (dashBookingForm) {
        dashBookingForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            bookingState.notes = dashNotes ? dashNotes.value.trim() : "";
            const total = updateBookingSummary();
            const bookingCode = "HPETS-" + Math.floor(1000 + Math.random() * 9000);

            const { data, error } = await supabaseClient.from("bookings").insert([{
                booking_code: bookingCode,
                customer_id: currentUser ? currentUser.id : null,
                owner_name: userProfile.full_name || "Pelanggan H'pets",
                phone: userProfile.phone || "081234567890",
                pet_name: bookingState.petName.split(" (")[0],
                pet_type: bookingState.petType,
                pet_breed: bookingState.petName.includes("(") ? bookingState.petName.split("(")[1].replace(")", "") : "",
                package_name: bookingState.packageName,
                addons: bookingState.addons,
                booking_date: bookingState.date,
                time_slot: bookingState.timeSlot,
                notes: bookingState.notes,
                status: "progress",
                current_step: 1,
                groomer_note: `Reservasi #${bookingCode} diterima di Supabase. Anabul siap masuk sesi pemeriksaan awal!`,
                total_price: total
            }]).select();

            if (error) {
                alert("Gagal menyimpan reservasi ke Supabase: " + error.message);
                return;
            }

            alert(`🎉 Reservasi Berhasil Disimpan ke Database!\n\nKode Booking: ${bookingCode}\nAnabul: ${bookingState.petName}\nTotal: ${formatRupiah(total)}`);

            await fetchBookingsFromSupabase();
            if (data && data[0]) activeLiveBooking = data[0];
            renderStepper();
            switchTab("pane-fitur2");
        });
    }

    // ---------------------------------------------------
    // 8. LIVE GROOMING STATUS & 5-STEP STEPPER (Supabase)
    // ---------------------------------------------------
    const stepsData = [
        { title: "Check-in & Pemeriksaan Fisik", time: "Tahap 1", notes: "Pemeriksaan suhu tubuh, detak jantung, dan kondisi kulit/kuku." },
        { title: "Mandi & Shampo Hypoallergenic", time: "Tahap 2", notes: "Mandi rendam dengan air hangat relaksasi & sampo herbal anti-alergi." },
        { title: "Pengeringan & Blow Dry Halus", time: "Tahap 3", notes: "Pengeringan bulu menyeluruh dengan blower suhu hangat rendah anti-stres." },
        { title: "Trimming Bulu & Styling Wajah", time: "Tahap 4", notes: "Perapian bulu telapak kaki, sanitari, dan pemotongan model wajah." },
        { title: "Parfum Khusus & Siap Dijemput!", time: "Tahap 5", notes: "Penyemprotan parfum segar khusus anabul & pembersihan akhir." }
    ];

    const stepperContainer = document.getElementById("stepperContainer");
    const activePatientName = document.getElementById("activePatientName");
    const activePatientPkg = document.getElementById("activePatientPkg");
    const activePatientAvatar = document.getElementById("activePatientAvatar");
    const currentProgressBadge = document.getElementById("currentProgressBadge");
    const groomerNotesDisplay = document.getElementById("groomerNotesDisplay");
    const adminGroomerNoteInput = document.getElementById("adminGroomerNoteInput");
    const btnSaveGroomerNote = document.getElementById("btnSaveGroomerNote");
    const btnAdvanceStep = document.getElementById("btnAdvanceStep");

    function renderStepper() {
        if (!stepperContainer) return;

        const currentStep = activeLiveBooking ? (activeLiveBooking.current_step || 1) : 3;
        const pName = activeLiveBooking ? `${activeLiveBooking.pet_name} (${activeLiveBooking.pet_breed || activeLiveBooking.pet_type})` : "Milo (Golden Retriever)";
        const pPkg = activeLiveBooking ? `${activeLiveBooking.package_name} • ${activeLiveBooking.time_slot}` : "Full Grooming & Styling • Sesi Pagi";
        const pAvatar = activeLiveBooking && activeLiveBooking.pet_type?.includes("Kucing") ? "🐱" : "🐶";
        const pNote = activeLiveBooking ? activeLiveBooking.groomer_note : "Menunggu antrean grooming di salon H'pets.";

        if (activePatientName) activePatientName.textContent = pName;
        if (activePatientPkg) activePatientPkg.textContent = pPkg;
        if (activePatientAvatar) activePatientAvatar.textContent = pAvatar;
        if (groomerNotesDisplay) groomerNotesDisplay.textContent = `"${pNote}"`;

        stepperContainer.innerHTML = stepsData.map((step, idx) => {
            const stepNum = idx + 1;
            let statusClass = "pending";
            let badgeText = "Menunggu";

            if (stepNum < currentStep) {
                statusClass = "completed";
                badgeText = "✓ Selesai";
            } else if (stepNum === currentStep) {
                statusClass = "active";
                badgeText = "⚡ Sedang Dikerjakan";
            }

            return `
                <div class="stepper-step ${statusClass}">
                    <div class="step-marker">${stepNum < currentStep ? "✓" : stepNum}</div>
                    <div class="step-details">
                        <div class="step-title-wrap">
                            <h4 class="step-heading">${step.title}</h4>
                            <span class="step-time">${step.time}</span>
                        </div>
                        <p class="step-notes">${step.notes}</p>
                        <span class="step-badge-status">${badgeText}</span>
                    </div>
                </div>
            `;
        }).join("");

        if (currentProgressBadge) {
            if (currentStep <= 5) {
                currentProgressBadge.innerHTML = `<span class="live-chip-dot"></span> Tahap ${currentStep}/5: ${stepsData[currentStep - 1].title}`;
            } else {
                currentProgressBadge.innerHTML = `🎉 Selesai 100% - Siap Dijemput!`;
            }
        }

        if (btnAdvanceStep) {
            if (currentStep < 5) {
                btnAdvanceStep.textContent = `▶️ Lanjut ke Tahap ${currentStep + 1}: ${stepsData[currentStep].title} ➔`;
            } else if (currentStep === 5) {
                btnAdvanceStep.textContent = `🔔 Tandai Selesai & Siap Jemput`;
            } else {
                btnAdvanceStep.textContent = `🔄 Reset Tahap Grooming (Mulai Ulang)`;
            }
        }
    }

    if (btnAdvanceStep) {
        btnAdvanceStep.addEventListener("click", async () => {
            if (!activeLiveBooking) {
                alert("Belum ada reservasi aktif yang dipilih!");
                return;
            }
            let nextStep = (activeLiveBooking.current_step || 1) + 1;
            let newStatus = "progress";
            let newNote = "";

            if (nextStep <= 5) {
                newNote = `Anabul memasuki tahap ${nextStep}: ${stepsData[nextStep - 1].title}.`;
            } else if (nextStep === 6) {
                newStatus = "done";
                newNote = "Perawatan selesai 100%! Anabul harum, rapi, dan siap dijemput 🐾";
            } else {
                nextStep = 1;
                newNote = "Pemeriksaan awal diulang oleh groomer.";
            }

            const { error } = await supabaseClient
                .from("bookings")
                .update({ current_step: nextStep, status: newStatus, groomer_note: newNote })
                .eq("id", activeLiveBooking.id);

            if (error) {
                alert("Gagal update tahap ke Supabase: " + error.message);
                return;
            }
            await fetchBookingsFromSupabase();
        });
    }

    if (btnSaveGroomerNote && adminGroomerNoteInput) {
        btnSaveGroomerNote.addEventListener("click", async () => {
            const note = adminGroomerNoteInput.value.trim();
            if (!note || !activeLiveBooking) return;

            const { error } = await supabaseClient
                .from("bookings")
                .update({ groomer_note: note })
                .eq("id", activeLiveBooking.id);

            if (error) {
                alert("Gagal menyimpan catatan: " + error.message);
                return;
            }
            adminGroomerNoteInput.value = "";
            await fetchBookingsFromSupabase();
            alert("💾 Catatan groomer tersimpan di Supabase!");
        });
    }

    // ---------------------------------------------------
    // 9. Jalankan Inisialisasi Awal
    // ---------------------------------------------------
    applyRole(currentRole);
    await fetchBookingsFromSupabase();
});