import { useState } from "react";
import { useListContent, useGetGenres, useAddToWatchlist, useDeleteWatchlistItem, useGetWatchlist, getGetWatchlistQueryKey } from "@workspace/api-client-react";
import type { Content } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Search, Play, Plus, Check, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

export default function Browse() {
  const { activeProfileId } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [type, setType] = useState<"" | "movie" | "series">("");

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
        <div className="flex flex-wrap gap-3 mb-8">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="Search titles, actors..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 bg-muted/50 border-border/50 h-10"
            />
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
