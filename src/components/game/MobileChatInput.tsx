'use client';

import { Send } from 'lucide-react';
import { ChatItem } from '@/types/game';

interface MobileChatInputProps {
  iAmDrawer: boolean;
  guess: string;
  chat: ChatItem[];
  onGuessChange: (value: string) => void;
  onSendGuess: () => void;
}

export default function MobileChatInput({
  iAmDrawer,
  guess,
  chat,
  onGuessChange,
  onSendGuess,
}: MobileChatInputProps) {
  if (iAmDrawer) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSendGuess();
    }
  };

  return (
    <>
      {/* Bottom Chat Input */}
      <div className="lg:hidden mt-4 bg-black/90 backdrop-blur-sm border border-white/10 rounded-lg p-3">
        <div className="flex gap-2">
          <input
            value={guess}
            onChange={(e) => onGuessChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your guess…"
            className="flex-1 rounded-lg border border-white/10 bg-white/10 px-3 py-2 outline-none focus:border-cyan-400 transition-colors placeholder:text-white/40 text-white text-sm"
          />
          <button
            onClick={onSendGuess}
            className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-600 transition-colors flex-shrink-0"
            aria-label="Send guess"
          >
            <Send className="h-4 w-4 text-white" />
          </button>
        </div>
      </div>

      {/* Recent Chat Messages */}
      <div className="lg:hidden mt-2 mb-4">
        <div className="bg-black/20 backdrop-blur-sm rounded-lg border border-white/10 p-2 max-h-32 overflow-y-auto">
          <div className="text-xs text-white/60 mb-1">Recent Messages:</div>
          {chat.slice(-5).map((m, idx) => {
            const isHint = m.id === 'hint';
            const isError = m.id === 'error';
            const isSystem = m.id === 'system' || m.id === 'server';
            
            if (isSystem || isHint || isError) {
              return (
                <div key={idx} className={`text-xs mb-1 text-center py-1 px-2 rounded ${
                  isHint ? 'text-yellow-300 bg-yellow-500/20' :
                  isError ? 'text-red-300 bg-red-500/20' :
                  'text-blue-300 bg-blue-500/20'
                }`}>
                  {m.msg}
                </div>
              );
            }
            
            return (
              <div key={idx} className="text-xs mb-1 py-1">
                <span className="text-cyan-400 font-medium mr-1">{m.name}:</span>
                <span className="text-white/90">{m.msg}</span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}