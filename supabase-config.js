// supabase-config.js
const SUPABASE_URL = "https://onksllmofvbdeqgevdkc.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_I3BMQoy2r_ZlppYd2AAO1A_8nsRyLhK";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Fungsi Login dengan Google
async function loginWithGoogle() {
    const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: {
            redirectTo: window.location.href.replace("login.html", "dashboard.html")
        }
    });
    if (error) {
        alert("Gagal login Google: " + error.message);
    }
}

// Fungsi Logout
async function logoutSupabase() {
    await supabaseClient.auth.signOut();
    localStorage.removeItem("hpets_user");
    window.location.href = "login.html";
}