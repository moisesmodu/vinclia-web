'use client';
/** Reconeixement de veu del navegador en català. Chrome talla sol després d'un silenci: mentre no es pari, es torna a engegar i s'hi suma. */
type Resultats = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
type SR = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { results: Resultats }) => void) | null; onerror: ((e: { error?: string }) => void) | null; onend: (() => void) | null };
const classe = (): (new () => SR) | null => {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
export const hiHaReconeixement = () => !!classe();

export type Escolta = { parar: () => Promise<string> };
export function escoltar(onText: (t: string) => void, onError: (motiu: 'micro' | 'xarxa') => void): Escolta | null {
  const C = classe();
  if (!C) return null;
  let fet = '', tram = '', actiu = true, acabat: (() => void) | null = null;
  const total = () => `${fet} ${tram}`.replace(/\s+/g, ' ').trim();
  const s = new C();
  s.lang = 'ca-ES'; s.continuous = true; s.interimResults = true;
  s.onresult = (e) => { tram = Array.from(e.results, (r) => r[0].transcript).join(' '); onText(total()); };
  s.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') { actiu = false; onError('micro'); }
    else if (e.error === 'network' || e.error === 'language-not-supported') { actiu = false; onError('xarxa'); }
  };
  s.onend = () => { fet = total(); tram = ''; if (actiu) { try { s.start(); } catch {} } else acabat?.(); };
  try { s.start(); } catch { return null; }
  return { parar: () => new Promise((ok) => { let dit = false; const fi = () => { if (!dit) { dit = true; ok(total()); } }; acabat = fi; actiu = false; try { s.stop(); } catch {} setTimeout(fi, 1500); }) };
}
