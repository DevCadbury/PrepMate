import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Flame,
  Hash,
  MessageCircle,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { apiClient } from "../../../lib/apiClient";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Card, CardContent } from "../../ui/card";
import CommunityPostCard, { CommunityPost } from "./CommunityPostCard";

interface TrendingTopic {
  name: string;
  postCount: number;
  questionCount: number;
}

interface TrendingResponse {
  success: boolean;
  data: { topics: TrendingTopic[] };
}

interface TopicPostsResponse {
  success: boolean;
  data: { posts: CommunityPost[] };
}

const TrendingPage: React.FC<{ user: any }> = ({ user }) => {
  const [topics, setTopics] = useState<TrendingTopic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<TrendingTopic | null>(null);
  const [topicPosts, setTopicPosts] = useState<CommunityPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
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

  const openTopic = async (topic: TrendingTopic) => {
    setSelectedTopic(topic);
    setIsLoadingPosts(true);
    setError("");
    try {
      const response = await apiClient.get<TopicPostsResponse>(
        `/social/trending/${encodeURIComponent(topic.name)}/posts`
      );
      setTopicPosts(response.data.posts || []);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Posts for this topic could not be loaded."
      );
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const currentUserId = String(user?._id || user?.id || "");
  const updatePost = (updatedPost: CommunityPost) => {
    const updatedId = updatedPost._id || updatedPost.id;
    setTopicPosts((current) =>
      current.map((post) =>
        (post._id || post.id) === updatedId ? updatedPost : post
      )
    );
  };
  const removePost = (postId: string) => {
    setTopicPosts((current) =>
      current.filter((post) => (post._id || post.id) !== postId)
    );
  };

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
            onClick={() =>
              selectedTopic ? void openTopic(selectedTopic) : void loadTopics()
            }
            disabled={selectedTopic ? isLoadingPosts : isLoading}
          >
            Try again
          </Button>
        </div>
      ) : null}

      {selectedTopic ? (
        <section className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Button
                variant="outline"
                size="icon"
                aria-label="Back to trending topics"
                onClick={() => {
                  setSelectedTopic(null);
                  setTopicPosts([]);
                  setError("");
                }}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h2 className="text-xl font-semibold capitalize text-slate-900">
                  #{selectedTopic.name}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedTopic.postCount} posts in this topic
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => void openTopic(selectedTopic)}
              disabled={isLoadingPosts}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${isLoadingPosts ? "animate-spin" : ""}`}
              />
              Refresh posts
            </Button>
          </div>

          {isLoadingPosts ? (
            <div className="space-y-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-36 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
                />
              ))}
            </div>
          ) : topicPosts.length ? (
            <div className="space-y-3">
              {topicPosts.map((post) => (
                <CommunityPostCard
                  key={post._id || post.id}
                  post={post}
                  currentUserId={currentUserId}
                  onUpdated={updatePost}
                  onDeleted={removePost}
                />
              ))}
            </div>
          ) : !error ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <MessageCircle className="mx-auto h-8 w-8 text-slate-300" />
              <h3 className="mt-3 font-semibold text-slate-900">No posts in this topic</h3>
              <p className="mt-1 text-sm text-slate-500">
                Tagged posts will appear here as the community shares them.
              </p>
            </div>
          ) : null}
        </section>
      ) : isLoading ? (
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
              <CardContent className="p-0">
                <button
                  type="button"
                  className="w-full p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                  onClick={() => void openTopic(topic)}
                >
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
                  <span className="mt-4 inline-flex items-center text-sm font-medium text-orange-700">
                    Explore topic <ChevronRight className="ml-1 h-4 w-4" />
                  </span>
                </button>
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
