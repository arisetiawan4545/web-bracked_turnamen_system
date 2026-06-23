import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { doc, onSnapshot, collection } from 'firebase/firestore';
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";

function App() {
  const [totalSlots, setTotalSlots] = useState(0);
  const [matches, setMatches] = useState({});
  const [loading, setLoading] = useState(true);

  const activeTournamentId = "turnamen_mei_2026";

  useEffect(() => {
    const tournamentRef = doc(db, "tournaments", activeTournamentId);
    
    const unsubConfig = onSnapshot(tournamentRef, (docSnapshot) => {
      if (docSnapshot.exists()) {
        const slots = docSnapshot.data().totalSlots || 0;
        setTotalSlots(slots);
      } else {
        setTotalSlots(0);
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching tournament config:", error);
      setLoading(false);
    });

    return () => unsubConfig();
  }, []);

  useEffect(() => {
    if (totalSlots <= 0) return;

    const totalStages = Math.log2(totalSlots);
    const unsubs = [];

    for (let stage = 1; stage <= totalStages; stage++) {
      const matchesRef = collection(db, "tournaments", activeTournamentId, "stages", `stage_${stage}`, "matches");

      const unsubStage = onSnapshot(matchesRef, (snapshot) => {
        const stageMatches = {};
        snapshot.docs.forEach((doc) => {
          const data = doc.data();
          const matchId = data.matchId || doc.id;
          stageMatches[`${stage}_${matchId}`] = {
            teamA: data.teamA || "TBD",
            teamB: data.teamB || "TBD",
            winner: data.winner || null
          };
        });
        setMatches((prev) => ({ ...prev, ...stageMatches }));
      });
      unsubs.push(unsubStage);
    }

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [totalSlots]);

  const getStageName = (stage, totalStages) => {
    if (stage === totalStages) return "GRAND FINAL";
    if (stage === totalStages - 1) return "SEMI FINALS";
    if (stage === totalStages - 2) return "QUARTER FINALS";
    return `ROUND ${stage}`;
  };

  const formatTeamName = (rawName, stage) => {
    if (rawName.startsWith("Slot Kosong ")) {
      const number = rawName.replace("Slot Kosong ", "").trim();
      return `A${number}`;
    }
    if (rawName === "TBD") {
      return stage > 1 ? "" : "TBD";
    }
    return rawName;
  };

  const totalStages = totalSlots > 0 ? Math.log2(totalSlots) : 0;

  return (
    // BUNGKUS TERLUAR: Menggunakan h-screen dan w-screen penuh
    <div className="h-screen w-screen bg-[#0B0F19] text-white font-sans overflow-hidden select-none">
      
      <TransformWrapper
        initialScale={1}
        minScale={0.2}
        maxScale={3}
        centerOnInit={false}
        wheel={{ step: 0.1 }}
      >
        <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }}>
          
          {/* CONTAINER DALAM: Tempat menaruh Header DAN Bagan sekaligus agar ikut ter-zoom */}
          <div className="flex flex-col min-w-max min-h-max bg-[#0B0F19] cursor-grab active:cursor-grabbing pb-32">
            
            {/* HEADER AREA - Sekarang ada DI DALAM area Zoom */}
            <div className="pt-16 pb-8 px-8 bg-[#1A2235] border-b border-white/10 flex items-center gap-6 shrink-0 w-full">
              <img 
                src="/toxicp.png" 
                alt="Logo Turnamen" 
                className="w-16 h-16 object-contain bg-transparent rounded-none shadow-none border-2 border-[#FF8A00] p-1" 
              />
              <div>
                <h1 className="text-3xl font-bold tracking-wide text-white">Tournament Bracket</h1>
                <p className="text-[#00E5FF] mt-1 text-sm font-medium tracking-wide">
                  ● Live Update Database • Cubit Layar untuk Zoom In/Out
                </p>
              </div>
            </div>

            {/* AREA BAGAN UTAMA */}
            <div className="p-12 pr-32">
              {loading ? (
                <div className="flex flex-col items-center justify-center min-h-[400px]">
                  <div className="w-16 h-16 border-4 border-[#FF8A00] border-t-transparent rounded-full animate-spin mb-4"></div>
                  <p className="text-[#FF8A00] font-semibold tracking-widest text-sm animate-pulse">SINKRONISASI DATA...</p>
                </div>
              ) : totalSlots === 0 ? (
                <div className="flex items-center justify-center min-h-[400px]">
                  <div className="text-center bg-[#1A2235] p-10 border border-white/10 max-w-md rounded-lg">
                    <span className="text-5xl block mb-4">⚠️</span>
                    <h2 className="text-[#00E5FF] text-xl font-bold">Slot Turnamen Belum Di-setting</h2>
                    <p className="text-gray-400 mt-2 text-sm leading-relaxed">
                      Silakan atur variabel <code className="text-[#FF8A00] bg-black/30 px-1 py-0.5 rounded">totalSlots</code> di Dashboard Admin.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-stretch space-x-20 w-max">
                  {Array.from({ length: totalStages }, (_, index) => {
                    const stage = index + 1;
                    const matchesInThisStage = totalSlots / Math.pow(2, stage);

                    return (
                      <div key={stage} className="flex flex-col justify-around items-center w-64 shrink-0 relative">
                        
                        <div className="text-[#00E5FF] text-center font-bold tracking-wider text-sm border-b border-[#00E5FF]/20 pb-2 w-full mb-6 shrink-0">
                          {getStageName(stage, totalStages)}
                        </div>

                        <div className="flex-1 flex flex-col justify-around w-full py-4">
                          {Array.from({ length: matchesInThisStage }, (_, mIndex) => {
                            const matchId = mIndex + 1;
                            const matchKey = `${stage}_${matchId}`;
                            const matchData = matches[matchKey] || { teamA: "TBD", teamB: "TBD", winner: null };

                            const isWinnerA = matchData.winner && matchData.winner === matchData.teamA;
                            const isWinnerB = matchData.winner && matchData.winner === matchData.teamB;

                            return (
                              <div key={matchId} className="relative w-full my-6 flex items-center">
                                
                                <div className="bg-[#1A2235] border border-white/10 rounded-sm w-full shadow-xl relative group z-10">
                                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#FF8A00]/50 group-hover:bg-[#FF8A00] transition-colors rounded-l-sm"></div>

                                  <div className="flex justify-between items-center px-4 py-3 border-b border-white/5">
                                    <span className={`text-sm font-medium truncate max-w-[170px] ${isWinnerA ? 'text-[#00E5FF] font-bold' : matchData.winner ? 'text-gray-500' : 'text-white'}`}>
                                      {formatTeamName(matchData.teamA, stage)}
                                    </span>
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-sm ${isWinnerA ? 'bg-[#00E5FF]/10 text-[#00E5FF]' : 'text-gray-400'}`}>
                                      {isWinnerA ? '1' : '0'}
                                    </span>
                                  </div>

                                  <div className="flex justify-between items-center px-4 py-3">
                                    <span className={`text-sm font-medium truncate max-w-[170px] ${isWinnerB ? 'text-[#00E5FF] font-bold' : matchData.winner ? 'text-gray-500' : 'text-white'}`}>
                                      {formatTeamName(matchData.teamB, stage)}
                                    </span>
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-sm ${isWinnerB ? 'bg-[#00E5FF]/10 text-[#00E5FF]' : 'text-gray-400'}`}>
                                      {isWinnerB ? '1' : '0'}
                                    </span>
                                  </div>
                                </div>

                                {stage < totalStages && (
                                  <div className="absolute top-1/2 -right-10 w-10 pointer-events-none z-0">
                                    <div className="absolute top-0 left-0 w-1/2 h-[2px] bg-[#FF8A00]/70 shadow-[0_0_8px_rgba(255,138,0,0.5)]"></div>
                                    
                                    {matchId % 2 !== 0 ? (
                                      <>
                                        <div className="absolute top-0 left-1/2 w-[2px] bg-[#FF8A00]/70 shadow-[0_0_8px_rgba(255,138,0,0.5)]" style={{ height: `calc(${Math.pow(2, stage - 1) * 3.75}rem)` }}></div>
                                        <div className="absolute left-1/2 w-1/2 h-[2px] bg-[#FF8A00]/70 shadow-[0_0_8px_rgba(255,138,0,0.5)]" style={{ top: `calc(${Math.pow(2, stage - 1) * 3.75}rem)` }}></div>
                                      </>
                                    ) : (
                                      <>
                                        <div className="absolute bottom-0 left-1/2 w-[2px] bg-[#FF8A00]/70 shadow-[0_0_8px_rgba(255,138,0,0.5)]" style={{ height: `calc(${Math.pow(2, stage - 1) * 3.75}rem)` }}></div>
                                        <div className="absolute left-1/2 w-1/2 h-[2px] bg-[#FF8A00]/70 shadow-[0_0_8px_rgba(255,138,0,0.5)]" style={{ bottom: `calc(${Math.pow(2, stage - 1) * 3.75}rem)` }}></div>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </TransformComponent>
      </TransformWrapper>
    </div>
  );
}

export default App;