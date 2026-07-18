const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Banyak API biar kalau satu mati, pindah ke lain
const API_LIST = [
    {
        name: 'tikwm',
        url: 'https://www.tikwm.com/api/',
        method: 'post'
    },
    {
        name: 'tikcdn',
        url: 'https://tikcdn.io/api/download',
        method: 'get'
    }
];

async function tryDownload(tiktokUrl) {
    for (const api of API_LIST) {
        try {
            let response;
            if (api.method === 'post') {
                response = await axios.post(api.url, { url: tiktokUrl }, {
                    headers: { 'Content-Type': 'application/json' },
                    timeout: 15000
                });
            } else {
                response = await axios.get(api.url, {
                    params: { url: tiktokUrl },
                    timeout: 15000
                });
            }

            const data = response.data;

            // Format hasil sesuai API yang berhasil
            if (api.name === 'tikwm' && data.code === 0 && data.data) {
                const r = data.data;
                return {
                    id: r.id,
                    description: r.title,
                    author: r.author?.nickname || 'Unknown',
                    video: r.play || null,
                    audio: r.music || null,
                    cover: r.cover || null,
                    images: r.images || [],
                    music: r.music_info || null,
                    stats: {
                        likes: r.digg_count || 0,
                        views: r.play_count || 0,
                        shares: r.share_count || 0,
                        comments: r.comment_count || 0
                    }
                };
            }

            if (api.name === 'tikcdn' && data.status && data.result) {
                const r = data.result;
                return {
                    id: r.id,
                    description: r.desc || r.description,
                    author: r.author?.nickname || r.author || 'Unknown',
                    video: r.video || r.play || null,
                    audio: r.audio || r.music || null,
                    cover: r.cover || null,
                    images: r.images || [],
                    music: r.music || null,
                    stats: r.stats || {}
                };
            }
        } catch (e) {
            console.log(api.name + ' gagal: ' + e.message);
            continue;
        }
    }
    return null;
}

app.post('/api/download', async (req, res) => {
    try {
        const { url } = req.body;
        if (!url) return res.json({ success: false, error: 'URL kosong' });
        if (!url.includes('tiktok.com') && !url.includes('vm.tiktok.com')) {
            return res.json({ success: false, error: 'URL bukan TikTok' });
        }

        const result = await tryDownload(url);

        if (!result) {
            return res.json({ success: false, error: 'Semua API gagal. Coba lagi nanti.' });
        }

        res.json({
            success: true,
            data: {
                ...result,
                type: result.images.length > 0 ? 'slide' : 'video'
            }
        });
    } catch (err) {
        res.json({ success: false, error: 'Server error: ' + err.message });
    }
});

app.listen(PORT, () => {
    console.log('TikTok DL running on http://localhost:' + PORT);
});