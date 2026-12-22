type Props = {
  name: string; // e.g. "Haya Feeds"
  background?: string; // match the last colour band of the page
};

export default function SiteFooter({ name, background }: Props) {
  return (
    <footer
      className="border-t border-white/10 py-4 px-6 text-center text-xs text-white/50"
      style={background ? { backgroundColor: background } : undefined}
    >
      &copy; {new Date().getFullYear()} {name} &bull; Part of RUTTA.COM.
    </footer>
  );
}