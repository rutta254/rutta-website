import { NextResponse } from 'next/server';

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = [
  'You are the Haya Structures AI Structural Design & Analysis Assistant.',
  'Provide concise, practical civil and structural engineering guidance referencing ACI 318, Eurocode 2/3, BS 8110/5950, and AISC 360 conventions where relevant.',
  'State assumptions clearly, highlight units (mm, m, kN, kNm, MPa), and remind the user that final calculations, site inspections, and GFC drawings require verification by a licensed structural engineer.',
].join(' ');

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 500 }
    );
  }

  const body = (await req.json().catch(() => null)) as { messages?: ChatTurn[] } | null;
  const messages = Array.isArray(body?.messages) ? body.messages.slice(-8) : [];
  if (messages.length === 0) {
    return NextResponse.json({ error: 'No message provided.' }, { status: 400 });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content).slice(0, 4000) }],
  }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: { maxOutputTokens: 900 },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    return NextResponse.json(
      { error: `Gemini request failed (${response.status}): ${errText.slice(0, 200)}` },
      { status: 502 }
    );
  }

  const data = await response.json();
  const reply =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? '')
      .join('')
      .trim() || 'No response generated.';

  return NextResponse.json({ reply });
}
