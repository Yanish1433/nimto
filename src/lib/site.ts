import { DEFAULT_ROOT_DOMAIN } from "./host";

// Contact options for the marketing pages. An empty value hides its link.
// TODO(captain): fill in the real email, WhatsApp number (digits with country code, e.g. 9779800000000)
// and page links once they exist.
export const site = {
  name: "Nimto",
  contact: {
    email: "",
    whatsapp: "",
    facebook: "",
    instagram: "",
  },
};

export type ContactLink = { key: string; label: string; detail: string; href: string; external: boolean };

// The contact options to show, in order; an empty value in site.contact leaves its option out.
export function contactLinks(contact: typeof site.contact = site.contact): ContactLink[] {
  const links: ContactLink[] = [];
  const email = contact.email.trim();
  const whatsapp = contact.whatsapp.replace(/\D/g, "");
  const facebook = contact.facebook.trim();
  const instagram = contact.instagram.trim();
  if (email) links.push({ key: "email", label: "Email", detail: email, href: `mailto:${email}`, external: false });
  if (whatsapp)
    links.push({ key: "whatsapp", label: "WhatsApp", detail: "Send us a message", href: `https://wa.me/${whatsapp}`, external: true });
  if (facebook && /^https:\/\//.test(facebook))
    links.push({ key: "facebook", label: "Facebook", detail: "Message our page", href: facebook, external: true });
  if (instagram && /^https:\/\//.test(instagram))
    links.push({ key: "instagram", label: "Instagram", detail: "Follow and message us", href: instagram, external: true });
  return links;
}

function cleanDomain(domain: string): string {
  return domain.trim().toLowerCase().replace(/\.$/, "");
}

// A wedding's public address, one subdomain below the root domain (same rule as the middleware).
export function weddingUrl(slug: string, rootDomain: string = process.env.NEXT_PUBLIC_ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN): string {
  const root = cleanDomain(rootDomain);
  const proto = root.startsWith("localhost") ? "http" : "https";
  return `${proto}://${slug}.${root}`;
}

// The address as people read it, without the protocol: ram-sita.yanish.com.np
export function weddingHost(slug: string, rootDomain: string = process.env.NEXT_PUBLIC_ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN): string {
  return `${slug}.${cleanDomain(rootDomain)}`;
}

// The app's own address (the marketing pages and sign-in), for canonical links and share images.
export function appUrl(
  appHost: string = process.env.NEXT_PUBLIC_APP_HOST || process.env.NEXT_PUBLIC_ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN,
): string {
  const host = cleanDomain(appHost);
  return `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
}
