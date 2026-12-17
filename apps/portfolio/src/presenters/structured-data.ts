// Who the site is about, for search engines: schema.org's WebSite and ProfilePage, as JSON-LD.
// Only what the page already says, from the profile it is given.
import type { Graph } from "schema-dts";

type Profile = {
  readonly name: string;
  readonly links: readonly { readonly href: string }[];
  readonly site: { readonly url: string; readonly brand: string; readonly description: string };
  readonly career: { readonly education: readonly { readonly school: string }[] };
};
type Job = { role: string; company: string };

export const structuredDataOf = (
  { name, links, site, career }: Profile,
  job: Job,
  image: string,
): Graph => {
  const url = new URL("/", site.url).href;
  const [website, person] = [`${url}#website`, `${url}#person`];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": website,
        url,
        name,
        alternateName: site.brand,
        description: site.description,
        inLanguage: "en",
        publisher: { "@id": person },
      },
      {
        "@type": "ProfilePage",
        url,
        isPartOf: { "@id": website },
        mainEntity: {
          "@type": "Person",
          "@id": person,
          name,
          url,
          image: new URL(image, url).href,
          description: site.description,
          jobTitle: job.role,
          worksFor: { "@type": "Organization", name: job.company },
          alumniOf: career.education.map(({ school }) => ({
            "@type": "EducationalOrganization",
            name: school,
          })),
          sameAs: links.map(({ href }) => href),
        },
      },
    ],
  };
};
