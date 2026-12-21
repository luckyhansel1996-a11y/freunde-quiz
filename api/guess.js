import { createClient } from '@supabase/supabase-js';

const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Methode nicht erlaubt' });
  }

  const { id, q, k } = req.body || {};
  if (typeof id !== 'string' || !/^[0-9a-f]{16}$/.test(id) ||
      !Number.isInteger(q) || q < 0 || !Number.isInteger(k) || k < 0 || k > 3) {
    return res.status(400).json({ error: 'Ungültige Eingabe' });
  }

  const { data, error } = await db.from('quizzes').select('answers').eq('id', id).maybeSingle();
  if (error) {
    console.error('select failed:', error);
    return res.status(500).json({ error: 'Prüfung fehlgeschlagen' });
  }
  if (!data) return res.status(404).json({ error: 'Quiz nicht gefunden' });
  if (q >= data.answers.length) return res.status(400).json({ error: 'Frage existiert nicht' });

  // Erst nach dem Tipp wird die richtige Antwort zurückgegeben
  const correct = data.answers[q];
  return res.status(200).json({ correct, hit: k === correct });
}
