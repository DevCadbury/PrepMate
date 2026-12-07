import React, { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Edit3,
  Heart,
  Loader2,
  MessageCircle,
  Reply,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { apiClient } from "../../../lib/apiClient";
import { commentsApi } from "../../../services/api/commentsApi";
import { socialApi } from "../../../services/api/socialApi";
import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Card, CardContent } from "../../ui/card";
import { Textarea } from "../../ui/textarea";

interface CommunityUser {
  _id?: string;
  id?: string;
  name?: string;
  username?: string;
  profilePicture?: string;
}

interface CommunityReply {
  _id: string;
  content: string;
  user?: CommunityUser | string;
  likes?: Array<string | { _id?: string; id?: string }> | number;
  createdAt?: string;
}

interface CommunityComment {
  _id: string;
  content: string;
  user?: CommunityUser | string;
  likes?: Array<string | { _id?: string; id?: string }> | number;
  replies?: CommunityReply[];
  createdAt?: string;
}

export interface CommunityPost {
  _id?: string;
  id?: string;
  title?: string;
  content: string;
  type?: string;
  tags?: string[];
  user?: CommunityUser | string;
  likes?: Array<string | { user?: string | CommunityUser; _id?: string; id?: string }>;
  likeCount?: number;
  commentCount?: number;
  shareCount?: number;
  viewCount?: number;
  createdAt?: string;
}

interface CommunityPostCardProps {
  post: CommunityPost;
  currentUserId: string;
  onUpdated: (post: CommunityPost) => void;
  onDeleted: (postId: string) => void;
}

const entityId = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const entity = value as { _id?: unknown; id?: unknown; user?: unknown };
  if (typeof entity.user === "string") return entity.user;
  if (entity.user && typeof entity.user === "object") return entityId(entity.user);
  return String(entity._id || entity.id || "");
};

const profileOf = (value?: CommunityUser | string): CommunityUser =>
  value && typeof value === "object" ? value : {};

const timeLabel = (value?: string) => {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const CommunityPostCard: React.FC<CommunityPostCardProps> = ({
  post,
  currentUserId,
  onUpdated,
  onDeleted,
}) => {
  const postId = post._id || post.id || "";
  const author = profileOf(post.user);
  const authorName = author.name || author.username || "Community member";
  const isOwner = Boolean(
    currentUserId && entityId(post.user) === currentUserId
  );
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isContentExpanded, setIsContentExpanded] = useState(false);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeReply, setActiveReply] = useState<string | null>(null);
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [isLiked, setIsLiked] = useState(
    (post.likes || []).some((like) => entityId(like) === currentUserId)
  );
  const [likeCount, setLikeCount] = useState(post.likeCount ?? post.likes?.length ?? 0);
  const [shareCount, setShareCount] = useState(post.shareCount || 0);
  const [isEditing, setIsEditing] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [commentEditDraft, setCommentEditDraft] = useState("");
  const [editTitle, setEditTitle] = useState(post.title || "");
  const [editContent, setEditContent] = useState(post.content);
  const [notice, setNotice] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const commentCount = useMemo(
    () => (commentsLoaded ? comments.length : post.commentCount || 0),
    [comments.length, commentsLoaded, post.commentCount]
  );

  useEffect(() => {
    setIsLiked((post.likes || []).some((like) => entityId(like) === currentUserId));
    setLikeCount(post.likeCount ?? post.likes?.length ?? 0);
    setShareCount(post.shareCount || 0);
    setEditTitle(post.title || "");
    setEditContent(post.content);
  }, [currentUserId, post]);

  const loadComments = async () => {
    if (!postId || isLoadingComments) return;
    setIsLoadingComments(true);
    setNotice("");
    try {
      const loaded = await commentsApi.getPostComments(postId);
      const list = Array.isArray(loaded)
        ? Array.isArray(loaded[0])
          ? loaded[0]
          : loaded
        : [];
      setComments(list as CommunityComment[]);
      setCommentsLoaded(true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Comments could not be loaded.");
    } finally {
      setIsLoadingComments(false);
    }
  };

  const toggleExpanded = async () => {
    const shouldExpand = !isDetailsOpen;
    setIsDetailsOpen(shouldExpand);
    if (shouldExpand && !commentsLoaded) await loadComments();
  };

  const togglePostLike = async () => {
    const previousLiked = isLiked;
    const previousCount = likeCount;
    setIsLiked(!previousLiked);
    setLikeCount(Math.max(0, previousCount + (previousLiked ? -1 : 1)));
    setNotice("");
    try {
      await socialApi.togglePostLike(postId);
    } catch (error) {
      setIsLiked(previousLiked);
      setLikeCount(previousCount);
      setNotice(error instanceof Error ? error.message : "Like could not be saved.");
    }
  };

  const sharePost = async () => {
    setNotice("");
    try {
      const response = await apiClient.post<{ data?: { shareCount?: number } }>(
        `/social/posts/${postId}/share`
      );
      setShareCount(response.data?.shareCount ?? shareCount + 1);
      let copied = false;
      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(
            `${window.location.origin}${window.location.pathname}?post=${postId}`
          );
          copied = true;
        } catch {
          copied = false;
        }
      }
      setNotice(copied ? "Post shared. Link copied to clipboard." : "Post shared.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Post could not be shared.");
    }
  };

  const addComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = commentDraft.trim();
    if (!content || isPostingComment) return;

    setIsPostingComment(true);
    setNotice("");
    try {
      const newComment = await commentsApi.addComment(postId, content);
      if (!newComment) throw new Error("The server did not return the new comment.");
      setComments((current) => [newComment, ...current]);
      setCommentDraft("");
      setCommentsLoaded(true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Comment could not be posted.");
    } finally {
      setIsPostingComment(false);
    }
  };

  const addReply = async (event: FormEvent<HTMLFormElement>, commentId: string) => {
    event.preventDefault();
    const content = (replyDrafts[commentId] || "").trim();
    if (!content) return;

    setNotice("");
    try {
      const reply = await commentsApi.addReply(commentId, content);
      if (!reply) throw new Error("The server did not return the new reply.");
      setComments((current) =>
        current.map((comment) =>
          comment._id === commentId
            ? { ...comment, replies: [...(comment.replies || []), reply] }
            : comment
        )
      );
      setReplyDrafts((current) => ({ ...current, [commentId]: "" }));
      setActiveReply(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Reply could not be posted.");
    }
  };

  const saveComment = async (commentId: string, value: string) => {
    const content = value.trim();
    if (!content) return;
    try {
      await commentsApi.updateComment(commentId, content);
      setComments((current) =>
        current.map((comment) =>
          comment._id === commentId ? { ...comment, content } : comment
        )
      );
      setEditingCommentId(null);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Comment could not be updated.");
    }
  };

  const removeComment = async (commentId: string) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await commentsApi.deleteComment(commentId);
      setComments((current) => current.filter((comment) => comment._id !== commentId));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Comment could not be deleted.");
    }
  };

  const likeComment = async (comment: CommunityComment) => {
    const wasLiked = (Array.isArray(comment.likes) ? comment.likes : []).some(
      (like) => entityId(like) === currentUserId
    );
    setComments((current) =>
      current.map((item) =>
        item._id === comment._id
          ? {
              ...item,
              likes: (Array.isArray(item.likes) ? item.likes : []).filter(
                (like) => entityId(like) !== currentUserId
              ).concat(wasLiked ? [] : [currentUserId]),
            }
          : item
      )
    );
    try {
      await commentsApi.toggleCommentLike(comment._id);
    } catch (error) {
      void loadComments();
      setNotice(error instanceof Error ? error.message : "Comment like could not be saved.");
    }
  };

  const likeReply = async (commentId: string, reply: CommunityReply) => {
    const likedIds = Array.isArray(reply.likes) ? reply.likes : [];
    const wasLiked = likedIds.some((like) => entityId(like) === currentUserId);
    setComments((current) =>
      current.map((comment) =>
        comment._id === commentId
          ? {
              ...comment,
              replies: (comment.replies || []).map((item) =>
                item._id === reply._id
                  ? {
                      ...item,
                      likes: (Array.isArray(item.likes) ? item.likes : [])
                        .filter((like) => entityId(like) !== currentUserId)
                        .concat(wasLiked ? [] : [currentUserId]),
                    }
                  : item
              ),
            }
          : comment
      )
    );
    try {
      await commentsApi.toggleReplyLike(commentId, reply._id);
    } catch (error) {
      void loadComments();
      setNotice(error instanceof Error ? error.message : "Reply like could not be saved.");
    }
  };

  const savePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = editContent.trim();
    const title = editTitle.trim();
    if (!content || (post.type === "question" && !title)) {
      setNotice("A title and details are required.");
      return;
    }
    setIsSaving(true);
    setNotice("");
    try {
      const response = await apiClient.put<{ data?: { post?: CommunityPost } }>(
        `/social/posts/${postId}`,
        { content, ...(post.type === "question" ? { title } : {}) }
      );
      const updatedPost = response.data?.post || { ...post, title, content };
      onUpdated(updatedPost);
      setIsEditing(false);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Post could not be updated.");
    } finally {
      setIsSaving(false);
    }
  };

  const deletePost = async () => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setNotice("");
    try {
      await apiClient.delete(`/social/posts/${postId}`);
      onDeleted(postId);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Post could not be deleted.");
    }
  };

  const initials = authorName
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <Card className="overflow-hidden border-slate-200 shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={author.profilePicture} alt={authorName} />
            <AvatarFallback>{initials || "CM"}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-semibold text-slate-900">{authorName}</span>
                <span className="text-xs text-slate-500">{timeLabel(post.createdAt)}</span>
              </div>
              {isOwner ? (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Edit post"
                    onClick={() => {
                      setIsEditing((editing) => !editing);
                      setNotice("");
                    }}
                  >
                    {isEditing ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete post"
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => void deletePost()}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ) : null}
            </div>

            {isEditing ? (
              <form className="mt-4 space-y-3" onSubmit={savePost}>
                {post.type === "question" ? (
                  <Textarea
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    maxLength={160}
                    placeholder="Question title"
                    className="min-h-16"
                    required
                  />
                ) : null}
                <Textarea
                  value={editContent}
                  onChange={(event) => setEditContent(event.target.value)}
                  maxLength={5000}
                  placeholder="Post details"
                  className="min-h-24"
                  required
                />
                <Button type="submit" size="sm" disabled={isSaving}>
                  {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                  Save changes
                </Button>
              </form>
            ) : (
              <>
                {post.title ? (
                  <h3 className="mt-3 text-lg font-semibold leading-snug text-slate-900">
                    {post.title}
                  </h3>
                ) : null}
                <p
                  className={`mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600 ${
                    isContentExpanded ? "" : "line-clamp-4"
                  }`}
                >
                  {post.content}
                </p>
                {post.content.length > 240 ? (
                  <button
                    type="button"
                    className="mt-1 text-sm font-medium text-sky-700 hover:text-sky-900"
                    onClick={() => setIsContentExpanded((expanded) => !expanded)}
                  >
                    {isContentExpanded ? "Show less" : "Read full post"}
                  </button>
                ) : null}
                {post.tags?.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <Badge key={`${postId}-${tag}`} variant="secondary" className="bg-slate-100 text-slate-600">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </>
            )}

            {notice ? (
              <p role="status" className="mt-3 text-xs text-sky-700">
                {notice}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-100 pt-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void togglePostLike()}
                className={isLiked ? "text-rose-600 hover:text-rose-700" : "text-slate-600"}
              >
                <Heart className={`mr-1.5 h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
                {likeCount}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void toggleExpanded()}
                className="text-slate-600"
              >
                <MessageCircle className="mr-1.5 h-4 w-4" />
                {commentCount} comments
                {post.viewCount ? (
                  <span className="ml-2 inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {post.viewCount}
                  </span>
                ) : null}
                {isDetailsOpen ? (
                  <ChevronUp className="ml-1 h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="ml-1 h-3.5 w-3.5" />
                )}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => void sharePost()} className="text-slate-600">
                <Share2 className="mr-1.5 h-4 w-4" />
                Share{shareCount ? ` · ${shareCount}` : ""}
              </Button>
            </div>

            {isDetailsOpen ? (
              <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                <form className="flex items-start gap-2" onSubmit={addComment}>
                  <Textarea
                    value={commentDraft}
                    onChange={(event) => setCommentDraft(event.target.value)}
                    placeholder="Add a helpful comment..."
                    className="min-h-12 flex-1"
                    maxLength={1000}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    aria-label="Post comment"
                    disabled={isPostingComment || !commentDraft.trim()}
                  >
                    {isPostingComment ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </form>

                {isLoadingComments ? (
                  <div className="flex items-center justify-center py-4 text-sm text-slate-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading comments...
                  </div>
                ) : comments.length ? (
                  <div className="space-y-4">
                    {comments.map((comment) => {
                      const commentUser = profileOf(comment.user);
                      const commentUserId = entityId(comment.user);
                      const commentIsOwner = currentUserId === commentUserId;
                      const commentLikes = Array.isArray(comment.likes) ? comment.likes : [];
                      const commentLiked = commentLikes.some((like) => entityId(like) === currentUserId);

                      return (
                        <article key={comment._id} className="rounded-xl bg-slate-50 p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800">
                                {commentUser.name || commentUser.username || "Community member"}
                                <span className="ml-2 font-normal text-slate-400">
                                  {timeLabel(comment.createdAt)}
                                </span>
                              </p>
                              {editingCommentId === comment._id ? (
                                <form
                                  className="mt-2 space-y-2"
                                  onSubmit={(event) => {
                                    event.preventDefault();
                                    void saveComment(comment._id, commentEditDraft);
                                  }}
                                >
                                  <Textarea
                                    value={commentEditDraft}
                                    onChange={(event) => setCommentEditDraft(event.target.value)}
                                    className="min-h-16"
                                    maxLength={1000}
                                    required
                                  />
                                  <div className="flex gap-2">
                                    <Button type="submit" size="sm">Save</Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setEditingCommentId(null)}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                </form>
                              ) : (
                                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                                  {comment.content}
                                </p>
                              )}
                            </div>
                            {commentIsOwner ? (
                              <div className="flex shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Edit comment"
                                  onClick={() => {
                                    setEditingCommentId(comment._id);
                                    setCommentEditDraft(comment.content);
                                  }}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="Delete comment"
                                  className="text-rose-600"
                                  onClick={() => void removeComment(comment._id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            ) : null}
                          </div>
                          <div className="mt-2 flex items-center gap-3">
                            <button
                              type="button"
                              className={`inline-flex items-center gap-1 text-xs ${
                                commentLiked ? "font-semibold text-rose-600" : "text-slate-500"
                              }`}
                              onClick={() => void likeComment(comment)}
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                              {commentLikes.length}
                            </button>
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-sky-700"
                              onClick={() => setActiveReply(activeReply === comment._id ? null : comment._id)}
                            >
                              <Reply className="h-3.5 w-3.5" />
                              Reply
                            </button>
                          </div>

                          {comment.replies?.length ? (
                            <div className="ml-3 mt-3 space-y-2 border-l-2 border-slate-200 pl-3">
                              {comment.replies.map((reply) => {
                                const replyUser = profileOf(reply.user);
                                const replyLikes = Array.isArray(reply.likes) ? reply.likes : [];
                                const replyLiked = replyLikes.some((like) => entityId(like) === currentUserId);
                                return (
                                  <div key={reply._id} className="text-sm">
                                    <p className="text-xs font-semibold text-slate-700">
                                      {replyUser.name || replyUser.username || "Community member"}
                                      <span className="ml-2 font-normal text-slate-400">
                                        {timeLabel(reply.createdAt)}
                                      </span>
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap text-slate-600">{reply.content}</p>
                                    <button
                                      type="button"
                                      className={`mt-1 inline-flex items-center gap-1 text-xs ${
                                        replyLiked ? "font-semibold text-rose-600" : "text-slate-500"
                                      }`}
                                      onClick={() => void likeReply(comment._id, reply)}
                                    >
                                      <Heart className={`h-3 w-3 ${replyLiked ? "fill-current" : ""}`} />
                                      {replyLikes.length}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}

                          {activeReply === comment._id ? (
                            <form
                              className="mt-3 flex items-start gap-2"
                              onSubmit={(event) => void addReply(event, comment._id)}
                            >
                              <Textarea
                                value={replyDrafts[comment._id] || ""}
                                onChange={(event) =>
                                  setReplyDrafts((current) => ({
                                    ...current,
                                    [comment._id]: event.target.value,
                                  }))
                                }
                                placeholder="Write a reply..."
                                className="min-h-10"
                                maxLength={500}
                                required
                              />
                              <Button
                                size="icon-sm"
                                aria-label="Send reply"
                                disabled={!(replyDrafts[comment._id] || "").trim()}
                              >
                                <Send className="h-3.5 w-3.5" />
                              </Button>
                            </form>
                          ) : null}
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-2 text-center text-sm text-slate-500">
                    No comments yet. Be the first to join the conversation.
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CommunityPostCard;
