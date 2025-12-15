'use client';

import { Crown, Pencil } from 'lucide-react';
import { AvatarDisplay } from '../AvatarCreator';
import { Player } from '@/types/game';

interface PlayerCardProps {
  player: Player;
  index: number;
  isCurrentUser: boolean;
  variant?: 'full' | 'compact';
}

export default function PlayerCard({ 
  player, 
  index, 
  isCurrentUser, 
  variant = 'full' 
}: PlayerCardProps) {
  if (variant === 'compact') {
    return (
      <div
        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs whitespace-nowrap flex-shrink-0 ${
          isCurrentUser
            ? 'border-yellow-400 bg-yellow-400/20'
            : 'border-white/20 bg-white/10'
        }`}
      >
        <AvatarDisplay avatar={player.avatar || [0, 0, 0, 0]} size={16} />
        <span className="font-medium text-white">
          {player.name}
          {index === 0 && <Crown className="inline h-2 w-2 ml-0.5 text-fuchsia-300" />}
          {player.isDrawer && <Pencil className="inline h-2 w-2 ml-0.5 text-amber-300" />}
        </span>
        <span className="text-yellow-400 font-bold">{player.score}</span>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-between rounded-lg md:rounded-xl border p-2 md:px-3 md:py-2.5 text-white/80 transition-all hover:scale-[1.01] ${
        isCurrentUser
          ? 'border-yellow-400 bg-yellow-400/10 hover:bg-yellow-400/20'
          : 'border-white/10 bg-white/5 hover:bg-white/10'
      }`}
    >
      {/* Left: Avatar */}
      <div className="flex items-center gap-2 md:gap-3 flex-1 min-w-0">
        <AvatarDisplay avatar={player.avatar || [0, 0, 0, 0]} size={24} />
        
        {/* Middle: Name and Badges */}
        <div className="flex items-center gap-1 md:gap-2 flex-1 min-w-0">
          <span className="font-medium text-sm md:text-base truncate">
            {player.name}
            {isCurrentUser && (
              <span className="text-yellow-300 text-xs ml-1 font-normal hidden md:inline">(You)</span>
            )}
          </span>
          
          {/* Compact badges for mobile */}
          <div className="flex gap-1">
            {index === 0 && (
              <span className="inline-flex items-center gap-0.5 rounded border border-fuchsia-400/30 bg-fuchsia-400/10 px-1 py-0.5 text-[9px] md:text-[10px] font-semibold uppercase tracking-wide text-fuchsia-100">
                <Crown className="h-2 w-2 md:h-3 md:w-3" />
                <span className="hidden md:inline">Host</span>
              </span>
            )}
            {player.isDrawer && (
              <span className="inline-flex items-center gap-0.5 rounded border border-amber-400/30 bg-amber-400/10 px-1 py-0.5 text-[9px] md:text-[10px] font-semibold uppercase tracking-wide text-amber-100">
                <Pencil className="h-2 w-2 md:h-3 md:w-3" />
                <span className="hidden md:inline">Drawer</span>
              </span>
            )}
          </div>
        </div>
      </div>
      
      {/* Right: Score */}
      <div className="text-right flex-shrink-0">
        <span className="text-yellow-400 font-bold text-sm md:text-base">{player.score}</span>
        <span className="text-white/40 text-xs ml-1 hidden md:inline">pts</span>
      </div>
    </div>
  );
}