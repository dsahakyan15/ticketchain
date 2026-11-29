import { Link, useNavigate } from "react-router-dom";
import { store } from "@/store";
import EventForm from "./EventForm";
export default function NewEventPage() {
  const navigate = useNavigate();
  return (
    <>
      <Link className="back" to="/organizer">
        ← Վահանակ
      </Link>
      <div className="title-row">
        <h1>Նոր միջոցառում</h1>
      </div>
      <EventForm
        onSave={async (draft) => {
          const event = await store.createEvent(draft);
          navigate(`/organizer/events/${event.id}`);
        }}
      />
    </>
  );
}
