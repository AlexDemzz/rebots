import { useState } from "react";

/** The text of a field that saves itself. It follows the saved value, unless something newer is being written. */
export const useDraft = (saved: string) => {
  const [draft, setDraft] = useState(saved);
  const [followed, setFollowed] = useState(saved);
  if (saved !== followed) {
    setFollowed(saved);
    if (draft === followed) {
      setDraft(saved);
    }
  }
  return [draft, setDraft] as const;
};
