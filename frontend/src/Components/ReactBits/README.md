These components come from [React Bits](https://github.com/DavidHDev/react-bits) by David Haz. See LICENSE.md:
use them in this site, but don't sell or redistribute them on their own.

Changes made here:

- `FlowingMenu.jsx`: removed the optional arrow (and its icon package), and an item can take several `images`.
- `FlowingMenu.css`: `calc(38cqh * var(--flowing-menu-band, 1))` became `38cqh`, because the CSS minifier in react-scripts can't parse `cqh` inside `calc`. The band inset option therefore doesn't resize the marquee.
