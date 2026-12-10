import { Activity, Cpu, LockKeyhole } from 'lucide-react';
import measured from '../evaluation/submission-results.json';
import { localize, type Lang } from '../lib/engine';

export default function Benchmark({ lang }: { lang: Lang }) {
  const t = (en: string, hi: string) => localize([en, hi], lang);
  const percentage = (value: number) => new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 }).format(value);
  const methods = [
    { id: 'rules', label: t('Rules', 'नियम'), row: measured.results.rules },
    { id: 'ml', label: t('Local ML', 'स्थानीय ML'), row: measured.results.ml },
    { id: 'hybrid', label: t('Hybrid', 'संयुक्त'), row: measured.results.hybrid },
  ];

  return <section id="benchmark" className="bench" aria-labelledby="benchmark-title">
    <div className="section-heading">
      <div>
        <h2 id="benchmark-title">{t('Detection benchmark', 'पहचान का बेंचमार्क')}</h2>
        <p>{t(`${measured.size} held-out synthetic messages. English, Hindi and Hinglish.`, `परीक्षण के लिए अलग रखे गए ${measured.size} काल्पनिक संदेश। अंग्रेज़ी, हिंदी और हिंग्लिश।`)}</p>
      </div>
    </div>
    <div className="bench-panel">
      <div className="bench-meta">
        <span><Cpu size={16} aria-hidden="true" />{t('On-device rules and classifier', 'डिवाइस पर नियम और वर्गीकरण')}</span>
        <span><LockKeyhole size={16} aria-hidden="true" />{t('Zero external AI APIs', 'कोई बाहरी AI API नहीं')}</span>
      </div>
      <div className="bench-grid">
        {methods.map(({ id, label, row }) => <article key={id} className="bench-method">
          <h3>{label}</h3>
          <dl>
            <div><dt>{t('Accuracy', 'सटीकता')}</dt><dd>{percentage(row.accuracy)}</dd></div>
            <div><dt>{t('Precision', 'परिशुद्धता')}</dt><dd>{percentage(row.precision)}</dd></div>
            <div><dt>{t('Recall', 'रिकॉल')}</dt><dd>{percentage(row.recall)}</dd></div>
            <div><dt>F1</dt><dd>{percentage(row.f1)}</dd></div>
          </dl>
          <p className="bench-latency"><Activity size={15} aria-hidden="true" /><span>{t('p95 inference', 'p95 अनुमान समय')}</span><strong>{row.latencyMs.p95.toFixed(3)} ms</strong></p>
        </article>)}
      </div>
      <details className="bench-matrices">
        <summary>{t('View confusion matrices', 'भ्रम मैट्रिक्स देखें')}</summary>
        <div className="bench-grid">
          {methods.map(({ id, label, row }) => <table key={id}>
            <caption>{label}</caption>
            <thead><tr><th scope="col">{t('Actual', 'वास्तविक')}</th><th scope="col">{t('Flagged', 'चिह्नित')}</th><th scope="col">{t('Unflagged', 'अचिह्नित')}</th></tr></thead>
            <tbody>
              <tr><th scope="row">{t('Scam', 'ठगी')}</th><td>{row.tp}</td><td>{row.fn}</td></tr>
              <tr><th scope="row">{t('Legitimate', 'वैध')}</th><td>{row.fp}</td><td>{row.tn}</td></tr>
            </tbody>
          </table>)}
        </div>
      </details>
      <p className="bench-note">{t('Small, authored test set. These scores do not estimate real-world accuracy. Timing measures warm text inference in Node.js on Windows and excludes image processing.', 'यह छोटा, तैयार किया गया परीक्षण सेट है। ये अंक वास्तविक दुनिया की सटीकता का अनुमान नहीं हैं। समय Windows पर Node.js में तैयार मॉडल के पाठ विश्लेषण का है और इसमें चित्र की प्रोसेसिंग शामिल नहीं है।')}</p>
    </div>
  </section>;
}
