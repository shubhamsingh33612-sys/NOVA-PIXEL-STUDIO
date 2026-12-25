import { Check, ChevronDown, Copy, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { SectionHeader } from '../shared/components/SectionHeader';
import { Surface } from '../shared/components/Surface';
import { Button } from '../shared/components/Button';
import type { RoutePath } from '../types/platform';

interface HelpSupportPageProps {
  readonly onNavigate: (route: RoutePath) => void;
}

interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'local-processing',
    question: 'Are my photos uploaded to a server?',
    answer:
      'No. Both the NOVA PIXEL STUDIO website and the Android app process images locally on your device. This website includes zero image-upload endpoints.',
  },
  {
    id: 'canvas-processing',
    question: 'Which formats are supported by the browser tools?',
    answer:
      'Inputs accept JPG, JPEG, PNG, WEBP, BMP, GIF, and AVIF where your browser can decode them. Outputs encode to JPG, PNG, or WEBP via local HTML5 Canvas. Animated GIFs are rendered as a static single frame, and browsers without native WEBP encoding will report fallback behavior explicitly.',
  },
  {
    id: 'adding-tools',
    question: 'How are new tools added to NOVA PIXEL STUDIO?',
    answer:
      'Each new tool is created as an isolated directory under src/tools/ with config, validation, engine contract, and a lazy-loaded view, then registered via registerToolPlugin(). It automatically appears in All Tools, search, and routing.',
  },
  {
    id: 'theme-storage',
    question: 'Where are my theme preference and recent tool history saved?',
    answer:
      'They are saved strictly inside your browser localStorage under nova-pixel-website:workspace-v1. You can inspect or clear that data anytime from My Workspace.',
  },
  {
    id: 'android-launch',
    question: 'When will NOVA PIXEL STUDIO launch on Google Play?',
    answer:
      'The planned Google Play launch target is 08 August 2027. Visit the Android App page for verified technical details and optional HTTPS release manifest checking.',
  },
];

const SUPPORT_EMAIL = (import.meta.env.VITE_SUPPORT_EMAIL ?? '').trim();

export default function HelpSupportPage({ onNavigate }: HelpSupportPageProps) {
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [draftedMessage, setDraftedMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (item) =>
        item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
    );
  }, [faqQuery]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName || cleanName.length < 2) {
      setFormError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < 10) {
      setFormError('Please write a message of at least 10 characters.');
      return;
    }

    setFormError(null);
    const formatted = [
      'NOVA PIXEL STUDIO — Support Message',
      `Name: ${cleanName}`,
      `Email: ${cleanEmail}`,
      '',
      cleanMessage,
    ].join('\n');
    setDraftedMessage(formatted);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!draftedMessage) return;
    try {
      await navigator.clipboard.writeText(draftedMessage);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
      <SectionHeader
        indexLabel="Support"
        title="Help & Support"
        description="Find answers about the modular platform, local browser storage, and Android companion app, or draft a support message."
      />

      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Filter questions…"
              aria-label="Filter frequently asked questions"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {filteredFaqs.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
          {filteredFaqs.length === 0 && (
            <p className="py-6 text-sm text-slate-600 dark:text-slate-300">
              No FAQ entries matched your search.
            </p>
          )}
        </div>
      </section>

      <Surface padding="lg" className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Support Message Composer
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            This static website has no backend mail server connected. Validate and prepare your
            message here, then copy it to send through your preferred email client
            {SUPPORT_EMAIL ? ` (${SUPPORT_EMAIL})` : ''}.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="support-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Your name
              </label>
              <input
                id="support-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="support-email"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Email address
              </label>
              <input
                id="support-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="support-message"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Message
            </label>
            <textarea
              id="support-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your question, feedback, or tool request…"
              className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white resize-y"
            />
          </div>

          {formError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Prepare message</Button>
            <Button variant="ghost" onClick={() => onNavigate('/privacy')}>
              Read Privacy Policy
            </Button>
          </div>
        </form>

        {draftedMessage && (
          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              Message ready to copy (not sent automatically — no mail server configured)
            </p>
            <pre className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
              {draftedMessage}
            </pre>
            <Button variant="secondary" size="sm" onClick={handleCopy}>
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy message'}
            </Button>
          </div>
        )}
      </Surface>
    </div>
  );
}
