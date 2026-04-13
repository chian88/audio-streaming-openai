import express from 'express';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3002;
const API_KEY = process.env.OPENAI_API_KEY;

app.use(express.static(__dirname));

const VALID_MODELS = ['gpt-4o-transcribe', 'gpt-4o-mini-transcribe'];

app.get('/api/token', async (req, res) => {
  const model = VALID_MODELS.includes(req.query.model)
    ? req.query.model
    : 'gpt-4o-transcribe';

  try {
    const resp = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        session: {
          type: 'transcription',
          audio: {
            input: {
              format: { type: 'audio/pcm', rate: 24000 },
              transcription: {
                model,
              },
              turn_detection: {
                type: 'server_vad',
                threshold: 0.5,
                prefix_padding_ms: 300,
                silence_duration_ms: 500,
              },
            },
          },
        },
      }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      console.error('OpenAI token error:', resp.status, text);
      return res.status(resp.status).json({ error: 'Failed to obtain token' });
    }

    const data = await resp.json();
    res.json({ token: data.value });
  } catch (err) {
    console.error('Token request failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
