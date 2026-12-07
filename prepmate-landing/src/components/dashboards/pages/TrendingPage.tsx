import React, { useEffect, useState } from "react";
import { Flame, Hash, MessageCircle, RefreshCw, TrendingUp } from "lucide-react";
import { apiClient } from "../../../lib/apiClient";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Card, CardContent } from "../../ui/card";

interface TrendingTopic {
  name: string;
  postCount: number;
  questionCount: number;
}

interface TrendingResponse {
  success: boolean;
  data: { topics: TrendingTopic[] };
}

const TrendingPage: React.FC<{ user: any }> = () => {
  const [topics, setTopics] = useState<TrendingTopic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTopics = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiClient.get<TrendingResponse>("/social/trending");
      setTopics(response.data.topics || []);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Trending topics could not be loaded."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadTopics();
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-10">
      <section className="overflow-hidden rounded-3xl border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-rose-50 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <Badge className="mb-3 border-orange-200 bg-white/80 text-orange-700">
              <Flame className="mr-1.5 h-3.5 w-3.5" />
              Community pulse
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Trending topics
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Discover what the PrepMate community has been discussing over the
              last 30 days.
            </p>
          </div>
          <Button
            variant="outline"
            className="border-orange-200 bg-white/80"
            onClick={() => void loadTopics()}
            disabled={isLoading}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadTopics()}
            disabled={isLoading}
          >
            Try again
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="h-40 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
            />
          ))}
        </div>
      ) : topics.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic, index) => (
            <Card
              key={topic.name}
              className="group border-slate-200 transition-all hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md"
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 transition-colors group-hover:bg-orange-100">
                    {index === 0 ? (
                      <Flame className="h-5 w-5" />
                    ) : (
                      <Hash className="h-5 w-5" />
                    )}
                  </div>
                  <Badge variant="outline" className="border-slate-200 text-slate-500">
                    #{index + 1} this month
                  </Badge>
                </div>
                <h2 className="mt-4 text-lg font-semibold capitalize text-slate-900">
                  {topic.name}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-orange-500" />
                    {topic.postCount} {topic.postCount === 1 ? "post" : "posts"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="h-4 w-4 text-sky-500" />
                    {topic.questionCount}{" "}
                    {topic.questionCount === 1 ? "question" : "questions"}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !error ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-600">
            <TrendingUp className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            No trending topics yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Topics will appear here as people share posts and questions with
            tags.
          </p>
        </div>
      ) : null}
    </div>
  );
};

export default TrendingPage;
