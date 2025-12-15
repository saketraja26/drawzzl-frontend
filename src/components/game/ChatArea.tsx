'use client';

import { useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import { ChatItem } from '@/types/game';

interface ChatAreaProps {
  iAmDrawer: boolean;
  chat: ChatItem[];
  guess: string;
  onGuessChange: (value: string) => void;
  onSendGuess: () => void;
  className?: string;
}

export default function ChatArea({
  iAmDrawer,
  chat,
  guess,
  onGuessChange,
  onSendGuess,
  className = '',
}: ChatAreaProps) {
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSendGuess();
    }
  };

  return (
    <div className={`rounded-2xl border border-white/10 bg-white/5 p-4 md:p-6 transition-all hover:border-white/20 ${className}`}>
      <h3 className="text-lg font-semibold mb-3">{iAmDrawer ? 'Chat' : 'Guess / Chat'}</h3>
      <div className="h-64 md:h-80 overflow-y-auto rounded-lg border border-white/10 bg-black/30 p-3">
        {chat.map((m, idx) => {
          const isHint = m.id === 'hint';
          const isError = m.id === 'error';
          const isSystem = m.id === 'system' || m.id === 'server';
          
          if (isSystem || isHint || isError) {
            return (
              <div key={idx} className={`text-sm mb-2 text-center py-1 px-2 rounded ${
                isHint ? 'text-yellow-300 bg-yellow-500/10' :
                isError ? 'text-red-300 bg-red-500/10' :
                'text-blue-300 bg-blue-500/10'
              }`}>
                {m.msg}
              </div>
            );
          }
          
          return (
            <div key={idx} className="text-sm mb-1.5">
              <span className="text-cyan-400 font-medium mr-1.5">{m.name}:</span>
              <span className="text-white/90">{m.msg}</span>
            </div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      {!iAmDrawer && (
        <div className="mt-3 flex gap-2">
          <input
            value={guess}
            onChange={(e) => onGuessChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your guess…"
            className="flex-1 rounded-lg border border-white/10 bg-white/10 px-3 py-2 outline-none focus:border-cyan-400 transition-colors placeholder:text-white/40 text-white"
          />
          <button
            onClick={onSendGuess}
            className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-600 transition-colors"
            aria-label="Send guess"
          >
            <Send className="h-4 w-4 text-white" />
          </button>
        </div>
      )}
    </div>
  );
}