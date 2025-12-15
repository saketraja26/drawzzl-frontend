'use client';

import { Clock } from 'lucide-react';

interface MobileHUDProps {
  gameStarted: boolean;
  timeLeft: number;
  round: number;
  maxRounds: number;
  roomId: string;
  copied: boolean;
  iAmDrawer: boolean;
  currentWord?: string;
  wordHint: string;
  onCopyCode: () => void;
}

export default function MobileHUD({
  gameStarted,
  timeLeft,
  round,
  maxRounds,
  roomId,
  copied,
  iAmDrawer,
  currentWord,
  wordHint,
  onCopyCode,
}: MobileHUDProps) {
  if (!gameStarted) return null;

  return (
    <div className="md:hidden mb-3 mt-2 bg-black/60 backdrop-blur-sm rounded-lg border border-white/20 p-3 shadow-lg">
      <div className="flex items-center justify-between text-sm">
        {/* Left: Timer and Round */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-yellow-400">
            <Clock className="h-4 w-4" />
            <span className="font-bold">{timeLeft}s</span>
          </div>
          <div className="text-white/80">
            Round {round}/{maxRounds}
          </div>
        </div>
        
        {/* Right: Room Code (Compact) */}
        <button
          onClick={onCopyCode}
          className={`px-2 py-1 rounded text-xs font-medium transition-all ${
            copied 
              ? 'bg-green-400/20 text-green-300' 
              : 'bg-white/10 text-white/70 hover:bg-white/20'
          }`}
        >
          {copied ? '✓' : roomId}
        </button>
      </div>
      
      {/* Word Hint - Full width on second line */}
      <div className="mt-2 text-center">
        {iAmDrawer ? (
          <span className="text-amber-300 font-bold text-base">
            Draw: {currentWord}
          </span>
        ) : (
          <span className="text-cyan-300 font-bold text-base tracking-wider">
            {wordHint || 'Guess the word!'}
          </span>
        )}
      </div>
    </div>
  );
}