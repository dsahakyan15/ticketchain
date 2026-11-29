import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { store } from "@/store";
import { useQuery } from "@/store/react";
export default function LoginPage() {
  const { data: accounts } = useQuery(() => store.listDemoAccounts()),
    [error, setError] = useState(""),
    navigate = useNavigate();
  return (
    <>
      <div className="title-row">
        <div>
          <h1>Մուտք</h1>
          <p className="sub">Ընտրեք դեմո հաշիվը</p>
        </div>
      </div>
      <section className="panel demo-accounts">
        {accounts?.map((u) => (
          <button
            className="btn"
            key={u.id}
            onClick={() => {
              void store
                .signInAsDemo(u.id)
                .then(() =>
                  navigate(
                    u.roles.includes("admin")
                      ? "/admin"
                      : u.roles.includes("organizer")
                        ? "/organizer"
                        : u.roles.includes("controller")
                          ? "/gate"
                          : "/",
                  ),
                )
                .catch((e) => setError(e.message));
            }}
          >
            {u.name}
            <small>{u.email}</small>
          </button>
        ))}
        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </>
  );
}
