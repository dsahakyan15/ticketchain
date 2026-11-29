import { useCallback, useEffect, useRef, useState } from "react";
import { store } from "./index";
export function useQuery<T>(
  query: () => Promise<T>,
  deps: readonly unknown[] = [],
) {
  const fn = useRef(query);
  fn.current = query;
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    let live = true;
    fn.current().then(
      (v) => {
        if (live) {
          setData(v);
          setError(undefined);
          setLoading(false);
        }
      },
      (e) => {
        if (live) {
          setError(e);
          setLoading(false);
        }
      },
    );
    return () => {
      live = false;
    };
  }, deps);
  useEffect(() => {
    let cancel = refresh();
    const off = store.subscribe(() => {
      cancel();
      cancel = refresh();
    });
    return () => {
      cancel();
      off();
    };
  }, [refresh]);
  return { data, error, loading, refresh };
}
export const useSession = () => useQuery(() => store.getSession());
export const useStore = useQuery;
