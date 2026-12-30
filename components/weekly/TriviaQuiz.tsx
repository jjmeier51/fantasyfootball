"use client";

import { useState } from "react";
import clsx from "clsx";
import { Check, HelpCircle, X } from "lucide-react";

type Q = { q: string; options: string[]; answer: number; explain: string };

export default function TriviaQuiz({ questions, title = "Title game trivia" }: { questions: Q[]; title?: string }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const answered = picked.filter((p) => p !== null).length;
  const right = picked.filter((p, i) => p === questions[i].answer).length;
  const verdict = right === questions.length ? "Perfect. You might be the commissioner." : right >= questions.length - 1 ? "Strong. You've been paying attention." : right >= questions.length / 2 ? "Not bad. Respectable." : "Rough. Read the wrap-ups more.";

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="eyebrow mb-1 flex items-center gap-1.5"><HelpCircle size={12} /> Quiz</div>
          <h3 className="font-display text-2xl leading-tight">{title}</h3>
        </div>
        <div className="text-sm tabular text-text-2">{answered ? <><span className="text-gold font-semibold">{right}</span> / {answered} right</> : `${questions.length} questions`}</div>
      </div>
      <ol className="mt-5 space-y-5">
        {questions.map((q, i) => {
          const p = picked[i];
          return (
            <li key={i}>
              <div className="text-sm font-semibold text-text"><span className="text-muted mr-1.5 tabular">{i + 1}.</span>{q.q}</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {q.options.map((o, j) => {
                  const isAns = j === q.answer;
                  return (
                    <button key={j} type="button" disabled={p !== null}
                      onClick={() => setPicked((cur) => cur.map((x, k) => (k === i ? j : x)))}
                      className={clsx(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors",
                        p === null && "border-border text-text-2 hover:border-gold/60 hover:text-text",
                        p !== null && isAns && "border-good/60 bg-good/15 text-good",
                        p !== null && p === j && !isAns && "border-bad/60 bg-bad/15 text-bad",
                        p !== null && p !== j && !isAns && "border-border text-muted opacity-60",
                      )}>
                      {p !== null && isAns && <Check size={14} />}
                      {p === j && !isAns && <X size={14} />}
                      {o}
                    </button>
                  );
                })}
              </div>
              {p !== null && <p className="mt-2 text-sm text-text-2 leading-relaxed">{q.explain}</p>}
            </li>
          );
        })}
      </ol>
      {answered === questions.length && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="font-display text-lg">{right} of {questions.length}. {verdict}</div>
          <button type="button" onClick={() => setPicked(questions.map(() => null))} className="text-sm text-gold hover:underline">Try again</button>
        </div>
      )}
    </div>
  );
}
