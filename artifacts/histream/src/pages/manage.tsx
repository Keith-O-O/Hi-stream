import React from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { useListContent } from "@workspace/api-client-react";
import { Loader2, Film, Save, CheckCircle2, ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

interface ContentItem {
  id: number;
  title: string;
  type: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  requiredTier?: string;
}

export default function Manage() {
  const { user, token } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data, isLoading, refetch } = useListContent({ limit: 100, page: 1 });
  const items: ContentItem[] = (data as { items?: ContentItem[] })?.items ?? [];

  const [urls, setUrls] = React.useState<Record<number, string>>({});
  const [saving, setSaving] = React.useState<Record<number, boolean>>({});
  const [saved, setSaved] = React.useState<Record<number, boolean>>({});

  React.useEffect(() => {
    if (items.length) {
      const initial: Record<number, string> = {};
      items.forEach((item) => { initial[item.id] = item.videoUrl ?? ""; });
      setUrls(initial);
    }
  }, [data]);

  if (!user) {
    setLocation("/login");
    return null;
  }

  async function handleSave(id: number) {
    setSaving((s) => ({ ...s, [id]: true }));
    setSaved((s) => ({ ...s, [id]: false }));
    try {
      const res = await fetch(`/api/content/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ videoUrl: urls[id] }),
      });
      if (!res.ok) throw new Error(await res.text());
      setSaved((s) => ({ ...s, [id]: true }));
      setTimeout(() => setSaved((s) => ({ ...s, [id]: false })), 2500);
      refetch();
      toast({ title: "Video URL updated", description: "The video URL has been saved." });
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setSaving((s) => ({ ...s, [id]: false }));
    }
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-16 px-4 md:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Film className="h-7 w-7 text-primary" />
            Manage Content
          </h1>
          <p className="text-muted-foreground mt-2">
            Paste a direct video URL (MP4/HLS) for each title. The URL must be publicly accessible.
          </p>
          <div className="mt-3 p-3 rounded-lg bg-primary/10 border border-primary/20 text-sm text-muted-foreground">
            <strong className="text-foreground">Supported formats:</strong> Direct MP4 links, HLS (.m3u8), or any URL your browser's &lt;video&gt; element supports.
            You can host videos on any public storage (S3, Cloudflare R2, Bunny.net, Google Drive direct links, etc.).
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 rounded-xl border border-border bg-card p-4"
              >
                {item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="h-14 w-24 rounded-md object-cover flex-shrink-0"
                  />
                ) : (
                  <div className="h-14 w-24 rounded-md bg-muted flex-shrink-0 flex items-center justify-center">
                    <Film className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium truncate">{item.title}</span>
                    <Badge variant="secondary" className="text-xs capitalize flex-shrink-0">
                      {item.type}
                    </Badge>
                    {item.requiredTier && item.requiredTier !== "free" && (
                      <Badge className="text-xs capitalize flex-shrink-0 bg-primary/20 text-primary border-primary/30">
                        {item.requiredTier}
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2 items-center">
                    <Input
                      value={urls[item.id] ?? ""}
                      onChange={(e) =>
                        setUrls((u) => ({ ...u, [item.id]: e.target.value }))
                      }
                      placeholder="https://example.com/video.mp4"
                      className="text-sm h-8 bg-background border-border"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSave(item.id);
                      }}
                    />
                    {urls[item.id] && (
                      <a
                        href={urls[item.id]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground flex-shrink-0"
                        title="Test URL"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    <Button
                      size="sm"
                      onClick={() => handleSave(item.id)}
                      disabled={saving[item.id]}
                      className="flex-shrink-0 h-8 px-3"
                    >
                      {saving[item.id] ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : saved[item.id] ? (
                        <CheckCircle2 className="h-3 w-3 text-green-400" />
                      ) : (
                        <Save className="h-3 w-3" />
                      )}
                      <span className="ml-1">{saved[item.id] ? "Saved" : "Save"}</span>
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
