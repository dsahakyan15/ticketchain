import { store } from "@/store";
import { useQuery } from "@/store/react";
import { windowIndex } from "@/domain";
import QrImage from "@/components/QrImage";
import { useNow, secondsRemaining } from "@/components/Countdown";
import { Skeleton, Button, ProgressRing } from "@/components/ui";
export default function LiveQr({
  ticketId,
  token,
}: {
  ticketId?: string;
  token?: string;
}) {
  const now = useNow(),
    index = windowIndex(now);
  const query = useQuery(async () => {
    const started = windowIndex(Date.now());
    const value = token
      ? await store.getQrPayloadByEmailToken(token)
      : await store.getQrPayload(ticketId!);
    return { value, index: started, key: token ?? ticketId };
  }, [ticketId, token, index]);
  if (query.error)
    return (
      <div className="r04-stack" role="status">
        <h2>QR-ը հասանելի չէ</h2>
        <p>{query.error.message}</p>
        <Button onClick={query.refresh}>Կրկին փորձել</Button>
      </div>
    );
  const current = query.data?.key === (token ?? ticketId),
    left = secondsRemaining(now);
  return (
    <div className="r04-live">
      <div className="r04-qr-stage">
        <ProgressRing
          value={left}
          max={15}
          size={420}
          label="Մինչև QR-ի թարմացումը"
        >
          {current && query.data ? (
            <QrImage value={query.data.value} size={320} />
          ) : (
            <Skeleton
              width="100%"
              height="100%"
              aria-label="QR-ը թարմացվում է"
            />
          )}
        </ProgressRing>
      </div>
      <p className="r04-clock">
        <b>{Math.ceil(left)} վ</b> · մինչև կոդի թարմացումը
      </p>
    </div>
  );
}
