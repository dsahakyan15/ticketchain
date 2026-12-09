import type {
  Event,
  Hold,
  KycApplication,
  Listing,
  Mail,
  OfflinePass,
  RoleRequest,
  Promo,
  ScanResult,
  Souvenir,
  Ticket,
  TicketTransfer,
  Tx,
  User,
} from "./types";
export interface Payout {
  id: string;
  eventId: string;
  userId: string;
  amount: number;
  status: "held" | "paid" | "cancelled";
}
export interface State {
  version: 1;
  resetId?: string;
  /** Unchanged deterministic inventory is reconstructed instead of stored. */
  seedInventory?: boolean;
  sessionId: string | null;
  users: User[];
  events: Event[];
  holds: Hold[];
  tickets: Ticket[];
  transfers: TicketTransfer[];
  listings: Listing[];
  passes: OfflinePass[];
  souvenirs: Souvenir[];
  promos: Promo[];
  kyc: KycApplication[];
  roleRequests: RoleRequest[];
  txs: Tx[];
  mails: Mail[];
  scans: ScanResult[];
  payouts: Payout[];
}
