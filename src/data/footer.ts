export type FooterLink = { href: string; label: string };
export type FooterColumn = { title: string; links: FooterLink[] };

export const footerColumns: FooterColumn[] = [
  {
    title: "About",
    links: [
      { href: "/about/mission", label: "Mission" },
      { href: "/about/committee", label: "Committee" },
      // Advisory Team is temporarily unrouted (src/pages/about/_advisoryteam.astro)
      // - re-add this link when the section comes back.
      { href: "/about/sponsors", label: "Sponsors" },
    ],
  },
  {
    title: "Events",
    links: [
      { href: "/events", label: "Workshops" },
      { href: "/events", label: "Hackathons" },
      { href: "/events", label: "Challenges" },
      { href: "/events", label: "Socials" },
    ],
  },
  {
    title: "Resources",
    links: [
      // Projects is temporarily unrouted (src/pages/_projects*) - re-add
      // { href: "/projects", label: "Projects" } when the section comes back.
      { href: "/achievements", label: "Achievements" },
      { href: "/join", label: "Join Us" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/code-of-conduct", label: "Code of Conduct" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

export const footerBottom = {
  signIn: { href: "#", label: "Sign in" },
  copy: "UCL Robotics Society",
};
