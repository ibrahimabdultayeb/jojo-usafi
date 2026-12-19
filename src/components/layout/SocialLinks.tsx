import { platforms, validSocial, type SocialLinks as Links } from "@/lib/socials";

const marks = {
  Instagram: <g fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/>
    <circle cx="17.4" cy="6.7" r="1.2" fill="currentColor" stroke="none"/>
  </g>,
  Facebook: <path d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.8 1.8-1.8H18V2.3C17.4 2.1 16 2 14.8 2 11.6 2 10 4 10 7v2.5H7V13h3v9z"/>,
  TikTok: <path d="M13 2h3.4c.4 3 2.3 4.9 5.1 5.2v3.5a9 9 0 0 1-5-1.6v6.6a6.8 6.8 0 1 1-8-6.7v3.6a3.3 3.3 0 1 0 4.5 3.1z"/>,
};

export function SocialLinks({ links }: { links: Links }) {
  const visible = platforms.filter(name => links[name] && validSocial(name, links[name]));
  if (!visible.length) return null;
  return <div className="mt-3 flex flex-wrap gap-2">
    {visible.map(name => <a key={name} href={links[name]!} aria-label={name} title={name}
      target="_blank" rel="noopener noreferrer"
      className="inline-flex size-11 items-center justify-center rounded-full border border-current hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-4">
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">{marks[name]}</svg>
    </a>)}
  </div>;
}
