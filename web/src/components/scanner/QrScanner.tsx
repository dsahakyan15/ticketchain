import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  BottomSheet,
  Button,
  Field,
  Input,
  StickyActionBar,
} from "@/components/ui";
import "./scanner.css";

export default function QrScanner({
  paused,
  onScan,
  onStart,
}: {
  paused: boolean;
  onScan: (text: string) => void;
  onStart: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const callback = useRef(onScan);
  callback.current = onScan;
  const fileInput = useRef<HTMLInputElement>(null);
  const [manual, setManual] = useState(false);
  const [camera, setCamera] = useState(false);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [text, setText] = useState("");
  const version = useRef(0);
  useEffect(
    () => () => {
      version.current++;
    },
    [],
  );
  useEffect(() => {
    if (!camera || paused) return;
    let live = true,
      frame = 0;
    let stream: MediaStream | undefined;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const tick = () => {
      if (!live) return;
      const v = video.current;
      if (context && v && v.readyState >= 2 && v.videoWidth) {
        const scale = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
        canvas.width = Math.round(v.videoWidth * scale);
        canvas.height = Math.round(v.videoHeight * scale);
        context.drawImage(v, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(pixels.data, pixels.width, pixels.height, {
          inversionAttempts: "attemptBoth",
        });
        if (qr) {
          stop();
          setCamera(false);
          callback.current(qr.data);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    void (async () => {
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
          throw new Error();
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!live) {
          stop();
          return;
        }
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play();
          if (live) tick();
        }
      } catch (e) {
        if (live) {
          setCamera(false);
          setError(
            e instanceof DOMException && e.name === "NotAllowedError"
              ? "Թույլատրեք տեսախցիկը կամ վերբեռնեք QR նկար"
              : "Տեսախցիկը հասանելի չէ · Վերբեռնեք QR նկար",
          );
        }
        stop();
      }
    })();
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      stop();
    };
  }, [camera, paused]);

  async function upload(file: File) {
    const current = ++version.current;
    setReading(true);
    setCamera(false);
    setError("");
    try {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image load failed"));
        img.src = url;
      });
      const canvas = document.createElement("canvas");
      const scale = Math.min(
        1,
        2400 / Math.max(img.naturalWidth, img.naturalHeight),
      );
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error();
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const qr = jsQR(pixels.data, pixels.width, pixels.height, {
        inversionAttempts: "attemptBoth",
      });
      if (!qr) throw new Error();
      if (current === version.current) callback.current(qr.data);
    } catch {
      if (current === version.current)
        setError(
          "Նկարում QR չի գտնվել։ Ընտրեք հստակ QR պատկեր կամ մուտքագրեք կոդը ձեռքով։",
        );
    } finally {
      if (current === version.current) setReading(false);
    }
  }
  if (paused) return null;
  return (
    <>
      <div className="gate-viewfinder">
        <video
          ref={video}
          muted
          playsInline
          aria-label="Տոմսերի ստուգման տեսախցիկ"
        />
        <div className="gate-target" aria-hidden="true" />
        <p>{camera ? "Պահեք կոդը շրջանակի մեջ" : "Պատրաստ է սկանավորման"}</p>
      </div>
      {error && (
        <p className="gate-camera-error" role="alert">
          {error}
        </p>
      )}
      <div className="gate-secondary">
        <Button
          variant="ghost"
          loading={reading}
          onClick={() => fileInput.current?.click()}
        >
          Վերբեռնել կոդի նկարը
        </Button>
        <input
          ref={fileInput}
          hidden
          type="file"
          accept="image/*"
          aria-label="Վերբեռնել կոդի նկարը"
          disabled={reading}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) void upload(file);
          }}
        />
        <Button
          variant="ghost"
          disabled={reading}
          onClick={() => setManual(true)}
        >
          Մուտքագրել ձեռքով
        </Button>
      </div>
      <StickyActionBar>
        <Button
          variant="primary"
          disabled={reading}
          onClick={() => {
            setError("");
            if (!camera) onStart();
            setCamera(!camera);
          }}
        >
          {camera ? "Անջատել տեսախցիկը" : "Միացնել տեսախցիկը"}
        </Button>
      </StickyActionBar>
      <BottomSheet
        open={manual}
        onClose={() => setManual(false)}
        title="Սկանավորման կոդի տեքստը"
      >
        <form
          className="gate-manual-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim() && !reading) {
              setCamera(false);
              setManual(false);
              onScan(text.trim());
              setText("");
            }
          }}
        >
          <Field label="Սկանավորման կոդ">
            <Input
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              required
            />
          </Field>
          <Button type="submit" disabled={!text.trim() || reading}>
            Ստուգել կոդը
          </Button>
        </form>
      </BottomSheet>
    </>
  );
}
