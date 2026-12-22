import { Button } from "@rebots/ui/components/button";
import { Link } from "@tanstack/react-router";

import { Wordmark } from "@/components/brand/wordmark";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import {
  SplitScreen,
  SplitScreenContent,
  SplitScreenPicture,
} from "@/components/split-screen";

export const NotFound = () => (
  <SplitScreen>
    <SplitScreenContent>
      <Wordmark className="self-start text-3xl" />
      <Heading>
        <HeadingTitle as="h1">Nothing at this address</HeadingTitle>
        <HeadingDescription>
          The link may be old, or missing a letter.
        </HeadingDescription>
      </Heading>
      <div className="flex flex-wrap gap-2">
        <Button
          size="lg"
          render={<Link to="/inbox" search={{ view: "needs" }} />}
        >
          Go to the inbox
        </Button>
        <Button size="lg" variant="secondary" render={<Link to="/" />}>
          Home page
        </Button>
      </div>
    </SplitScreenContent>
    <SplitScreenPicture
      slug="sorting-hall"
      alt="In a tall hall lined with pigeonholes, one robot files a ticket from a ladder, another holds the ladder, and a third sleeps on a pile of tickets."
      className="object-[70%_60%]"
    />
  </SplitScreen>
);
