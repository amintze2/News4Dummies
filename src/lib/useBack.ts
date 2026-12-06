import { useNavigate } from "react-router-dom";

/**
 * Back button behavior for full-screen routes: pop history when we got here
 * from inside the app, otherwise (deep link, reload) go to `fallback`.
 */
export function useBack(fallback: string) {
  const navigate = useNavigate();
  return () => {
    const idx: unknown = window.history.state?.idx;
    if (typeof idx === "number" && idx > 0) navigate(-1);
    else navigate(fallback, { replace: true });
  };
}
