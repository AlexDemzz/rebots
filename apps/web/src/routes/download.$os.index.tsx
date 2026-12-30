import { Button } from "@rebots/ui/components/button";
import { IconArrowRight } from "@tabler/icons-react";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";

import { FunkyHeadline } from "@/components/brand/funky-headline";
import { BuildLinks } from "@/components/download/build-links";
import { OS_GUIDES } from "@/components/download/os-guides";
import { LandingShell } from "@/components/landing/landing-shell";
import { appStructuredData } from "@/lib/app-structured-data";
import { OS_NAMES, isDesktopOs } from "@/lib/downloads";
import { DOWNLOAD_OG_IMAGE, marketingHead } from "@/lib/marketing-head";
import { repoStarsQuery } from "@/lib/repo-stars-query";

const SECTION_TITLE =
  "font-heading text-2xl/tight font-semibold tracking-tight";

const OsDownloadPage = () => {
  const { os, stars } = Route.useLoaderData();
  const guide = OS_GUIDES[os];

  return (
    <LandingShell stars={stars}>
      <section
        aria-labelledby="download-title"
        className="@container flex flex-col gap-7 pt-2"
      >
        <FunkyHeadline
          as="h1"
          id="download-title"
          className="text-9xl"
          lines={["Re:bots for", { text: `${OS_NAMES[os]}.`, scale: 1.5 }]}
        />
        <p className="max-w-[30.5em] text-lg/relaxed">{guide.description}</p>
        <BuildLinks os={os} />
      </section>
      <div className="grid gap-x-16 gap-y-12 pt-(--section-space) pb-(--section-space) md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="install-title"
          className="flex flex-col gap-6"
        >
          <h2 id="install-title" className={SECTION_TITLE}>
            Install it
          </h2>
          <ol className="flex flex-col gap-6">
            {guide.steps.map((step, index) => (
              <li
                key={step.title}
                className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3"
              >
                {/* The list already numbers the steps for assistive tech. */}
                <span
                  aria-hidden
                  className="font-funky text-4xl leading-none font-black"
                >
                  {index + 1}
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-lg/tight font-semibold">{step.title}</h3>
                  <p className="max-w-[52ch] text-base/relaxed">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section
          aria-labelledby="requirements-title"
          className="flex flex-col gap-6"
        >
          <h2 id="requirements-title" className={SECTION_TITLE}>
            What it needs
          </h2>
          <dl className="flex flex-col gap-4">
            {guide.requirements.map((requirement) => (
              <div key={requirement.label}>
                <dt className="font-semibold">{requirement.label}</dt>
                <dd className="text-base/relaxed">{requirement.value}</dd>
              </div>
            ))}
          </dl>
          <Button
            variant="brand-link"
            size="xl"
            className="self-start"
            render={<Link to="/download" />}
          >
            All downloads
            <IconArrowRight data-icon="inline-end" aria-hidden />
          </Button>
        </section>
      </div>
    </LandingShell>
  );
};

export const Route = createFileRoute("/download/$os/")({
  loader: async ({ context: { queryClient }, params: { os } }) => {
    if (!isDesktopOs(os)) {
      throw notFound();
    }
    return { os, stars: await queryClient.query(repoStarsQuery) };
  },
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {};
    }
    const { os } = loaderData;
    const { description } = OS_GUIDES[os];
    const path = `/download/${os}`;
    return {
      ...marketingHead({
        path,
        title: `Download Re:bots for ${OS_NAMES[os]}`,
        description,
        image: DOWNLOAD_OG_IMAGE,
      }),
      scripts: [appStructuredData({ path, description, oses: [os] })],
    };
  },
  component: OsDownloadPage,
});
