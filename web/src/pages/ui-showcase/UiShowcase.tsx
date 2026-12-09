import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import "@/shared/styles/workspaces.css";
import "./ui-showcase.css";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  List,
  ListRow,
  PageHeader,
  Price,
  ProgressBar,
  ProgressRing,
  ResultFlash,
  ResultMark,
  SegmentedControl,
  Select,
  Skeleton,
  StatusPill,
  StickyActionBar,
  Tabs,
  useToast,
} from "@/shared/ui";
export default function UiShowcase() {
  const [tab, setTab] = useState("active"),
    [period, setPeriod] = useState("week"),
    [overlay, setOverlay] = useState(""),
    [seconds, setSeconds] = useState(15),
    [flash, setFlash] = useState<"success" | "error" | null>(null),
    [scan, setScan] = useState(0);
  const toast = useToast();
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => (s <= 1 ? 15 : s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="ui-demo">
      <PageHeader
        title="Միջերեսի բաղադրիչներ"
        description="Տոմսեր, ընտրություն և գործողությունների արդյունքներ։"
      />
      <section aria-labelledby="actions-title">
        <h2 id="actions-title">Գործողություններ</h2>
        <div className="ui-demo-controls">
          <Button
            variant="primary"
            onClick={() =>
              toast({ message: "Տոմսը պահպանված է։", tone: "positive" })
            }
          >
            Պահպանել
          </Button>
          <Button onClick={() => setOverlay("dialog")}>Բացել պատուհանը</Button>
          <Button variant="ghost" onClick={() => setOverlay("sheet")}>
            Ընտրել տեղը
          </Button>
          <Button variant="danger" onClick={() => setOverlay("confirm")}>
            Չեղարկել ամրագրումը
          </Button>
          <Button loading>Վճարումն ընթացքում է</Button>
          <Button disabled>Անհասանելի</Button>
          <IconButton
            aria-label="Ավելացնել"
            onClick={() => toast({ message: "Ավելացված է։" })}
          >
            <Plus size={20} aria-hidden="true" />
          </IconButton>
        </div>
      </section>
      <section aria-labelledby="fields-title">
        <h2 id="fields-title">Ընտրություն</h2>
        <div className="ui-demo-form">
          <Field label="Անուն">
            <Input placeholder="Ձեր անունը" autoComplete="name" />
          </Field>
          <Field label="Քաղաք">
            <Select defaultValue="yerevan">
              <option value="yerevan">Երևան</option>
              <option value="gyumri">Գյումրի</option>
            </Select>
          </Field>
          <Field label="Էլ․ փոստ" error="Մուտքագրեք վավեր էլ․ փոստ։">
            <Input type="email" defaultValue="aram@" />
          </Field>
          <Field label="Հյուրի անունը" hint="Ինչպես նշված է փաստաթղթում։">
            <Input />
          </Field>
        </div>
        <SegmentedControl
          label="Ժամանակահատված"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "today", label: "Այսօր" },
            { value: "week", label: "Այս շաբաթ" },
            { value: "month", label: "Այս ամիս" },
          ]}
        />
      </section>
      <section aria-labelledby="tickets-title">
        <h2 id="tickets-title">Տոմսեր</h2>
        <Tabs
          label="Տոմսերի վիճակ"
          value={tab}
          onChange={setTab}
          options={[
            { value: "active", label: "Ակտիվ" },
            { value: "used", label: "Օգտագործված" },
          ]}
        >
          {(value) =>
            value === "active" ? (
              <Card>
                <List>
                  <ListRow trailing={<Price amount={17000} />}>
                    <b>Խաչատրյան 123</b>
                    <p className="muted">Շարք 3 · տեղ 12</p>
                  </ListRow>
                  <ListRow
                    trailing={
                      <StatusPill tone="positive">Հաստատված է</StatusPill>
                    }
                  >
                    Մուտքի տոմս
                  </ListRow>
                </List>
              </Card>
            ) : (
              <EmptyState
                title="Օգտագործված տոմսեր չկան։"
                action={
                  <Button onClick={() => setTab("active")}>Իմ տոմսերը</Button>
                }
              />
            )
          }
        </Tabs>
        <div className="ui-demo-controls">
          <Badge>Չի սկսվել</Badge>
          <Badge tone="warning">Ամրագրված է</Badge>
          <Badge tone="negative">Չեղարկված է</Badge>
          <Badge tone="accent">Վաճառքում է</Badge>
        </div>
      </section>
      <section aria-labelledby="time-title">
        <h2 id="time-title">Գործողությունների վիճակներ</h2>
        <div className="ui-demo-controls">
          <ProgressRing value={seconds} max={15} label="Մինչև կոդի թարմացումը">
            {seconds} վ
          </ProgressRing>
          <p>Կոդը կթարմանա {seconds} վ հետո</p>
          <ResultMark success />
          <ResultMark success={false} />
        </div>
        <ProgressBar
          value={seconds}
          max={15}
          warning={seconds <= 5}
          label="Ամրագրման մնացած ժամանակը"
        />
        <div className="ui-demo-controls">
          <Button
            onClick={() => {
              setFlash("success");
              setScan((s) => s + 1);
            }}
          >
            Մուտքը թույլատրված է
          </Button>
          <Button
            onClick={() => {
              setFlash("error");
              setScan((s) => s + 1);
            }}
          >
            Մուտքը մերժված է
          </Button>
          <Button
            onClick={() =>
              toast({
                message: "Վճարումը չհաջողվեց։ Փորձեք կրկին։",
                tone: "negative",
              })
            }
          >
            Սխալի ծանուցում
          </Button>
        </div>
      </section>
      <section aria-labelledby="loading-title">
        <h2 id="loading-title">Բեռնում</h2>
        <div role="status" aria-label="Տոմսերը բեռնվում են">
          <Skeleton width="60%" />
          <div style={{ height: 12 }} />
          <Skeleton height={64} />
        </div>
      </section>
      <StickyActionBar>
        <Price amount={17000} />
        <Button variant="primary" onClick={() => setOverlay("dialog")}>
          Գնել տոմսը
        </Button>
      </StickyActionBar>
      <Dialog
        open={overlay === "dialog"}
        onClose={() => setOverlay("")}
        title="Ձեր տոմսը"
      >
        <p>Խաչատրյան 123 · շարք 3, տեղ 12</p>
        <footer>
          <Button
            variant="primary"
            onClick={() => {
              setOverlay("");
              toast({ message: "Տոմսը հաստատված է։", tone: "positive" });
            }}
          >
            Հաստատել
          </Button>
        </footer>
      </Dialog>
      <BottomSheet
        open={overlay === "sheet"}
        onClose={() => setOverlay("")}
        title="Ընտրեք տեղը"
      >
        <List>
          <ListRow
            trailing={
              <Button
                onClick={() => {
                  setOverlay("");
                  toast({ message: "Տեղն ընտրված է։" });
                }}
              >
                Ընտրել
              </Button>
            }
          >
            Շարք 3 · տեղ 12
          </ListRow>
        </List>
      </BottomSheet>
      <ConfirmDialog
        open={overlay === "confirm"}
        onClose={() => setOverlay("")}
        title="Չեղարկե՞լ ամրագրումը"
        consequences="Ընտրված տեղը կրկին հասանելի կլինի մյուսներին։"
        confirmLabel="Չեղարկել ամրագրումը"
        onConfirm={() => toast({ message: "Ամրագրումը չեղարկված է։" })}
      />
      <ResultFlash
        key={scan}
        result={flash}
        message={
          flash === "success" ? "Մուտքը թույլատրված է" : "Մուտքը մերժված է"
        }
      />
    </div>
  );
}
