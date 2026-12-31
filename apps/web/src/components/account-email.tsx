import {
  Item,
  ItemActions,
  ItemContent,
  ItemTitle,
} from "@rebots/ui/components/item";

import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";

import { useAccount } from "./account-menu";
import { ChangeEmail } from "./change-email";

export const AccountEmail = () => {
  const { email } = useAccount();
  return (
    <section className="flex flex-col gap-4">
      <Heading>
        <HeadingTitle>Email</HeadingTitle>
        <HeadingDescription>Your sign-in codes go there.</HeadingDescription>
      </Heading>
      <Item variant="card" size="sm">
        <ItemContent>
          <ItemTitle className="wrap-anywhere">{email}</ItemTitle>
        </ItemContent>
        <ItemActions>
          <ChangeEmail email={email} />
        </ItemActions>
      </Item>
    </section>
  );
};
