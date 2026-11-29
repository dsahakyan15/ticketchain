/** Select the viewing context rather than combining all account roles. */
export type MoneyViewer =
  "participant" | "seller" | "organizer" | "admin" | "controller";
export interface MoneyVisibility {
  finalPrice: boolean;
  sellerProceeds: boolean;
  faceValue: boolean;
  payouts: boolean;
  platformFees: boolean;
  serviceFee: boolean;
  percentages: boolean;
}
export function moneyVisibility(viewer: MoneyViewer): MoneyVisibility {
  return {
    finalPrice: viewer === "participant" || viewer === "admin",
    sellerProceeds: viewer === "seller" || viewer === "admin",
    faceValue: viewer === "organizer" || viewer === "admin",
    payouts: viewer === "organizer" || viewer === "admin",
    platformFees: viewer === "admin",
    serviceFee: viewer === "admin",
    percentages: viewer === "admin",
  };
}
