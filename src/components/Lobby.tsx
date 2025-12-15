'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { socket } from '@/lib/socket';
import Canvas from './Canvas';
import LandingPage from './LandingPage';
import GameSettings from './GameSettings';
import PointsIndicator from './PointsIndicator';
import RoundResults from './RoundResults';
import FinalResults from './FinalResults';
import { AvatarDisplay } from './AvatarCreator';
import { MobileHUD, WordSelectionModal, ChatArea, PlayerCard, MobileChatInput } from './game';
import { Player, ChatItem, GameSettingsData, RoundResultsData, WordSelectionScore } from '@/types/game';
import { Crown, Loader2, Send, Clock, Settings, Share2, Check, Pencil } from 'lucide-react';

function Lobby() {
  // view state
  const [mounted, setMounted] = useState(false);

  // room state
  const [roomId, setRoomId] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [isCreator, setIsCreator] = useState(false);

  // game state
  const [gameStarted, setGameStarted] = useState(false);
  const [iAmDrawer, setIAmDrawer] = useState(false);
  const [currentWord, setCurrentWord] = useState<string | undefined>(undefined);
  const [wordHint, setWordHint] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [round, setRound] = useState<number>(1);
  const [maxRounds, setMaxRounds] = useState<number>(3);

  // chat / guess
  const [chat, setChat] = useState<ChatItem[]>([]);
  const [guess, setGuess] = useState('');




  // settings
  const [showSettings, setShowSettings] = useState(false);
  const [gameSettings, setGameSettings] = useState<GameSettingsData>({
    rounds: 3,
    drawTime: 60,
    wordCount: 3,
    customWords: '',
    customWordProbability: 0,
    maxPlayers: 8,
  });

  // word selection
  const [wordChoices, setWordChoices] = useState<string[]>([]);
  const [selectingWord, setSelectingWord] = useState(false);
  const [wordSelectionTime, setWordSelectionTime] = useState(5);
  const [wordSelectionScores, setWordSelectionScores] = useState<WordSelectionScore[]>([]);

  // round results
  const [showRoundResults, setShowRoundResults] = useState(false);
  const [roundResultsData, setRoundResultsData] = useState<RoundResultsData | null>(null);

  // final results
  const [showFinalResults, setShowFinalResults] = useState(false);

  // copy animation
  const [copied, setCopied] = useState(false);

  // derived
  const me = useMemo(
    () => players.find((p) => p.id === socket.id),
    [players]
  );

  // Use isCreator from backend (tracks original room owner)
  // This is set by roomCreated/roomJoined/hostTransferred events

  useEffect(() => {
    setMounted(true);

    // Try to reconnect if we have stored session
    const storedRoomId = localStorage.getItem('drawzzl_roomId');
    const storedSessionId = localStorage.getItem('drawzzl_sessionId');
    
    if (storedRoomId && storedSessionId && socket.connected) {
      console.log('Attempting to reconnect to room:', storedRoomId);
      socket.emit('reconnectRoom', { roomId: storedRoomId, sessionId: storedSessionId });
    }

    // ----- handlers from server -----
    const onRoomCreated = (data: { roomId: string; playerId: string; isHost?: boolean; sessionId?: string }) => {
      setRoomId(data.roomId);
      setIsCreator(data.isHost ?? true);
      if (data.sessionId) {
        // Store session info
        localStorage.setItem('drawzzl_roomId', data.roomId);
        localStorage.setItem('drawzzl_sessionId', data.sessionId);
      }
    };

    const onRoomJoined = (data: { 
      roomId: string; 
      isHost?: boolean; 
      sessionId?: string;
      isDrawer?: boolean;
      gameState?: { gameStarted: boolean; round: number; maxRounds: number };
    }) => {
      setRoomId(data.roomId);
      setIsCreator(data.isHost ?? false);
      
      // Handle drawer state restoration
      if (data.isDrawer && data.gameState?.gameStarted) {
        console.log('🎨 DRAWER STATE RESTORED: Setting up drawing interface');
        setIAmDrawer(true);
        setGameStarted(true);
        setRound(data.gameState.round || 1);
        setMaxRounds(data.gameState.maxRounds || 3);
        
        setChat((c) => [
          ...c,
          { id: 'system', name: 'System', msg: 'Drawing privileges restored! You can continue drawing.' },
        ]);
      }
      
      if (data.sessionId) {
        // Store session info
        localStorage.setItem('drawzzl_roomId', data.roomId);
        localStorage.setItem('drawzzl_sessionId', data.sessionId);
      }
    };

    const onReconnected = (data: { 
      roomId: string; 
      isHost: boolean;
      playerData: Player;
      gameState: { gameStarted: boolean; round: number; maxRounds: number };
    }) => {
      setRoomId(data.roomId);
      setIsCreator(data.isHost);
      setGameStarted(data.gameState.gameStarted);
      setRound(data.gameState.round);
      setMaxRounds(data.gameState.maxRounds);
      
      // Handle drawer state restoration for reconnection
      if (data.playerData.isDrawer && data.gameState.gameStarted) {
        console.log('🎨 DRAWER STATE RESTORED ON RECONNECT: Setting up drawing interface');
        setIAmDrawer(true);
        
        setChat((c) => [
          ...c,
          { id: 'system', name: 'System', msg: 'Reconnected successfully! Drawing privileges restored.' },
        ]);
      } else {
        setChat((c) => [
          ...c,
          { id: 'system', name: 'System', msg: 'Reconnected successfully!' },
        ]);
      }
      
      console.log('Reconnected to room:', data.roomId);
    };

    const onHostTransferred = (data: { isHost: boolean }) => {
      setIsCreator(data.isHost);
      setChat((c) => [
        ...c,
        { id: 'system', name: 'System', msg: 'You are now the host!' },
      ]);
    };

    const onPlayerJoined = (data: { players: Player[] }) => {
      setPlayers(data.players || []);
    };

    const onGameStarted = (d: {
      drawerId: string;
      wordHint: string;
      timeLeft: number;
      round?: number;
      maxRounds?: number;
      players?: Player[];
    }) => {
      setGameStarted(true);
      setCurrentWord(undefined);
      setWordHint(d.wordHint);
      setTimeLeft(d.timeLeft ?? 60);
      setRound(d.round ?? 1);
      setMaxRounds(d.maxRounds ?? 3);
      setIAmDrawer(socket.id === d.drawerId);
      
      // Clear word selection state
      setSelectingWord(false);
      setWordChoices([]);
      setWordSelectionScores([]);
      
      // Update players with reset scores and drawer flags
      if (d.players) {
        console.log('🔄 GAME STARTED: Updating players with reset scores', d.players);
        setPlayers(d.players);
      } else {
        // Fallback: Mark drawer flag on existing list
        setPlayers((prev) =>
          prev.map((p) => ({ ...p, isDrawer: p.id === d.drawerId }))
        );
      }
    };

    const onYourWord = ({ word }: { word: string }) => {
      setCurrentWord(word);
    };

    const onTick = ({ timeLeft }: { timeLeft: number }) => {
      setTimeLeft(timeLeft);
    };

    const onCorrectGuess = (p: {
      playerId: string;
      name: string;
      points: number;
      total: number;
    }) => {
      // Show in chat that player guessed correctly
      setChat((c) => [
        ...c,
        { id: 'system', name: 'System', msg: `${p.name} guessed the word!` },
      ]);
      // update that player's score locally
      setPlayers((prev) =>
        prev.map((pl) =>
          pl.id === p.playerId ? { ...pl, score: p.total } : pl
        )
      );
    };

    const onTurnEnded = (d: {
      word: string;
      correctGuessers: string[];
      drawerBonus: number;
      players: Array<{ id: string; name: string; score: number; avatar?: number[]; roundPoints?: number }>;
    }) => {
      // Show word in chat
      setChat((c) => [
        ...c,
        { id: 'system', name: 'System', msg: `The word was: ${d.word}` },
      ]);

      // Show round results screen
      setRoundResultsData({
        word: d.word,
        players: d.players,
        correctGuessers: d.correctGuessers,
      });
      setShowRoundResults(true);

      // Update player scores
      setPlayers(d.players);

      // Hide round results after 5 seconds
      setTimeout(() => {
        setShowRoundResults(false);
        setRoundResultsData(null);
      }, 5000);

      setCurrentWord(undefined);
      setWordHint('');
      setIAmDrawer(false);
    };

    const onGameOver = (d: { players: Player[] }) => {
      // Update players and show final results
      setPlayers(d.players);
      setGameStarted(false);
      setShowFinalResults(true);
      setCurrentWord(undefined);
      setWordHint('');
      setTimeLeft(0);
      setRound(1);
    };

    const onChat = ({ id, name, msg }: ChatItem) => {
      setChat((c) => [...c, { id, name, msg }]);
    };

    const onCloseGuess = ({ message }: { message: string }) => {
      setChat((c) => [
        ...c,
        { id: 'hint', name: '💡 Hint', msg: message },
      ]);
    };

    const onHintUpdate = ({ wordHint }: { wordHint: string }) => {
      setWordHint(wordHint);
      // Don't show hint messages in chat anymore
    };

    const onError = (data: { message: string }) => {
      setChat((c) => [
        ...c,
        { id: 'error', name: 'Error', msg: data.message },
      ]);
    };

    const onSettingsUpdated = (settings: any) => {
      setGameSettings({
        rounds: settings.rounds,
        drawTime: settings.drawTime,
        wordCount: settings.wordCount,
        customWords: settings.customWords,
        customWordProbability: settings.customWordProbability,
        maxPlayers: settings.maxPlayers,
      });
      setChat((c) => [
        ...c,
        { id: 'system', name: 'System', msg: 'Game settings updated' },
      ]);
    };

    const onSelectWord = ({ words, timeLimit, scores }: { words: string[]; timeLimit: number; scores: Array<{ name: string; score: number; avatar?: number[] }> }) => {
      setWordChoices(words);
      setSelectingWord(true);
      setWordSelectionTime(timeLimit);
      setWordSelectionScores(scores || []);
    };

    const onDrawerSelecting = ({ scores }: { scores: Array<{ name: string; score: number; avatar?: number[] }> }) => {
      setSelectingWord(true);
      setWordSelectionScores(scores || []);
      setChat((c) => [
        ...c,
        { id: 'system', name: 'System', msg: 'Drawer is selecting a word...' },
      ]);
    };

    // subscribe
    socket.on('roomCreated', onRoomCreated);
    socket.on('roomJoined', onRoomJoined);
    socket.on('reconnected', onReconnected);
    socket.on('hostTransferred', onHostTransferred);
    socket.on('playerJoined', onPlayerJoined);
    socket.on('gameStarted', onGameStarted);
    socket.on('yourWord', onYourWord);
    socket.on('tick', onTick);
    socket.on('correctGuess', onCorrectGuess);
    socket.on('turnEnded', onTurnEnded);
    socket.on('gameOver', onGameOver);
    socket.on('chat', onChat);
    socket.on('closeGuess', onCloseGuess);
    socket.on('hintUpdate', onHintUpdate);
    socket.on('settingsUpdated', onSettingsUpdated);
    socket.on('selectWord', onSelectWord);
    socket.on('drawerSelecting', onDrawerSelecting);
    socket.on('error', onError);

    return () => {
      socket.off('roomCreated', onRoomCreated);
      socket.off('roomJoined', onRoomJoined);
      socket.off('reconnected', onReconnected);
      socket.off('hostTransferred', onHostTransferred);
      socket.off('playerJoined', onPlayerJoined);
      socket.off('gameStarted', onGameStarted);
      socket.off('yourWord', onYourWord);
      socket.off('tick', onTick);
      socket.off('correctGuess', onCorrectGuess);
      socket.off('turnEnded', onTurnEnded);
      socket.off('gameOver', onGameOver);
      socket.off('chat', onChat);
      socket.off('closeGuess', onCloseGuess);
      socket.off('hintUpdate', onHintUpdate);
      socket.off('settingsUpdated', onSettingsUpdated);
      socket.off('selectWord', onSelectWord);
      socket.off('drawerSelecting', onDrawerSelecting);
      socket.off('error', onError);
    };
  }, []);



  // ----- client emits -----
  const handleCreateRoom = (playerName: string, avatar: number[]) => {
    // Check if socket is connected
    if (!socket.connected) {
      setChat((c) => [
        ...c,
        { id: 'error', name: 'Error', msg: 'Not connected to server. Please refresh.' },
      ]);
      return;
    }
    
    socket.emit('createRoom', { playerName, avatar });
  };

  const handleJoinRoom = (playerName: string, avatar: number[], roomCode: string) => {
    // Check if socket is connected
    if (!socket.connected) {
      setChat((c) => [
        ...c,
        { id: 'error', name: 'Error', msg: 'Not connected to server. Please refresh.' },
      ]);
      return;
    }
    
    socket.emit('joinRoom', { roomId: roomCode, playerName, avatar });
  };



  const startGame = () => {
    if (!roomId) return;
    socket.emit('startGame', { roomId });
  };

  const handleSaveSettings = (settings: GameSettingsData) => {
    if (!roomId) return;
    socket.emit('updateSettings', { roomId, settings });
    setGameSettings(settings);
  };

  const selectWord = (word: string) => {
    if (!roomId) return;
    socket.emit('wordSelected', { roomId, word });
    setSelectingWord(false);
    setWordChoices([]);
    setWordSelectionScores([]);
  };

  const handleReturnToLobby = () => {
    setShowFinalResults(false);
    setPlayers((prev) => prev.map((p) => ({ ...p, score: 0 })));
    setChat([]);
  };

  const handleQuit = () => {
    // Clear session storage (prevent reconnect)
    localStorage.removeItem('drawzzl_roomId');
    localStorage.removeItem('drawzzl_sessionId');
    
    // Emit leave event with acknowledgment callback
    if (roomId) {
      let hasResponded = false;
      
      // Set up timeout fallback to prevent getting stuck
      const timeoutId = setTimeout(() => {
        if (!hasResponded) {
          console.warn('Server acknowledgment timeout, forcing disconnect');
          hasResponded = true;
          socket.disconnect();
          window.location.reload();
        }
      }, 500);
      
      // Emit leaveRoom with acknowledgment callback
      socket.emit('leaveRoom', { roomId }, (response: { success: boolean; error?: string }) => {
        // Clear timeout since we got a response
        clearTimeout(timeoutId);
        
        if (!hasResponded) {
          hasResponded = true;
          
          if (response.success) {
            console.log('Successfully left room');
          } else {
            console.error('Failed to leave room:', response.error);
          }
          
          // Disconnect and reload regardless of success/failure
          socket.disconnect();
          window.location.reload();
        }
      });
    } else {
      socket.disconnect();
      window.location.reload();
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareLink = () => {
    const shareUrl = `${window.location.origin}?room=${roomId}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sendGuess = () => {
    const g = guess.trim();
    if (!g || !roomId) return;
    // Always emit as "guess"; server will echo wrong ones as chat
    socket.emit('guess', { roomId, guess: g, name: me?.name || 'Me' });
    setGuess('');
  };

  const sendChat = (msg: string) => {
    const trimmed = msg.trim();
    if (!trimmed || !roomId) return;
    
    // Check for basic profanity on client side too (quick feedback)
    const hasProfanity = /fuck|shit|bitch|ass|damn|crap|dick|pussy|cunt|bastard|whore|slut|fag|nigger|retard|rape|porn/i.test(trimmed);
    if (hasProfanity) {
      setChat((c) => [
        ...c,
        { id: 'error', name: 'Error', msg: 'Message blocked: inappropriate language' },
      ]);
      return;
    }
    
    socket.emit('chat', { roomId, msg: trimmed, name: me?.name || 'Me' });
  };

  if (!mounted) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-zinc-950 flex items-center justify-center">
        <div className="text-white/80 text-xl inline-flex items-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-zinc-950 text-white safe-area-inset-top safe-area-inset-bottom">
      {/* background accents */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-24 h-80 w-80 rounded-full bg-fuchsia-500/25 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-indigo-500/25 blur-3xl" />
      </div>

      <main className="relative z-10 max-w-6xl mx-auto px-2 md:px-4 py-2 md:py-10 pb-20 md:pb-10">
        {/* DESKTOP HEADER - Hidden on mobile during game */}
        <header className={`mb-4 md:mb-8 flex items-start justify-between ${gameStarted ? 'hidden md:flex' : 'flex'}`}>
          <div>
            <h1 className="text-xl md:text-2xl font-bold">Drawzzl</h1>
            <p className="text-white/60 text-xs md:text-sm">Real-time drawing & guessing</p>
          </div>
          <img 
            src="/logo dark bg.png" 
            alt="Company Logo" 
            className="h-8 md:h-12 w-auto opacity-80 hover:opacity-100 transition-opacity"
          />
        </header>

        {/* MOBILE GAME HUD - Only shown during active game on mobile */}
        <MobileHUD
          gameStarted={gameStarted}
          timeLeft={timeLeft}
          round={round}
          maxRounds={maxRounds}
          roomId={roomId}
          copied={copied}
          iAmDrawer={iAmDrawer}
          currentWord={currentWord}
          wordHint={wordHint}
          onCopyCode={handleCopyCode}
        />

        {roomId && !gameStarted ? (
          // ======= LOBBY VIEW =======
          <div className="grid lg:grid-cols-3 gap-4 md:gap-6 animate-fadeIn">
            {/* room card */}
            <section className="rounded-2xl border border-white/10 bg-white/5 p-4 md:p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.04)] transition-all hover:border-white/20 hover:shadow-lg">
              <div className="mb-4">
                <div className="text-white/70 text-xs mb-2">Room Code</div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-semibold tracking-wider flex-1 bg-white/5 px-3 py-2 rounded-lg border border-white/10">
                    {roomId}
                  </span>
                  <button
                    onClick={handleCopyCode}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium transition-all flex items-center gap-1 ${
                      copied 
                        ? 'border-green-400 bg-green-400/20 text-green-300 scale-105' 
                        : 'border-white/10 bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3" />
                        Copied!
                      </>
                    ) : (
                      'Copy'
                    )}
                  </button>
                  <button
                    onClick={handleShareLink}
                    className="px-3 py-2 rounded-lg border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 text-xs font-medium hover:bg-cyan-400/20 transition-all hover:scale-105 flex items-center gap-1"
                    title="Copy share link"
                  >
                    <Share2 className="w-3 h-3" />
                    Share
                  </button>
                </div>
              </div>

              <div className="space-y-1 md:space-y-2">
                {players.map((p, idx) => (
                  <PlayerCard
                    key={p.id}
                    player={p}
                    index={idx}
                    isCurrentUser={p.id === socket.id}
                  />
                ))}
              </div>

              {isCreator && (
                <div className="flex gap-2 mt-3 md:mt-4">
                  {/* Compact settings button for mobile, full button for desktop */}
                  <button
                    onClick={() => setShowSettings(true)}
                    className="md:w-full py-2 md:py-2.5 px-3 md:px-0 flex items-center justify-center gap-2 border border-white/10 bg-white/5 text-white font-medium rounded-lg md:rounded-xl hover:bg-white/10 transition"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="hidden md:inline">Game Settings</span>
                  </button>
                  
                  {players.length >= 2 && (
                    <button
                      onClick={startGame}
                      className="flex-1 md:w-full md:mt-3 py-2 md:py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-lg md:rounded-xl hover:scale-105 transition-transform active:scale-95 shadow-lg"
                    >
                      Start Game
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* lightweight chat even in lobby */}
            <section className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/5 p-4 md:p-6 transition-all hover:border-white/20">
              <h3 className="text-lg font-semibold mb-3">Chat</h3>
              <div className="h-64 overflow-y-auto rounded-md border border-white/10 bg-black/20 p-3">
                {chat.map((m, idx) => (
                  <div key={idx} className="text-sm mb-1">
                    <span className="text-white/60 mr-1">{m.name}:</span>
                    <span>{m.msg}</span>
                  </div>
                ))}

              </div>
              <div className="mt-3 flex gap-2">
                <input
                  placeholder="Type a message"
                  className="flex-1 rounded-md border border-white/10 bg-white/10 px-3 py-2 outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      sendChat((e.target as HTMLInputElement).value);
                      (e.target as HTMLInputElement).value = '';
                    }
                  }}
                />
                <button
                  onClick={() => {
                    const el = document.querySelector<HTMLInputElement>('input[placeholder="Type a message"]');
                    if (el?.value) {
                      sendChat(el.value);
                      el.value = '';
                    }
                  }}
                  className="px-3 py-2 rounded-md border border-white/10 bg-white/10"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </section>
          </div>
        ) : roomId && gameStarted ? (
          <>
            {/* ======= GAME VIEW ======= */}
            <section className="flex flex-col lg:grid lg:grid-cols-3 gap-2 md:gap-6 animate-fadeIn">
            {/* Canvas Section */}
            <div className="lg:col-span-2 rounded-lg md:rounded-2xl border border-white/10 bg-white/5 p-2 md:p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.04)] backdrop-blur transition-all hover:border-white/20">
              {/* Desktop Canvas Header */}
              <div className="hidden md:flex mb-4 flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-white/90">Canvas</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-sm">
                    <Clock className="h-4 w-4" />
                    <span className="tabular-nums">{timeLeft}s</span>
                    <span className="text-white/40">•</span>
                    <span>Round {round}/{maxRounds}</span>
                  </div>
                  {!iAmDrawer && <PointsIndicator timeLeft={timeLeft} maxTime={gameSettings.drawTime} />}
                  {iAmDrawer ? (
                    <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-sm font-medium text-amber-100">
                      Draw: <span className="underline underline-offset-2">{currentWord}</span>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-lg font-bold text-cyan-100 tracking-wider font-mono">
                      {wordHint || 'Guess the word!'}
                    </div>
                  )}
                </div>
              </div>

              {/* Canvas */}
              <div className="overflow-x-auto">
                <Canvas
                  roomId={roomId}
                  isDrawer={iAmDrawer}
                  currentWord={iAmDrawer ? currentWord : undefined}
                />
              </div>
            </div>

            {/* Mobile: Compact Players Bar */}
            <div className="lg:hidden order-first">
              <div className="rounded-lg border border-white/10 bg-black/20 backdrop-blur-sm p-2">
                <div className="flex gap-1 overflow-x-auto">
                  {players.map((p, idx) => (
                    <PlayerCard
                      key={p.id}
                      player={p}
                      index={idx}
                      isCurrentUser={p.id === socket.id}
                      variant="compact"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Desktop: Full Chat/Players Sidebar */}
            <div className="hidden lg:block space-y-4 md:space-y-6">
              <ChatArea
                iAmDrawer={iAmDrawer}
                chat={chat}
                guess={guess}
                onGuessChange={setGuess}
                onSendGuess={sendGuess}
              />

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 md:p-6 transition-all hover:border-white/20">
                <h3 className="text-lg font-semibold mb-3">Players</h3>
                <div className="space-y-1 md:space-y-2">
                  {players.map((p, idx) => (
                    <PlayerCard
                      key={p.id}
                      player={p}
                      index={idx}
                      isCurrentUser={p.id === socket.id}
                    />
                  ))}
                </div>
              </div>
            </div>
            </section>

            {/* Mobile: Chat Input and Recent Messages */}
            <MobileChatInput
              iAmDrawer={iAmDrawer}
              guess={guess}
              chat={chat}
              onGuessChange={setGuess}
              onSendGuess={sendGuess}
            />
          </>
        ) : roomId ? (
          // ======= LOBBY VIEW (already handled above) =======
          null
        ) : (
          // ======= LANDING PAGE =======
          <LandingPage onJoin={handleJoinRoom} onCreateRoom={handleCreateRoom} />
        )}

        {/* Final Results Screen */}
        {showFinalResults && (
          <FinalResults
            players={players}
            onReturnToLobby={handleReturnToLobby}
            onQuit={handleQuit}
          />
        )}

        {/* Round Results Modal */}
        {showRoundResults && roundResultsData && !showFinalResults && (
          <RoundResults
            word={roundResultsData.word}
            players={roundResultsData.players}
            correctGuessers={roundResultsData.correctGuessers}
          />
        )}

        {/* Word Selection Modal */}
        <WordSelectionModal
          selectingWord={selectingWord}
          wordChoices={wordChoices}
          wordSelectionTime={wordSelectionTime}
          wordSelectionScores={wordSelectionScores}
          me={me}
          onSelectWord={selectWord}
        />

        {/* Game Settings Modal */}
        <GameSettings
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          onSave={handleSaveSettings}
          initialSettings={gameSettings}
        />
      </main>
    </div>
  );
}


export default Lobby;
