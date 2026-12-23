import { Description } from "heroui-native/description";
import { FieldError } from "heroui-native/field-error";
import { Input } from "heroui-native/input";
import type { InputProps } from "heroui-native/input";
import { Label } from "heroui-native/label";
import { TextField } from "heroui-native/text-field";

/** A text field of a `GroupedForm`: white like the groups, with its words on the edge of theirs. */
export const GroupedField = ({
  label,
  help,
  error,
  ...props
}: {
  label: string;
  help?: string;
  error?: string;
} & Omit<InputProps, "children" | "className">) => (
  <TextField isInvalid={Boolean(error)}>
    <Label>
      <Label.Text className="text-muted px-4 text-sm font-medium">
        {label}
      </Label.Text>
    </Label>
    <Input
      // The primary one casts a shadow on Android.
      variant="secondary"
      autoComplete="off"
      returnKeyType="done"
      accessibilityLabel={label}
      {...props}
      // The size alone: with a line height, iOS sets the text of a field too low. The border is
      // inside the padding, so a pixel less puts the text under its label.
      className="bg-surface rounded-4xl px-3.75 text-[1rem]"
    />
    {help ? (
      <Description hideOnInvalid className="px-4">
        {help}
      </Description>
    ) : null}
    <FieldError className="px-4">{error}</FieldError>
  </TextField>
);
