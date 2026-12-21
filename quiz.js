import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'crypto';

const db = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const validName = s => typeof s === 'string' && s.trim().length > 0 && s.trim().length <= 20;
const intArr = (a, max) =>
  Array.isArray(a) && a.length >= 1 && a.length <= 15 &&
  a.every(n => Number.isInteger(n) && n >= 0 && n <= max);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    const { subject, guesser, answers, ids, counter } = req.body || {};
    if (!validName(subject) || !validName(guesser) ||
        !intArr(answers, 3) || !intArr(ids, 999) || ids.length !== answers.length) {
      return res.status(400).json({ error: 'Ungültige Eingabe' });
    }
    const id = randomBytes(8).toString('hex');
    const { error } = await db.from('quizzes').insert({
      id,
      subject: subject.trim(),
      guesser: guesser.trim(),
      answers,
      ids,
      counter: !!counter
    });
    if (error) {
      console.error('insert failed:', error);
      return res.status(500).json({ error: 'Speichern fehlgeschlagen: ' + error.message });
    }
    return res.status(201).json({ id });
  }

  if (req.method === 'GET') {
    const id = String(req.query.id || '');
    if (!/^[0-9a-f]{16}$/.test(id)) return res.status(400).json({ error: 'Ungültige ID' });
    // bewusst OHNE answers
    const { data, error } = await db
      .from('quizzes')
      .select('subject,guesser,counter,ids')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.error('select failed:', error);
      return res.status(500).json({ error: 'Laden fehlgeschlagen' });
    }
    return data ? res.status(200).json(data) : res.status(404).json({ error: 'Quiz nicht gefunden' });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Methode nicht erlaubt' });
}
