import { useEffect, useEffectEvent, useRef, useState } from "react";

/**
 * The text of a field that saves itself. It stays the system's own (a controlled field loses
 * autocorrection), and follows the saved value unless something newer is being written.
 */
export const useSavedText = (saved: string) => {
  const [shown, setShown] = useState({ text: saved, version: 0 });
  const draft = useRef(saved);
  const followed = useRef(saved);

  const write = (text: string) => {
    if (text !== draft.current) {
      draft.current = text;
      setShown(({ version }) => ({ text, version: version + 1 }));
    }
  };

  const follow = useEffectEvent((next: string) => {
    if (draft.current === followed.current) {
      write(next);
    }
    followed.current = next;
  });
  useEffect(() => follow(saved), [saved]);

  return {
    read: () => draft.current,
    write,
    /** The field's `key`: only a new field takes a text from outside. */
    fieldKey: shown.version,
    inputProps: {
      defaultValue: shown.text,
      onChangeText: (text: string) => {
        draft.current = text;
      },
    },
  };
};

/** Saves when the screen goes away: a field that leaves with it is never blurred. */
export const useSaveOnLeave = (save: () => void) => {
  const leave = useEffectEvent(save);
  useEffect(() => () => leave(), []);
};
