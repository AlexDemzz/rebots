import { defineRelations } from "drizzle-orm";

import * as auth from "./schema/auth";
import * as inbox from "./schema/inbox";

export const relations = {
  ...defineRelations({ ...auth, ...inbox }),
  ...auth.authRelations,
};
