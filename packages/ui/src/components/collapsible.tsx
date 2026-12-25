import {
  CollapsiblePanel as CollapsiblePanelPrimitive,
  Collapsible as CollapsiblePrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from "@ui-sdk/react/collapsible";
import * as React from "react";

const Collapsible = (
  props: React.ComponentProps<typeof CollapsiblePrimitive>
) => <CollapsiblePrimitive {...props} />;

const CollapsibleTrigger = (
  props: React.ComponentProps<typeof CollapsibleTriggerPrimitive>
) => <CollapsibleTriggerPrimitive {...props} />;

const CollapsibleContent = (
  props: React.ComponentProps<typeof CollapsiblePanelPrimitive>
) => <CollapsiblePanelPrimitive {...props} />;

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
