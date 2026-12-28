import { useState } from "react";

const key = "matchlock:draft:97:v1";
const defaults = { to: "", list: "", delay: "15", duration: "30" };
type Draft = typeof defaults;
function read(): Draft | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null");
    if (
      !value ||
      Object.keys(defaults).some((k) => typeof value[k] !== "string") ||
      value.to.length > 100 ||
      value.list.length > 5000 ||
      value.delay.length > 10 ||
      value.duration.length > 10
    )
      return;
    return {
      to: value.to,
      list: value.list,
      delay: value.delay,
      duration: value.duration,
    };
  } catch {
    return;
  }
}
export function useDraft() {
  const [initial] = useState(read);
  const [fields, setFields] = useState(initial ?? defaults);
  const [notice, setNotice] = useState(
    initial
      ? "Draft restored in this tab. Check the sponsor and all addresses."
      : "",
  );
  function save(next: Draft) {
    setFields(next);
    const empty = JSON.stringify(next) === JSON.stringify(defaults);
    try {
      if (empty) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(next));
      setNotice(empty ? "" : "Draft saved in this tab only.");
    } catch {
      setNotice("Tab storage unavailable. Changes may be lost on navigation.");
    }
  }
  return {
    ...fields,
    notice,
    clearIfUnchanged: () => {
      if (JSON.stringify(read()) === JSON.stringify(fields)) save(defaults);
    },
    clear: () => save(defaults),
    change: (k: keyof Draft, v: string) => save({ ...fields, [k]: v }),
  };
}
