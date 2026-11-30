import React, { createContext, useContext, useState, useEffect } from 'react';
import { MOCK_MOVIES, MOCK_CATEGORIES } from '../data/mockMovies';
import { movieApi } from '../services/movieApi';
import { useAuth } from './AuthContext';

const MovieContext = createContext();

export function MovieProvider({ children }) {
  const { currentUser } = useAuth();
  const [movies, setMovies] = useState(MOCK_MOVIES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [apiSource, setApiSource] = useState('local');

  // Navigation route: 'home' | 'movies' | 'series' | 'tv' | 'trending' | 'mylist' | 'explore' | 'watch' | 'downloads' | 'history'
  const [currentRoute, setCurrentRoute] = useState('home');
  const [activeMovie, setActiveMovie] = useState(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState('rating'); // 'rating' | 'newest' | 'title'

  // Watchlist, Continue Watching, History, Favorites state
  const [watchlist, setWatchlist] = useState(['mov-01', 'ser-01']);
  const [favorites, setFavorites] = useState(['mov-01']);
  const [continueWatching, setContinueWatching] = useState([
    { movieId: 'mov-01', progress: 0.45, duration: 672, updatedAt: new Date().toISOString() }
  ]);
  const [viewingHistory, setViewingHistory] = useState([
    { movieId: 'mov-01', watchedAt: new Date().toISOString() }
  ]);

  // Download Modal state
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [downloadTargetMovie, setDownloadTargetMovie] = useState(null);

  // Notification Toast state
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (message, type = 'info') => {
    setToastMessage({ message, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Sync user-specific data from backend when user changes
  useEffect(() => {
    if (!currentUser) return;
    const userId = currentUser.id;

    // Fetch watchlist
    fetch(`/api/user/watchlist/${userId}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.watchlist) setWatchlist(data.watchlist);
      })
      .catch(() => {});

    // Fetch favorites
    fetch(`/api/user/favorites/${userId}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.favorites) setFavorites(data.favorites);
      })
      .catch(() => {});

    // Fetch continue watching
    fetch(`/api/user/continue-watching/${userId}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.continueWatching) setContinueWatching(data.continueWatching);
      })
      .catch(() => {});

    // Fetch history
    fetch(`/api/user/history/${userId}`)
      .then(res => res.json())
      .then(data => {
        if (data && data.history) setViewingHistory(data.history);
      })
      .catch(() => {});
  }, [currentUser]);

  // Initial Data Fetching from backend /api/movies
  useEffect(() => {
    loadCatalog();
  }, []);

  const [genres, setGenres] = useState(MOCK_CATEGORIES);

  const loadCatalog = async () => {
    setLoading(true);
    setError(null);

    try {
      const [result, liveGenres] = await Promise.all([
        movieApi.fetchCatalog(),
        movieApi.fetchGenres()
      ]);
      setMovies(result.data);
      setApiSource(result.source);
      if (liveGenres && liveGenres.length > 0) {
        setGenres(liveGenres);
      }
      
      const featured = result.data.find((m) => m.isFeatured) || result.data[0];
      setActiveMovie(featured);
    } catch (err) {
      console.error('Error loading movie catalog:', err);
      setMovies(MOCK_MOVIES);
      setActiveMovie(MOCK_MOVIES[0]);
    } finally {
      setLoading(false);
    }
  };

  // Live Search Handler
  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.trim().length > 2) {
      const apiResults = await movieApi.search(query);
      if (apiResults && apiResults.length > 0) {
        setMovies((prev) => {
          const map = new Map(prev.map(m => [m.id, m]));
          apiResults.forEach(r => map.set(r.id, r));
          return Array.from(map.values());
        });
      }
    }
  };

  const toggleWatchlist = async (movieId) => {
    const target = movies.find((m) => m.id === movieId);
    const title = target ? target.title : 'Title';
    const isAdding = !watchlist.includes(movieId);

    if (isAdding) {
      showToast(`Saved "${title}" to My List`, 'watchlist');
    } else {
      showToast(`Removed "${title}" from My List`, 'info');
    }

    setWatchlist((prev) => {
      if (prev.includes(movieId)) {
        return prev.filter((id) => id !== movieId);
      } else {
        return [...prev, movieId];
      }
    });

    if (currentUser) {
      try {
        await fetch(`/api/user/watchlist/${currentUser.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ movieId })
        });
      } catch (e) {
        console.error(e);
      }
    }
  };

  const toggleFavorite = async (movieId) => {
    const target = movies.find((m) => m.id === movieId);
    const title = target ? target.title : 'Title';
    const isAdding = !favorites.includes(movieId);

    if (isAdding) {
      showToast(`Added "${title}" to Favorites`, 'watchlist');
    } else {
      showToast(`Removed "${title}" from Favorites`, 'info');
    }

    setFavorites((prev) => {
      if (prev.includes(movieId)) {
        return prev.filter((id) => id !== movieId);
      } else {
        return [...prev, movieId];
      }
    });

    if (currentUser) {
      try {
        await fetch(`/api/user/favorites/${currentUser.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ movieId })
        });
      } catch (e) {
        console.error(e);
      }
    }
  };

  const analytics = React.useMemo(() => {
    const totalWatched = viewingHistory.length;
    const genreCounts = {};
    viewingHistory.forEach(h => {
      const m = movies.find(x => x.id === h.movieId);
      if (m && m.genre) {
        m.genre.forEach(g => {
          genreCounts[g] = (genreCounts[g] || 0) + 1;
        });
      }
    });
    const sortedGenres = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]);
    const favoriteGenre = sortedGenres.length > 0 ? sortedGenres[0][0] : 'Action';
    return { totalWatched, favoriteGenre, genreBreakdown: sortedGenres };
  }, [viewingHistory, movies]);

  const becauseYouWatched = React.useMemo(() => {
    const lastWatchedId = viewingHistory[0]?.movieId;
    const lastWatched = movies.find(m => m.id === lastWatchedId) || movies[0];
    if (!lastWatched) return [];
    return movies.filter(m => m.id !== lastWatched.id && m.genre.some(g => lastWatched.genre.includes(g))).slice(0, 6);
  }, [viewingHistory, movies]);

  const similarToWatchlist = React.useMemo(() => {
    const watchlistGenres = new Set();
    watchlist.forEach(id => {
      const m = movies.find(x => x.id === id);
      if (m && m.genre) m.genre.forEach(g => watchlistGenres.add(g));
    });
    return movies.filter(m => !watchlist.includes(m.id) && m.genre.some(g => watchlistGenres.has(g))).slice(0, 6);
  }, [watchlist, movies]);

  const updateContinueWatching = async (movieId, progress, duration) => {
    setContinueWatching((prev) => {
      const filtered = prev.filter(item => item.movieId !== movieId);
      return [{ movieId, progress, duration, updatedAt: new Date().toISOString() }, ...filtered].slice(0, 10);
    });

    if (currentUser) {
      try {
        await fetch(`/api/user/continue-watching/${currentUser.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ movieId, progress, duration })
        });
      } catch (e) {
        console.error(e);
      }
    }
  };

  const addToHistory = async (movieId) => {
    setViewingHistory((prev) => {
      const filtered = prev.filter(item => item.movieId !== movieId);
      return [{ movieId, watchedAt: new Date().toISOString() }, ...filtered].slice(0, 30);
    });

    if (currentUser) {
      try {
        await fetch(`/api/user/history/${currentUser.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ movieId })
        });
      } catch (e) {
        console.error(e);
      }
    }
  };

  const openDownloadModal = (movie) => {
    setDownloadTargetMovie(movie);
    setIsDownloadModalOpen(true);
  };

  const closeDownloadModal = () => {
    setIsDownloadModalOpen(false);
    setDownloadTargetMovie(null);
  };

  const navigateToWatch = (movie) => {
    setActiveMovie(movie);
    setCurrentRoute('watch');
    addToHistory(movie.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTo = (route) => {
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const value = {
    movies,
    loading,
    error,
    categories: genres,
    currentRoute,
    navigateTo,
    activeMovie,
    setActiveMovie,
    navigateToWatch,
    watchlist,
    toggleWatchlist,
    favorites,
    toggleFavorite,
    continueWatching,
    updateContinueWatching,
    viewingHistory,
    addToHistory,
    becauseYouWatched,
    similarToWatchlist,
    analytics,
    isDownloadModalOpen,
    downloadTargetMovie,
    openDownloadModal,
    closeDownloadModal,
    searchQuery,
    setSearchQuery: handleSearch,
    selectedGenre,
    setSelectedGenre,
    sortBy,
    setSortBy,
    toastMessage,
    showToast,
    refetchMovies: loadCatalog,
    apiSource
  };

  return (
    <MovieContext.Provider value={value}>
      {children}
    </MovieContext.Provider>
  );
}

export function useMovies() {
  const context = useContext(MovieContext);
  if (!context) {
    throw new Error('useMovies must be used within a MovieProvider');
  }
  return context;
}
