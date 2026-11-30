import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { AppView, SurveyAnswers } from '../types/homebuying';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface HomebuyingChatbotProps {
  answers: SurveyAnswers;
  currentView: AppView;
}

const STARTER_QUESTIONS = [
  'How much down payment do I really need?',
  'What DMV first-time buyer grants exist?',
  'What is PMI and how can I avoid it?',
  'How do I get pre-approved for a mortgage?',
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi, I'm Homie! Ask me anything about mortgages, down payments, closing costs, or DMV buyer programs. I'll keep every answer short and easy to follow.",
};

const STAGE_LABELS: Record<AppView, string> = {
  welcome: 'Welcome screen',
  survey: 'First Step survey',
  explore: 'Explore Options homes',
  'search-kit': 'Start Searching kit',
  'assistance-finance': 'Investigate Assistance & Finance Options',
  'neighborhood-quiz': 'DMV Neighborhood Quiz',
  guides: 'Guides & Tips',
};

function renderCleanReply(text: string): React.ReactNode {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const elements: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    elements.push(
      <ul key={keyPrefix} className="mt-1.5 space-y-1 list-disc pl-5">
        {bulletBuffer.map((item, idx) => (
          <li key={idx} className="text-sm leading-relaxed">
            {item}
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((line, idx) => {
    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1].replace(/\*\*/g, ''));
    } else {
      flushBullets(`b-${idx}`);
      elements.push(
        <p key={`p-${idx}`} className={idx > 0 ? 'mt-1.5 text-sm leading-relaxed' : 'text-sm leading-relaxed'}>
          {line.replace(/\*\*/g, '')}
        </p>
      );
    }
  });
  flushBullets('b-end');

  return elements;
}

export const HomebuyingChatbot: React.FC<HomebuyingChatbotProps> = ({
  answers,
  currentView,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, isOpen]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const apiHistory = nextMessages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiHistory,
          buyerContext: {
            areas: answers.areas,
            monthlyBudget: answers.monthlyBudget,
            isFirstTimeBuyer: answers.isFirstTimeBuyer,
            creditBand: answers.creditBand,
            currentStage: STAGE_LABELS[currentView],
          },
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Could not get a response right now.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply as string,
        },
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Something went wrong. Please try asking again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setErrorMsg(null);
    setInput('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {isOpen && (
        <section
          aria-label="Homie homebuying assistant"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[390px] max-h-[min(560px,calc(100vh-7rem))] bg-[#FFFFFF] border border-[#CFC9DB] rounded-2xl shadow-xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#3A2B6D] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#CE4C6D] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold leading-tight truncate">
                  Homie
                </h2>
                <p className="text-sm text-white/85 truncate">Simple, short answers</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  aria-label="Clear chat conversation"
                  title="Start a new chat"
                  className="p-2 rounded-full text-white/85 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Homie"
                className="p-2 rounded-full text-white/85 hover:bg-white/15 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#FBF8F4]"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? 'bg-[#CE4C6D] text-white rounded-br-sm'
                        : 'bg-[#FFFFFF] border border-[#E0DAE8] text-[#1B1633] rounded-bl-sm'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-sm leading-relaxed">{msg.text}</p>
                    ) : (
                      renderCleanReply(msg.text)
                    )}
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && !loading && (
              <div className="pt-1 space-y-2">
                <p className="text-sm font-semibold text-[#3E3757]">Quick questions to try:</p>
                <div className="flex flex-wrap gap-2">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendQuestion(q)}
                      className="text-left px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#CFC9DB] text-sm font-medium text-[#3A2B6D] hover:border-[#269789] hover:bg-[#EEBC8E]/20 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-[#FFFFFF] border border-[#E0DAE8] text-sm font-medium text-[#3E3757]">
                  Thinking...
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#CE4C6D]/12 border border-[#CE4C6D]/40 text-sm font-medium text-[#9F2D4B]">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[#FFFFFF] border-t border-[#E0DAE8] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Homie a homebuying question..."
              maxLength={500}
              disabled={loading}
              aria-label="Ask Homie a homebuying question"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#CFC9DB] bg-[#FBF8F4] text-sm text-[#1B1633] placeholder:text-[#5B5473] focus:outline-none focus:border-[#3A2B6D] focus:bg-[#FFFFFF]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="p-2.5 rounded-xl bg-[#269789] text-white hover:bg-[#196F65] transition-colors disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close Homie chat' : 'Open Homie chat'}
        className="inline-flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-[#3A2B6D] text-white text-sm font-bold shadow-lg border-2 border-[#EEBC8E]/70 hover:bg-[#CE4C6D] hover:border-white transition-colors"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" />
            <span>Close Homie</span>
          </>
        ) : (
          <>
            <MessageCircle className="w-4 h-4" />
            <span>Ask Homie</span>
          </>
        )}
      </button>
    </div>
  );
};
