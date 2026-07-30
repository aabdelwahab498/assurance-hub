import { useRef, useState, type ReactNode } from "react";
import { Check, Download, FileText, Paperclip, Plus, Trash2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { formatBytes, initials, relativeTime } from "@/shared/utils/format";
import { isImageFile, isVideoFile } from "@/shared/utils/file";
import type { Artifact, Attachment, Comment, Label as LabelModel, Tag } from "@/shared/types";
import { EmptyState } from "./states";

export function TagSelector({
  available,
  selected,
  onChange,
  placeholder = "Add tag…",
  className,
}: {
  available: Tag[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = (name: string) =>
    onChange(selected.includes(name) ? selected.filter((t) => t !== name) : [...selected, name]);

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {selected.map((tag) => (
        <Badge key={tag} variant="secondary" className="gap-1 font-mono text-[10px]">
          {tag}
          <button type="button" aria-label={`Remove ${tag}`} onClick={() => toggle(tag)}>
            <X className="size-3" />
          </button>
        </Badge>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-6 px-2 text-xs">
            <Plus className="size-3" /> {placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-56 p-0">
          <Command>
            <CommandInput placeholder="Search tags…" className="h-8 text-xs" />
            <CommandList>
              <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
                No tags found
              </CommandEmpty>
              <CommandGroup>
                {available.map((tag) => (
                  <CommandItem key={tag.id} value={tag.name} onSelect={() => toggle(tag.name)}>
                    <span className="font-mono text-xs">{tag.name}</span>
                    {selected.includes(tag.name) && <Check className="ml-auto size-3.5" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function LabelSelector({
  available,
  selected,
  onChange,
  className,
}: {
  available: LabelModel[];
  selected: string[];
  onChange: (next: string[]) => void;
  className?: string;
}) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((l) => l !== id) : [...selected, id]);
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {available.map((label) => {
        const active = selected.includes(label.id);
        return (
          <button
            key={label.id}
            type="button"
            onClick={() => toggle(label.id)}
            className={cn(
              "rounded-md border px-2 py-0.5 text-xs transition-colors",
              active
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {label.name}
          </button>
        );
      })}
    </div>
  );
}

export function CommentThread({
  comments,
  currentUserName,
  onSubmit,
  onResolve,
  className,
}: {
  comments: Comment[];
  currentUserName: string;
  onSubmit: (body: string) => void | Promise<void>;
  onResolve?: (id: string, resolved: boolean) => void;
  className?: string;
}) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!body.trim()) return;
    setBusy(true);
    try {
      await onSubmit(body.trim());
      setBody("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-3">
        {comments.length === 0 && (
          <p className="text-xs text-muted-foreground">No comments yet. Start the discussion.</p>
        )}
        {comments.map((comment) => (
          <article key={comment.id} className="flex gap-2.5">
            <Avatar className="size-7">
              <AvatarFallback className="text-[10px]">{initials(comment.authorName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium">{comment.authorName}</span>
                <span className="text-[10px] text-muted-foreground">
                  {relativeTime(comment.createdAt)}
                </span>
                {comment.resolved && (
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    Resolved
                  </Badge>
                )}
                {onResolve && (
                  <button
                    type="button"
                    className="ml-auto text-[10px] text-muted-foreground hover:text-foreground"
                    onClick={() => onResolve(comment.id, !comment.resolved)}
                  >
                    {comment.resolved ? "Reopen" : "Resolve"}
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{comment.body}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="flex gap-2.5">
        <Avatar className="size-7">
          <AvatarFallback className="text-[10px]">{initials(currentUserName)}</AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-2">
          <Textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a comment. Use @ to mention teammates."
            className="text-sm"
          />
          <div className="flex justify-end">
            <Button size="sm" onClick={submit} disabled={busy || !body.trim()}>
              {busy ? "Posting…" : "Comment"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AttachmentUploader({
  attachments,
  onUpload,
  onRemove,
  accept,
  className,
}: {
  attachments: Attachment[];
  onUpload: (files: File[]) => void | Promise<void>;
  onRemove?: (id: string) => void;
  accept?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    void onUpload(Array.from(files));
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-border",
        )}
      >
        <Upload className="size-5 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">
          Drag files here or{" "}
          <button
            type="button"
            className="text-primary underline-offset-2 hover:underline"
            onClick={() => inputRef.current?.click()}
          >
            browse
          </button>
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accept}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      <ul className="space-y-1">
        {attachments.map((file) => (
          <li
            key={file.id}
            className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5"
          >
            <Paperclip className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-xs">{file.fileName}</span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {formatBytes(file.sizeBytes)}
            </span>
            {onRemove && (
              <button
                type="button"
                aria-label={`Remove ${file.fileName}`}
                onClick={() => onRemove(file.id)}
                className="text-muted-foreground hover:text-critical"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FilePreview({
  name,
  url,
  contentType,
  className,
}: {
  name: string;
  url?: string;
  contentType?: string;
  className?: string;
}) {
  const image = isImageFile(name) || contentType?.startsWith("image/");
  const video = isVideoFile(name) || contentType?.startsWith("video/");

  return (
    <div className={cn("overflow-hidden rounded-md border border-border bg-muted/40", className)}>
      {image && url ? (
        <img src={url} alt={name} loading="lazy" className="max-h-[360px] w-full object-contain" />
      ) : video && url ? (
        <video src={url} controls className="max-h-[360px] w-full" />
      ) : (
        <div className="flex items-center gap-2 px-3 py-6 text-xs text-muted-foreground">
          <FileText className="size-4" /> Preview unavailable for {name}
        </div>
      )}
    </div>
  );
}

export function ArtifactViewer({
  artifacts,
  onDownload,
  emptyMessage = "No artifacts were produced for this run.",
  className,
}: {
  artifacts: Artifact[];
  onDownload?: (artifact: Artifact) => void;
  emptyMessage?: string;
  className?: string;
}) {
  const [active, setActive] = useState<Artifact | null>(artifacts[0] ?? null);

  if (artifacts.length === 0) {
    return <EmptyState title="No artifacts" description={emptyMessage} className={className} />;
  }

  return (
    <div className={cn("grid gap-3 lg:grid-cols-[240px_1fr]", className)}>
      <ul className="space-y-1">
        {artifacts.map((artifact) => (
          <li key={artifact.id}>
            <button
              type="button"
              onClick={() => setActive(artifact)}
              className={cn(
                "w-full rounded-md border px-2.5 py-2 text-left transition-colors",
                active?.id === artifact.id
                  ? "border-primary/40 bg-primary/5"
                  : "border-border hover:bg-accent/50",
              )}
            >
              <p className="truncate text-xs font-medium">{artifact.name}</p>
              <p className="font-mono text-[10px] text-muted-foreground">
                {artifact.kind} · {formatBytes(artifact.sizeBytes)}
              </p>
            </button>
          </li>
        ))}
      </ul>
      {active && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium">{active.name}</p>
            <Button
              variant="outline"
              size="sm"
              className="ml-auto h-7 text-xs"
              onClick={() => onDownload?.(active)}
            >
              <Download className="size-3" /> Download
            </Button>
          </div>
          <FilePreview name={active.name} url={active.url} contentType={active.contentType} />
        </div>
      )}
    </div>
  );
}

export function InlineField({
  label,
  value,
  onSave,
  className,
}: {
  label: string;
  value: string;
  onSave: (next: string) => void;
  className?: string;
}): ReactNode {
  const [draft, setDraft] = useState(value);
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Input
        aria-label={label}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className="h-8 text-xs"
      />
      <Button size="sm" className="h-8" onClick={() => onSave(draft)} disabled={draft === value}>
        Save
      </Button>
    </div>
  );
}
