import { useParams, useLocation } from "wouter";
import {
  useGetContent,
  useAddToWatchlist,
  useDeleteWatchlistItem,
  useGetWatchlist,
  getGetWatchlistQueryKey,
  getGetContentQueryKey,
  getFetchContentProgressQueryKey,
  useFetchContentProgress,
} from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { Play, Plus, Check, Clock, Tv, Film, ChevronLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Content } from "@workspace/api-client-react";
import { useRecentlyViewed } from "@/hooks/use-recently-viewed";

function SimilarCard({ item }: { item: Content }) {
  const [, setLocation] = useLocation();
  return (
    <motion.div
      whileHover={{ scale: 1.03 }}
      className="cursor-pointer group"
      onClick={() => setLocation(`/title/${item.id}`)}
      data-testid={`card-similar-${item.id}`}
    >
      <div className="aspect-[16/9] bg-muted rounded-md overflow-hidden mb-2">
        <img
          src={item.backdropUrl}
          alt={item.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      </div>
      <p className="text-sm font-medium text-foreground line-clamp-1">{item.title}</p>
      <p className="text-xs text-muted-foreground">{item.releaseYear} · {item.rating}</p>
    </motion.div>
  );
}

export default function TitleDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0", 10);
  const [, setLocation] = useLocation();
  const { activeProfileId } = useAuth();
  const queryClient = useQueryClient();

  const { push: pushRecentlyViewed } = useRecentlyViewed();

  const { data: content, isLoading } = useGetContent(id, { query: { queryKey: getGetContentQueryKey(id), enabled: !!id } });
  const { data: watchlist } = useGetWatchlist(
    { profileId: activeProfileId ?? 0 },
    { query: { queryKey: getGetWatchlistQueryKey({ profileId: activeProfileId ?? 0 }), enabled: !!activeProfileId } }
  );
  const { data: progress } = useFetchContentProgress(id, { query: { queryKey: getFetchContentProgressQueryKey(id), enabled: !!id } });

  useEffect(() => {
    if (content) {
      const { similarContent: _omit, ...contentBase } = content as typeof content & { similarContent?: unknown };
      pushRecentlyViewed(contentBase as Content);
    }
  }, [content?.id]);

  const addMutation = useAddToWatchlist();
  const removeMutation = useDeleteWatchlistItem();
  const isInWatchlist = watchlist?.some((w) => w.contentId === id) ?? false;
  const progressPct = progress && progress.duration > 0 ? (progress.position / progress.duration) * 100 : 0;

  const handleWatchlist = () => {
    if (!activeProfileId) return;
    if (isInWatchlist) {
      removeMutation.mutate({ contentId: id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey({ profileId: activeProfileId }) }),
      });
    } else {
      addMutation.mutate({ data: { profileId: activeProfileId, contentId: id } }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey({ profileId: activeProfileId }) }),
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pt-16 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!content) return null;

  return (
    <div className="min-h-screen bg-background" data-testid="page-title-detail">
      {/* Backdrop hero */}
      <div className="relative h-[55vh] overflow-hidden">
        <img src={content.backdropUrl} alt={content.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/50 to-transparent" />
        <button
          onClick={() => window.history.back()}
          className="absolute top-20 left-4 md:left-8 flex items-center gap-1 text-white/80 hover:text-white text-sm transition-colors"
          data-testid="button-back"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>
      </div>

      {/* Info panel */}
      <div className="px-4 md:px-8 -mt-28 relative z-10 pb-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <div className="flex flex-col md:flex-row gap-6 max-w-screen-xl mx-auto">
            {/* Poster */}
            <div className="flex-none w-40 md:w-52 rounded-lg overflow-hidden shadow-2xl">
              <img src={content.thumbnailUrl} alt={content.title} className="w-full aspect-[2/3] object-cover" />
            </div>

            {/* Meta */}
            <div className="flex-1 pt-4 md:pt-16">
              <div className="flex flex-wrap gap-2 mb-3">
                {content.genres.map((g) => (
                  <Badge key={g} variant="secondary" className="text-xs bg-muted/60 border-border/40 text-muted-foreground">{g}</Badge>
                ))}
                <Badge variant="secondary" className="text-xs bg-primary/15 text-primary border-primary/30 capitalize">
                  {content.requiredTier}
                </Badge>
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-foreground mb-2 leading-tight" data-testid="text-title">
                {content.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mb-4">
                <span>{content.releaseYear}</span>
                <span className="px-1.5 py-0.5 border border-border/60 rounded text-xs">{content.rating}</span>
                {content.type === "movie" && content.duration && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {Math.floor(content.duration / 60)}h {content.duration % 60}m
                  </span>
                )}
                {content.type === "series" && (
                  <span className="flex items-center gap-1">
                    <Tv className="h-3.5 w-3.5" />
                    {content.seasonCount} Season{(content.seasonCount ?? 0) > 1 ? "s" : ""} · {content.episodeCount} Episodes
                  </span>
                )}
                <span className="flex items-center gap-1">
                  {content.type === "movie" ? <Film className="h-3.5 w-3.5" /> : <Tv className="h-3.5 w-3.5" />}
                  {content.type === "movie" ? "Movie" : "Series"}
                </span>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed mb-5 max-w-2xl">{content.description}</p>

              {progressPct > 0 && progressPct < 95 && (
                <div className="mb-4 max-w-xs">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>{Math.round(progressPct)}% watched</span>
                    {progress && <span>{Math.round((progress.duration - progress.position) / 60)}m left</span>}
                  </div>
                  <div className="h-1 bg-muted rounded-full">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${progressPct}%` }} />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  data-testid="button-play"
                  onClick={() => setLocation(`/watch/${content.id}`)}
                  className="h-11 px-6 bg-white text-black hover:bg-white/90 font-semibold gap-2"
                >
                  <Play className="h-4 w-4 fill-black" />
                  {progressPct > 0 && progressPct < 95 ? "Resume" : "Play"}
                </Button>
                {activeProfileId && (
                  <Button
                    data-testid="button-watchlist"
                    onClick={handleWatchlist}
                    variant="secondary"
                    className="h-11 px-5 border border-white/40 gap-2"
                  >
                    {isInWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    {isInWatchlist ? "In My List" : "My List"}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Cast & Director */}
          <div className="mt-10 max-w-screen-xl mx-auto grid md:grid-cols-2 gap-8">
            {content.cast.length > 0 && (
              <div>
                <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Cast</h3>
                <p className="text-sm text-foreground/80">{content.cast.join(", ")}</p>
              </div>
            )}
            {content.director && (
              <div>
                <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Director</h3>
                <p className="text-sm text-foreground/80">{content.director}</p>
              </div>
            )}
          </div>

          {/* Similar content */}
          {content.similarContent && content.similarContent.length > 0 && (
            <div className="mt-12 max-w-screen-xl mx-auto">
              <h2 className="text-lg font-semibold text-foreground mb-4">More Like This</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {content.similarContent.map((item) => <SimilarCard key={item.id} item={item} />)}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
