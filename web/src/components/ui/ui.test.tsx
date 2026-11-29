import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Button,
  Field,
  Input,
  Price,
  ProgressBar,
  ProgressRing,
} from "./index";

describe("shared UI contracts", () => {
  it("keeps final AMD amounts together, including zero", () => {
    const zero = renderToStaticMarkup(<Price amount={0} />);
    expect(zero).toContain("0\u00a0\u058f");
    const total = renderToStaticMarkup(<Price amount={17000} />);
    // Browser and Node ICU versions differ in the Armenian grouping separator.
    expect(total.replace(/[,\u00a0]/g, "")).toContain("17000\u058f");
    expect(total).toContain("\u00a0\u058f");
  });
  it("disables a pending action without dropping its accessible name", () => {
    const html = renderToStaticMarkup(<Button loading>Վճարել</Button>);
    expect(html).toContain('disabled=""');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Վճարել");
    expect(html).toContain('type="button"');
  });
  it("connects field labels, constraints and errors to the actual input", () => {
    const html = renderToStaticMarkup(
      <Field id="email" label="Email" hint="Required" error="Invalid">
        <Input aria-describedby="external" />
      </Field>,
    );
    expect(html).toContain('for="email"');
    expect(html).toContain('id="email"');
    expect(html).toContain(
      'aria-describedby="external email-hint email-error"',
    );
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('role="alert"');
  });
  it("clamps expired and overrun timers to accessible bounds", () => {
    expect(
      renderToStaticMarkup(<ProgressBar value={-3} max={15} label="Timer" />),
    ).toContain('aria-valuenow="0"');
    expect(
      renderToStaticMarkup(<ProgressRing value={20} max={15} label="Timer" />),
    ).toContain('aria-valuenow="15"');
    expect(
      renderToStaticMarkup(<ProgressRing value={NaN} max={0} label="Timer" />),
    ).not.toContain("NaN");
  });
});
