import { apiClient } from "../../lib/apiClient";

export const commentsApi = {
  async getPostComments(postId: string) {
    const payload = await apiClient.get<any>(`/comments/post/${postId}`);
    return Array.isArray(payload?.data?.comments)
      ? payload.data.comments
      : Array.isArray(payload?.comments)
        ? payload.comments
        : [];
  },

  async addComment(postId: string, content: string) {
    const payload = await apiClient.post<any>(`/comments/post/${postId}`, { content });
    return payload?.data?.comment || payload?.comment || null;
  },

  async toggleCommentLike(commentId: string) {
    const payload = await apiClient.post<any>(`/comments/${commentId}/like`);
    return payload?.data?.comment || payload?.comment || null;
  },

  async addReply(commentId: string, content: string) {
    const payload = await apiClient.post<any>(`/comments/${commentId}/reply`, {
      content,
    });
    return payload?.data?.reply || payload?.reply || null;
  },

  async toggleReplyLike(commentId: string, replyId: string) {
    return apiClient.post<any>(`/comments/${commentId}/replies/${replyId}/like`);
  },

  async updateComment(commentId: string, content: string) {
    const payload = await apiClient.put<any>(`/comments/${commentId}`, { content });
    return payload?.data?.comment || payload?.comment || null;
  },

  async deleteComment(commentId: string) {
    return apiClient.delete<any>(`/comments/${commentId}`);
  },
};
