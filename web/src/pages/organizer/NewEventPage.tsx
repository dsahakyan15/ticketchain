import { ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { store } from "@/store";
import { PageHeader, useToast } from "@/components/ui";
import { EventForm } from "@/features/create-event";
import "./shared";
export default function NewEventPage() {
  const navigate = useNavigate(),
    toast = useToast();
  return (
    <div className="org-page org-create">
      <PageHeader
        title="Նոր միջոցառում"
        back={
          <Link to="/organizer">
            <ArrowLeft size={16} aria-hidden="true" /> Իմ միջոցառումները
          </Link>
        }
      />
      <EventForm
        onSave={async (draft) => {
          const event = await store.createEvent(draft);
          toast({ message: "Միջոցառումը հրապարակված է", tone: "positive" });
          navigate(`/organizer/events/${event.id}`);
        }}
      />
    </div>
  );
}
