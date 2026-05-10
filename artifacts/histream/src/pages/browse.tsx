import { useState, useRef, useEffect } from "react";
import { useListContent, useGetGenres, useAddToWatchlist, useDeleteWatchlistItem, useGetWatchlist, getGetWatchlistQueryKey } from "@workspace/api-client-react";
import type { Content } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Play, Plus, Check, X, Clock, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { useSearchHistory } from "@/hooks/use-search-history";

export default function Browse() {
  const { activeProfileId } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [type, setType] = useState<"" | "movie" | "series">("");
  const [inputFocused, setInputFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const commitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const { history, push, remove, clear } = useSearchHistory();

  const { data: genres } = useGetGenres();
  const { data: content, isLoading } = useListContent({
    search: query || undefined,
    genre: genre || undefined,
    type: type || undefined,
    limit: 40,
  });
  const { data: watchlist } = useGetWatchlist(
    { profileId: activeProfileId ?? 0 },
    { query: { queryKey: getGetWatchlistQueryKey({ profileId: activeProfileId ?? 0 }), enabled: !!activeProfileId } }
  );

  const watchlistIds = new Set(watchlist?.map((w) => w.contentId) ?? []);
  const addMutation = useAddToWatchlist();
  const removeMutation = useDeleteWatchlistItem();

  const showDropdown = inputFocused && history.length > 0 && !query;

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setInputFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    clearTimeout(commitTimer.current);
    if (value.trim()) {
      commitTimer.current = setTimeout(() => {
        push(value.trim());
      }, 1500);
    }
  };

  const applyHistoryTerm = (term: string) => {
    setQuery(term);
    push(term);
    setInputFocused(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && query.trim()) {
      push(query.trim());
      clearTimeout(commitTimer.current);
      setInputFocused(false);
      inputRef.current?.blur();
    }
    if (e.key === "Escape") {
      setInputFocused(false);
      inputRef.current?.blur();
    }
  };

  const handleWatchlist = (e: React.MouseEvent, item: Content) => {
    e.stopPropagation();
    if (!activeProfileId) return;
    if (watchlistIds.has(item.id)) {
      removeMutation.mutate({ contentId: item.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey({ profileId: activeProfileId }) }),
      });
    } else {
      addMutation.mutate({ data: { profileId: activeProfileId, contentId: item.id } }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey({ profileId: activeProfileId }) }),
      });
    }
  };

  return (
    <div className="min-h-screen bg-background pt-20 px-4 md:px-8 pb-16" data-testid="page-browse">
      <div className="max-w-screen-xl mx-auto">
        <h1 className="text-2xl font-bold text-foreground mb-6">Browse</h1>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div ref={searchBoxRef} className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10 pointer-events-none" />
            <Input
              ref={inputRef}
              data-testid="input-search"
              placeholder="Search titles, actors..."
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              onFocus={() => setInputFocused(true)}
              onKeyDown={handleKeyDown}
              className="pl-9 pr-8 bg-muted/50 border-border/50 h-10"
            />
            {query && (
              <button
                onClick={() => { setQuery(""); inputRef.current?.focus(); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Search history dropdown */}
            <AnimatePresence>
              {showDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full left-0 right-0 mt-1.5 bg-card border border-border/60 rounded-lg shadow-xl overflow-hidden z-50"
                >
                  <div className="flex items-center justify-between px-3 py-2 border-b border-border/40">
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">Recent searches</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); clear(); }}
                      className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear all
                    </button>
                  </div>
                  <ul>
                    {history.map((term) => (
                      <li key={term} className="flex items-center group">
                        <button
                          className="flex-1 flex items-center gap-2.5 px-3 py-2.5 text-sm text-foreground/90 hover:bg-muted/50 transition-colors text-left"
                          onMouseDown={(e) => { e.preventDefault(); applyHistoryTerm(term); }}
                        >
                          <Clock className="h-3.5 w-3.5 text-muted-foreground flex-none" />
                          <span className="truncate">{term}</span>
                        </button>
                        <button
                          className="px-3 py-2.5 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-all"
                          onMouseDown={(e) => { e.preventDefault(); remove(term); }}
                          aria-label={`Remove ${term}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <select
            data-testid="select-genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="h-10 px-3 rounded-md bg-muted/50 border border-border/50 text-foreground text-sm min-w-[130px]"
          >
            <option value="">All Genres</option>
            {genres?.map((g) => <option key={g.id} value={g.name}>{g.name}</option>)}
          </select>
          <select
            data-testid="select-type"
            value={type}
            onChange={(e) => setType(e.target.value as "" | "movie" | "series")}
            className="h-10 px-3 rounded-md bg-muted/50 border border-border/50 text-foreground text-sm min-w-[120px]"
          >
            <option value="">All Types</option>
            <option value="movie">Movies</option>
            <option value="series">Series</option>
          </select>
        </div>

        {/* Recent search chips (when not searching) */}
        {!query && history.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-5">
            {history.map((term) => (
              <motion.button
                key={term}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => applyHistoryTerm(term)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/60 border border-border/40 text-sm text-foreground/80 hover:bg-muted hover:border-border/70 hover:text-foreground transition-all"
              >
                <Clock className="h-3 w-3 text-muted-foreground" />
                {term}
              </motion.button>
            ))}
          </div>
        )}

        {!isLoading && content && (
          <p className="text-sm text-muted-foreground mb-5">{content.total} titles</p>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 18 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-md bg-muted" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {content?.items.map((item) => (
              <motion.div
                key={item.id}
                data-testid={`card-browse-${item.id}`}
                whileHover={{ scale: 1.03 }}
                transition={{ duration: 0.15 }}
                className="relative cursor-pointer group rounded-md overflow-hidden"
                onClick={() => setLocation(`/title/${item.id}`)}
              >
                <div className="aspect-[2/3] bg-muted">
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-200 flex flex-col justify-end p-2 gap-1">
                  <p className="text-white text-xs font-semibold line-clamp-2">{item.title}</p>
                  <div className="flex items-center gap-1">
                    <button
                      data-testid={`button-play-browse-${item.id}`}
                      onClick={(e) => { e.stopPropagation(); setLocation(`/watch/${item.id}`); }}
                      className="h-6 w-6 rounded-full bg-white flex items-center justify-center hover:bg-white/90"
                    >
                      <Play className="h-3 w-3 text-black fill-black ml-0.5" />
                    </button>
                    {activeProfileId && (
                      <button
                        data-testid={`button-watchlist-browse-${item.id}`}
                        onClick={(e) => handleWatchlist(e, item)}
                        className="h-6 w-6 rounded-full border border-white/60 flex items-center justify-center hover:border-white"
                      >
                        {watchlistIds.has(item.id) ? <Check className="h-3 w-3 text-white" /> : <Plus className="h-3 w-3 text-white" />}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {!isLoading && !content?.items.length && (
          <div className="text-center py-20 text-muted-foreground">
            <p className="text-lg">No results found</p>
            <p className="text-sm mt-1">Try adjusting your filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
