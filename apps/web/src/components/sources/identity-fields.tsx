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

/** The name the owner wrote, or nothing when it only comes from a platform. */
const ownName = (name: string) =>
  PLATFORMS.some((platform) => platform.name === name) ? "" : name.trim();

/** Which platform a source is. It gives the source its name; only "Other" asks for one, and `fallbackName` stands in when it is empty. */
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
      name: platform?.name ?? ownName(value.name),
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
          className="grid w-full grid-cols-3 items-stretch"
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
                name: ownName(value.name) || fallbackName,
                logo: null,
              }}
              size="sm"
            />
            Other
          </ToggleGroupItem>
        </ToggleGroup>
      </FieldSet>
      {value.logo === null ? (
        <Field>
          <FieldLabel htmlFor={nameId} variant={labels}>
            Name
          </FieldLabel>
          <Input
            id={nameId}
            variant="outline"
            autoComplete="off"
            maxLength={SOURCE_NAME_MAX}
            placeholder={fallbackName}
            value={value.name}
            onChange={(event) =>
              onChange({ ...value, name: event.target.value })
            }
            onBlur={() => onCommit?.(value)}
          />
        </Field>
      ) : null}
    </FieldGroup>
  );
};
