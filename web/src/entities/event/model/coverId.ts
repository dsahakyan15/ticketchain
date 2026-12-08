export function isCoverId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(
      value,
    )
  );
}
