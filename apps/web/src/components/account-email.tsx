import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@rebots/ui/components/item";

import { Heading, HeadingTitle } from "@/components/heading";

import { useAccount } from "./account-menu";
import { ChangeEmail } from "./change-email";

export const AccountEmail = () => {
  const { email } = useAccount();
  return (
    <section className="flex flex-col gap-4">
      <Heading>
        <HeadingTitle>Account</HeadingTitle>
      </Heading>
      <Item variant="card" size="sm">
        <ItemContent>
          <ItemTitle>Email</ItemTitle>
          <ItemDescription className="wrap-anywhere">{email}</ItemDescription>
        </ItemContent>
        <ItemActions>
          <ChangeEmail email={email} />
        </ItemActions>
      </Item>
    </section>
  );
};
