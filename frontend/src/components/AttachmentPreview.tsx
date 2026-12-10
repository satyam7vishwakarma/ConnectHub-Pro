
import {
  useEffect,
  useState,
} from "react";

import {
  Download,
  FileText,
  FileSpreadsheet,
  ImageIcon,
  LoaderCircle,
  X,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import attachmentService, {
  formatFileSize,
} from "../services/attachmentService";

import type {
  Message,
} from "../types/chat";

interface Props {
  message: Message;
  own?: boolean;
}

export default function AttachmentPreview({
  message,
  own = false,
}: Props) {
  const [imageUrl, setImageUrl] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [downloading, setDownloading] =
    useState(false);

  const [failed, setFailed] =
    useState(false);

  const [expanded, setExpanded] =
    useState(false);

  const [retry, setRetry] =
    useState(0);

  const attachment = message.attachment;

  const isImage = message.type === "image";

  const fileName =
    attachment?.fileName || "Attachment";

  const isSpreadsheet =
    attachment?.mimeType?.includes(
      "spreadsheet"
    );

  const canPreview =
    isImage &&
    !!attachment &&
    !message.isDeleted;

  /* SECURE IMAGE PREVIEW */

  useEffect(() => {
    if (!canPreview) return;

    let active = true;
    let objectUrl = "";

    const controller = new AbortController();

    setLoading(true);
    setFailed(false);
    setImageUrl("");

    attachmentService
      .getBlob(
        message.conversation,
        message._id,
        controller.signal
      )
      .then((blob) => {
        if (!active) return;

        const allowedImages = [
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/gif",
        ];

        if (!allowedImages.includes(blob.type)) {
          throw new Error("Invalid image type");
        }

        objectUrl = URL.createObjectURL(blob);

        setImageUrl(objectUrl);
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [
    canPreview,
    message._id,
    message.conversation,
    retry,
  ]);

  /* CLOSE FULLSCREEN IMAGE */

  useEffect(() => {
    if (!expanded) return;

    const handleKey = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        setExpanded(false);
      }
    };

    window.addEventListener(
      "keydown",
      handleKey
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKey
      );
    };
  }, [expanded]);

  /* DOWNLOAD FILE */

  const download = async () => {
    if (downloading) return;

    setDownloading(true);

    try {
      await attachmentService.download(
        message.conversation,
        message._id,
        fileName
      );

    } catch {
      toast.error("Unable to download file");

    } finally {
      setDownloading(false);
    }
  };

  if (!attachment || message.isDeleted) {
    return null;
  }

  return (
    <div className="w-full min-w-0">

      {/* IMAGE ATTACHMENT */}

      {isImage && (
        <div className="relative rounded-xl overflow-hidden bg-black/20 mb-2 min-w-[160px]">

          {loading ? (
            <div className="h-40 flex items-center justify-center">

              <LoaderCircle
                size={25}
                className="animate-spin text-violet-300"
              />

            </div>
          ) : failed || !imageUrl ? (
            <div className="h-32 flex flex-col items-center justify-center gap-3">

              <ImageIcon size={28} />

              <button
                onClick={() =>
                  setRetry((value) => value + 1)
                }
                className="flex items-center gap-2 text-xs"
              >
                <RefreshCw size={14} />
                Retry preview
              </button>

            </div>
          ) : (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="block w-full"
              aria-label="Expand image"
            >

              <img
                src={imageUrl}
                alt={fileName}
                className="w-full max-h-72 object-contain rounded-xl"
              />

            </button>
          )}

        </div>
      )}

      {/* FILE INFORMATION */}

      <div className="flex items-center gap-3 bg-black/15 rounded-xl p-3">

        <div className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${
          own
            ? "bg-white/15"
            : "bg-violet-500/15"
        }`}>

          {isImage ? (
            <ImageIcon size={22} />
          ) : isSpreadsheet ? (
            <FileSpreadsheet size={22} />
          ) : (
            <FileText size={22} />
          )}

        </div>

        <div className="flex-1 min-w-0">

          <p className="text-xs font-semibold truncate max-w-[180px]">
            {fileName}
          </p>

          <p className="text-[10px] opacity-60 mt-1">
            {formatFileSize(
              attachment.size || 0
            )}
          </p>

        </div>

        <button
          disabled={downloading}
          onClick={download}
          title="Download file"
          aria-label="Download file"
          className="p-2 rounded-lg hover:bg-white/10 disabled:opacity-50"
        >

          {downloading ? (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          ) : (
            <Download size={18} />
          )}

        </button>

      </div>

      {/* FULLSCREEN IMAGE VIEWER */}

      {expanded && imageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 sm:p-10"
        >

          <div
            onClick={(event) =>
              event.stopPropagation()
            }
            className="absolute top-5 right-5 flex gap-3"
          >

            <button
              onClick={download}
              disabled={downloading}
              aria-label="Download image"
              className="p-3 rounded-full bg-white/10 hover:bg-white/20"
            >
              <Download size={22} />
            </button>

            <button
              onClick={() => setExpanded(false)}
              aria-label="Close image"
              className="p-3 rounded-full bg-white/10 hover:bg-white/20"
            >
              <X size={24} />
            </button>

          </div>

          <img
            src={imageUrl}
            alt={fileName}
            onClick={(event) =>
              event.stopPropagation()
            }
            className="max-w-full max-h-[80dvh] object-contain"
          />

        </div>
      )}

    </div>
  );
}
