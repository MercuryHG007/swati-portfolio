"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Check, Link as LinkIcon, MessageCircle, Share2, Send } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import {
  fetchShareImage,
  shareText,
  shareUrl,
  whatsappShareHref,
  type ShareChannel,
  type ShareContentType,
} from "@/lib/share";

const noopSubscribe = () => () => {};
const supportsNativeShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

const ITEM_CLASSES =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-foreground hover:bg-background";

export function ShareMenu({
  title,
  url,
  contentType,
  itemId,
  imageUrl,
}: {
  title: string;
  // Absolute canonical URL of the page. Each channel adds its own tags.
  url: string;
  contentType: ShareContentType;
  itemId: string;
  // Image shared alongside the link on native share, so apps like Instagram can show the picture.
  imageUrl?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareImage, setShareImage] = useState<File | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const canNativeShare = useSyncExternalStore(noopSubscribe, supportsNativeShare, () => false);

  useEffect(() => {
    if (!open) return;
    function closeOnOutsideClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  // Fetch the image while the menu is open, not on tap: browsers only allow navigator.share from the tap itself,
  // and an await in between can make Safari reject it.
  useEffect(() => {
    if (!open || !canNativeShare || !imageUrl || shareImage) return;
    let active = true;
    fetchShareImage(imageUrl, title).then((file) => {
      if (active) setShareImage(file);
    });
    return () => {
      active = false;
    };
  }, [open, canNativeShare, imageUrl, title, shareImage]);

  // Counts the start of each share action (the native sheet, WhatsApp, or copy), not a completed share.
  function track(method: ShareChannel) {
    trackEvent("share", { method, content_type: contentType, item_id: itemId });
  }

  async function shareNatively() {
    track("native");
    setOpen(false);
    const data = { title, text: shareText(title), url: shareUrl(url, "native", contentType) };
    const files = shareImage && navigator.canShare?.({ files: [shareImage] }) ? [shareImage] : [];
    try {
      await navigator.share(files.length ? { ...data, files } : data);
    } catch (error) {
      // Dismissing the sheet rejects with AbortError. Any other failure with a file retries as a link-only share.
      const dismissed = error instanceof DOMException && error.name === "AbortError";
      if (files.length && !dismissed) {
        try {
          await navigator.share(data);
        } catch {
          // Nothing else to try; the visitor can use another option.
        }
      }
    }
  }

  async function copyLink() {
    track("copy");
    try {
      await navigator.clipboard.writeText(shareUrl(url, "copy", contentType));
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1500);
    } catch {
      // Clipboard access can be denied; the menu stays open so the visitor can try another option.
    }
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Share this ${contentType}`}
        aria-expanded={open}
        aria-controls={menuId}
        title={`Share this ${contentType}`}
        className="flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-full border border-foreground text-foreground hover:bg-foreground hover:text-background"
      >
        <Share2 size={16} aria-hidden />
      </button>
      {open ? (
        <div
          id={menuId}
          className="absolute right-0 z-20 mt-2 flex w-52 flex-col gap-1 rounded-md border border-border bg-surface p-2 shadow-lg"
        >
          {canNativeShare ? (
            <button type="button" onClick={shareNatively} className={ITEM_CLASSES}>
              <Send size={16} aria-hidden />
              Share…
            </button>
          ) : null}
          <a
            href={whatsappShareHref(shareText(title), shareUrl(url, "whatsapp", contentType))}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("whatsapp")}
            className={ITEM_CLASSES}
          >
            <MessageCircle size={16} aria-hidden />
            WhatsApp
          </a>
          <button type="button" onClick={copyLink} className={ITEM_CLASSES}>
            {copied ? <Check size={16} aria-hidden /> : <LinkIcon size={16} aria-hidden />}
            {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
