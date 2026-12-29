import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Download,
  FileText,
  History,
  MessageSquare,
  Paperclip,
  Pencil,
  Reply,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Avatar } from '../components/Avatar';
import { PriorityTag, StatusTag } from '../components/Badges';
import { EmptyState } from '../components/EmptyAndErrorStates';
import { FileUploader, type SelectedFileItem } from '../components/FileUploader';
import { CategoryIcon } from '../components/Icons';
import { attachmentApi } from '../api/endpoints';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import type { TicketStatus } from '../types';
import { formatDateTime, formatFileSize, formatRelativeTime } from '../utils/formatting';
import {
  canDeleteTicket,
  canEditTicket,
  canManageAttachments,
  canViewAllTickets,
  canViewTicket,
  getAllowedStatusTransitions,
  ROLE_LABELS,
  STATUS_LABELS,
} from '../utils/permissions';
import { AccessDeniedPage } from './ErrorPages';

export function TicketDetailsPage({ ticketId }: { ticketId: string }) {
  const {
    currentUser,
    tickets,
    users,
    transitionTicketStatus,
    deleteTicket,
    addComment,
    addReply,
    uploadAttachment,
    deleteAttachment,
    loadTicketDetails,
    confirm,
    addToast,
    mode,
  } = useApp();

  useEffect(() => {
    if (mode !== 'api') return;
    loadTicketDetails(ticketId).catch(() => {
      // Handled by empty/error state when ticket cannot be loaded
    });
  }, [mode, ticketId, loadTicketDetails]);

  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [isPostingReply, setIsPostingReply] = useState(false);
  const [pendingUpload, setPendingUpload] = useState<SelectedFileItem[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const ticket = tickets.find((t) => t.id === ticketId);

  if (!currentUser) return null;

  const backPath = canViewAllTickets(currentUser.role)
    ? '/tickets'
    : currentUser.role === 'SUPPORT_AGENT'
      ? '/assigned-tickets'
      : '/my-tickets';

  if (!ticket) {
    return (
      <AppShell
        currentPath={`/tickets/${ticketId}`}
        breadcrumbs={[
          { label: 'Tickets', path: backPath },
          { label: 'Not Found' },
        ]}
      >
        <EmptyState
          title="Ticket not found"
          description="This ticket ID does not exist or may have been removed."
          action={
            <button
              type="button"
              onClick={() => navigate(backPath)}
              className="nb-btn nb-btn-primary"
            >
              Back to Tickets
            </button>
          }
        />
      </AppShell>
    );
  }

  if (!canViewTicket(currentUser, ticket)) {
    return <AccessDeniedPage />;
  }

  const allowedNext = getAllowedStatusTransitions(ticket.status, currentUser.role);
  const editable = canEditTicket(currentUser, ticket);
  const deletable = canDeleteTicket(currentUser, ticket);
  const attachable = canManageAttachments(currentUser, ticket);

  const handleStatusChange = async (nextStatus: TicketStatus) => {
    const ok = await confirm({
      title: `Move ticket to ${STATUS_LABELS[nextStatus]}?`,
      message: `${ticket.ticketNumber} will transition from ${STATUS_LABELS[ticket.status]} to ${STATUS_LABELS[nextStatus]}.`,
      confirmLabel: `Mark ${STATUS_LABELS[nextStatus]}`,
      tone: nextStatus === 'CLOSED' ? 'accent' : 'primary',
    });
    if (!ok) return;
    await transitionTicketStatus(ticket.id, nextStatus);
    addToast({
      type: 'success',
      title: `Status updated to ${STATUS_LABELS[nextStatus]}`,
    });
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Delete ${ticket.ticketNumber}?`,
      message: `This action permanently removes "${ticket.title}", comments, and attachments.`,
      confirmLabel: 'Delete Ticket',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteTicket(ticket.id);
    addToast({ type: 'success', title: `${ticket.ticketNumber} deleted` });
    navigate(backPath, true);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPostingComment) return;
    if (commentText.trim().length < 2) {
      setCommentError('Write a comment before submitting.');
      return;
    }
    setCommentError(null);
    setIsPostingComment(true);
    try {
      await addComment(ticket.id, commentText);
      setCommentText('');
      addToast({ type: 'success', title: 'Comment posted' });
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Unable to post comment.');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleAddReply = async (commentId: string) => {
    if (isPostingReply) return;
    if (replyText.trim().length < 2) {
      setReplyError('Write a reply before submitting.');
      return;
    }
    setReplyError(null);
    setIsPostingReply(true);
    try {
      await addReply(ticket.id, commentId, replyText);
      setReplyText('');
      setReplyingToId(null);
      addToast({ type: 'success', title: 'Reply added' });
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Unable to post reply.');
    } finally {
      setIsPostingReply(false);
    }
  };

  const handleRemoveAttachment = async (attachmentId: string, fileName: string) => {
    const ok = await confirm({
      title: 'Remove attachment?',
      message: `Remove "${fileName}" from ${ticket.ticketNumber}?`,
      confirmLabel: 'Remove File',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteAttachment(ticket.id, attachmentId);
      addToast({ type: 'success', title: `Removed ${fileName}` });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Could not remove attachment',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleUploadAttachments = async () => {
    if (pendingUpload.length === 0 || isUploading) return;
    setIsUploading(true);
    try {
      for (const item of pendingUpload) {
        setUploadProgress(0);
        await uploadAttachment(ticket.id, item.file, setUploadProgress);
      }
      setPendingUpload([]);
      addToast({ type: 'success', title: 'Attachment uploaded' });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Unable to upload attachment.',
      });
    } finally {
      setUploadProgress(null);
      setIsUploading(false);
    }
  };

  const findAvatar = (userId: string) => users.find((u) => u.id === userId)?.avatarUrl;

  return (
    <AppShell
      currentPath={`/tickets/${ticket.id}`}
      breadcrumbs={[
        { label: 'Tickets', path: backPath },
        { label: ticket.ticketNumber },
      ]}
    >
      <div className="space-y-6">
        {/* Top Action & Title Header */}
        <div className="nb-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate(backPath)}
              className="nb-btn nb-btn-secondary nb-btn-sm"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Tickets</span>
            </button>
            <div className="flex flex-wrap items-center gap-2">
              {editable && (
                <button
                  type="button"
                  onClick={() => navigate(`/tickets/${encodeURIComponent(ticket.id)}/edit`)}
                  className="nb-btn nb-btn-secondary nb-btn-sm"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              )}
              {deletable && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="nb-btn nb-btn-danger nb-btn-sm"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-[var(--td-cobalt)]">
                {ticket.ticketNumber}
              </span>
              <StatusTag status={ticket.status} />
              <PriorityTag priority={ticket.priority} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--td-ink)] leading-tight">
              {ticket.title}
            </h1>
          </div>

          {/* Workflow Status Transition Strip */}
          <div className="pt-3 border-t-2 border-[var(--td-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
              {(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as TicketStatus[]).map(
                (st, idx) => (
                  <React.Fragment key={st}>
                    {idx > 0 && (
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[var(--td-ink-muted)]"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-[3px] border border-[var(--td-border)] ${
                        st === ticket.status
                          ? 'bg-[#FFE14D] text-[#111111] font-bold'
                          : 'bg-[var(--td-surface-muted)] text-[var(--td-ink-muted)]'
                      }`}
                    >
                      {STATUS_LABELS[st]}
                    </span>
                  </React.Fragment>
                )
              )}
            </div>

            {allowedNext.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {allowedNext.map((next) => (
                  <button
                    key={next}
                    type="button"
                    onClick={() => handleStatusChange(next)}
                    className="nb-btn nb-btn-lime nb-btn-sm"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Move to {STATUS_LABELS[next]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main 2-Column Detail Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Content Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Description */}
            <section className="nb-card p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-[var(--td-ink)] mb-3">Description</h2>
              <p className="text-sm sm:text-[15px] text-[var(--td-ink-secondary)] leading-relaxed whitespace-pre-line">
                {ticket.description}
              </p>
            </section>

            {/* Attachments */}
            <section className="nb-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-[var(--td-ink)] inline-flex items-center gap-2">
                  <Paperclip className="h-4 w-4" aria-hidden="true" />
                  <span>Attachments ({ticket.attachments.length})</span>
                </h2>
                <span className="font-mono text-[11px] text-[var(--td-ink-muted)]">
                  {mode === 'api' ? 'Presigned S3' : 'Demo storage'}
                </span>
              </div>

              {ticket.attachments.length === 0 ? (
                <p className="text-sm text-[var(--td-ink-muted)]">No files attached yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {ticket.attachments.map((att) => (
                    <article
                      key={att.id}
                      className="nb-card-flat p-3 bg-[var(--td-surface-muted)] flex flex-col gap-2.5"
                    >
                      {att.thumbnailUrl ? (
                        <img
                          src={att.thumbnailUrl}
                          alt={att.fileName}
                          className="w-full h-36 object-cover rounded-[3px] border-2 border-[var(--td-border)] bg-white"
                        />
                      ) : (
                        <div className="h-24 rounded-[3px] border-2 border-[var(--td-border)] bg-[#FFE14D] text-[#111111] flex items-center justify-center">
                          <FileText className="h-8 w-8" aria-hidden="true" />
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate text-[var(--td-ink)]">
                            {att.fileName}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--td-ink-muted)]">
                            {formatFileSize(att.fileSize)} · {formatRelativeTime(att.uploadedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {att.downloadUrl ? (
                            <a
                              href={att.downloadUrl}
                              download={att.fileName}
                              rel="noopener noreferrer"
                              className="nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon"
                              aria-label={`Download ${att.fileName}`}
                            >
                              <Download className="h-4 w-4" aria-hidden="true" />
                            </a>
                          ) : mode === 'api' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await attachmentApi.getDownloadUrl(att.id);
                                  if (!res.downloadUrl) {
                                    throw new Error('Download URL was not returned or is invalid.');
                                  }
                                  const anchor = document.createElement('a');
                                  anchor.href = res.downloadUrl;
                                  anchor.download = att.fileName;
                                  anchor.rel = 'noopener noreferrer';
                                  anchor.click();
                                } catch (err) {
                                  addToast({
                                    type: 'error',
                                    title: 'Download failed',
                                    description:
                                      err instanceof Error ? err.message : 'Unable to fetch link.',
                                  });
                                }
                              }}
                              aria-label={`Download ${att.fileName}`}
                              className="nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon"
                            >
                              <Download className="h-4 w-4" aria-hidden="true" />
                            </button>
                          ) : null}
                          {attachable && (
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(att.id, att.fileName)}
                              aria-label={`Remove ${att.fileName}`}
                              className="nb-btn nb-btn-danger nb-btn-sm nb-btn-icon"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {attachable && (
                <div className="pt-3 border-t-2 border-[var(--td-border)] space-y-3">
                  <FileUploader
                    files={pendingUpload}
                    onChange={setPendingUpload}
                    progress={uploadProgress}
                    disabled={isUploading}
                    modeLabel={
                      mode === 'api'
                        ? 'Uploads directly to S3 via presigned URL'
                        : 'Demo mode preview'
                    }
                  />
                  {pendingUpload.length > 0 && (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={handleUploadAttachments}
                      className="nb-btn nb-btn-primary nb-btn-sm"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>{isUploading ? 'Uploading...' : `Upload ${pendingUpload.length} File(s)`}</span>
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Threaded Comments & Discussion */}
            <section className="nb-card p-5 sm:p-6 space-y-5">
              <h2 className="text-lg font-extrabold text-[var(--td-ink)] inline-flex items-center gap-2">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Discussion ({ticket.comments.length})</span>
              </h2>

              <form onSubmit={handleAddComment} className="space-y-2.5">
                <label htmlFor="new-comment" className="nb-label">
                  Add a Comment
                </label>
                <textarea
                  id="new-comment"
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Share updates, troubleshooting notes, or follow-up questions..."
                  className={`nb-input resize-y ${commentError ? 'nb-input-error' : ''}`}
                />
                {commentError && (
                  <p className="text-xs font-bold text-[var(--td-danger)]" role="alert">
                    {commentError}
                  </p>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isPostingComment}
                    className="nb-btn nb-btn-primary nb-btn-sm"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isPostingComment ? 'Posting...' : 'Post Comment'}</span>
                  </button>
                </div>
              </form>

              {ticket.comments.length === 0 ? (
                <p className="text-sm text-[var(--td-ink-muted)] py-4 border-t-2 border-[var(--td-border)]">
                  No comments yet. Start the discussion above.
                </p>
              ) : (
                <div className="space-y-4 pt-4 border-t-2 border-[var(--td-border)]">
                  {[...ticket.comments]
                    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
                    .map((cmt) => (
                    <article
                      key={cmt.id}
                      className="nb-card-flat p-4 bg-[var(--td-surface-muted)] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            name={cmt.authorName}
                            src={findAvatar(cmt.authorId)}
                            size="sm"
                          />
                          <div>
                            <p className="font-display font-bold text-sm text-[var(--td-ink)]">
                              {cmt.authorName}
                            </p>
                            <p className="font-mono text-[11px] text-[var(--td-ink-muted)]">
                              {ROLE_LABELS[cmt.authorRole]} · {formatDateTime(cmt.createdAt)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingToId(replyingToId === cmt.id ? null : cmt.id);
                            setReplyText('');
                          }}
                          className="nb-btn nb-btn-secondary nb-btn-sm"
                        >
                          <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reply</span>
                        </button>
                      </div>

                      <p className="text-sm text-[var(--td-ink-secondary)] leading-relaxed whitespace-pre-line">
                        {cmt.body}
                      </p>

                      {cmt.replies.length > 0 && (
                        <div className="pl-4 sm:pl-6 space-y-2.5 pt-2">
                          {[...cmt.replies]
                            .sort(
                              (a, b) =>
                                new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                            )
                            .map((rep) => (
                            <div
                              key={rep.id}
                              className="p-3 rounded-[4px] bg-[var(--td-surface)] border-2 border-[var(--td-border)] space-y-1.5"
                            >
                              <div className="flex items-center gap-2">
                                <Avatar
                                  name={rep.authorName}
                                  src={findAvatar(rep.authorId)}
                                  size="sm"
                                />
                                <p className="text-xs font-bold text-[var(--td-ink)]">
                                  {rep.authorName}
                                </p>
                                <span className="font-mono text-[11px] text-[var(--td-ink-muted)]">
                                  · {formatRelativeTime(rep.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm text-[var(--td-ink-secondary)] leading-relaxed">
                                {rep.body}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {replyingToId === cmt.id && (
                        <div className="pt-2 space-y-2">
                          <textarea
                            rows={2}
                            value={replyText}
                            disabled={isPostingReply}
                            onChange={(e) => {
                              setReplyText(e.target.value);
                              if (replyError) setReplyError(null);
                            }}
                            placeholder={`Reply to ${cmt.authorName}...`}
                            aria-label={`Reply to ${cmt.authorName}`}
                            aria-invalid={Boolean(replyError)}
                            className={`nb-input resize-y text-sm ${replyError ? 'nb-input-error' : ''}`}
                          />
                          {replyError && (
                            <p className="text-xs font-bold text-[var(--td-danger)]" role="alert">
                              {replyError}
                            </p>
                          )}
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={isPostingReply}
                              onClick={() => {
                                setReplyingToId(null);
                                setReplyError(null);
                              }}
                              className="nb-btn nb-btn-secondary nb-btn-sm"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isPostingReply}
                              onClick={() => handleAddReply(cmt.id)}
                              className="nb-btn nb-btn-accent nb-btn-sm"
                            >
                              {isPostingReply ? 'Posting...' : 'Post Reply'}
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Metadata & Timeline Column */}
          <aside className="lg:col-span-4 space-y-6">
            <section className="nb-card p-5 space-y-4">
              <h2 className="text-base font-extrabold text-[var(--td-ink)]">Ticket Details</h2>
              <dl className="space-y-3 text-sm divide-y-2 divide-[var(--td-surface-muted)]">
                <div className="flex items-center justify-between gap-2 pt-1">
                  <dt className="text-[var(--td-ink-muted)] font-medium">Category</dt>
                  <dd className="inline-flex items-center gap-1.5 font-semibold text-[var(--td-ink)]">
                    <CategoryIcon category={ticket.category} className="h-3.5 w-3.5" />
                    <span>{ticket.category}</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2.5">
                  <dt className="text-[var(--td-ink-muted)] font-medium">Created By</dt>
                  <dd className="font-semibold text-[var(--td-ink)]">{ticket.requesterName}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2.5">
                  <dt className="text-[var(--td-ink-muted)] font-medium">Assigned To</dt>
                  <dd className="font-semibold text-[var(--td-ink)]">
                    {ticket.assignedToName || (
                      <span className="text-[var(--td-ink-muted)] italic">Unassigned</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2.5">
                  <dt className="text-[var(--td-ink-muted)] font-medium">Created</dt>
                  <dd className="font-mono text-xs text-[var(--td-ink)] tabular-nums">
                    {formatDateTime(ticket.createdAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2.5">
                  <dt className="text-[var(--td-ink-muted)] font-medium">Updated</dt>
                  <dd className="font-mono text-xs text-[var(--td-ink)] tabular-nums">
                    {formatDateTime(ticket.updatedAt)}
                  </dd>
                </div>
                {ticket.resolvedAt && (
                  <div className="flex items-center justify-between gap-2 pt-2.5">
                    <dt className="text-[var(--td-ink-muted)] font-medium">Resolved</dt>
                    <dd className="font-mono text-xs text-[var(--td-success)] font-bold tabular-nums">
                      {formatDateTime(ticket.resolvedAt)}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="nb-card p-5 space-y-4">
              <h2 className="text-base font-extrabold text-[var(--td-ink)] inline-flex items-center gap-2">
                <History className="h-4 w-4" aria-hidden="true" />
                <span>Activity Timeline</span>
              </h2>
              <ol className="space-y-3">
                {[...ticket.timeline].reverse().map((event) => (
                  <li key={event.id} className="flex items-start gap-2.5 text-sm">
                    <span
                      className="mt-1 h-5 w-5 rounded-[3px] bg-[#FFE14D] border-2 border-[var(--td-border)] flex items-center justify-center text-[#111111] shrink-0"
                      aria-hidden="true"
                    >
                      <Clock className="h-3 w-3" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--td-ink)] leading-snug">
                        {event.summary}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--td-ink-muted)]">
                        {event.actorName} · {formatDateTime(event.timestamp)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
