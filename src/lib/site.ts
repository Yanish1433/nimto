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
