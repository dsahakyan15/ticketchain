import { store } from "@/store";
import { useQuery } from "@/store/react";
import { windowIndex } from "@/domain";
import QrImage from "@/components/QrImage";
import Countdown, { useNow } from "@/components/Countdown";
export default function LiveQr({
  ticketId,
  token,
}: {
  ticketId?: string;
  token?: string;
}) {
  const now = useNow();
  const window = windowIndex(now);
  const query = useQuery(async () => {
    const started = windowIndex(Date.now());
    const value = token
      ? await store.getQrPayloadByEmailToken(token)
      : await store.getQrPayload(ticketId!);
    return { value, window: started, key: token ?? ticketId };
  }, [ticketId, token, window]);
  if (query.error)
    return (
      <div className="state-box warn" role="status">
        <b>QR կոդը սառեցված է</b>
        <span>{query.error.message}</span>
      </div>
    );
  if (
    !query.data ||
    query.data.window !== window ||
    query.data.key !== (token ?? ticketId)
  )
    return <p role="status">QR կոդը թարմացվում է…</p>;
  return (
    <>
      <div className="qr-box" style={{ maxWidth: "100%" }}>
        <QrImage value={query.data.value} />
      </div>
      <Countdown now={now} />
    </>
  );
}
