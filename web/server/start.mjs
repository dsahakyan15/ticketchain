import { createServer } from "node:http";
import sirv from "sirv";
import { createStudioRuntime } from "../dist-server/runtime.js";

const app = createStudioRuntime();
const assets = sirv("dist", { single: true, etag: true });
const server = createServer((req, res) => {
  app.middleware(req, res, () => assets(req, res));
});
server.listen(
  Number(process.env.PORT || 4173),
  process.env.TC_BIND || "127.0.0.1",
  () => {
    const address = server.address();
    console.log(
      "TicketChain listening on " + address.address + ":" + address.port,
    );
  },
);
function stop() {
  server.close(() => {
    void app.close();
  });
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
