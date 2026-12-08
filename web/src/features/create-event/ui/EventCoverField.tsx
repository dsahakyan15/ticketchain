import { useId, useRef } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui";
import { useCoverUrl } from "@/entities/event/model/useCoverUrl";

export default function EventCoverField({
  coverId,
  image,
  disabled,
  loading,
  error,
  onPick,
  onRemove,
}: {
  coverId?: string | null;
  image?: Blob;
  disabled: boolean;
  loading: boolean;
  error: string;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const hint = useId();
  const picker = useRef<HTMLInputElement>(null);
  const url = useCoverUrl(coverId, image);

  return (
    <div className="org-cover-field org-wide">
      <div className="org-cover-controls">
        <strong>Միջոցառման շապիկը</strong>
        <p className="org-caption" id={hint}>
          JPG, PNG կամ WebP · մինչև 5 ՄԲ։ Նկարը պահպանվում է այս դիտարկիչում։
        </p>
        <div className="org-cover-actions">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Ընտրել միջոցառման շապիկը"
            aria-describedby={hint}
            tabIndex={-1}
            className="sr-only"
            disabled={disabled || loading}
            ref={picker}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) onPick(file);
            }}
          />
          <Button
            aria-describedby={hint}
            disabled={disabled}
            loading={loading}
            onClick={() => picker.current?.click()}
          >
            <ImagePlus size={18} aria-hidden="true" />
            {coverId || image ? "Փոխել նկարը" : "Ընտրել նկարը"}
          </Button>
          {(coverId || image) && (
            <Button
              variant="ghost"
              disabled={disabled || loading}
              onClick={onRemove}
            >
              <Trash2 size={17} aria-hidden="true" />
              Հեռացնել նկարը
            </Button>
          )}
        </div>
        {error && (
          <p className="org-error" role="alert">
            {error}
          </p>
        )}
      </div>
      {url && (
        <img src={url} className="org-cover-thumb" alt="Շապիկի նախադիտում" />
      )}
    </div>
  );
}
