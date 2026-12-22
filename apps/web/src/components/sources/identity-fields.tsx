import { SOURCE_NAME_MAX } from "@rebots/db/inbox-types";
import type { SourceIdentity } from "@rebots/db/inbox-types";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@rebots/ui/components/field";
import { Input } from "@rebots/ui/components/input";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@rebots/ui/components/toggle-group";
import { useId } from "react";

import { PLATFORMS } from "@/components/brand/platforms";

import { SourceTile } from "./source-tile";

const OTHER = "other";

/** The name follows the platform until the owner writes their own. */
const nameFor = (name: string, next: string) => {
  const untouched =
    name.trim() === "" || PLATFORMS.some((platform) => platform.name === name);
  return untouched ? next : name;
};

/** Which platform a source is, and what the owner calls it. `fallbackName` stands in for an empty name. */
export const IdentityFields = ({
  value,
  onChange,
  onCommit,
  fallbackName,
  labels = "label",
}: {
  value: SourceIdentity;
  onChange: (value: SourceIdentity) => void;
  /** A choice is made: a platform is picked, or the name is left. */
  onCommit?: (value: SourceIdentity) => void;
  fallbackName: string;
  /** `legend` where the two fields are sections of the page. */
  labels?: "legend" | "label";
}) => {
  const nameId = useId();
  const legendId = useId();
  const pick = (id = OTHER) => {
    const platform = PLATFORMS.find((entry) => entry.id === id);
    const next = {
      logo: platform?.id ?? null,
      name: nameFor(value.name, platform?.name ?? ""),
    };
    onChange(next);
    onCommit?.(next);
  };

  return (
    <FieldGroup>
      <FieldSet>
        <FieldLegend id={legendId} variant={labels}>
          Platform
        </FieldLegend>
        <ToggleGroup
          aria-labelledby={legendId}
          variant="outline"
          size="tile"
          deselectable={false}
          value={[value.logo ?? OTHER]}
          onValueChange={([id]) => pick(id)}
          className="grid w-full grid-cols-3"
        >
          {PLATFORMS.map((platform) => (
            <ToggleGroupItem key={platform.id} value={platform.id}>
              <SourceTile
                source={{ name: platform.name, logo: platform.id }}
                size="sm"
              />
              {platform.name}
            </ToggleGroupItem>
          ))}
          <ToggleGroupItem value={OTHER}>
            <SourceTile
              source={{
                name: nameFor(value.name, "") || fallbackName,
                logo: null,
              }}
              size="sm"
            />
            Other
          </ToggleGroupItem>
        </ToggleGroup>
      </FieldSet>
      <Field>
        <FieldLabel htmlFor={nameId} variant={labels}>
          Name
        </FieldLabel>
        <Input
          id={nameId}
          autoComplete="off"
          maxLength={SOURCE_NAME_MAX}
          placeholder={fallbackName}
          value={value.name}
          onChange={(event) => onChange({ ...value, name: event.target.value })}
          onBlur={() => onCommit?.(value)}
        />
      </Field>
    </FieldGroup>
  );
};
