export type Role = "participant" | "organizer" | "controller" | "admin";
export interface Profile {
  email: string;
  name: string;
}
export interface Wallet {
  address: string;
  name: string;
  embedded: boolean;
}
export interface User {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  wallets: Wallet[];
  activeWallet?: string;
  needsOnboarding?: boolean;
  emailVerified?: boolean;
  googleSubject?: string;
  /** Roles whose removal is forbidden for the current viewer. */
  lockedRoles?: Role[];
  /** Inventory owner with authentication disabled. */
  service?: boolean;
  balance: number;
  pendingPayout: number;
  pendingPayouts?: { eventId: string; eventTitle: string; usdc: number }[];
  demo?: boolean;
  /** Current non-refunded tickets, populated by the admin listUsers query. */
  ticketCount?: number;
}
export interface Zone {
  id: string;
  name: string;
  rows?: number;
  seats?: number;
  supply: number;
  price: number;
  resaleMin: number;
}
export type Category = Zone;
export interface Event {
  id: string;
  organizerId: string;
  title: string;
  type: string;
  city: string;
  venue: string;
  kind: "seated" | "ga";
  startsAt: number;
  endsAt: number;
  salesStart: number;
  tone: string;
  description: string;
  /** Opaque IndexedDB reference; the image stays in the publishing browser. */
  coverId?: string | null;
  souvenirDiscount: number;
  groups: Zone[];
  controllerIds: string[];
  cancelled: boolean;
  firstSale: boolean;
  hidden?: boolean;
  /** Public catalogue inventory; computed from tickets by listEvents. */
  soldOut?: boolean;
}
export type EventDraft = Omit<
  Event,
  "id" | "organizerId" | "controllerIds" | "cancelled" | "firstSale" | "hidden" | "soldOut"
>;
export interface EventFilter {
  status?: "upcoming" | "ongoing" | "past";
  /** Calendar periods in Asia/Yerevan; weeks start on Monday. */
  period?: "today" | "week" | "month" | "all";
  q?: string;
  city?: string;
  type?: string;
  organizerId?: string;
  from?: number;
  to?: number;
}
export interface Seat {
  groupId: string;
  row?: number;
  seat?: number;
  unit?: number;
}
export interface SeatAvailability extends Seat {
  status: "free" | "sold" | "held" | "heldByMe";
}
export interface HoldInput {
  eventId: string;
  seats?: Seat[];
  gaQty?: { groupId: string; qty: number };
}
export interface Hold {
  id: string;
  userId: string;
  eventId: string;
  seats: Seat[];
  expiresAt: number;
  status: "Active" | "Released" | "Paid";
  listingId?: string;
}
export type TicketStatus = "Active" | "Listed" | "Burned";
export interface Ticket {
  id: string;
  eventId: string;
  ownerId: string;
  ownerAddress: string;
  place: Seat;
  status: TicketStatus;
  mint: string;
  paid: number;
  originalPrice: number;
  emailToken: string;
  boughtAt: number;
  refunded?: boolean;
  admissionVersion?: number;
}
export type TransferStatus = "pending" | "accepted" | "declined" | "revoked" | "expired";
export interface TicketTransfer {
  id: string;
  ticketId: string;
  eventId: string;
  senderId: string;
  senderName: string;
  email: string;
  recipientId?: string;
  createdAt: number;
  expiresAt: number;
  status: TransferStatus;
  resolvedAt?: number;
  delivery?: "demo" | "email" | "failed";
  eventTitle: string;
  eventVenue: string;
  eventStartsAt: number;
  seat: Seat;
}
export interface TicketView {
  ticket: Ticket;
  event: Event;
  pass: Pick<OfflinePass, "active" | "blocked" | "guestName"> | null;
  usedAt?: number;
  transfer?: TicketTransfer;
  qr?: string;
}
export type PublicTicketView = Pick<TicketView, "pass" | "usedAt" | "qr"> & {
  ticket: Pick<Ticket, "id" | "place" | "status" | "paid" | "refunded">;
  event: Pick<Event, "id" | "type" | "kind" | "title" | "venue" | "startsAt" | "endsAt" | "cancelled" | "groups">;
};
export interface SoldTicket {
  event: Event;
  place: Seat;
  price: number;
}
export interface Listing {
  id: string;
  ticketId: string;
  eventId: string;
  sellerId: string;
  price: number;
  active: boolean;
  createdAt: number;
}
export interface OfflinePass {
  ticketId: string;
  guestName: string;
  issueNo: number;
  salt: string;
  pinHash: string;
  attempts: number;
  active: boolean;
  blocked: boolean;
  qrText: string;
}
export interface Souvenir {
  id: string;
  ticketId: string;
  eventId: string;
  ownerId: string;
  organizerId: string;
  discount: number;
  createdAt: number;
}
export interface Promo {
  id: string;
  eventId: string;
  code: string;
  pct: number;
  limit: number;
  used: number;
}
export interface KycForm {
  organization: string;
  taxId: string;
  contact?: string;
  description?: string;
  documents?: string[];
}
export interface KycApplication extends KycForm {
  id: string;
  userId: string;
  status: "pending" | "approved" | "rejected";
  note?: string;
  createdAt: number;
}
/** Roles a participant may apply for from the inbox; an admin grants them. */
export type RequestableRole = "organizer" | "controller";
export interface RoleRequestForm {
  role: RequestableRole;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  /** Organizer: the legal entity, its 8-digit tax ID and what it organizes. */
  organization?: string;
  taxId?: string;
  activity?: string;
  /** Controller: the city where they can check tickets at the gate, and experience. */
  city?: string;
  experience?: string;
}
export interface RoleRequest extends RoleRequestForm {
  id: string;
  userId: string;
  status: "pending" | "approved" | "rejected";
  createdAt: number;
  resolvedAt?: number;
}
export interface PaymentOptions {
  promoCode?: string;
  souvenirId?: string;
  walletSignature?: string;
}
export interface Quote {
  holdId: string;
  final: number;
  face: number;
  platform: number;
  fee: number;
  discount: number;
  usdc: number;
  promoId?: string;
}
export interface Tx {
  id: string;
  userId: string;
  eventId?: string;
  holdId?: string;
  kind:
    | "Mint"
    | "Resale"
    | "Refund"
    | "Payout"
    | "Burn"
    | "List"
    | "Delist"
    | "TopUp";
  status: "Pending" | "Success" | "Fail";
  amount: number;
  signature: string;
  createdAt: number;
  settlesAt: number;
  ticketIds: string[];
  error?: string;
  walletAddress?: string;
  options?: PaymentOptions;
  quote?: Quote;
}
export interface Mail {
  id: string;
  userId: string;
  ticketId: string;
  subject: string;
  token: string;
  read: boolean;
  createdAt: number;
  /** Admin copy of a role application, decided from the inbox. */
  roleRequestId?: string;
}
export type ScanCode =
  | "GRANTED"
  | "PIN_REQUIRED"
  | "FORMAT"
  | "SIGNATURE"
  | "WINDOW"
  | "EVENT"
  | "FORBIDDEN"
  | "CLOSED"
  | "OTHER_DEVICE"
  | "OWNER"
  | "LISTED"
  | "BURNED"
  | "FROZEN"
  | "PASS_REVOKED"
  | "PIN_INVALID"
  | "PASS_BLOCKED";
export interface ScanResult {
  id: string;
  eventId: string;
  controllerId: string;
  ticketId?: string;
  code: ScanCode;
  message: string;
  at: number;
  guestName?: string;
  issueNo?: number;
  place?: Seat;
  category?: string;
  attemptsRemaining?: number;
}
export interface Stats {
  sold: number;
  capacity: number;
  inside: number;
  revenue: number;
  pendingPayout: number;
}
export interface Range {
  from?: number;
  to?: number;
}
export interface TxFilter extends Range {
  status?: Tx["status"];
  eventId?: string;
  userId?: string;
}
export interface Revenue {
  primary: number;
  resale: number;
  fees: number;
  total: number;
  transactions: Tx[];
}
export class StoreError extends Error {
  constructor(
    public code: string,
    message = "Գործողությունը հնարավոր չէ կատարել",
  ) {
    super(message);
    this.name = "StoreError";
  }
}
export interface Store {
  getSession(): Promise<User | null>;
  signInWithGoogle(profile: Profile, googleSubject?: string): Promise<User>;
  signInWithWallet(address: string, walletName: string, verified?: boolean): Promise<User>;
  linkWallet(address: string, walletName: string, verified?: boolean): Promise<User>;
  unlinkWallet(address: string): Promise<User>;
  setActiveWallet(address: string): Promise<User>;
  completeProfile(profile: Profile, emailVerified?: boolean): Promise<User>;
  signOut(): Promise<void>;
  listDemoAccounts(): Promise<User[]>;
  signInAsDemo(userId: string): Promise<User>;
  topUp(usdc: number): Promise<User>;
  submitKyc(form: KycForm): Promise<KycApplication>;
  listKycApplications(): Promise<KycApplication[]>;
  reviewKyc(
    id: string,
    approve: boolean,
    note?: string,
  ): Promise<KycApplication>;
  submitRoleRequest(form: RoleRequestForm): Promise<RoleRequest>;
  /** Admins see every application; other users only their own. */
  listRoleRequests(): Promise<RoleRequest[]>;
  reviewRoleRequest(id: string, approve: boolean): Promise<RoleRequest>;
  listUsers(): Promise<User[]>;
  setRole(userId: string, role: Role, enabled: boolean): Promise<User>;
  getOrganizerName(userId: string): Promise<string>;
  listEvents(filter?: EventFilter): Promise<Event[]>;
  getEvent(id: string): Promise<Event>;
  getSeatMap(eventId: string): Promise<SeatAvailability[]>;
  createEvent(draft: EventDraft): Promise<Event>;
  updateEvent(id: string, patch: Partial<EventDraft>): Promise<Event>;
  cancelEvent(id: string): Promise<Event>;
  eventRefundSummary(id: string): Promise<{ count: number; amount: number }>;
  assignController(eventId: string, email: string): Promise<Event>;
  unassignController(eventId: string, email: string): Promise<Event>;
  listEventControllers(eventId: string): Promise<Profile[]>;
  createPromo(
    eventId: string,
    input: Pick<Promo, "code" | "pct" | "limit">,
  ): Promise<Promo>;
  listPromos(eventId: string): Promise<Promo[]>;
  /** Revenue is primary face value after discounts; pendingPayout is organizer-only, in AMD. */
  organizerStats(eventId?: string): Promise<Stats>;
  createHold(input: HoldInput): Promise<Hold>;
  getHold(id: string): Promise<Hold>;
  releaseHold(id: string): Promise<void>;
  quote(
    holdId: string,
    promoCode?: string,
    souvenirId?: string,
  ): Promise<Quote>;
  pay(holdId: string, options?: PaymentOptions): Promise<Tx>;
  myTickets(): Promise<Ticket[]>;
  inviteTransfer(ticketId: string, email: string): Promise<TicketTransfer>;
  getTransfer(id: string): Promise<TicketTransfer>;
  listTransfers(): Promise<TicketTransfer[]>;
  acceptTransfer(id: string): Promise<TicketTransfer>;
  declineTransfer(id: string): Promise<TicketTransfer>;
  revokeTransfer(id: string): Promise<TicketTransfer>;
  getTicket(id: string): Promise<Ticket>;
  getTicketView(id: string): Promise<TicketView>;
  getTicketViewByEmailToken(token: string): Promise<PublicTicketView>;
  getQrPayload(ticketId: string): Promise<string>;
  getTicketByEmailToken(token: string): Promise<Ticket>;
  getQrPayloadByEmailToken(token: string): Promise<string>;
  mySouvenirs(): Promise<Souvenir[]>;
  listTicket(ticketId: string, price: number): Promise<Listing>;
  delistTicket(ticketId: string): Promise<void>;
  getSoldTicket(ticketId: string): Promise<SoldTicket | null>;
  listMarket(
    filter?: EventFilter,
  ): Promise<(Listing & { place: Seat; held: boolean })[]>;
  holdListing(listingId: string): Promise<Hold>;
  payListing(holdId: string, options?: PaymentOptions): Promise<Tx>;
  issueOfflinePass(
    ticketId: string,
    guestName: string,
    pin: string,
  ): Promise<OfflinePass>;
  revokeOfflinePass(ticketId: string): Promise<void>;
  getOfflinePass(ticketId: string): Promise<OfflinePass | null>;
  myGateEvents(): Promise<Event[]>;
  verifyScan(eventId: string, qrText: string): Promise<ScanResult>;
  submitPassPin(scanId: string, pin: string): Promise<ScanResult>;
  gateStats(eventId: string): Promise<Stats>;
  scanLog(eventId: string): Promise<ScanResult[]>;
  inbox(): Promise<Mail[]>;
  markRead(id: string): Promise<void>;
  platformRevenue(range?: Range): Promise<Revenue>;
  txLog(filter?: TxFilter): Promise<Tx[]>;
  subscribe(cb: () => void): () => void;
  resetDemo(): Promise<void>;
}
