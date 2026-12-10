'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, AudioLines, Check, ChevronRight, Fingerprint, ImageIcon, Languages, Link2, LockKeyhole, MessageSquare, Moon, Phone, QrCode, ScanLine, Shield, ShieldCheck, Sun, TriangleAlert, Upload } from 'lucide-react';
import { categoryLabels, localize, MAX_TEXT, modeLabels, redactScan, riskLabels, type Lang, type Mode, type Result, type Scan } from '../lib/engine';
import { analyzeLocal } from '../lib/local-analysis';
import { samples } from '../lib/samples';
import { traceSource } from '../lib/source-trace';
import { attackTimeline, safetyReport } from '../lib/safety';
import Benchmark from './benchmark';

const tabs = [
  { id: 'message', icon: MessageSquare, name: ['Message', 'संदेश'] },
  { id: 'screenshot', icon: ImageIcon, name: ['Screenshot', 'स्क्रीनशॉट'] },
  { id: 'url', icon: Link2, name: ['URL', 'URL'] },
  { id: 'qr', icon: QrCode, name: ['QR code', 'QR कोड'] },
] as const;

export default function Dashboard() {
  const [lang, setLang] = useState<Lang>('en');
  const [theme, setTheme] = useState('dark');
  const [kind, setKind] = useState<Scan['kind']>('message');
  const [input, setInput] = useState('');
  const [sample, setSample] = useState<number | null>(null);
  const [synthetic, setSynthetic] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [result, setResult] = useState<Result>();
  const [busy, setBusy] = useState<'upload'>();
  const [error, setError] = useState('');
  const [method, setMethod] = useState<Exclude<Mode, 'demo'>>('hybrid');
  const [offlineReady, setOfflineReady] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const topbarRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const scoreRef = useRef<HTMLDivElement>(null);
  const announcedResult = useRef<Result | null>(null);
  const prepared = useMemo(() => redactScan({ text: input, lang, kind }).trim(), [input, lang, kind]);
  const t = (en: string, hi: string) => localize([en, hi], lang);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const savedLang = localStorage.getItem('scamshield-language');
        const savedTheme = localStorage.getItem('scamshield-theme');
        if (savedLang === 'hi' || savedLang === 'en') setLang(savedLang);
        if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme);
      } catch { /* Storage can be disabled. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const update = () => setOfflineReady(Boolean(navigator.serviceWorker.controller));
    navigator.serviceWorker.addEventListener('controllerchange', update);
    void navigator.serviceWorker.register('/sw.js').then(update).catch(() => undefined);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', update);
  }, []);

  useEffect(() => {
    const panel = resultsRef.current;
    const heading = resultHeadingRef.current;
    const score = scoreRef.current;
    if (!result || announcedResult.current !== result || !panel || !heading || !score) return;
    announcedResult.current = null;
    panel.focus({ preventScroll: true });

    const topbar = topbarRef.current;
    const style = topbar ? window.getComputedStyle(topbar) : null;
    // Use the pinned height even if the header has yet to reach its sticky position.
    const headerInset = topbar && (style?.position === 'sticky' || style?.position === 'fixed')
      ? topbar.getBoundingClientRect().height + (Number.parseFloat(style.top) || 0)
      : 0;
    if (heading.getBoundingClientRect().top >= headerInset && score.getBoundingClientRect().bottom <= window.innerHeight) return;

    window.scrollTo({
      top: window.scrollY + panel.getBoundingClientRect().top - headerInset - 12,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [result]);

  function preference(key: 'language' | 'theme', value: string) {
    try { localStorage.setItem('scamshield-' + key, value); } catch { /* Optional preference. */ }
  }

  function switchLanguage() {
    const next = lang === 'en' ? 'hi' : 'en';
    setLang(next);
    preference('language', next);
    setError('');
    setVoiceError('');
    window.speechSynthesis?.cancel();
    if (sample !== null) {
      const text = localize(samples[sample].text, next);
      setInput(text);
      setResult(analyzeLocal({ text, kind: 'message', lang: next }, 'demo'));
    } else if (result) setResult(analyzeLocal({ text: input, lang: next, kind }, synthetic ? 'demo' : method));
  }

  function select(id: Scan['kind']) {
    setKind(id);
    setInput('');
    setSample(null);
    setSynthetic(false);
    setError('');
    setResult(undefined);
    setReviewed(false);
    setVoiceError('');
    window.speechSynthesis?.cancel();
  }

  function announceResult(next: Result) {
    announcedResult.current = next;
    setResult(next);
  }

  function showSample(index: number) {
    select('message');
    const text = localize(samples[index].text, lang);
    setSample(index);
    setSynthetic(true);
    setInput(text);
    announceResult(analyzeLocal({ text, kind: 'message', lang }, 'demo'));
  }

  async function upload(file?: File, fixture = false) {
    if ((!file && !fixture) || (kind !== 'qr' && kind !== 'screenshot')) return;
    setInput('');
    setSynthetic(fixture);
    setResult(undefined);
    setReviewed(false);
    setVoiceError('');
    window.speechSynthesis?.cancel();
    setBusy('upload');
    setError('');
    try {
      const { readImage } = await import('../lib/images');
      if (fixture) {
        const response = await fetch(`/examples/${kind}.png`);
        if (!response.ok) throw new Error('unreadable');
        file = new File([await response.blob()], 'synthetic.png', { type: 'image/png' });
      }
      const data = await readImage(file!, kind);
      const clean = redactScan({ text: data, lang, kind }).trim();
      if (!clean) throw new Error('empty');
      if (clean.length > MAX_TEXT) throw new Error('size');
      setInput(clean);
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : '';
      setError(code === 'size' ? t('The image or extracted text exceeds the limit.', 'चित्र या निकाला गया पाठ सीमा से बड़ा है।')
        : code === 'type' ? t('Choose a PNG, JPEG or WebP image.', 'PNG, JPEG या WebP चित्र चुनें।')
        : code === 'timeout' ? t('Text extraction took too long. Try a smaller or clearer screenshot.', 'पाठ निकालने में अधिक समय लगा। छोटा या साफ़ स्क्रीनशॉट आज़माएँ।')
        : t('Could not read this image. Try a clearer file or paste its text in Message.', 'चित्र पढ़ा नहीं जा सका। साफ़ चित्र चुनें या पाठ को संदेश में पेस्ट करें।'));
    } finally {
      setBusy(undefined);
    }
  }

  function scan(event: FormEvent) {
    event.preventDefault();
    if (!prepared || prepared.length > MAX_TEXT || (kind === 'screenshot' && !reviewed)) return;
    setError('');
    setVoiceError('');
    announceResult(analyzeLocal({ text: prepared, lang, kind }, synthetic ? 'demo' : method));
  }

  const uploadMode = kind === 'qr' || kind === 'screenshot';
  const risk = result ? localize(riskLabels[result.level], lang) : '';
  const mode = result ? localize(modeLabels[result.mode], lang) : '';
  const timeline = result ? attackTimeline(result, lang) : [];

  function downloadReport() {
    if (!result) return;
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([safetyReport(result, lang)], { type: 'text/plain;charset=utf-8' }));
    link.href = url;
    link.download = 'scamshield-safety-report.txt';
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function speak() {
    if (!result || !window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') {
      setVoiceError(t('Speech synthesis is unavailable in this browser.', 'इस ब्राउज़र में आवाज़ की सुविधा उपलब्ध नहीं है।'));
      return;
    }
    const utterance = new SpeechSynthesisUtterance([risk, result.action, result.limitation].join('. '));
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    const localVoice = window.speechSynthesis.getVoices().find(voice => voice.localService && voice.lang.toLowerCase().startsWith(lang));
    if (!localVoice) {
      setVoiceError(t('No on-device voice for this language is available.', 'इस भाषा के लिए डिवाइस पर आवाज़ उपलब्ध नहीं है।'));
      return;
    }
    utterance.voice = localVoice;
    setVoiceError('');
    utterance.onerror = event => {
      if (event.error !== 'interrupted' && event.error !== 'canceled') setVoiceError(t('Could not play the warning. Check your browser voices.', 'चेतावनी नहीं सुनाई जा सकी। ब्राउज़र की आवाज़ सेटिंग जाँचें।'));
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div id="top" className="site" data-theme={theme} lang={lang}>
      <a className="skip-link" href="#scanner">{t('Skip to scanner', 'सीधे स्कैनर पर जाएँ')}</a>
      <header ref={topbarRef} className="topbar">
        <div className="shell top-inner">
          <a href="#top" className="brand"><span className="brand-icon"><ShieldCheck size={21} /></span>ScamShield <span>AI</span></a>
          <nav aria-label={t('Main navigation', 'मुख्य नेविगेशन')}>
            <a className="nav-link" href="#scanner">{t('Scanner', 'स्कैनर')}</a>
            <a className="nav-link" href="#benchmark">{t('Benchmark', 'बेंचमार्क')}</a>
            <a className="nav-link nav-report" href="#report" aria-label={t('Report fraud', 'ठगी की रिपोर्ट')}><Phone size={17} /><span>{t('Report fraud', 'ठगी की रिपोर्ट')}</span></a>
            <button type="button" className="icon-button language" disabled={Boolean(busy)} onClick={switchLanguage} aria-label={t('EN · Switch to Hindi', 'हिंदी · अंग्रेज़ी में बदलें')}><Languages size={17} />{lang === 'en' ? 'EN' : 'हिंदी'}</button>
            <button type="button" className="icon-button" onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; setTheme(next); preference('theme', next); }} aria-label={t('Toggle colour theme', 'रंग थीम बदलें')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
          </nav>
        </div>
      </header>

      <main className="shell">
        <section className="hero">
          <div className="hero-content">
            <p className="eyebrow"><span className="status-dot" />{t('Digital fraud prevention for India', 'भारत के लिए डिजिटल धोखाधड़ी से बचाव')}</p>
            <h1>{t('Stop scams before', 'ठगी को रोकें,')}<br /><em>{t('they become losses.', 'नुकसान से पहले।')}</em></h1>
            <p className="hero-copy">{t('Check a suspicious message, link, screenshot or QR code. See the warning signs and decide what to do next.', 'संदिग्ध संदेश, लिंक, स्क्रीनशॉट या QR कोड जाँचें। चेतावनी के संकेत देखें और अगला कदम तय करें।')}</p>
            <div className="hero-actions">
              <a className="primary hero-cta" href="#scanner"><ScanLine size={17} />{t('Open scanner', 'स्कैनर खोलें')}<ArrowDown size={16} /></a>
              <button className="quiet-action" type="button" disabled={Boolean(busy)} onClick={() => showSample(1)}>{t('Try a sample', 'एक नमूना आज़माएँ')}<ArrowRight size={15} /></button>
            </div>
          </div>
          <div className="hero-preview">
            <div className="preview-frame">
              <div className="preview-top"><span><MessageSquare size={16} />{t('Incoming message', 'आया हुआ संदेश')}</span><span className="preview-label">{t('Synthetic example', 'कृत्रिम उदाहरण')}</span></div>
              <div className="preview-body">
                <p>{t('Your bank KYC has expired.', 'आपके बैंक की KYC की समय-सीमा समाप्त हो गई है।')} <mark>{t('Share your OTP', 'अपना OTP भेजें')}</mark> {t('to restore access.', 'ताकि खाता फिर से खुल सके।')}</p>
                <div className="preview-signal"><span className="preview-alert"><TriangleAlert size={18} /></span><div><strong>{t('OTP request detected', 'OTP की माँग मिली')}</strong><p>{t('Use your bank’s official app to check your account.', 'खाता जाँचने के लिए बैंक के आधिकारिक ऐप का इस्तेमाल करें।')}</p></div></div>
              </div>
              <div className="preview-foot"><LockKeyhole size={14} />{t('All scan processing stays on your device', 'पूरी जाँच आपके डिवाइस पर होती है')}</div>
            </div>
          </div>
        </section>

        <section id="scanner" aria-labelledby="scanner-heading" className="workspace" tabIndex={-1}>
          <div className="section-heading">
            <div><h2 id="scanner-heading">{t('Threat scanner', 'खतरे की जाँच')}</h2><p>{t('Choose what you’d like to inspect.', 'चुनें कि आप क्या जाँचना चाहते हैं।')}</p></div>
            <span className="privacy"><LockKeyhole size={14} />{t('On-device only', 'सिर्फ़ डिवाइस पर')}</span>
          </div>
          <div className="workspace-grid">
            <div className="panel scanner-panel">
              <div className="tabs" role="group" aria-label={t('Scan type', 'स्कैन का प्रकार')}>
                {tabs.map(({ id, icon: Icon, name }) => <button key={id} type="button" aria-pressed={kind === id} disabled={Boolean(busy)} onClick={() => { if (kind !== id) select(id); }}><Icon size={17} aria-hidden="true" />{localize(name, lang)}</button>)}
              </div>
              <form onSubmit={scan}>
                {uploadMode && <label className="upload">
                  <span className={busy === 'upload' ? 'upload-icon is-loading' : 'upload-icon'}><Upload size={22} aria-hidden="true" /></span>
                  <span>{busy === 'upload' ? t('Reading image locally…', 'चित्र डिवाइस पर पढ़ा जा रहा है…') : t('Choose an image', 'चित्र चुनें')}</span>
                  <small>PNG, JPEG, WebP · 5 MB</small>
                  <input aria-label={t('Choose an image', 'चित्र चुनें')} type="file" accept="image/png,image/jpeg,image/webp" disabled={Boolean(busy)} onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void upload(file); }} />
                </label>}
                {busy === 'upload' && <span className="sr-only" role="status">{t('Reading image locally', 'चित्र डिवाइस पर पढ़ा जा रहा है')}</span>}
                {(uploadMode || kind === 'url') && <button className="text-button example-button" type="button" disabled={Boolean(busy)} onClick={() => {
                  if (uploadMode) { void upload(undefined, true); return; }
                  select('url');
                  setSynthetic(true);
                  const text = 'sbi.co.in.account-review.example/verify';
                  setInput(text);
                  announceResult(analyzeLocal({ text, lang, kind: 'url' }, 'demo'));
                }}>{t('Try a synthetic example', 'कृत्रिम उदाहरण आज़माएँ')}</button>}
                {(!uploadMode || input) && <>
                  <label htmlFor="artifact">{kind === 'message' ? t('Suspicious message', 'संदिग्ध संदेश') : kind === 'url' ? t('Suspicious URL', 'संदिग्ध URL') : t('Review extracted content', 'निकाले गए पाठ की समीक्षा करें')}</label>
                  <textarea id="artifact" value={input} maxLength={MAX_TEXT} spellCheck={false} autoComplete="off" disabled={Boolean(busy)}
                    placeholder={kind === 'url' ? 'https://example.com' : t('Paste a message from SMS, WhatsApp or email…', 'SMS, WhatsApp या ईमेल का संदेश पेस्ट करें…')}
                    aria-describedby="input-help"
                    onChange={event => { setInput(event.target.value); setReviewed(false); setSample(null); setSynthetic(false); setResult(undefined); setVoiceError(''); setError(''); window.speechSynthesis?.cancel(); }} />
                  <div className="field-meta" id="input-help"><span>{synthetic ? t('Synthetic sample · stays local', 'कृत्रिम नमूना · डिवाइस पर रहता है') : t('No API key or external processing', 'API कुंजी और बाहरी प्रोसेसिंग की जरूरत नहीं')}</span><span>{input.length.toLocaleString(lang)} / 6,000</span></div>
                  {prepared.length > MAX_TEXT && <p className="error" role="alert">{t('Redacted text exceeds 6,000 characters. Shorten the input and retry.', 'गोपनीय जानकारी हटाने के बाद पाठ 6,000 अक्षरों से लंबा है। इसे छोटा करके फिर कोशिश करें।')}</p>}
                </>}
                {kind === 'screenshot' && input && <label className="review"><input type="checkbox" checked={reviewed} disabled={Boolean(busy)} onChange={event => {
                  setReviewed(event.target.checked);
                  if (!event.target.checked) setResult(undefined);
                }} />{t('I reviewed the text and removed private details. The original image stays on this device.', 'मैंने पाठ की समीक्षा की और निजी जानकारी हटा दी। मूल चित्र इस डिवाइस पर रहता है।')}</label>}
                {error && <p className="error" role="alert"><TriangleAlert size={17} aria-hidden="true" />{error}</p>}
                {(kind === 'message' || kind === 'screenshot') && !synthetic && <label className="method-picker">
                  <span>{t('Detection method', 'जाँच का तरीका')}</span>
                  <select value={method} disabled={Boolean(busy)} onChange={event => { setMethod(event.target.value as Exclude<Mode, 'demo'>); setResult(undefined); }}>
                    <option value="hybrid">{localize(modeLabels.hybrid, lang)}</option>
                    <option value="rules">{localize(modeLabels.rules, lang)}</option>
                    <option value="ml">{localize(modeLabels.ml, lang)}</option>
                  </select>
                </label>}
                <div className="form-actions">
                  <button className="primary" type="submit" disabled={!prepared || prepared.length > MAX_TEXT || Boolean(busy) || (kind === 'screenshot' && !reviewed)}><ScanLine size={17} />{t('Analyse for scams', 'ठगी की जाँच करें')}<ArrowRight size={16} /></button>
                  {input && <button type="button" className="text-button" disabled={Boolean(busy)} onClick={() => select(kind)}>{t('Clear', 'साफ़ करें')}</button>}
                </div>
              </form>
              <div className="samples">
                <h3>{t('Explore demo scenarios', 'डेमो उदाहरण देखें')}</h3>
                <div>{samples.map((item, index) => <button key={item.title[0]} type="button" aria-pressed={sample === index} disabled={Boolean(busy)} onClick={() => showSample(index)}>{localize(item.title, lang)}<ChevronRight size={13} /></button>)}</div>
              </div>
            </div>

            <section ref={resultsRef} tabIndex={-1} className="panel results" aria-label={t('Analysis results', 'जाँच का नतीजा')}>
              <div className="result-header"><Activity size={18} /><h3 ref={resultHeadingRef}>{t('Risk assessment', 'जोखिम आकलन')}</h3>{result && <span className="mode">{mode}</span>}</div>
              {result ? <>
                <div ref={scoreRef} className="score-card" data-risk={result.level}>
                  <div className="score-summary">
                    <div className="risk-copy"><strong><span className="risk-dot" />{risk}</strong><p>{localize(categoryLabels[result.category], lang)}</p></div>
                    <div className="score-number" aria-hidden="true">{result.score}<small>/100</small></div>
                  </div>
                  <div className="risk-scale" role="img" aria-label={t(`Heuristic score ${result.score} out of 100`, `संकेत आधारित अंक 100 में से ${result.score}`)} aria-describedby="risk-thresholds">
                    <div className="risk-track">
                      {[[0, 40], [40, 65], [65, 100]].map(([start, end]) => <span key={start}><i style={{ width: `${Math.min(100, Math.max(0, 100 * (result.score - start) / (end - start)))}%` }} /></span>)}
                    </div>
                    <div className="risk-ticks" aria-hidden="true"><span>0</span><span>40</span><span>65</span><span>100</span></div>
                  </div>
                  <span className="sr-only" id="risk-thresholds">{t('Elevated risk begins at 40. High risk begins at 65.', 'बढ़ा हुआ जोखिम 40 अंक से और उच्च जोखिम 65 अंक से शुरू होता है।')}</span>
                  <p className="score-note">{t('Heuristic score · not a probability', 'संकेत आधारित अंक · संभावना नहीं')}</p>
                </div>
                <div className="next-step"><ShieldCheck size={19} aria-hidden="true" /><div><strong>{t('What to do next', 'अब क्या करें')}</strong><p>{result.action}</p></div></div>
                <button className="text-button voice report-download" type="button" onClick={downloadReport}><ArrowDown size={17} aria-hidden="true" />{t('Download safety report', 'सुरक्षा रिपोर्ट डाउनलोड करें')}</button>
                <div className="findings">
                  <h4>{t('Evidence', 'सबूत')}</h4>
                  <p className="score-breakdown">{t(`Rule points ${result.mode === 'ml' ? 0 : result.ruleScore} · ML points ${result.mlPoints} · 100-point cap`, `नियम अंक ${result.mode === 'ml' ? 0 : result.ruleScore} · ML अंक ${result.mlPoints} · अधिकतम 100 अंक`)}</p>
                  {result.evidence.length === 0 && result.mode !== 'ml' && <p>{t('No built-in warning patterns matched.', 'कोई अंतर्निहित चेतावनी पैटर्न नहीं मिला।')}</p>}
                  {result.evidence.map(item => <article key={item.id}><span className="evidence-icon"><TriangleAlert size={16} aria-hidden="true" /></span><div className="evidence-body"><div className="evidence-heading"><strong>{item.title}</strong><span className="rule-points">+{item.weight}</span></div><p>{item.detail}</p><mark dir="auto">{item.quote}</mark></div></article>)}
                  {result.ml && <article className="ai-evidence"><span className="evidence-icon"><Fingerprint size={17} aria-hidden="true" /></span><div className="evidence-body"><strong>{t('Local language model', 'स्थानीय भाषा मॉडल')}</strong><p>{result.mlSuppressed ? t('A safety warning or educational context suppressed the model signal.', 'सुरक्षा चेतावनी या शैक्षिक संदर्भ के कारण मॉडल संकेत दबा दिया गया।') : result.ml.verdict === 'suspicious' ? t('The wording resembles suspicious examples in the training set.', 'शब्दावली प्रशिक्षण सेट के संदिग्ध उदाहरणों से मिलती है।') : result.ml.verdict === 'benign' ? t('The wording resembles legitimate examples in the training set.', 'शब्दावली प्रशिक्षण सेट के सामान्य उदाहरणों से मिलती है।') : t('The model found too little or conflicting evidence.', 'मॉडल को बहुत कम या विरोधाभासी संकेत मिले।')}</p><p>{t('Language patterns can be misleading. Verify the sender independently.', 'भाषा के संकेत भ्रामक हो सकते हैं। भेजने वाले की स्वतंत्र पुष्टि करें।')}</p></div></article>}
                  {!!result.evidence.length && <details className="source-trace">
                    <summary>{t('See highlighted evidence in context', 'संदेश में हाइलाइट किए गए सबूत देखें')}</summary>
                    <p>{t('The analysis cites the highlighted passages. Recognised private fields are masked.', 'जाँच में हाइलाइट किए गए अंशों का संदर्भ है। पहचानी गई निजी जानकारी छिपाई गई है।')}</p>
                    <pre dir="auto" role="region" tabIndex={0} aria-label={t('Redacted source with highlighted evidence', 'हाइलाइट किए गए सबूतों वाला संपादित स्रोत')}>
                      {traceSource(prepared, result.evidence.map(item => item.source)).map(segment =>
                        segment.highlighted ? <mark key={segment.start}>{segment.text}</mark> : <span key={segment.start}>{segment.text}</span>)}
                    </pre>
                  </details>}
                  {timeline.length > 0 && <section className="attack-timeline" aria-labelledby="timeline-heading">
                    <h4 id="timeline-heading">{t('How this could unfold', 'ठगी कैसे आगे बढ़ सकती है')}</h4>
                    <p>{t('Hypothetical progression based on scan signals. No event or loss is confirmed.', 'जाँच के संकेतों पर आधारित काल्पनिक क्रम। किसी घटना या नुकसान की पुष्टि नहीं हुई है।')}</p>
                    <ol role="list">
                      {timeline.map(stage => <li key={stage.title}>
                        <strong>{stage.title}</strong>
                        <p>{stage.consequence}</p>
                        <p>{t('Signals', 'संकेत')} — {stage.signals.join(' · ')}</p>
                        <p className="timeline-prevention">{stage.prevention}</p>
                      </li>)}
                    </ol>
                  </section>}
                  <p className="limitation">{result.limitation}</p>
                  <div className="result-actions">
                    <button className="text-button voice" type="button" onClick={speak}><AudioLines size={17} />{t('Read warning aloud', 'चेतावनी सुनें')}</button>
                    {result.level !== 'low' && <a className="text-button voice" href="#report"><Phone size={15} />{t('Get reporting help', 'रिपोर्ट करने में मदद पाएँ')}</a>}
                  </div>
                  {voiceError && <p className="error" role="alert"><TriangleAlert size={17} aria-hidden="true" />{voiceError}</p>}
                </div>
              </> : <div className="empty"><div><Shield size={37} strokeWidth={1.45} /></div><strong>{t('Ready for your first scan', 'पहली जाँच के लिए तैयार')}</strong><p>{t('Scan something or try a demo to see the evidence and recommended actions here.', 'सबूत और अगले कदम देखने के लिए जाँच करें या डेमो आज़माएँ।')}</p></div>}
            </section>
          </div>
        </section>

        <section id="report" className="report panel">
          <div className="report-icon"><Phone size={25} /></div>
          <div><h2>{t('Already sent money?', 'क्या आपने पैसे भेज दिए हैं?')}</h2><p>{t('Contact your bank or UPI provider immediately. Save transaction IDs and screenshots for your report.', 'तुरंत अपने बैंक या UPI प्रदाता से संपर्क करें। रिपोर्ट के लिए लेन-देन आईडी और स्क्रीनशॉट रखें।')}</p></div>
          <div className="report-links"><a href="tel:1930"><Phone size={15} /> {t('Call 1930', '1930 पर कॉल करें')}</a><a href="https://cybercrime.gov.in/" rel="noreferrer">{t('Official reporting portal', 'आधिकारिक रिपोर्टिंग पोर्टल')}<ArrowUpRight size={15} /></a></div>
        </section>
        <Benchmark lang={lang} />
        <footer><span><Check size={14} /> {offlineReady ? t('Ready for offline scans', 'ऑफ़लाइन जाँच के लिए तैयार') : t('Scanned links are never opened', 'स्कैन किए गए लिंक कभी नहीं खोले जाते')}</span><a href="#top"><ArrowLeft size={14} />{t('Back to top', 'ऊपर जाएँ')}</a></footer>
      </main>
    </div>
  );
}
