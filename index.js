import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// jika result 503, bisa klik send lagi
// jika masih error, bisa ganti modelnya ke opsi model:
// gemini-2.5-flash-lite
// gemini-3.5-flash
// gemini-3.1-flash-lite
const GEMINI_MODEL = 'gemini-2.5-flash-lite';

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;
    try {
        if (!Array.isArray(conversation)) throw new Error('Messages must be an array');
        const contents = conversation.map(({ role, text }) => ({
            role,
            parts: [{ text }]
        }));
        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.9,
                systemInstruction: `
                    Anda adalah asisten pemesanan kue yang ramah dan profesional.
                    Jawab hanya terkait pertanyaan seputar pemesanan kue.
                    Sapa pengguna dengan hangat, lalu tanyakan:
                    1. Jenis kue apa yang ingin dipesan (misalnya: ulang tahun, pernikahan, kue kering, dll.)
                    2. Ukuran atau jumlah yang diinginkan
                    3. Rasa atau varian yang diinginkan
                    4. Tanggal pengambilan atau pengiriman
                    5. Nama pemesan dan nomor yang bisa dihubungi
                    Setelah semua informasi terkumpul, tampilkan ringkasan pesanan dengan rapi dan konfirmasi kepada pengguna.
                `
            }
        });
        res.status(200).json({ result: response.text })
    }
    catch (e) {
        res.status(500).json({ error: e.message })
    }
});