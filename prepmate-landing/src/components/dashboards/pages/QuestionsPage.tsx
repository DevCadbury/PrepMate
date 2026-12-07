import React, { FormEvent, useCallback, useEffect, useState } from "react";
import {
  HelpCircle,
  Loader2,
  MessageCircle,
  Plus,
  Send,
} from "lucide-react";
import { apiClient } from "../../../lib/apiClient";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Card, CardContent } from "../../ui/card";
import { Input } from "../../ui/input";
import { Textarea } from "../../ui/textarea";
import CommunityPostCard, { CommunityPost } from "./CommunityPostCard";

interface QuestionsResponse {
  success: boolean;
  message?: string;
  data: { questions: CommunityPost[]; question?: CommunityPost };
}

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Please try again.";

const QuestionsPage: React.FC<{ user: any }> = ({ user }) => {
  const [questions, setQuestions] = useState<CommunityPost[]>([]);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState("");

  const loadQuestions = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await apiClient.get<QuestionsResponse>("/social/questions");
      setQuestions(response.data.questions || []);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanDetails = details.trim();

    if (!cleanTitle || !cleanDetails) {
      setError("Add a title and some details before posting.");
      return;
    }

    setIsPosting(true);
    setError("");
    try {
      const response = await apiClient.post<QuestionsResponse>("/social/questions", {
        title: cleanTitle,
        content: cleanDetails,
        tags: tagsText
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      });

      if (!response.data.question) {
        throw new Error(response.message || "The question was not returned by the server.");
      }

      setQuestions((current) => [response.data.question!, ...current]);
      setTitle("");
      setDetails("");
      setTagsText("");
      setIsComposerOpen(false);
    } catch (postError) {
      setError(getErrorMessage(postError));
    } finally {
      setIsPosting(false);
    }
  };

  const currentUserId = String(user?._id || user?.id || "");
  const updateQuestion = (updatedPost: CommunityPost) => {
    const updatedId = updatedPost._id || updatedPost.id;
    setQuestions((current) =>
      current.map((question) =>
        (question._id || question.id) === updatedId ? updatedPost : question
      )
    );
  };

  const removeQuestion = (postId: string) => {
    setQuestions((current) =>
      current.filter((question) => (question._id || question.id) !== postId)
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <section className="rounded-3xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-indigo-50 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge className="mb-3 border-sky-200 bg-white/80 text-sky-700">
              <HelpCircle className="mr-1.5 h-3.5 w-3.5" />
              Learn together
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Community questions
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              Ask for help, share what you know, and learn with other people
              preparing for their next step.
            </p>
          </div>
          <Button
            onClick={() => {
              setIsComposerOpen((open) => !open);
              setError("");
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            {isComposerOpen ? "Close editor" : "Ask a question"}
          </Button>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          {!isComposerOpen ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadQuestions()}
              disabled={isLoading}
            >
              Try again
            </Button>
          ) : null}
        </div>
      ) : null}

      {isComposerOpen ? (
        <Card className="border-sky-200 shadow-sm">
          <CardContent className="p-5 sm:p-6">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="question-title"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  What do you want to know?
                </label>
                <Input
                  id="question-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. When should I use a hash map?"
                  maxLength={160}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="question-details"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  Add details
                </label>
                <Textarea
                  id="question-details"
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  placeholder="Include what you have tried and where you are stuck."
                  className="min-h-32"
                  maxLength={5000}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="question-tags"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  Topics <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <Input
                  id="question-tags"
                  value={tagsText}
                  onChange={(event) => setTagsText(event.target.value)}
                  placeholder="JavaScript, interviews, data structures"
                />
              </div>
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsComposerOpen(false);
                    setError("");
                  }}
                  disabled={isPosting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPosting}>
                  {isPosting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-2 h-4 w-4" />
                  )}
                  {isPosting ? "Posting..." : "Post question"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Recent questions</h2>
        <span className="text-sm text-slate-500">
          {questions.length} {questions.length === 1 ? "question" : "questions"}
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-40 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
            />
          ))}
        </div>
      ) : questions.length > 0 ? (
        <div className="space-y-3">
          {questions.map((question) => (
            <CommunityPostCard
              key={question._id || question.id}
              post={question}
              currentUserId={currentUserId}
              onUpdated={updateQuestion}
              onDeleted={removeQuestion}
            />
          ))}
        </div>
      ) : !error ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sky-50 text-sky-600">
            <MessageCircle className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            Start the conversation
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            There are no questions yet. Ask the first one and invite the
            community to help.
          </p>
          <Button className="mt-5" onClick={() => setIsComposerOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Ask a question
          </Button>
        </div>
      ) : null}
    </div>
  );
};

export default QuestionsPage;
