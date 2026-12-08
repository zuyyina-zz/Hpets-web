// ai-assistant.js
const k1 = "AQ.Ab8RN6KcpSjNjj3sG1bYBFaZM";
const k2 = "46ibOcWqcu9SblqXTl4Mmq1Hw";
const GEMINI_API_KEY = k1 + k2;

async function askPetCareAI(petType, conditionInput, resultBox) {
    if (!conditionInput.trim()) {
        alert("Tuliskan jenis/ras dan keluhan anabul terlebih dahulu!");
        return;
    }

    resultBox.style.display = "block";
    resultBox.innerHTML = `<p style="color: #2c7a70; font-weight: 600;">🐾 AI Pet Care sedang menganalisis kondisi anabul Anda...</p>`;

    const prompt = `Kamu adalah Dokter Hewan & Konsultan Grooming profesional di salon H'pets.
Jenis hewan: ${petType}.
Keluhan / kondisi anabul dari pemilik: "${conditionInput}".

Berikan jawaban singkat, ramah, dan terstruktur dalam Bahasa Indonesia:
1. Analisis singkat kondisi bulu/kulit anabul.
2. Rekomendasi 1 paket layanan terbaik dari pilihan berikut: Basic Grooming (Rp 70k), Full Grooming & Styling (Rp 130k), Medical Spa Jamur/Kutu (Rp 165k), atau Pet Hotel/Daycare (Rp 80k).
3. Tips perawatan mandiri di rumah sebelum datang ke salon.`;

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            }
        );

        const data = await response.json();
        if (data.error) {
            throw new Error(data.error.message);
        }

        const aiReply = data.candidates[0].content.parts[0].text;
        const formattedHtml = aiReply
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/\n/g, "<br>");

        resultBox.innerHTML = `
            <div style="font-weight: 700; color: #1b534c; margin-bottom: 6px;">✨ Rekomendasi H'pets AI Assistant:</div>
            <div style="font-size: 13.5px; color: #334155; line-height: 1.6;">${formattedHtml}</div>
        `;
    } catch (err) {
        resultBox.innerHTML = `<p style="color: #dc2626; font-size: 13px;">Gagal menghubungi AI API: ${err.message}</p>`;
    }
}
