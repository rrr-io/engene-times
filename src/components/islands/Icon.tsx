/** The site's arrows as SVG, for React islands (same paths as ui/Icon.astro). */
import { ICONS, type IconName } from '../../lib/icons';

export default function Icon({ name }: { name: IconName }) {
  const icon = ICONS[name];
  return (
    <svg
      className="icon"
      viewBox="0 0 16 16"
      width="1em"
      height="1em"
      aria-hidden="true"
      focusable="false"
      fill={icon.fill ? 'currentColor' : 'none'}
      stroke={icon.fill ? 'none' : 'currentColor'}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'inline-block', flex: 'none', verticalAlign: '-0.12em' }}
    >
      <path d={icon.d} />
    </svg>
  );
}
