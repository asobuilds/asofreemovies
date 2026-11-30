import React from 'react';
import { Clock, Play } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import { useMovies } from '../context/MovieContext';

export default function HistoryView() {
  const { movies, viewingHistory, continueWatching, navigateTo, navigateToWatch } = useMovies();

  const historyMovies = viewingHistory
    .map(h => ({
      movie: movies.find(m => m.id === h.movieId),
      watchedAt: h.watchedAt
    }))
    .filter(item => item.movie);

  const continueMovies = continueWatching
    .map(c => ({
      movie: movies.find(m => m.id === c.movieId),
      progress: c.progress,
      duration: c.duration,
      updatedAt: c.updatedAt
    }))
    .filter(item => item.movie);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 space-y-12 animate-fade-in">
      
      {/* Header */}
      <div className="pb-6 border-b border-white/10">
        <div className="flex items-center gap-2 text-[#00D2C4] text-xs font-bold uppercase tracking-widest mb-1.5">
          <Clock className="w-3.5 h-3.5" />
          <span>Activity & History</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight font-['Poppins']">
          Viewing History & Continue Watching
        </h1>

        <p className="text-sm text-gray-400 mt-1">
          Pick up right where you left off or review your streaming history synced securely across devices.
        </p>
      </div>

      {/* Continue Watching Section */}
      {continueMovies.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-black text-white tracking-tight font-['Poppins']">
            Continue Watching
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {continueMovies.map(({ movie, progress }) => (
              <div 
                key={movie.id}
                onClick={() => navigateToWatch(movie)}
                className="group relative rounded-2xl bg-[#121826] border border-white/10 overflow-hidden shadow-xl cursor-pointer hover:border-[#E50914]/50 transition-all"
              >
                <div className="aspect-video relative overflow-hidden bg-gray-900">
                  <img
                    src={movie.banner || movie.poster}
                    alt={movie.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 filter brightness-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                    <div className="w-12 h-12 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-lg">
                      <Play className="w-6 h-6 fill-white ml-0.5" />
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="absolute bottom-0 inset-x-0 h-1.5 bg-gray-800">
                    <div 
                      className="h-full bg-[#E50914]"
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-[#E50914] transition-colors truncate">
                      {movie.title}
                    </h4>
                    <span className="text-[11px] text-gray-400">
                      {Math.round(progress * 100)}% Completed • {movie.duration}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#00D2C4] px-2 py-1 rounded bg-[#00D2C4]/10">
                    Resume
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Viewing History Grid */}
      <div className="space-y-4">
        <h2 className="text-xl font-black text-white tracking-tight font-['Poppins']">
          Recent Watch History
        </h2>

        {historyMovies.length === 0 ? (
          <div className="py-16 text-center space-y-3 max-w-md mx-auto bg-[#121826]/50 rounded-3xl border border-white/5">
            <Clock className="w-10 h-10 text-gray-500 mx-auto" />
            <h4 className="text-base font-bold text-white">No viewing history yet</h4>
            <p className="text-xs text-gray-400">
              Movies and series you stream will appear here automatically.
            </p>
            <button
              onClick={() => navigateTo('home')}
              className="px-4 py-2 bg-[#E50914] text-white rounded-xl text-xs font-bold"
            >
              Start Streaming
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
            {historyMovies.map(({ movie }) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
