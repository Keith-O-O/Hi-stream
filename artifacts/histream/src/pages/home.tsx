import {
  useGetFeaturedContent,
  useGetTrendingContent,
  useGetRecommendations,
  useGetProgress,
  useGetWatchlist,
  useListContent,
  useAddToWatchlist,
  useDeleteWatchlistItem,
  getGetWatchlistQueryKey,
  getGetRecommendationsQueryKey,
  getGetProgressQueryKey,
} from "@workspace/api-client-react";
import { useRecentlyViewed } from "@/hooks/use-recently-viewed";
import type { Content } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { useRef } from "react";
import { motion } from "framer-motion";
import { Play, Plus, Check, ChevronLeft, ChevronRight, Info, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";

function ContentCard({ content, progressPct, isInWatchlist, profileId }: {
  content: Content;
  progressPct?: number;
  isInWatchlist?: boolean;
  profileId: number | null;
}) {
  const [, setLocation] = useLocation();
  const addMutation = useAddToWatchlist();
  const removeMutation = useDeleteWatchlistItem();
  const queryClient = useQueryClient();

  const handleWatchlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!profileId) return;
    if (isInWatchlist) {
      removeMutation.mutate({ contentId: content.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey({ profileId }) }),
      });
    } else {
      addMutation.mutate({ data: { profileId, contentId: content.id } }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey({ profileId }) }),
      });
    }
  };

  return (
    <motion.div
      data-testid={`card-content-${content.id}`}
      whileHover={{ scale: 1.04, zIndex: 10 }}
      transition={{ duration: 0.2 }}
      className="relative flex-none w-44 md:w-52 cursor-pointer group rounded-md overflow-hidden"
      onClick={() => setLocation(`/title/${content.id}`)}
    >
      <div className="aspect-[2/3] bg-muted overflow-hidden">
        <img
          src={content.thumbnailUrl}
          alt={content.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </div>
      {progressPct !== undefined && progressPct > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-muted/50">
          <div className="h-full bg-primary" style={{ width: `${Math.min(100, progressPct)}%` }} />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-200 flex flex-col justify-end p-3 gap-2">
        <p className="text-white text-xs font-semibold line-clamp-2 leading-tight">{content.title}</p>
        <div className="flex items-center gap-2">
          <button
            data-testid={`button-play-${content.id}`}
            onClick={(e) => { e.stopPropagation(); setLocation(`/watch/${content.id}`); }}
            className="h-7 w-7 rounded-full bg-white flex items-center justify-center hover:bg-white/90 transition-colors"
          >
            <Play className="h-3 w-3 text-black fill-black ml-0.5" />
          </button>
          {profileId && (
            <button
              data-testid={`button-watchlist-${content.id}`}
              onClick={handleWatchlist}
              className="h-7 w-7 rounded-full border border-white/60 flex items-center justify-center hover:border-white transition-colors"
            >
              {isInWatchlist ? <Check className="h-3 w-3 text-white" /> : <Plus className="h-3 w-3 text-white" />}
            </button>
          )}
        </div>
        {content.genres.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {content.genres.slice(0, 2).map((g) => (
              <span key={g} className="text-[10px] text-white/60">{g}</span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ContentRow({ title, items, progressMap, watchlistIds, profileId }: {
  title: string;
  items: Content[];
  progressMap?: Record<number, number>;
  watchlistIds?: Set<number>;
  profileId: number | null;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir === "left" ? -400 : 400, behavior: "smooth" });
  };

  if (!items.length) return null;

  return (
    <div className="mb-8">
      <h2 className="text-lg font-semibold text-foreground mb-3 px-4 md:px-8">{title}</h2>
      <div className="relative group/row">
        <button
          onClick={() => scroll("left")}
          className="absolute left-0 top-0 bottom-0 z-10 w-10 bg-gradient-to-r from-background to-transparent opacity-0 group-hover/row:opacity-100 transition-opacity flex items-center justify-center"
        >
          <ChevronLeft className="h-6 w-6 text-foreground" />
        </button>
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto px-4 md:px-8 pb-2"
          style={{ scrollbarWidth: "none" }}
        >
          {items.map((item) => (
            <ContentCard
              key={item.id}
              content={item}
              progressPct={progressMap?.[item.id]}
              isInWatchlist={watchlistIds?.has(item.id)}
              profileId={profileId}
            />
          ))}
        </div>
        <button
          onClick={() => scroll("right")}
          className="absolute right-0 top-0 bottom-0 z-10 w-10 bg-gradient-to-l from-background to-transparent opacity-0 group-hover/row:opacity-100 transition-opacity flex items-center justify-center"
        >
          <ChevronRight className="h-6 w-6 text-foreground" />
        </button>
      </div>
    </div>
  );
}

export default function Home() {
  const { activeProfileId } = useAuth();
  const [, setLocation] = useLocation();
  const { recentContent } = useRecentlyViewed();

  const { data: featured, isLoading: featuredLoading } = useGetFeaturedContent();
  const { data: trending } = useGetTrendingContent();
  const { data: recommendations } = useGetRecommendations(
    activeProfileId ? { profileId: activeProfileId } : undefined,
    { query: { queryKey: getGetRecommendationsQueryKey(activeProfileId ? { profileId: activeProfileId } : undefined), enabled: !!activeProfileId } }
  );
  const { data: progressData } = useGetProgress(
    { profileId: activeProfileId ?? 0 },
    { query: { queryKey: getGetProgressQueryKey({ profileId: activeProfileId ?? 0 }), enabled: !!activeProfileId } }
  );
  const { data: watchlist } = useGetWatchlist(
    { profileId: activeProfileId ?? 0 },
    { query: { queryKey: getGetWatchlistQueryKey({ profileId: activeProfileId ?? 0 }), enabled: !!activeProfileId } }
  );
  const { data: actionContent } = useListContent({ genre: "Action", limit: 15 });
  const { data: dramaContent } = useListContent({ genre: "Drama", limit: 15 });
  const { data: scifiContent } = useListContent({ genre: "Sci-Fi", limit: 15 });

  const progressMap: Record<number, number> = {};
  progressData?.forEach((p) => {
    if (p.duration > 0) progressMap[p.contentId] = (p.position / p.duration) * 100;
  });

  const watchlistIds = new Set(watchlist?.map((w) => w.contentId) ?? []);
  const continueWatching = progressData
    ?.filter((p) => !p.completed && p.position > 10)
    .map((p) => p.content) ?? [];

  if (featuredLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="page-home">
      {/* Hero */}
      {featured && (
        <div className="relative h-[70vh] md:h-[80vh] overflow-hidden">
          <div className="absolute inset-0">
            <img src={featured.backdropUrl} alt={featured.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
          </div>
          <div className="relative h-full flex items-center px-4 md:px-8 pt-16">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-lg"
            >
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="secondary" className="bg-primary/20 text-primary border-primary/30 text-xs uppercase tracking-wider">
                  {featured.type === "movie" ? "Film" : "Series"}
                </Badge>
                <span className="text-muted-foreground text-xs">{featured.releaseYear}</span>
                <span className="text-muted-foreground text-xs">{featured.rating}</span>
              </div>
              <h1
                className="text-4xl md:text-6xl font-black text-white leading-tight mb-4 tracking-tight"
                data-testid="text-featured-title"
              >
                {featured.title}
              </h1>
              <p className="text-sm md:text-base text-white/70 line-clamp-3 leading-relaxed mb-6">
                {featured.description}
              </p>
              <div className="flex items-center gap-3">
                <Button
                  data-testid="button-play-featured"
                  onClick={() => setLocation(`/watch/${featured.id}`)}
                  className="h-11 px-6 bg-white text-black hover:bg-white/90 font-semibold gap-2"
                >
                  <Play className="h-4 w-4 fill-black" />
                  Play
                </Button>
                <Button
                  data-testid="button-more-info-featured"
                  onClick={() => setLocation(`/title/${featured.id}`)}
                  variant="secondary"
                  className="h-11 px-6 bg-white/20 hover:bg-white/30 text-white border-0 gap-2"
                >
                  <Info className="h-4 w-4" />
                  More Info
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* Content rows */}
      <div className="pb-16 -mt-8 relative z-10">
        {continueWatching.length > 0 && (
          <ContentRow
            title="Continue Watching"
            items={continueWatching}
            progressMap={progressMap}
            watchlistIds={watchlistIds}
            profileId={activeProfileId}
          />
        )}
        {recentContent.length > 0 && (
          <ContentRow
            title="Recently Viewed"
            items={recentContent}
            watchlistIds={watchlistIds}
            profileId={activeProfileId}
          />
        )}
        <ContentRow title="Trending Now" items={trending ?? []} watchlistIds={watchlistIds} profileId={activeProfileId} />
        {watchlist && watchlist.length > 0 && (
          <ContentRow
            title="My List"
            items={watchlist.map((w) => w.content)}
            watchlistIds={watchlistIds}
            profileId={activeProfileId}
          />
        )}
        {recommendations && recommendations.length > 0 && (
          <ContentRow
            title="Recommended for You"
            items={recommendations}
            watchlistIds={watchlistIds}
            profileId={activeProfileId}
          />
        )}
        <ContentRow title="Action & Thriller" items={actionContent?.items ?? []} watchlistIds={watchlistIds} profileId={activeProfileId} />
        <ContentRow title="Drama" items={dramaContent?.items ?? []} watchlistIds={watchlistIds} profileId={activeProfileId} />
        <ContentRow title="Sci-Fi" items={scifiContent?.items ?? []} watchlistIds={watchlistIds} profileId={activeProfileId} />
      </div>
    </div>
  );
}
